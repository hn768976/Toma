import { GLSL_COMMON } from "./gl/glsl";

export const MAX_COMPONENTS = 12; // 2 inks x 6 components

// Single full-frame pass in fp32; one final ±1 LSB dither before 8-bit output.
export const FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;

uniform vec2 uCompRes;
uniform vec2 uBufRes;
uniform int uGrainFrame;  // frame index for the grain hash (wraps with the loop)
uniform float uFold;      // folded time in seconds (palindrome)

// ink components: a = (cx, cy, amp, ink), b = inverse covariance (ia, ib, ic, _)
uniform vec4 uCompA[${"${MAX}"}];
uniform vec4 uCompB[${"${MAX}"}];
uniform int uCount;

uniform vec3 uGround;   // sRGB 0..1
uniform vec3 uInkA;     // sRGB 0..1
uniform vec3 uInkB;

uniform float uToe, uInk, uPlateau, uEnvPower, uHalo, uHaloShrink, uClumpSize;
uniform float uWarp, uWarpFreq, uWarpSpeed;
uniform float uScatter, uGrain, uGrainGround, uGrainRamp, uClump, uGrainBias, uGrainSize, uDither, uMaxCover;

${GLSL_COMMON}

void main(){
  vec2 comp = gl_FragCoord.xy * (uCompRes / uBufRes);
  comp.y = uCompRes.y - comp.y;
  vec2 p = comp / uCompRes.x;

  // grain cell (fixed size in composition px, so 1080p and 4K look the same)
  ivec2 cell = ivec2(floor(comp / uGrainSize));
  float r1 = h1(ivec3(cell, uGrainFrame*3 + 0));
  float r2 = h1(ivec3(cell, uGrainFrame*3 + 1));
  float r3 = h1(ivec3(cell, uGrainFrame*3 + 2));

  // organic outlines: slow domain warp driven by folded time
  float T = uFold * uWarpSpeed;
  vec2 q = p * uWarpFreq;
  vec2 wv = vec2(fbm(q + vec2(T, 0.0), 5, 3), fbm(q + vec2(3.7, -T), 9, 3));
  // stochastic scatter: each grain cell samples the inks from a slightly
  // different place, which breaks the soft edges into speckle (grainy gradient)
  float ang = r1 * 6.2831853;
  vec2 jit = vec2(cos(ang), sin(ang)) * sqrt(r2) * uScatter;
  vec2 w = p + uWarp * wv + jit;

  float v[2]; v[0] = 0.0; v[1] = 0.0;
  float halo = 0.0;
  for (int i=0; i<${"${MAX}"}; i++){
    if (i >= uCount) break;
    vec4 a = uCompA[i]; vec4 b = uCompB[i];
    vec2 d = w - a.xy;
    float qq = b.x*d.x*d.x + 2.0*b.y*d.x*d.y + b.z*d.y*d.y;
    float g = a.z * exp(-0.5*pow(qq, uEnvPower));
    if (a.w < 0.5) v[0] += g; else v[1] += g;
    // wide, soft halo of every blob (pink mist bleeding into the white)
    halo += a.z * exp(-0.5*pow(qq*uHaloShrink, 0.75));
  }
  // density -> coverage with a soft plateau
  float ca = uPlateau > 0.0 ? (1.0 - exp(-uPlateau * v[0] * uInk)) / (1.0 - exp(-uPlateau)) : v[0]*uInk;
  float cb = uPlateau > 0.0 ? (1.0 - exp(-uPlateau * v[1] * uInk)) / (1.0 - exp(-uPlateau)) : v[1]*uInk;
  // toe: the faintest coverage fades smoothly to bare paper, so clean white
  // stays white (smoothstep keeps the slope continuous: no visible tint edge)
  ca = clamp(ca, 0.0, 1.0); cb = clamp(cb, 0.0, 1.0);
  ca *= smoothstep(0.0, 3.0*uToe, ca); cb *= smoothstep(0.0, 3.0*uToe, cb);
  // overlapping inks stack only up to uMaxCover (keeps cores milky / pastel)
  float tot = ca + cb;
  if (tot > uMaxCover) { float k = uMaxCover / tot; ca *= k; cb *= k; }
  // linear mixing in display space (how the reference's colours combine)
  vec3 col = uGround + ca*(uInkA - uGround) + cb*(uInkB - uGround);
  // halo: the bare ground near colour picks up a faint tint of the first ink
  float hal = clamp(halo, 0.0, 1.0) * uHalo * (1.0 - clamp(ca + cb, 0.0, 1.0));
  col += hal * (uInkA - uGround);

  // grain: dense, clumpy, neutral (greyscale) film/paper grain, slightly
  // dark-biased, present everywhere (stronger in the ink). Applied as a
  // multiplicative luminance change so no channel clips on its own (additive
  // grain on a near-white ground would tint the speckle).
  float cover = clamp(ca + cb, 0.0, 1.0);
  float gAmt = mix(uGrainGround, uGrain, smoothstep(0.0, uGrainRamp, cover));
  float clump = gnoise(comp / uClumpSize + vec2(float(uGrainFrame) * 17.31, float(uGrainFrame) * 5.77), 61) * 1.6;
  float fine = (r3 - 0.5) * 2.0;
  float n = mix(fine, clump, uClump) - uGrainBias * smoothstep(0.0, 0.4, cover);
  col *= 1.0 + gAmt * n;
  col = clamp(col, 0.0, 1.0);
  col += tdither(gl_FragCoord.xy, uGrainFrame) * uDither / 255.0;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`.split("${MAX}").join(String(MAX_COMPONENTS));
