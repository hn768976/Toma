/** GLSL ES 3.00 shaders for the neon arc. */

export const WAVE_N = 71;
export const PALETTE_SIZE = 32;

/** Pass 1: HDR light energy of the ring + wave into a half-float target. */
export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uCircle;               // cx, cy, r (H units, y down)
uniform float uWaveX0, uWaveDx;
uniform float uWaveY[${WAVE_N}];
uniform float uEraser, uRedraw, uSoft, uTaper;
// fraction of the stroke currently lit (0..1); the reference's glow tightens as it drops
uniform float uLit;
// glowLit: exponent for glow vs lit fraction | waveTight: wave glow width when barely lit | hazeAsym: extra haze outside the ring
uniform float uLitGlowExp, uWaveTight, uHazeAsym;
// faint haze rising along the left/right frame edges: amount, falloff (H units)
uniform float uEdgeHaze, uEdgeLen;
// ring: hotCore, hotWidth, core, coreWidth | glow, glowLen, asym, haze | hazeLen
uniform float uRing[9];
// wave: mergeDist, glow, glowLen, haze, hazeLen
uniform float uWave[5];
// camera (V2): 0 = straight-on
uniform int uUseCam;
uniform vec3 uCamPos, uCamRight, uCamUp, uCamFwd;
uniform float uTanHalf;
// V2: how much line/glow widths are kept constant on screen despite perspective (1 = constant, 0 = pure perspective)
uniform float uWidthComp;
// extra wave glow where the wave meets the ring (amount, reach in H units)
uniform float uJoinGlow, uJoinLen;
// how much wider the ring's legs get toward the bottom of the frame
uniform float uLegWiden;
out vec4 o;

float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

// Visibility of the stroke at angle a (degrees around the ring centre).
float visible(float a) {
  if (a < -90.0) a += 360.0;            // keep the left-hand side continuous (0..270)
  a = clamp(a, 8.0, 172.0);             // off-frame parts follow the nearest visible end (loop-safe)
  float notErased = ss(uEraser - uSoft, uEraser + uSoft, a);
  float redrawn = 1.0 - ss(uRedraw - uSoft, uRedraw + uSoft, a);
  return max(notErased, redrawn);
}

// Glow behaves like a blur of the line: it dims near a tip because less line is
// nearby. Approximate with the visibility averaged over +-hw degrees.
float visAvg(float a, float hw) {
  return (visible(a - hw) + visible(a - 0.5 * hw) + visible(a) + visible(a + 0.5 * hw) + visible(a + hw)) / 5.0;
}

float angleOf(vec2 q) { return degrees(atan(uCircle.y - q.y, q.x - uCircle.x)); }

// Catmull-Rom wave y(x) and slope
vec2 wave(float x) {
  float t = (x - uWaveX0) / uWaveDx;
  int i = int(clamp(floor(t), 1.0, float(${WAVE_N - 3})));
  float f = clamp(t - float(i), 0.0, 1.0);
  if (t < 1.0) f = 0.0;
  float p0 = uWaveY[i - 1], p1 = uWaveY[i], p2 = uWaveY[i + 1], p3 = uWaveY[i + 2];
  float y = 0.5 * ((2.0 * p1) + (-p0 + p2) * f + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f * f + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f * f * f);
  float dy = 0.5 * ((-p0 + p2) + 2.0 * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f + 3.0 * (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f * f) / uWaveDx;
  return vec2(y, dy);
}

// design-plane point seen through screen pixel frag (y down)
vec2 hitPlane(vec2 frag) {
  vec2 ndc = (frag / uRes) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  float aspect = uRes.x / uRes.y;
  vec3 dir = normalize(uCamFwd + ndc.x * uTanHalf * aspect * uCamRight + ndc.y * uTanHalf * uCamUp);
  float t = -uCamPos.z / min(dir.z, -1e-4);
  return (uCamPos + t * dir).xy;
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = frag / uRes.y;   // H units, y down
  // screen footprint of one pixel on the design plane, in H units per pixel x uRes.y (identity in V1)
  vec2 Jx = vec2(1.0, 0.0), Jy = vec2(0.0, 1.0);
  if (uUseCam == 1) {
    p = hitPlane(frag);
    Jx = (hitPlane(frag + vec2(1.0, 0.0)) - p) * uRes.y;
    Jy = (hitPlane(frag + vec2(0.0, 1.0)) - p) * uRes.y;
  }

  // ---- ring
  float rr = length(p - uCircle.xy);
  // distance across the line measured on screen (V2): a line's plane distance divided by how
  // much plane distance one screen step along its normal covers, raised to uWidthComp
  // (1 = widths constant on screen like V1, 0 = pure perspective thinning)
  vec2 nC = (p - uCircle.xy) / max(rr, 1e-5);
  float gCs = length(vec2(dot(nC, Jx), dot(nC, Jy)));
  float dC = abs(rr - uCircle.z) / pow(max(gCs, 1e-4), uWidthComp);
  float aC = angleOf(p);
  float vC = visible(aC);
  float gC = visAvg(aC, 10.0) * vC, hC = visAvg(aC, 40.0);
  // the legs widen toward the bottom of the frame (a broad tube near the bottom, as in the reference)
  float legW = 1.0 + uLegWiden * ss(0.45, 1.05, p.y);
  float wC = (uTaper + (1.0 - uTaper) * vC) * legW;
  float side = sign(rr - uCircle.z);
  // glows taper faster than the line itself (v^2), so the moving tips stay crisp
  float litG = pow(uLit, uLitGlowExp);
  float E = vC * (
      uRing[0] * exp(-pow(dC / (uRing[1] * wC), 2.0))
    + uRing[2] * exp(-pow(dC / (uRing[3] * wC), 2.0)))
    + gC * uRing[4] * (1.0 + uRing[6] * side) * exp(-dC / (uRing[5] * legW))
    + litG * hC * vC * uRing[7] * (1.0 + uHazeAsym * side) * exp(-dC / (uRing[8] * (0.6 + 0.4 * litG)));
  // near glow of the lit line carries the core's lavender (tint energy, channel G)
  float T = gC * uRing[4] * exp(-dC / (0.5 * uRing[5]));
  // the ring is an arch: it fades out below its centre line (never seen in V1)
  float arch = 1.0 - ss(0.0, 0.08, p.y - uCircle.y);
  E *= arch; T *= arch;

  // ---- wave (shares the ring's core where it runs along the ring)
  vec2 w = wave(p.x);
  vec2 nW = vec2(-w.y, 1.0) / sqrt(1.0 + w.y * w.y);
  float gWs = length(vec2(dot(nW, Jx), dot(nW, Jy)));
  float dW = abs(p.y - w.x) / sqrt(1.0 + w.y * w.y) / pow(max(gWs, 1e-4), uWidthComp);
  float join = 1.0 + uJoinGlow * exp(-abs(length(vec2(p.x, w.x) - uCircle.xy) - uCircle.z) / uJoinLen);
  vec2 wp = vec2(p.x, w.x);
  float aW = angleOf(wp);
  float vW = visible(aW);
  float gW = visAvg(aW, 10.0) * vW, hW = visAvg(aW, 40.0);
  float wW = uTaper + (1.0 - uTaper) * vW;
  float onRing = 1.0 - ss(0.004, uWave[0], abs(length(wp - uCircle.xy) - uCircle.z));
  // the wave's doubled core on the ring only where the whole shape is lit (no bloom at tips)
  E += vW * hW * litG * (
      onRing * uRing[0] * exp(-pow(dW / (uRing[1] * wW), 2.0))
    + onRing * uRing[2] * exp(-pow(dW / (uRing[3] * wW), 2.0)))
    + gW * uWave[1] * join * exp(-pow(dW / (1.3 * uWave[2] * join * mix(uWaveTight, 1.0, litG)), 1.5))
    + litG * hW * vW * uWave[3] * exp(-dW / uWave[4]);
  T += gW * uWave[1] * exp(-dW / (0.5 * uWave[2] * mix(uWaveTight, 1.0, litG)));

  // faint haze along the left/right frame edges (screen space, the same in V1 and V2)
  vec2 sp = gl_FragCoord.xy / uRes.y; sp.y = 1.0 - sp.y;
  float W = uRes.x / uRes.y;
  E += litG * uEdgeHaze * (exp(-sp.x / uEdgeLen) + exp(-(W - sp.x) / uEdgeLen)) * (1.0 - 0.5 * sp.y);

  // the tint is strongest while the shape is partly drawn (as in the reference)
  T *= 1.0 - 0.45 * litG;
  o = vec4(E, T, 0.0, 1.0);
}`;

/** Pass 2: tone curve, palette, grain, dither (background stays exactly #000021). */
export const FINAL_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uGrain, uDither, uFrame;
// lavender added where the near glow of the lit line is (sRGB 0..255 at full tint energy)
uniform vec3 uTint;
uniform vec3 uPal[${PALETTE_SIZE}];
out vec4 o;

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
  vec2 ET = texelFetch(uScene, px, 0).rg;
  float E = ET.x;
  float s = 1.0 - exp(-E);
  uvec3 seed = uvec3(uint(px.x), uint(px.y), uint(uFrame));
  // grain and dither fade out on the flat background so it stays exactly #000021
  float lift = smoothstep(0.004, 0.03, s);
  s += uGrain * (hash(seed) + hash(seed + uvec3(7919u, 104729u, 31u)) - 1.0) * lift;
  vec3 col = min(palette(s) + uTint * (1.0 - exp(-ET.y)) * lift, vec3(255.0)) / 255.0;
  float d = hash(seed + uvec3(15485863u, 32452843u, 49979687u)) - hash(seed + uvec3(86028121u, 67867967u, 22801763u));
  // dither reaches much further into the glow tail than the grain (no 1-level contour bands);
  // only pixels with no light at all stay exactly #000021
  float dlift = smoothstep(0.0002, 0.002, s);
  col += uDither * d * dlift / 255.0;
  o = vec4(col, 1.0);
}`;
