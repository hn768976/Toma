/**
 * Fluted (reeded) glass in front of a moving light pattern - WebGL 2 fragment shader.
 *
 * Every pixel works in frame-width units (x: 0..1, y: 0..1 from the top), so the
 * result is identical at 1080p and 4K apart from sampling density.
 */
export const FLUTED_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes_v2;
uniform float uPhase;      // loop phase 0..1 (frame / loopFrames)
uniform float uFrame;      // integer frame, seeds grain/dither

uniform float uPitch, uOffset, uMag;
uniform float uPeriod, uEdgeContrast, uLagPhase; // lag per frame-height as loop phase
uniform float uStatic[4];  // c0, c1, c2, c4
uniform float uHarm[12];   // [cos, sin] x 6
uniform float uVPoly[5];

uniform float uRampL[16];
uniform vec3  uRampC_v3[16];
uniform float uRampN;
uniform vec3  uEdgeColor_v3; // colour the flute edge highlight blends toward

uniform float uExposure, uBlackLift, uCorner, uContrast;
uniform vec3  uEdgeSigma_v3;
uniform float uEdgeShift, uEdgeGain;
uniform float uCaR, uCaB;
uniform float uStreak, uLineVar, uRing, uRingEdge, uCoreKeep;
uniform float uGrain, uDither, uSS;
uniform float uGlow, uGlowW, uCenterLift;
uniform vec3  uCoreFade_v3;

out vec4 outColor;

const float TAU = 6.283185307179586;

// luminance (0..255) of the light pattern seen through the flute at x
float patternL(float x, float phase) {
  float s  = (x - uOffset) / uPitch;
  float ci = floor(s);
  float u  = s - ci;
  float X  = uOffset + (ci + 0.5) * uPitch + uMag * uPitch * (u - 0.5);
  float xs = x - 0.5;
  float E  = uContrast * (1.0 + uEdgeContrast * 4.0 * xs * xs);
  float xi = (X - uPeriod * phase) / uPeriod;
  float v  = uStatic[0] + uStatic[1] * xs + uStatic[2] * xs * xs + uStatic[3] * xs * xs * xs * xs;
  for (int h = 0; h < 6; h++) {
    float a = TAU * float(h + 1) * xi;
    v += E * (uHarm[2 * h] * cos(a) + uHarm[2 * h + 1] * sin(a));
  }
  return v;
}

vec3 ramp(float L) {
  int n = int(uRampN);
  if (L <= uRampL[0]) {
    // extrapolate below the first stop along the first segment, never below 0
    float t = (L - uRampL[0]) / (uRampL[1] - uRampL[0]);
    return max(mix(uRampC_v3[0], uRampC_v3[1], t), vec3(0.0));
  }
  for (int i = 1; i < 16; i++) {
    if (i >= n) break;
    if (L <= uRampL[i]) {
      float t = (L - uRampL[i - 1]) / (uRampL[i] - uRampL[i - 1]);
      return mix(uRampC_v3[i - 1], uRampC_v3[i], t);
    }
  }
  float t = (L - uRampL[n - 2]) / (uRampL[n - 1] - uRampL[n - 2]);
  return mix(uRampC_v3[n - 2], uRampC_v3[n - 1], t);
}

uint pcg(uint v) {
  uint state = v * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}
float rnd(uvec3 p) {
  return float(pcg(p.x + pcg(p.y + pcg(p.z)))) / 4294967295.0;
}

// static 1D value noise along x (glass irregularity streaks), -1..1
float vnoise1(float x, uint seed) {
  float i = floor(x); float f = x - i;
  float a = rnd(uvec3(uint(int(i) + 100000), seed, 17u));
  float b = rnd(uvec3(uint(int(i) + 100001), seed, 17u));
  f = f * f * (3.0 - 2.0 * f);
  return mix(a, b, f) * 2.0 - 1.0;
}

float vprof(float y) {
  float ys = y - 0.5;
  return (((uVPoly[0] * ys + uVPoly[1]) * ys + uVPoly[2]) * ys + uVPoly[3]) * ys + uVPoly[4];
}

// full colour (sRGB 0..255) of the glass at (x, y); edge light uses channel sigma
float vyc; // (2y-1)^2 of the current row, set in main()
vec4 glass(float x, float vy, float phase) {
  float cx = 2.0 * x - 1.0;
  float s = (x - uOffset) / uPitch;
  // faint static streaks in the glass (two scales, in flute units)
  // a slow looping shimmer: the streak field drifts back and forth once per loop (phase-periodic)
  float sh = 0.35 * sin(TAU * phase) + 0.2 * sin(2.0 * TAU * phase + 1.3);
  float streak = 0.65 * vnoise1(s * 7.0 + sh, 1u) + 0.35 * vnoise1(s * 23.0 - 1.7 * sh, 2u);
  float li = floor(s + 0.5);                       // index of the nearest flute edge
  float lv = rnd(uvec3(uint(int(li) + 1000), 5u, 9u)) - 0.5; // per-line variation
  float d = (s - li) * uPitch - uEdgeShift;
  // soft warm ramp leading into each edge line from its left side (lit pleat)
  float glow = d < 0.0 ? exp(d / uGlowW) : exp(-d / (0.25 * uGlowW));
  float L = (patternL(x, phase) + uStreak * streak) * uExposure * (1.0 + uCenterLift * (1.0 - cx * cx)) * vy * (1.0 - uCorner * cx * cx * vyc) + uBlackLift;
  L += uGlow * glow * vy;
  vec3 c = ramp(L);
  vec3 sg = uEdgeSigma_v3 * (1.0 + 0.25 * lv * uLineVar);
  vec3 e = exp(-0.5 * (d * d) / (sg * sg));
  // thin darker ring just outside the bright core
  vec3 ring = exp(-0.5 * (d * d) / (6.0 * sg * sg)) - e;
  // ...much deeper in green toward the frame edges (pure-red / green fringe pairs there)
  vec3 rk = vec3(uRing) + uRingEdge * cx * cx * vec3(0.15, 1.0, 0.6);
  c *= 1.0 - clamp(rk * clamp(ring, 0.0, 1.0) * 2.2, 0.0, 0.97);
  // toward the frame edges the line cores lose green/blue: saturated gold, then olive once CA strips the red
  vec3 core = max(uEdgeColor_v3 * (1.0 - uCoreFade_v3 * cx * cx) + lv * uLineVar * vec3(0.0, 18.0, 70.0) * (1.0 - cx * cx), 0.0);
  vec3 w = clamp(uEdgeGain * (1.0 + 0.3 * lv * uLineVar) * e, 0.0, 1.0);
  return vec4(mix(c, core, w), w.g);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float y = 1.0 - frag.y / uRes_v2.y;
  float vy = vprof(y);
  float phase = uPhase - uLagPhase * (y - 0.5);
  vyc = (2.0 * y - 1.0) * (2.0 * y - 1.0);
  int N = int(uSS);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= N) break;
    float x = (frag.x - 0.5 + (float(i) + 0.5) / float(N)) / uRes_v2.x;
    float xr = 0.5 + (x - 0.5) * (1.0 + uCaR);
    float xb = 0.5 + (x - 0.5) * (1.0 + uCaB);
    vec4 cg = glass(x, vy, phase);
    // red is displaced by the lateral CA, but the hot line core keeps some of its own red
    float r = mix(glass(xr, vy, phase).r, cg.r, uCoreKeep * cg.a);
    acc.r += clamp(r, 0.0, 255.0);
    acc.g += clamp(cg.g, 0.0, 255.0);
    acc.b += clamp(glass(xb, vy, phase).b, 0.0, 255.0);
  }
  vec3 col = acc / float(N) / 255.0;

  // grain (gaussian-ish, fixed per pixel+frame) and +-1/255 triangular dither
  uvec3 p = uvec3(uint(frag.x), uint(frag.y), uint(uFrame));
  // luma grain plus a little independent chroma noise (R and B noisier than G, like the reference)
  float g = (rnd(p) + rnd(p + uvec3(0u, 0u, 7919u)) + rnd(p + uvec3(0u, 0u, 104729u)) - 1.5) * 2.0;
  vec3 gc = vec3(rnd(p + uvec3(1u, 0u, 3u)), rnd(p + uvec3(2u, 0u, 5u)), rnd(p + uvec3(3u, 0u, 7u))) - 0.5;
  float dth = rnd(p + uvec3(0u, 0u, 15485863u)) - rnd(p + uvec3(0u, 0u, 32452843u));
  col += g * uGrain + gc * vec3(1.2, 0.6, 1.3) * uGrain + dth * uDither;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
