import { TERRAIN } from '../config';
import { mulberry32 } from '../random';

// The terrain height function is generated once as GLSL with fixed, seeded phases.
// It is periodic in z (period TERRAIN.period) and in loop phase (whole cycles), so
// both the V1 loop and the V2 fly-over close seamlessly.
const rand = mulberry32(911);
const TAU = Math.PI * 2;

const waveLines = TERRAIN.waves
  .map((w) => {
    const phase = (rand() * TAU).toFixed(5);
    return `  h += ${w.amp.toFixed(5)} * sin(${w.kx.toFixed(5)} * q.x + ${(
      (TAU * w.mz) /
      TERRAIN.period
    ).toFixed(6)} * q.y + ${w.cycles.toFixed(1)} * th + ${phase});`;
  })
  .join('\n');

const warpPhaseA = (rand() * TAU).toFixed(4);
const warpPhaseB = (rand() * TAU).toFixed(4);

export const COMMON = /* glsl */ `
#define TAU 6.28318530718
uniform float uPhase;      // loop phase, 0..TAU over the composition
uniform float uScroll;     // V2 fly-over: world z offset of the lattice
uniform float uZFar;
uniform float uDepth;      // lattice depth (multiple of the terrain period)
uniform float uFocus;
uniform float uAperture;
uniform float uFogStart;
uniform float uFogDensity;
uniform float uPxScale;    // target pixels per 4K pixel (devicePixelRatio)
uniform vec2 uRes;         // render target size in pixels

float terrain(vec2 p, float th) {
  vec2 q = p;
  q.x += ${TERRAIN.warp.toFixed(4)} * sin(${((TAU * 2) / TERRAIN.period).toFixed(6)} * p.y + 0.31 * p.x + th + ${warpPhaseA});
  q.y += ${(TERRAIN.warp * 0.8).toFixed(4)} * sin(0.23 * p.x + ${((TAU * 1) / TERRAIN.period).toFixed(6)} * p.y - th + ${warpPhaseB});
  float h = 0.0;
${waveLines}
  h += ${TERRAIN.slopeX.toFixed(4)} * p.x;
  return h;
}

float wrapZ(float z) {
  return uZFar + mod(z - uZFar, uDepth);
}

float cocPx(float d, float cmax) {
  return min(uAperture * abs(1.0 / d - 1.0 / uFocus), cmax);
}

float fogAmount(float d, float zw) {
  float f = exp(-max(d - uFogStart, 0.0) * uFogDensity);
  f *= smoothstep(uZFar, uZFar + 5.0, zw);   // hide the far wrap edge
  return f;
}
`;

// ---------- Dots: GL points (one vertex per dot), depth-of-field discs ----------
export const DOT_VERT = /* glsl */ `
${COMMON}
attribute vec4 aData;   // x0, z0, -, -
attribute vec4 aData2;  // rand, -, -, -
uniform float uRadius;  // in-focus radius, 4K px
uniform float uCocMax;
uniform float uEnergy;
uniform float uNearFade;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uShade;
uniform vec3 uLightDir;
uniform float uSparkle;
uniform vec3 uSparkleCol;
uniform vec3 uTintPink;
uniform vec3 uTintCyan;
uniform float uLayer;      // 0 = sharp layer (full res), 1 = soft layer (low res)
uniform float uLayerScale; // target pixels per full-res pixel
uniform float uSplit;      // blur radius (full-res px) where dots move to the soft layer
varying float vRatio;   // quad radius / disc radius
varying float vSoft;
varying vec3 vCol;

void cull() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  vCol = vec3(0.0);
}

void main() {
  float zw = wrapZ(aData.y + uScroll);
  float zl = zw - uScroll;
  float h = terrain(vec2(aData.x, zl), uPhase);
  vec3 wp = vec3(aData.x, h, zw);
  vec4 vp = viewMatrix * vec4(wp, 1.0);
  float d = -vp.z;
  float fog = fogAmount(d, zw);
  float nearFade = smoothstep(uNearFade * 0.5, uNearFade, d);
  if (d < 0.2 || fog * nearFade < 0.002) { cull(); return; }
  vec4 cp = projectionMatrix * vp;
  vec2 ndc = cp.xy / cp.w;
  if (abs(ndc.x) > 1.05 || abs(ndc.y) > 1.05) { cull(); return; }

  float crest = smoothstep(-0.55, 0.85, h - ${TERRAIN.slopeX.toFixed(4)} * aData.x);
  // slope shading from the terrain normal (finite differences), only for visible dots
  float e = 0.02;
  float hx = terrain(vec2(aData.x + e, zl), uPhase) - h;
  float hz = terrain(vec2(aData.x, zl + e), uPhase) - h;
  vec3 n = normalize(vec3(-hx, e, -hz));
  float lit = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
  float shade = max(mix(1.0, 0.12 + 1.7 * lit * lit, uShade), 0.12); // never negative light
  vec3 base = mix(uColA, uColB, crest * crest) * (0.6 + 0.7 * crest * crest);
  float sharpBand = 1.0 - smoothstep(0.0, 0.2, abs(1.0 / d - 1.0 / uFocus) * uFocus);
  base += uSparkleCol * pow(crest, 6.0) * sharpBand * uSparkle;
  float bright = 0.7 + 0.6 * aData2.x;

  float coc = cocPx(d, uCocMax);
  float near = min(uFocus / d, 1.15);
  float r0 = uRadius * near;
  float r4k = sqrt(coc * coc + r0 * r0);
  float intensity = (r0 * r0) / (r4k * r4k) * near * near;
  // artistic: blurred dots give up some energy so the fabric reads crisp, not milky
  intensity *= pow(r0 / r4k, 0.2); // blurred near fabric keeps most of its light
  float rpxFull = r4k * uPxScale;
  float wSoft = smoothstep(uSplit * 0.75, uSplit * 1.25, rpxFull);
  float layerW = uLayer < 0.5 ? 1.0 - wSoft : wSoft;
  if (layerW < 0.001) { cull(); return; }
  intensity *= layerW;
  float rpx = rpxFull * uLayerScale;
  if (rpx < 0.8) {
    intensity *= (rpx * rpx) / 0.64;
    rpx = 0.8;
  }
  float quad = rpx + 1.0;
  gl_Position = cp;
  gl_PointSize = 2.0 * quad;
  vRatio = quad / rpx;
  vSoft = max(1.6 / rpx, 0.38);
  float far = smoothstep(uFocus * 0.9, uFocus * 3.2, d);
  vec3 col = mix(base, uColC, far * 0.75);
  float tr = fract(aData2.x * 13.37);
  col = mix(col, uTintPink * dot(col, vec3(0.33)) * 1.6, step(0.8, tr) * 0.55);
  col = mix(col, uTintCyan * dot(col, vec3(0.33)) * 1.6, step(tr, 0.12) * 0.5);
  vCol = max(col * intensity * bright * shade * uEnergy * fog * nearFade, vec3(0.0));
}
`;

export const DOT_FRAG = /* glsl */ `
varying float vRatio;
varying float vSoft;
varying vec3 vCol;
void main() {
  vec2 uv = (gl_PointCoord * 2.0 - 1.0) * vRatio;
  float r = length(uv);
  float k = clamp((1.0 - r) / vSoft + 0.5, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  if (k <= 0.0) discard;
  gl_FragColor = vec4(vCol * k, 1.0);
}
`;

// ---------- Nodes: instanced quads (depth-of-field discs) ----------
export const SPRITE_VERT = /* glsl */ `
${COMMON}
attribute vec4 aData;   // x0, z0, a, b
attribute vec4 aData2;  // dots: rand, -, -, -   nodes: colourSel, brightness, orbitK, orbitPhase
uniform float uKind;    // 0 = dots, 1 = nodes
uniform float uRadius;  // in-focus radius, 4K px
uniform float uCocMax;
uniform float uEnergy;
uniform float uDrift;
uniform float uLift;
uniform float uFollow;
uniform float uNearFade;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uShade;
uniform vec3 uLightDir;
varying vec2 vUV;
varying float vSoft;
varying vec3 vCol;
varying vec3 vCore;
uniform float uCore;

void main() {
  vec3 wp;
  float zw;
  float tint = 0.0;
  float bright = 1.0;
  float shade = 1.0;
  vec3 base;
  {
    zw = wrapZ(aData.y + uScroll);
    float ang = uPhase * aData2.z + aData2.w * TAU;
    float x = aData.x + uDrift * cos(ang);
    float dz = uDrift * 0.8 * sin(ang);
    float zl = zw - uScroll;
    float h = terrain(vec2(x, zl + dz), uPhase) * uFollow + uLift + aData.z;
    wp = vec3(x, h, zw + dz);
    base = mix(uColA, uColB, step(0.5, aData2.x));
    bright = aData2.y;
  }
  vec4 vp = viewMatrix * vec4(wp, 1.0);
  float d = -vp.z;
  if (d < 0.2) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec4 cp = projectionMatrix * vp;
  float coc = cocPx(d, uCocMax);
  // world-sized: the in-focus radius shrinks with distance, so energy falls as 1/d^2
  float near = uKind < 0.5 ? min(uFocus / d, 1.15) : clamp(uFocus / d, 0.6, 1.6);
  float r0 = uRadius * near;
  float r4k = sqrt(coc * coc + r0 * r0);
  float intensity = (r0 * r0) / (r4k * r4k) * near * near;
  // artistic: blurred dots give up some energy so the fabric reads crisp, not milky
  if (uKind < 0.5) intensity *= pow(r0 / r4k, 0.6);
  float rpx = r4k * uPxScale;
  if (rpx < 0.8) {
    intensity *= (rpx * rpx) / 0.64;
    rpx = 0.8;
  }
  vSoft = max(1.6 / rpx, 0.38);
  float quad = rpx * (1.0 + 0.5 * vSoft) + 1.0; // covers the whole soft edge: discs stay round
  gl_Position = cp;
  gl_Position.xy += position.xy * quad * 2.0 / uRes * cp.w;
  vUV = position.xy * quad / rpx;
  // depth tint: far elements drift toward the far colour (magenta-violet haze)
  float far = smoothstep(uFocus * 0.9, uFocus * 3.2, d);
  vec3 col = mix(base, uColC, far * (uKind < 0.5 ? 0.75 : 0.25));
  float nearFade = smoothstep(uNearFade * 0.5, uNearFade, d);
  if (uKind > 0.5) {
    // thin out distant nodes so the horizon keeps a scattered bokeh, not a band
    float keep = mix(1.0, 0.04, smoothstep(uFocus * 1.3, uFocus * 3.0, d));
    // and thin the nearest ones, so foreground bokeh stay few and large
    keep *= mix(1.0, 0.07, smoothstep(uFocus * 0.75, uFocus * 0.45, d));
    nearFade *= smoothstep(keep, keep - 0.08, fract(aData2.w * 7.31 + aData2.y * 3.17));
  }
  vCol = max(col * intensity * bright * shade * uEnergy * fogAmount(d, zw) * nearFade, vec3(0.0));
  // white-hot core for sharp nodes (fades out as the node blurs)
  vCore = vec3(uCore * intensity * intensity * bright * fogAmount(d, zw) * nearFade);
}
`;

export const SPRITE_FRAG = /* glsl */ `
varying vec2 vUV;
varying float vSoft;
varying vec3 vCol;
varying vec3 vCore;
void main() {
  float r = length(vUV);
  float k = clamp((1.0 - r) / vSoft + 0.5, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  if (k <= 0.0) discard;
  float core = exp(-r * r * 16.0);
  gl_FragColor = vec4(vCol * k + vCore * core, 1.0);
}
`;

// ---------- Plexus lines: segments drawn as quads widened by depth of field ----------
export const LINE_VERT = /* glsl */ `
${COMMON}
attribute vec4 aA;   // x0, z0, lift, -
attribute vec4 aA2;  // colourSel, brightness, orbitK, orbitPhase
attribute vec4 aB;
attribute vec4 aB2;
uniform float uWidth;   // in-focus half width, 4K px
uniform float uCocMax;
uniform float uEnergy;
uniform float uDrift;
uniform float uLift;
uniform float uFollow;
uniform float uNearFade;
uniform vec3 uColA;
uniform vec3 uColC;
varying vec2 vST;      // s across (-1..1 in radius units incl. pad), t along in px
varying float vLen;
varying float vR;
varying float vSoft;
varying vec3 vCol;

vec3 nodeWorld(vec4 a, vec4 a2, float zw) {
  float ang = uPhase * a2.z + a2.w * TAU;
  float x = a.x + uDrift * cos(ang);
  float dz = uDrift * 0.8 * sin(ang);
  float zl = zw - uScroll;
  float h = terrain(vec2(x, zl + dz), uPhase) * uFollow + uLift + a.z;
  return vec3(x, h, zw + dz);
}

void main() {
  float zMid = 0.5 * (aA.y + aB.y) + uScroll;
  float shift = wrapZ(zMid) - zMid;
  vec3 pa = nodeWorld(aA, aA2, aA.y + uScroll + shift);
  vec3 pb = nodeWorld(aB, aB2, aB.y + uScroll + shift);
  vec4 va = viewMatrix * vec4(pa, 1.0);
  vec4 vb = viewMatrix * vec4(pb, 1.0);
  float da = -va.z;
  float db = -vb.z;
  if (min(da, db) < 0.3) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec4 ca = projectionMatrix * va;
  vec4 cb = projectionMatrix * vb;
  vec2 sa = (ca.xy / ca.w * 0.5 + 0.5) * uRes;
  vec2 sb = (cb.xy / cb.w * 0.5 + 0.5) * uRes;
  float t = position.x;   // 0 at A, 1 at B
  float s = position.y;   // -1 / +1 across
  float cocA = cocPx(da, uCocMax);
  float cocB = cocPx(db, uCocMax);
  float wA = uWidth * uFocus / da;
  float wB = uWidth * uFocus / db;
  float rA = sqrt(cocA * cocA + wA * wA) * uPxScale;
  float rB = sqrt(cocB * cocB + wB * wB) * uPxScale;
  rA = max(rA, 0.7);
  rB = max(rB, 0.7);
  float r = mix(rA, rB, t);
  vec2 dir = sb - sa;
  float len = max(length(dir), 1e-3);
  dir /= len;
  vec2 nrm = vec2(-dir.y, dir.x);
  float d0 = mix(da, db, t);
  float sharpness = min(uWidth * uFocus / d0 * uPxScale / r, 1.0);
  vSoft = max(1.6 / r, mix(1.3, 0.45, sharpness));
  float pad = r * (1.0 + 0.5 * vSoft) + 1.0;
  vec2 sp = mix(sa, sb, t) + dir * (t * 2.0 - 1.0) * pad + nrm * s * pad;
  float z = mix(ca.z / ca.w, cb.z / cb.w, t);
  gl_Position = vec4(sp / uRes * 2.0 - 1.0, z, 1.0);
  vST = vec2(s * pad / r, t * (len + 2.0 * pad) - pad);
  vLen = len;
  vR = r;
  float d = mix(da, db, t);
  float w4k = uWidth * uFocus / d * uPxScale;
  float intensity = pow(min(w4k / r, 1.0), 1.8) * min(uFocus / d, 1.6);
  float zw = mix(pa.z, pb.z, t);
  float far = smoothstep(uFocus * 0.9, uFocus * 3.2, d);
  vec3 col = mix(uColA, uColC, far * 0.35);
  float nearFade = smoothstep(uNearFade * 0.5, uNearFade, min(da, db));
  float bright = 0.5 * (aA2.y + aB2.y);
  vCol = max(col * intensity * uEnergy * fogAmount(d, zw) * nearFade * bright, vec3(0.0));
}
`;

export const LINE_FRAG = /* glsl */ `
varying vec2 vST;
varying float vLen;
varying float vR;
varying float vSoft;
varying vec3 vCol;
void main() {
  float across = clamp((1.0 - abs(vST.x)) / vSoft + 0.5, 0.0, 1.0);
  float capA = clamp(vST.y / vR + 0.5, 0.0, 1.0);
  float capB = clamp((vLen - vST.y) / vR + 0.5, 0.0, 1.0);
  float k = across * capA * capB;
  k = k * k * (3.0 - 2.0 * k);
  if (k <= 0.0) discard;
  gl_FragColor = vec4(vCol * k, 1.0);
}
`;

// ---------- Fullscreen passes ----------
export const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// 9-tap gaussian using linear filtering (5 fetches)
export const BLUR_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uDir;   // texel step in source uv (direction * 1/size)
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
  c += texture2D(tSrc, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tSrc, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tSrc, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture2D(tSrc, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
  gl_FragColor = vec4(c, 1.0);
}
`;

// 4-tap box downsample (bilinear taps between texels -> 16 texel average)
export const DOWN_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel; // source texel size
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c * 0.25, 1.0);
}
`;

export const FINAL_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tB0;
uniform sampler2D tB1;
uniform sampler2D tB2;
uniform sampler2D tB3;
uniform sampler2D tB4;
uniform vec4 uBloomW;     // weights for mips 0..3
uniform float uBloomW4;
uniform float uBloom;
uniform vec3 uBloomTint;
uniform float uExposure;
uniform vec3 uBgTL;
uniform vec3 uBgTR;
uniform vec3 uBgBL;
uniform vec3 uBgBR;
uniform vec3 uBgGlow;     // display-space colour of a soft glow low in frame
uniform vec2 uBgGlowPos;
uniform float uBgGlowSize;
uniform float uVignette;
uniform float uDither;
uniform float uGrain;
uniform float uFrame;
uniform float uAspect;
uniform vec4 uCrop; // guard band: offset.xy, scale.zw
varying vec2 vUv;

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
// inverse of the fit above, for placing the background exactly
vec3 acesInv(vec3 y) {
  y = clamp(y, 0.0, 0.98);
  vec3 a = 2.43 * y - 2.51;
  vec3 b = 0.59 * y - 0.03;
  vec3 c = 0.14 * y;
  return (-b - sqrt(max(b * b - 4.0 * a * c, 0.0))) / (2.0 * a);
}
vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vUv;
  vec3 bgDisp = mix(mix(uBgBL, uBgBR, uv.x), mix(uBgTL, uBgTR, uv.x), smoothstep(0.0, 1.0, uv.y));
  vec2 gp = (uv - uBgGlowPos) * vec2(uAspect, 1.0);
  bgDisp += uBgGlow * exp(-dot(gp, gp) / (uBgGlowSize * uBgGlowSize));
  vec3 bg = acesInv(toLinear(bgDisp)) / uExposure;
  vec2 suv = uCrop.xy + uv * uCrop.zw;
  vec3 scene = texture2D(tScene, suv).rgb;
  vec3 bloom = texture2D(tB0, suv).rgb * uBloomW.x
             + texture2D(tB1, suv).rgb * uBloomW.y
             + texture2D(tB2, suv).rgb * uBloomW.z
             + texture2D(tB3, suv).rgb * uBloomW.w
             + texture2D(tB4, suv).rgb * uBloomW4;
  vec3 lin = bg + scene + uBloom * bloom * uBloomTint;
  vec3 col = toSRGB(aces(lin * uExposure));
  vec2 vp = (uv - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - uVignette * dot(vp, vp);
  vec2 fc = gl_FragCoord.xy;
  float g = hash(fc + uFrame * 17.31) + hash(fc * 1.37 + uFrame * 7.13) - 1.0;
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += g * uGrain * smoothstep(0.0, 0.08, lum);
  col += g * uDither / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

// Adds the low-resolution soft layer into the scene buffer (cubic B-spline upsample)
export const UPSAMPLE_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uSrcSize;
varying vec2 vUv;
vec4 cubic(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x;
  float y = s.y - 4.0 * s.x;
  float z = s.z - 4.0 * s.y + 6.0 * s.x;
  float w = 6.0 - x - y - z;
  return vec4(x, y, z, w) * (1.0 / 6.0);
}
void main() {
  vec2 tc = vUv * uSrcSize - 0.5;
  vec2 f = fract(tc);
  tc -= f;
  vec4 xc = cubic(f.x);
  vec4 yc = cubic(f.y);
  vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;
  vec4 sm = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 off = c + vec4(xc.yw, yc.yw) / sm;
  off /= uSrcSize.xxyy;
  vec3 s0 = texture2D(tSrc, off.xz).rgb;
  vec3 s1 = texture2D(tSrc, off.yz).rgb;
  vec3 s2 = texture2D(tSrc, off.xw).rgb;
  vec3 s3 = texture2D(tSrc, off.yw).rgb;
  float sx = sm.x / (sm.x + sm.y);
  float sy = sm.z / (sm.z + sm.w);
  gl_FragColor = vec4(mix(mix(s3, s2, sx), mix(s1, s0, sx), sy), 1.0);
}
`;
