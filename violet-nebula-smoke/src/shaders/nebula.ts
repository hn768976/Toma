/**
 * Violet-nebula-smoke fragment shader (WebGL 2 / GLSL ES 3.00).
 *
 * - Smoke: domain-warped fBm of 4D simplex noise. Time is a point moving round a circle in the
 *   noise's z/w plane, so the smoke evolves continuously and frame N == frame 0 (seamless loop).
 *   Fine detail blends soft fBm with billow noise (puffs separated by dark creases).
 * - Light: a few large coloured light pools (keyframed, periodic spline) light the smoke; a
 *   right-side shadow mass with an organic edge; a faint light shaft from the bottom edge.
 * - Dust: sparse points on a hash grid that catch the light (brightness follows the light).
 * - Camera (Version 2): zoom/pan uniforms; the near detail and the dust sit at different depths
 *   from the smoke body, so they separate with parallax.
 * - Final: linear light -> exposure -> sRGB once, with ±1/255 triangular dither + fixed grain.
 *
 * 4D simplex noise: Ian McEwan / Stefan Gustavson, Ashima Arts "webgl-noise" (MIT licence).
 */
export const MAX_POOLS = 6;

export const NEBULA_FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform vec2 uCompRes;
uniform float uFrame;
uniform float uPhase;          // 0..1 position in the loop

uniform float uPools[${MAX_POOLS * 8}];
uniform float uPoolCount;
uniform vec3 uBase;

// smoke look
uniform float uScale;          // base noise frequency (per frame height)
uniform float uWarp;           // domain-warp strength
uniform float uEvolve;         // radius of the time circle in noise space (= how much it morphs)
uniform vec2 uDrift;           // whole-loop sway of the smoke body (frame-height units)
uniform float uContrast;       // density contrast
uniform float uFloor;          // light that passes through thin smoke (0..1)
uniform float uWisp;           // amount of fine detail
uniform float uRough;          // fBm gain per octave (higher = fluffier, more fine detail)
uniform float uBillow;         // 0 = soft fBm detail, 1 = billowy puffs with dark creases
uniform float uDetailWarp;     // how strongly the fine detail is dragged by the big swirls
uniform vec3 uHotTint;         // extra colour added in dense, bright smoke (linear)
uniform float uHotAmount;
uniform float uHotExp;          // light response of the hot tint (<1: also shows at moderate light)
uniform vec2 uLightGamma;      // envelope contrast: (gamma, pivot luminance) - concentrates hot spots
uniform vec4 uShadow;          // right-side shadow mass: edge x, softness, strength, edge wobble
// light shaft rising from the bottom edge
uniform vec3 uShaftColor;      // linear
uniform vec4 uShaft;           // x (0..1), width sigma (frame width), top (0..1, y down), lean
// dust
uniform float uDustCell;       // grid cell size in composition px
uniform float uDustProb;
uniform float uDustSize;       // gaussian sigma, composition px
uniform float uDustGain;       // brightness relative to the local light
uniform float uDustAmbient;
uniform vec3 uDustColor;
// camera (V2)
uniform float uZoom;
uniform vec2 uPan;
uniform float uParallax;       // dust zoom exponent
// output
uniform float uExposure;
uniform float uHaze;           // milky haze: mix toward neutral luminance (0 = none)
uniform float uDither;
uniform float uGrain;

out vec4 outColor;

vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
float mod289(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
float permute(float x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float taylorInvSqrt(float r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec4 grad4(float j, vec4 ip) {
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p, s;
  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz = p.xyz + (s.xyz * 2.0 - 1.0) * s.www;
  return p;
}
float snoise(vec4 v) {
  const vec4 C = vec4(0.138196601125011, 0.276393202250021, 0.414589803375032, -0.447213595499958);
  vec4 i = floor(v + dot(v, vec4(0.309016994374947451)));
  vec4 x0 = v - i + dot(i, C.xxxx);
  vec4 i0;
  vec3 isX = step(x0.yzw, x0.xxx);
  vec3 isYZ = step(x0.zww, x0.yyz);
  i0.x = isX.x + isX.y + isX.z;
  i0.yzw = 1.0 - isX;
  i0.y += isYZ.x + isYZ.y;
  i0.zw += 1.0 - isYZ.xy;
  i0.z += isYZ.z;
  i0.w += 1.0 - isYZ.z;
  vec4 i3 = clamp(i0, 0.0, 1.0);
  vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);
  vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);
  vec4 x1 = x0 - i1 + C.xxxx;
  vec4 x2 = x0 - i2 + C.yyyy;
  vec4 x3 = x0 - i3 + C.zzzz;
  vec4 x4 = x0 + C.wwww;
  i = mod289(i);
  float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);
  vec4 j1 = permute(permute(permute(permute(
              i.w + vec4(i1.w, i2.w, i3.w, 1.0))
            + i.z + vec4(i1.z, i2.z, i3.z, 1.0))
            + i.y + vec4(i1.y, i2.y, i3.y, 1.0))
            + i.x + vec4(i1.x, i2.x, i3.x, 1.0));
  vec4 ip = vec4(1.0 / 294.0, 1.0 / 49.0, 1.0 / 7.0, 0.0);
  vec4 p0 = grad4(j0, ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4, p4));
  vec3 m0 = max(0.6 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec2 m1 = max(0.6 - vec2(dot(x3, x3), dot(x4, x4)), 0.0);
  m0 = m0 * m0; m1 = m1 * m1;
  return 49.0 * (dot(m0 * m0, vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2))) + dot(m1 * m1, vec2(dot(p3, x3), dot(p4, x4))));
}

// fBm with a loop-time point tw on a circle (z, w)
float fbm(vec2 p, vec2 tw, int oct) {
  float a = 0.5, s = 0.0, n = 0.0;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * snoise(vec4(p, tw));
    n += a;
    p = rot * p * 2.03 + vec2(11.7, 3.1);
    tw *= 1.6;   // finer octaves evolve faster (still periodic: same circle, larger radius)
    a *= uRough;
  }
  return s / n; // ~ -1..1
}

// billow noise: |n| summed -> puffy cells separated by dark creases (0..~1)
float billow(vec2 p, vec2 tw, int oct) {
  float a = 0.5, s = 0.0, n = 0.0;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    float sn = snoise(vec4(p, tw));
    s += a * sqrt(sn * sn + 0.04);   // smooth |n|: puffy cells without hard dark crease lines
    n += a;
    p = rot * p * 2.03 + vec2(4.1, 7.9);
    tw *= 1.6;
    a *= uRough;
  }
  return s / n;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float hash13(vec3 p3) {
  p3 = fract(p3 * .1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 encodeSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// sum of the coloured light pools (no ambient)
vec3 lightAt(vec2 uv, float aspect) {
  vec3 acc = vec3(0.0);
  for (int k = 0; k < ${MAX_POOLS}; k++) {
    if (float(k) >= uPoolCount) break;
    int o = k * 8;
    float dx = (uv.x - uPools[o]) * aspect;
    float dy = uv.y - uPools[o + 1];
    float q = uPools[o + 2] * dx * dx + 2.0 * uPools[o + 3] * dx * dy + uPools[o + 4] * dy * dy;
    acc += vec3(uPools[o + 5], uPools[o + 6], uPools[o + 7]) * exp(-0.5 * q);
  }
  return acc;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;                       // y down, like the analysis tools
  float aspect = uCompRes.x / uCompRes.y;
  float TAU = 6.28318530718;
  vec2 tw = vec2(cos(TAU * uPhase), sin(TAU * uPhase)) * uEvolve;

  // camera: world position of this pixel for the smoke body (far) and fine detail (nearer)
  vec2 c = uv - 0.5;
  vec2 uvFar = c / uZoom + 0.5 + uPan;
  vec2 uvNear = c / pow(uZoom, 1.25) + 0.5 + uPan * 1.25;

  vec2 drift = uDrift * sin(TAU * uPhase); // returns to 0 at the loop point
  vec2 pFar = vec2(uvFar.x * aspect, uvFar.y) * uScale + drift;
  vec2 pNear = vec2(uvNear.x * aspect, uvNear.y) * uScale + drift * 1.3;

  // domain-warped smoke body (soft billows)
  vec2 q = vec2(fbm(pFar, tw, 3), fbm(pFar + vec2(5.2, 1.3), tw + 3.7, 3));
  float d = fbm(pFar + uWarp * q, tw * 0.8 + 1.9, 5);

  // fine detail: a blend of soft fBm and billowy puffs, gently carried by the big swirls
  vec2 pd = pNear * 4.0 + uDetailWarp * q;
  float detSoft = fbm(pd, tw * 1.3 + 4.4, 5);
  float detPuff = billow(pd * 0.8, tw * 1.2 + 6.1, 5) * 2.6 - 1.0;
  float det = mix(detSoft, detPuff, uBillow);

  float dens = smoothstep(-0.85, 0.85, d * uContrast);   // 0 in the gaps, 1 in dense billows
  float smoke = (uFloor + (1.0 - uFloor) * dens * dens * 2.2) * (1.0 + uWisp * det);
  smoke = max(smoke, 0.0);

  vec3 light = lightAt(uvFar, aspect);
  // envelope contrast: brighter pools get brighter, dim fill gets dimmer (around a pivot)
  light *= pow(max(dot(light, vec3(0.2126, 0.7152, 0.0722)), 1e-6) / uLightGamma.y, uLightGamma.x);
  // right-side shadow mass with an organic, slowly moving edge
  float edge = uShadow.x + uShadow.w * fbm(vec2(uvFar.y * 2.2, 3.7), tw * 0.7 + 9.3, 3);
  float shade = max(1.0 - uShadow.z * smoothstep(edge - uShadow.y, edge + uShadow.y, uvFar.x), 0.0);
  light *= shade;
  float lightLum = dot(light, vec3(0.2126, 0.7152, 0.0722));

  // ambient indigo fill sits under the smoke; the light pools are scattered by the smoke
  vec3 L = uBase + light * smoke;

  // soft light shaft from the bottom edge, scattered by the smoke
  {
    float sx = uvFar.x - (uShaft.x + uShaft.w * (1.0 - uvFar.y));
    float across = exp(-0.5 * sx * sx / (uShaft.y * uShaft.y));
    float along = smoothstep(uShaft.z, 1.0, uvFar.y);
    L += uShaftColor * across * along * along * (0.45 + 0.55 * smoke) * shade;
  }

  // dense, brightly lit smoke turns a paler pink (forward scattering)
  // dense smoke in strong light turns pinker; faded out in weak light so dim smoke stays violet
  float lx = lightLum / uLightGamma.y;
  L += uHotTint * uHotAmount * uLightGamma.y * pow(lx, uHotExp) * smoothstep(1.0, 4.0, lx) * max(smoke - 0.7, 0.0);

  // dust motes catching the light (nearest layer: strongest parallax)
  vec2 cpx = ((uv - 0.5) / pow(uZoom, uParallax) + 0.5 + uPan * 1.8) * uCompRes;
  vec3 dust = vec3(0.0);
  vec2 cell = floor(cpx / uDustCell);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = cell + vec2(i, j);
      float h = hash12(id);
      if (h > uDustProb) continue;
      vec2 o = hash22(id);
      // tiny orbit, whole cycles per loop
      float ph = TAU * (uPhase + hash12(id + 7.3));
      vec2 pos = (id + 0.15 + 0.7 * o) * uDustCell + vec2(cos(ph), sin(ph)) * uDustCell * 0.08;
      vec2 dd = cpx - pos;
      float size = uDustSize * (0.6 + 0.9 * hash12(id + 3.1));
      float twk = 0.65 + 0.35 * sin(TAU * (floor(1.0 + 3.0 * hash12(id + 5.5)) * uPhase + o.x));
      // heavy-tailed brightness: mostly faint motes, a few bright near-white ones
      float hb = hash12(id + 9.9);
      float b = exp(-0.5 * dot(dd, dd) / (size * size)) * twk * (0.12 + 2.4 * hb * hb * hb * hb);
      dust += b * uDustColor;
    }
  }
  L += dust * (uDustAmbient + uDustGain * lightLum);

  L = mix(L, vec3(dot(L, vec3(0.2126, 0.7152, 0.0722))), uHaze);
  L *= uExposure;
  vec3 s = encodeSRGB(L);
  vec2 cp = floor(gl_FragCoord.xy * (uCompRes.x / uRes.x));
  float n1 = hash13(vec3(cp, mod(uFrame, 997.0) + 1.0));
  float n2 = hash13(vec3(cp + 17.0, mod(uFrame, 997.0) + 7.0));
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.0, 2.0 / 255.0, lum) * (1.0 - smoothstep(253.0 / 255.0, 1.0, lum));
  s += keep * ((n1 + n2 - 1.0) * uDither + (n1 - 0.5) * 3.4641 * uGrain) / 255.0;
  // chroma dither: ±1 chroma code (BT.709, 8-bit) per 4x4 output-pixel block, so it survives
  // 4:2:0 chroma subsampling; without it dark saturated gradients band in the Cb/Cr planes.
  vec2 blk = floor(gl_FragCoord.xy * 0.25);
  float fr = mod(uFrame, 997.0);
  float cb = hash13(vec3(blk, fr + 31.0)) + hash13(vec3(blk + 7.0, fr + 53.0)) - 1.0;
  float cr = hash13(vec3(blk + 13.0, fr + 71.0)) + hash13(vec3(blk + 3.0, fr + 97.0)) - 1.0;
  cb *= uDither / 224.0;
  cr *= uDither / 224.0;
  s += keep * vec3(1.5748 * cr, -0.1873 * cb - 0.4681 * cr, 1.8556 * cb);
  outColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}
`;
