import { GLSL_HASH } from "../gl/webgl";

/**
 * Full-frame light field seen through vertical reeded glass.
 *
 * Light field: band colour = palette(distance from crest), where the band
 * coordinate is U = k*y + phase(flute, t). The phase is a travelling wave
 * across the flutes (the arch) plus a steady downward drift, so every term
 * is periodic in the loop.
 *
 * Glass: each flute shows the field at its own position (plus a little
 * refraction spread), brightens toward its edges (sheen) and has a thin
 * light seam at its boundary. All in fp32 with a TPDF dither at the end.
 */
export const REEDED_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uTargetSize;
uniform float uFrame;
uniform float uTau;          // loop phase in [0,1)

uniform float uFlutes;
uniform float uK;
uniform float uP0;
uniform float uCycles;       // band cycles per loop (negative = down)
uniform float uTravel;       // flutes travelled per loop
uniform float uArchStart;
uniform vec3 uArchCos;
uniform vec3 uArchSin;
uniform vec4 uSway;
uniform vec4 uEdge;
uniform float uCrest;
uniform float uCrestWiden;
uniform float uLensSpread;
uniform float uCorr[169];     // 13 flutes x [offset, cos1, sin1, ..., cos6, sin6]
uniform float uCorrAmount;
uniform float uShift[120];    // 10 (q) x 12 (d) palette shift toward the crest
uniform float uShiftQ[10];
uniform float uShiftD[12];
uniform float uShiftAmount;

uniform vec3 uStops[33];

uniform float uExposure;
uniform float uBlackLift;
uniform vec3 uSeamAdd;
uniform float uSeamSigma;
uniform float uSeamOffset;
uniform vec3 uSeamHaloAdd;
uniform float uSeamHaloSigma;
uniform float uCrestNarrow; // narrows the bright crest: ramp position scaled up near the crest
uniform vec3 uSeamFade;      // seam fade over bright bands: luma from, luma to (0-255), amount
uniform float uSeamEdgeFade;  // seam fade toward the outer flutes
uniform vec3 uSeamShadow;    // depth multiplier, offset, sigma
uniform vec2 uStreaks;        // amount, per-flute density
uniform float uGrain;
uniform float uDither;
uniform int uSupersamples;

out vec4 outColor;

${GLSL_HASH}

const float TAU = 6.28318530718;
// The fit used reference pixel rows i at y = i/432; pixel centres are at
// (i+0.5)/432, so shift by half a reference pixel to line up exactly.
const float REF_HALF_PX = 0.5 / 432.0;

vec3 palette(float d) {          // d in [0, 0.5], 0 = crest
  float x = clamp(d / 0.5, 0.0, 1.0) * 32.0;
  int i0 = int(floor(x));
  int i1 = min(i0 + 1, 32);
  float f = x - float(i0);
  return mix(uStops[i0], uStops[i1], f);
}

// Measured per-flute correction (periodic in the loop).
float correction(int flute, float tau) {
  int b = clamp(flute, 0, 12) * 13;
  float c = uCorr[b];
  for (int n = 1; n <= 6; n++) {
    float a = TAU * float(n) * tau;
    c += uCorr[b + 2 * n - 1] * cos(a) + uCorr[b + 2 * n] * sin(a);
  }
  return c * uCorrAmount;
}

// Bilinear lookup in the measured edge-shift table.
float edgeShift(float q, float d) {
  int qi = 0;
  for (int i = 0; i < 8; i++) { if (q >= uShiftQ[i + 1]) qi = i + 1; }
  qi = min(qi, 8);
  int di = 0;
  for (int i = 0; i < 10; i++) { if (d >= uShiftD[i + 1]) di = i + 1; }
  di = min(di, 10);
  float fq = clamp((q - uShiftQ[qi]) / (uShiftQ[qi + 1] - uShiftQ[qi]), 0.0, 1.0);
  float fd = clamp((d - uShiftD[di]) / (uShiftD[di + 1] - uShiftD[di]), 0.0, 1.0);
  float a = mix(uShift[qi * 12 + di], uShift[qi * 12 + di + 1], fd);
  float b = mix(uShift[(qi + 1) * 12 + di], uShift[(qi + 1) * 12 + di + 1], fd);
  return mix(a, b, fq) * uShiftAmount;
}

float phaseAt(float s, float tau) {
  float d = s - (uArchStart - uTravel * tau);
  float th = TAU * d / uFlutes;
  float tt = TAU * tau;
  float xs = (s - 0.5 * (uFlutes - 1.0)) / (0.5 * (uFlutes - 1.0));
  float xs2 = xs * xs;
  float p = uP0 + uCycles * tau;
  p += uArchCos.x * cos(th) + uArchSin.x * sin(th);
  p += uArchCos.y * cos(2.0 * th) + uArchSin.y * sin(2.0 * th);
  p += uArchCos.z * cos(3.0 * th) + uArchSin.z * sin(3.0 * th);
  p += uSway.x * cos(tt) + uSway.y * sin(tt) + uSway.z * cos(2.0 * tt) + uSway.w * sin(2.0 * tt);
  p += uEdge.x * xs2 + uEdge.y * xs2 * xs2 + xs2 * (uEdge.z * cos(tt) + uEdge.w * sin(tt));
  return p;
}

vec3 shade(float xN, float yN) {
  float fx = xN * uFlutes;
  float s = floor(fx);
  float u = fx - s;
  // Refraction: each flute samples a narrow slice of the field around its centre.
  float sEff = s + (u - 0.5) * uLensSpread;
  float U = uK * (yN - REF_HALF_PX) + phaseAt(sEff, uTau) + correction(int(s), uTau);
  float d = abs(fract(U - uCrest + 0.5) - 0.5);
  d = max(0.0, d - uCrestWiden) * (0.5 / (0.5 - uCrestWiden));
  d *= 1.0 + uCrestNarrow * (1.0 - smoothstep(0.12, 0.3, d));
  // Glass: toward the flute edges the light moves up the ramp toward the crest.
  float q = clamp(abs(u - 0.5) * 2.0, 0.0, 1.0);
  d = max(0.0, d - edgeShift(q, d));
  vec3 c = palette(d) * 255.0;
  c = c * uExposure + uBlackLift;

  // Seam line at the flute boundary.
  // The line sits slightly left of the boundary, so it is lopsided like a bevel.
  float edgeDist = u < 0.5 ? u + uSeamOffset : 1.0 - u - uSeamOffset;
  float seam = exp(-0.5 * (edgeDist / uSeamSigma) * (edgeDist / uSeamSigma));
  // Over the bright crest the seam all but disappears (measured: +33 in the body of the band,
  // +13 at luma ~195, +5 at ~225), and it is a little fainter toward the frame edges.
  float baseL = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float boundary = u < 0.5 ? s : s + 1.0;
  float xb = (boundary - 0.5 * uFlutes) / (0.5 * uFlutes - 1.0);
  float seamGain = (1.0 - uSeamFade.z * smoothstep(uSeamFade.x, uSeamFade.y, baseL)) * (1.0 - uSeamEdgeFade * xb * xb);
  c += uSeamAdd * seam * seamGain;
  float hz = edgeDist / uSeamHaloSigma;
  c += uSeamHaloAdd * exp(-0.5 * hz * hz) * seamGain;

  // Faint dark line just after the seam (on the flute's left side), mostly in the brights.
  float sd = (u - uSeamShadow.y) / uSeamShadow.z;
  float bright = smoothstep(60.0, 200.0, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  c *= 1.0 - (1.0 - uSeamShadow.x) * exp(-0.5 * sd * sd) * bright;

  // Drawn-glass streaks: smooth 1D value noise across the flute, fixed in time.
  float sx = (s * 97.0 + u) * uStreaks.y;
  float i0 = floor(sx);
  float fr = sx - i0;
  float h0 = hash13(uvec3(uint(i0) + 17u, 3u, 5u));
  float h1 = hash13(uvec3(uint(i0) + 18u, 3u, 5u));
  float st = mix(h0, h1, fr * fr * (3.0 - 2.0 * fr)) * 2.0 - 1.0;
  c *= 1.0 + uStreaks.x * st;
  return c;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float yN = (uTargetSize.y - px.y) / uTargetSize.y;   // 0 at top
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= uSupersamples) break;
    float ox = (float(i) + 0.5) / float(uSupersamples) - 0.5;
    float xN = (px.x + ox) / uTargetSize.x;
    acc += shade(xN, yN);
  }
  vec3 c = acc / float(uSupersamples);

  uvec3 seed = uvec3(uint(px.x), uint(px.y), uint(uFrame));
  if (uGrain > 0.0) {
    c += uGrain * tpdf(seed + uvec3(0u, 0u, 7777u)) * smoothstep(0.0, 1.0, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  }
  // TPDF dither of +-1 LSB. Channels sitting at 0 or 255 are left exact.
  float n = tpdf(seed) * uDither;
  vec3 keep = step(vec3(0.5), c) * step(c, vec3(254.5));
  c += n * keep;
  outColor = vec4(clamp(c / 255.0, 0.0, 1.0), 1.0);
}
`;
