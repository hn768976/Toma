export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// One full-frame pass: flowing field -> colour ramp -> edge lines -> dither.
export const FRAG = (blobCount: number, stopCount: number) => /* glsl */ `#version 300 es
precision highp float;
#define NB ${blobCount}
#define NS ${stopCount}
uniform vec2 uRes;
uniform float uFrame;
uniform float uBase;
uniform vec4 uBlobA[NB];   // cx, cy, sx, sy   (x in 0..16/9, y in 0..1 from the top)
uniform vec2 uBlobB[NB];   // theta, amp
uniform float uStopAt[NS];
uniform vec3 uStopCol[NS]; // sRGB (the ramp was measured in sRGB per gamma-encoded luma)
uniform vec3 uLineCore;    // linear RGB
uniform vec3 uLineGlow;
uniform float uGain, uOffset;
uniform vec3 uToe; // amount, start, end: deepens the darkest areas
uniform float uCoreSoft;
uniform float uCorePx, uCoreS, uGlowPx, uGlowS, uHazePx, uHazeS, uEndFade, uEndLevel;
uniform float uDither, uGrain;
uniform float uDitherCell; // dither cell size in output px
uniform float uPhase;      // 2*pi * (frame within the loop) / loop length
uniform float uEdgeVar;    // irregular brightness variation along the edge lines
uniform float uHotRoll;   // how fast the hottest parts keep brightening past the last stop
uniform vec3 uLift;       // faint milky lift (sRGB), like the reference's soft haze
in vec2 vUv;
out vec4 outColor;

vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
vec3 ramp(float s) {
  if (s <= uStopAt[0]) {
    // soft roll-off a little below the darkest stop (no hard floor)
    float t = (s - uStopAt[0]) / (uStopAt[1] - uStopAt[0]);
    return uStopCol[0] + (uStopCol[1] - uStopCol[0]) * max(t, -0.35);
  }
  for (int i = 1; i < NS; i++) {
    if (s <= uStopAt[i]) {
      float t = (s - uStopAt[i - 1]) / (uStopAt[i] - uStopAt[i - 1]);
      return mix(uStopCol[i - 1], uStopCol[i], t);
    }
  }
  // above the last stop: keep brightening along the last segment's direction
  float t = (s - uStopAt[NS - 1]) / (uStopAt[NS - 1] - uStopAt[NS - 2]);
  return uStopCol[NS - 1] + (uStopCol[NS - 1] - uStopCol[NS - 2]) * t * uHotRoll;
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  // y measured from the top, matching the fitted motion data.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y);
  float s = uBase;
  for (int k = 0; k < NB; k++) {
    vec2 d = p - uBlobA[k].xy;
    float c = cos(uBlobB[k].x), sn = sin(uBlobB[k].x);
    vec2 r = vec2(c * d.x + sn * d.y, -sn * d.x + c * d.y) / uBlobA[k].zw;
    s += uBlobB[k].y * exp(-0.5 * dot(r, r));
  }
  s = s * uGain + uOffset;
  s -= uToe.x * (1.0 - smoothstep(uToe.y, uToe.z, s));
  vec3 col = toLinear(clamp(ramp(s), 0.0, 1.0));

  // Edge lines: distance (in 432-px-frame pixels) to the nearer edge.
  float px = uRes.y / 432.0;
  float dEdge = min(gl_FragCoord.y, uRes.y - gl_FragCoord.y) / px;
  float endF = smoothstep(0.0, uEndFade, min(uv.x, 1.0 - uv.x));
  float along = mix(uEndLevel, 1.0, endF);
  // uneven brightness along each line (whole-number cycles per loop so it loops)
  float side = step(0.5, uv.y);
  float wob = sin(uv.x * 7.3 + side * 2.1 + uPhase) * 0.55
            + sin(uv.x * 13.7 - side * 1.3 - 2.0 * uPhase) * 0.3
            + sin(uv.x * 3.1 + side * 4.0 + uPhase) * 0.45;
  along *= 1.0 + uEdgeVar * wob;
  // hard-edged core: flat for uCorePx, then a short soft shoulder
  float core = (1.0 - smoothstep(uCorePx - uCoreSoft, uCorePx + uCoreSoft, dEdge)) * uCoreS;
  float glow = exp(-dEdge / uGlowPx) * uGlowS + exp(-dEdge / uHazePx) * uHazeS;
  col = mix(col, uLineCore, clamp(core * along, 0.0, 1.0)) + uLineGlow * glow * along;

  vec3 o = toSRGB(col) + uLift;
  vec2 cell = floor(gl_FragCoord.xy);
  // triangular dither, +-1/255: strong enough to survive H.264 at CRF 16
  vec2 dcell = floor(gl_FragCoord.xy / uDitherCell);
  o += (hash12(dcell + uFrame * vec2(17.0, 59.0)) + hash12(dcell * 0.73 + uFrame * vec2(41.0, 11.0)) - 1.0) / 255.0 * uDither;
  o += (hash12(cell * 1.31 + uFrame * vec2(7.0, 3.0)) - 0.5) * uGrain;
  outColor = vec4(clamp(o, 0.0, 1.0), 1.0);
}`;
