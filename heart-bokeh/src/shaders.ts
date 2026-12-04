/** GLSL ES 3.00 shaders for the heart bokeh. */

export const MAX_HEARTS = 32;
export const MAX_AMBIENT = 4;
export const PALETTE_SIZE = 34;

/** Pass 1: HDR light energy E into a half-float target (red channel). */
export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform int uCount;
uniform vec4 uGeo[${MAX_HEARTS}];   // cx, cy (H units, y down), width (H units), rotation (rad)
uniform vec4 uMat[${MAX_HEARTS}];   // intensity, blur (H units), lobe asymmetry (signed), unused
uniform vec4 uAmb[${MAX_AMBIENT}];  // cx, cy, radius, amount
uniform int uAmbCount;
// ambient haze builds up more slowly than the hearts during a fade: exposure^ambientFade
uniform float uAmbScale;
uniform float uRim, uRimW, uHalo, uHaloR, uVig, uSquash, uBulge, uRound;
// blunt, cut-off tip: height of the cut above the point (heart-shape units, 0 = sharp point)
uniform float uTipCut;
out vec4 o;

float dot2(vec2 v) { return dot(v, v); }
// Exact heart SDF (after Inigo Quilez, MIT). Point at origin, lobes up to y~1.1.
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = frag / uRes.y;                // H units, y down
  float E = 0.0;
  for (int i = 0; i < ${MAX_HEARTS}; i++) {
    if (i >= uCount) break;
    vec4 g = uGeo[i];
    vec4 m = uMat[i];
    float s = g.z / 1.2071;              // heart SDF is 1.2071 units wide
    vec2 d = p - g.xy;
    float c = cos(g.w), sn = sin(g.w);
    vec2 q = vec2(c * d.x + sn * d.y, -sn * d.x + c * d.y) / s;   // rotate clockwise on screen
    q.y = -q.y / uSquash + 0.55;         // lobes up, centre the shape (squash = height scale)
    // fuller, convex lower sides (bulge) and softened corners (round), as in the reference bokeh
    // lopsided bokeh: one lobe narrower than the other (sign and amount per heart)
    q.x *= 1.0 + m.z * sign(q.x);
    float gy = clamp(q.y / 0.7, 0.0, 1.0);
    float fac = 1.0 + uBulge * 4.0 * gy * (1.0 - gy);
    float sd = (sdHeart(vec2(q.x / fac * (1.0 + uRound), (q.y - 0.55) * (1.0 + uRound) + 0.55)) / (1.0 + uRound) - uRound * 0.5) * s;
    // blunt the bottom point: smooth max with a horizontal cut just above it
    float cut = (uTipCut - q.y) * s;
    float kk = 0.06 * s;
    sd = 0.5 * (sd + cut + sqrt((sd - cut) * (sd - cut) + kk * kk));
    float b = max(m.y, 0.0015);
    float fill = 1.0 - smoothstep(-b, b, sd);
    float rim = exp(-pow((sd + uRimW * b * 0.5) / (uRimW * b * 0.5), 2.0));
    float halo = exp(-dot(d, d) / (2.0 * pow(uHaloR * g.z, 2.0)));
    E += m.x * (fill * (1.0 + uRim * rim) + uHalo * halo);
  }
  for (int i = 0; i < ${MAX_AMBIENT}; i++) {
    if (i >= uAmbCount) break;
    vec4 a = uAmb[i];
    vec2 d = p - a.xy;
    E += uAmbScale * a.w * exp(-dot(d, d) / (2.0 * a.z * a.z));
  }
  // vignette: darken toward the corners
  vec2 uv = frag / uRes - 0.5;
  E *= 1.0 - uVig * smoothstep(0.25, 0.85, length(uv) * 1.25);
  o = vec4(E, 0.0, 0.0, 1.0);
}`;

/** Pass 2: tone curve, palette LUT, grain, dither. */
export const FINAL_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uExposure, uToneK, uGrain, uDither, uFrame;
// lifts the brightest overlaps toward the yellow-white end of the ramp
uniform float uHiLift;
uniform vec3 uPal[${PALETTE_SIZE}];
out vec4 o;

// integer hash (deterministic per pixel and frame)
float hash(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x & 0x00ffffffu) / 16777216.0;
}

vec3 palette(float t) {
  float x = clamp(t, 0.0, 1.0) * float(${PALETTE_SIZE - 1});
  int i = int(floor(x));
  int j = min(i + 1, ${PALETTE_SIZE - 1});
  return mix(uPal[i], uPal[j], x - float(i));
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  float E = texelFetch(uScene, px, 0).r;
  float s = 1.0 - exp(-uToneK * uExposure * E);
  s = mix(s, 1.0, uHiLift * smoothstep(0.85, 1.0, s));
  uvec3 seed = uvec3(uint(px.x), uint(px.y), uint(uFrame));
  float g = (hash(seed) + hash(seed + uvec3(7919u, 104729u, 31u)) - 1.0);
  s += uGrain * g * smoothstep(0.0, 0.03, s);
  vec3 col = palette(s) / 255.0;
  float d = hash(seed + uvec3(15485863u, 32452843u, 49979687u)) - hash(seed + uvec3(86028121u, 67867967u, 22801763u));
  col += uDither * d / 255.0;
  o = vec4(col, 1.0);
}`;
