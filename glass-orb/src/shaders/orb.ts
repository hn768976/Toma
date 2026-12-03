import { GLSL_HASH } from "../gl/webgl";

export const MAX_LIGHTS = 8;
export const FILM_SAMPLES = 16;
export const MAX_SPECKS = 8;

/**
 * Scene pass (HDR, half-float target).
 *
 * A perspective pinhole camera ray-traces one analytic sphere: a thin
 * soap-film/glass shell. Front surface: Schlick Fresnel x thin-film
 * interference x reflected environment. Back surface (seen through the
 * front): reflection of the environment off the inner wall (the soft
 * interior wisps). Normals are perturbed by looping 3D gradient noise
 * (the ripples and inward-curling flares). The backdrop is a world-fixed
 * gradient seen through and around the bubble.
 *
 * Output is linear light *before* tone mapping; the backdrop is stored
 * pre-inverted through the tone curve so it comes out exactly as measured.
 */
export const SCENE_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uTargetSize;
uniform float uTau;

uniform vec3 uCamPos;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamFwd;
uniform float uTanHalfFov;
uniform float uAspect;
uniform vec3 uOrbC;
uniform vec3 uOrbScreen;     // projected centre (px) and radius (px), for rim supersampling

uniform vec4 uLightDir[${MAX_LIGHTS}];   // xyz direction, w angular size
uniform vec4 uLightCol[${MAX_LIGHTS}];   // rgb linear * intensity, w: 1 = ring light (w of dir = elevation)
uniform int uLightCount;
uniform vec2 uLightMask[${MAX_LIGHTS}];  // x: front surface, y: back wall
uniform sampler2D uRings;    // 360 x 4: rim map, inner map (by azimuth); rim, inner radial profiles
uniform float uProfileRho0;  // profile rows cover rho in [uProfileRho0, 1]

uniform vec3 uBg[40];        // 8x5 backdrop grid, pre-tonemap linear
uniform float uBgTanHalf;    // V1 camera framing used to map world directions onto the grid
uniform float uBgAspect;

uniform float uF0;
uniform float uBackWall;
uniform float uAbsorb;
uniform float uRipple;
uniform float uRippleScale;
uniform float uRippleDrift;
uniform float uFilm;
uniform vec2 uFilmThick;
uniform float uFilmIor;
uniform vec3 uFilmW[${FILM_SAMPLES}];
uniform float uFilmLambda[${FILM_SAMPLES}];
uniform float uExposure;
uniform float uHalo;
uniform vec3 uVeil;         // faint violet glow inside the orb (linear), seen through the front surface
uniform vec3 uVeilShape;    // x: extra glow toward the rim, y: extra glow toward the top, z: unused
uniform vec4 uSpecks[${MAX_SPECKS}];  // dust: x, y (fractions, y down), radius (fraction of height), brightness
uniform vec3 uSpeckCol;

out vec4 outColor;

${GLSL_HASH}

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

// ---- 3D gradient noise (deterministic hash, no textures) -------------------
vec3 grad3(vec3 i) {
  uvec3 u = uvec3(ivec3(i) + ivec3(4096));
  float a = hash13(u) * TAU;
  float z = hash13(u + uvec3(71u, 13u, 37u)) * 2.0 - 1.0;
  float r = sqrt(max(0.0, 1.0 - z * z));
  return vec3(r * cos(a), r * sin(a), z);
}
float gnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  vec3 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = dot(grad3(i + vec3(0, 0, 0)), f - vec3(0, 0, 0));
  float n100 = dot(grad3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0));
  float n010 = dot(grad3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0));
  float n110 = dot(grad3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0));
  float n001 = dot(grad3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1));
  float n101 = dot(grad3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1));
  float n011 = dot(grad3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1));
  float n111 = dot(grad3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1));
  return mix(mix(mix(n000, n100, w.x), mix(n010, n110, w.x), w.y),
             mix(mix(n001, n101, w.x), mix(n011, n111, w.x), w.y), w.z);
}
// Loop-safe offset: travel round a circle in noise space once per loop.
vec3 loopOffset(float phase) {
  float a = TAU * (uTau + phase);
  return vec3(cos(a), sin(a), cos(a + 1.3) * 0.5) * uRippleDrift;
}

// ---- Environment -----------------------------------------------------------
vec3 bgColor(vec3 d) {
  float z = max(-d.z, 0.05);
  float sx = d.x / z / (uBgAspect * uBgTanHalf);
  float sy = d.y / z / uBgTanHalf;
  float gx = clamp((sx * 0.5 + 0.5) * 8.0 - 0.5, 0.0, 7.0);
  float gy = clamp((0.5 - sy * 0.5) * 5.0 - 0.5, 0.0, 4.0);
  int x0 = int(floor(gx)); int y0 = int(floor(gy));
  int x1 = min(x0 + 1, 7); int y1 = min(y0 + 1, 4);
  float fx = gx - float(x0); float fy = gy - float(y0);
  // smooth (cubic) weights so the grid never shows
  fx = fx * fx * (3.0 - 2.0 * fx); fy = fy * fy * (3.0 - 2.0 * fy);
  vec3 a = mix(uBg[y0 * 8 + x0], uBg[y0 * 8 + x1], fx);
  vec3 b = mix(uBg[y1 * 8 + x0], uBg[y1 * 8 + x1], fx);
  return mix(a, b, fy);
}

// surface: 0 = front, 1 = back wall
vec3 envLights(vec3 d, int surface) {
  vec3 c = vec3(0.0);
  float a = acos(clamp(-d.z, -1.0, 1.0));     // elevation from the axis behind the orb
  float phi = atan(d.y, d.x);
  if (surface == 0) {
    // Where a light in direction d shows up on the front surface: rho = cos(a/2).
    float u = fract(phi / TAU + 1.0);
    float rho = cos(0.5 * a);
    float pu = (rho - uProfileRho0) / (1.0 - uProfileRho0);
    if (pu > 0.0) {
      float hp = 0.5 / 360.0;
      pu = clamp(pu, hp, 1.0 - hp);
      c += texture(uRings, vec2(u, 0.125)).rgb * texture(uRings, vec2(pu, 0.625)).r;
      c += texture(uRings, vec2(u, 0.375)).rgb * texture(uRings, vec2(pu, 0.875)).r;
    }
  }
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    float m = surface == 0 ? uLightMask[i].x : uLightMask[i].y;
    if (m <= 0.0) continue;
    vec4 L = uLightDir[i];
    vec4 C = uLightCol[i];
    if (C.w > 1.5) {
      // Arc light: band at elevation L.x around azimuth L.y, L.z long, L.w thick.
      float dphi = mod(phi - L.y + PI, TAU) - PI;
      float xe = (a - L.x) / L.w;
      float xa = dphi / L.z;
      c += m * C.rgb * exp(-0.5 * (xe * xe + xa * xa));
    } else {
      float k = 1.0 - dot(d, L.xyz);          // ~ theta^2 / 2
      float s2 = L.w * L.w;
      c += m * C.rgb * (exp(-2.0 * k / s2) + uHalo * exp(-2.0 * k / (9.0 * s2)));
    }
  }
  return c;
}

// ---- Thin film ---------------------------------------------------------------
vec3 filmColor(float cosI, float thicknessNm) {
  float sinT2 = (1.0 - cosI * cosI) / (uFilmIor * uFilmIor);
  float cosT = sqrt(max(0.0, 1.0 - sinT2));
  float opd = 2.0 * uFilmIor * thicknessNm * cosT;   // optical path difference
  vec3 c = vec3(0.0);
  for (int k = 0; k < ${FILM_SAMPLES}; k++) {
    // + half-wave phase flip at the first interface
    float s = sin(PI * opd / uFilmLambda[k] + 0.5 * PI);
    c += uFilmW[k] * (s * s);
  }
  return max(c * 2.0, 0.0);   // flat spectrum (mean 0.5) -> white
}

float schlick(float cosI) {
  float m = clamp(1.0 - cosI, 0.0, 1.0);
  float m2 = m * m;
  return uF0 + (1.0 - uF0) * m2 * m2 * m;
}

vec3 perturb(vec3 n, vec3 local, float phase, float amount) {
  vec3 q = local * uRippleScale + loopOffset(phase);
  vec3 g = vec3(gnoise(q), gnoise(q + vec3(17.3, 5.1, 9.7)), gnoise(q + vec3(-8.2, 31.7, 2.9)));
  g -= n * dot(g, n);                  // tangential only: the silhouette stays round
  return normalize(n + amount * uRipple * 2.0 * g);
}

float thickness(vec3 local) {
  vec3 q = local * 1.1 + loopOffset(0.37) * 0.8 + vec3(3.1, -2.4, 7.7);
  float t = 0.5 + 0.9 * gnoise(q) + 0.35 * gnoise(q * 2.3 + 11.0);
  t = clamp(t - 0.18 * local.y, 0.0, 1.0);   // gravity: thinner at the top
  return mix(uFilmThick.x, uFilmThick.y, t);
}

vec3 shadeRay(vec3 ro, vec3 rd) {
  vec3 bg = bgColor(rd);
  vec3 oc = ro - uOrbC;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - 1.0;
  float h = b * b - c;
  if (h < 0.0) return bg;
  float sh = sqrt(h);
  float t0 = -b - sh;
  float t1 = -b + sh;

  // Front surface.
  vec3 l0 = ro + t0 * rd - uOrbC;
  // The ripple fades out at grazing angles: there a tilted normal would flip the
  // reflection from pixel to pixel and break the thin rim line into dots.
  float graze0 = smoothstep(0.0, 0.3, dot(-rd, normalize(l0)));
  vec3 n0 = perturb(normalize(l0), l0, 0.0, graze0);
  float cos0 = clamp(dot(-rd, n0), 0.0, 1.0);
  float F0r = schlick(cos0);
  vec3 r0 = reflect(rd, n0);
  vec3 film0 = mix(vec3(1.0), filmColor(cos0, thickness(l0)), uFilm);
  // The front surface also mirrors the dim backdrop around it.
  vec3 front = (envLights(r0, 0) + bgColor(r0)) * F0r * film0;

  // Back (inner) wall, seen through the front.
  vec3 l1 = ro + t1 * rd - uOrbC;
  float graze1 = smoothstep(0.0, 0.3, dot(-rd, -normalize(l1)));
  vec3 n1 = perturb(-normalize(l1), l1, 0.5, graze1);
  float cos1 = clamp(dot(-rd, n1), 0.0, 1.0);
  float F1r = schlick(cos1);
  vec3 r1 = reflect(rd, n1);
  vec3 film1 = mix(vec3(1.0), filmColor(cos1, thickness(l1)), uFilm);
  vec3 back = envLights(r1, 1) * F1r * film1 * (1.0 - F0r) * uBackWall;

  float T = (1.0 - F0r) * (1.0 - F1r) * (1.0 - uAbsorb);
  // The veil is lighter in a band just inside the rim and toward the top (the glass body).
  float nearRim = smoothstep(0.85, 0.4, cos0);
  float top = clamp(0.5 + 0.5 * normalize(l0).y, 0.0, 1.0);
  vec3 veil = uVeil * (1.0 - F0r) * (1.0 + uVeilShape.x * nearRim) * (1.0 + uVeilShape.y * (top - 0.5));
  return bg * T + (front + back + veil) * uExposure;
}

vec3 rayDir(vec2 px) {
  vec2 ndc = px / uTargetSize * 2.0 - 1.0;
  return normalize(uCamFwd + ndc.x * uAspect * uTanHalfFov * uCamRight + ndc.y * uTanHalfFov * uCamUp);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  // Supersample only near the rim, where the thin highlights would alias.
  float dr = abs(length(px - uOrbScreen.xy) - uOrbScreen.z);
  vec3 col;
  if (dr < 2.5) {
    // Right at the silhouette: 16 samples on a rotated 4x4 grid.
    col = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      vec2 o = (vec2(float(i & 3), float(i >> 2)) - 1.5) * 0.25;
      o = vec2(o.x * 0.968 - o.y * 0.25, o.x * 0.25 + o.y * 0.968);
      col += shadeRay(uCamPos, rayDir(px + o));
    }
    col *= 0.0625;
  } else if (dr < 3.0 + uTargetSize.y * 0.004) {
    // Near the rim, where the thin highlights would alias: 4 samples.
    col = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(float(i & 1) - 0.5, float(i >> 1) - 0.5) * 0.5;
      o = vec2(o.x * 0.968 - o.y * 0.25, o.x * 0.25 + o.y * 0.968);   // rotated grid
      col += shadeRay(uCamPos, rayDir(px + o));
    }
    col *= 0.25;
  } else {
    col = shadeRay(uCamPos, rayDir(px));
  }
  // Faint dust specks in front of everything.
  for (int i = 0; i < ${MAX_SPECKS}; i++) {
    vec4 sp = uSpecks[i];
    if (sp.w <= 0.0) continue;
    vec2 c = vec2(sp.x * uTargetSize.x, (1.0 - sp.y) * uTargetSize.y);
    float r = max(sp.z * uTargetSize.y, 0.6);
    vec2 d = (px - c) / r;
    col += uSpeckCol * sp.w * exp(-0.5 * dot(d, d));
  }
  outColor = vec4(col, 1.0);
}
`;

/** Dual-filter (Kawase) downsample: 5 taps around the destination texel. */
export const DOWN_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTargetSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uTargetSize;
  vec2 ht = 0.5 / uTargetSize;
  vec3 c = texture(uSrc, uv).rgb * 4.0;
  c += texture(uSrc, uv - ht).rgb;
  c += texture(uSrc, uv + ht).rgb;
  c += texture(uSrc, uv + vec2(ht.x, -ht.y)).rgb;
  c += texture(uSrc, uv - vec2(ht.x, -ht.y)).rgb;
  outColor = vec4(c / 8.0, 1.0);
}
`;

/** Dual-filter upsample (tent) of the coarser level, plus this level x weight. */
export const UP_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uCoarse;
uniform sampler2D uFine;
uniform vec2 uTargetSize;
uniform float uFineWeight;
uniform float uCoarseWeight;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uTargetSize;
  vec2 t = 1.0 / uTargetSize;
  vec3 c = vec3(0.0);
  c += texture(uCoarse, uv + vec2(-t.x * 2.0, 0.0)).rgb;
  c += texture(uCoarse, uv + vec2(-t.x, t.y)).rgb * 2.0;
  c += texture(uCoarse, uv + vec2(0.0, t.y * 2.0)).rgb;
  c += texture(uCoarse, uv + vec2(t.x, t.y)).rgb * 2.0;
  c += texture(uCoarse, uv + vec2(t.x * 2.0, 0.0)).rgb;
  c += texture(uCoarse, uv + vec2(t.x, -t.y)).rgb * 2.0;
  c += texture(uCoarse, uv + vec2(0.0, -t.y * 2.0)).rgb;
  c += texture(uCoarse, uv + vec2(-t.x, -t.y)).rgb * 2.0;
  outColor = vec4(c / 12.0 * uCoarseWeight + texture(uFine, uv).rgb * uFineWeight, 1.0);
}
`;

/** Composite: energy-conserving bloom mix, ACES filmic, sRGB, vignette, dither. */
export const COMPOSITE_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uTargetSize;
uniform float uBloomMix;
uniform float uBloomNorm;
uniform float uVignette;
uniform float uGrain;
uniform float uDither;
uniform float uFrame;
out vec4 outColor;

${GLSL_HASH}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uTargetSize;
  vec3 scene = texture(uScene, uv).rgb;
  vec3 bloom = texture(uBloom, uv).rgb * uBloomNorm;
  vec3 c = mix(scene, bloom, uBloomMix);
  c = toSrgb(aces(c)) * 255.0;
  vec2 q = uv * 2.0 - 1.0;
  q.x *= uTargetSize.x / uTargetSize.y;
  c *= mix(1.0, uVignette, smoothstep(0.6, 2.0, dot(q, q)));
  uvec3 seed = uvec3(uint(gl_FragCoord.x), uint(gl_FragCoord.y), uint(uFrame));
  if (uGrain > 0.0) c += uGrain * tpdf(seed + uvec3(0u, 0u, 7777u));
  c += tpdf(seed) * uDither * step(vec3(0.5), c) * step(c, vec3(254.5));
  outColor = vec4(clamp(c / 255.0, 0.0, 1.0), 1.0);
}
`;
