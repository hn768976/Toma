// GLSL ES 3.00 sources (three.js RawShaderMaterial, WebGL 2).

// 4D simplex noise — Ashima Arts / Stefan Gustavson, "webgl-noise" (MIT licence).
// https://github.com/ashima/webgl-noise
export const SIMPLEX4 = /* glsl */ `
vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
float mod289(float x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
float permute(float x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float taylorInvSqrt(float r){return 1.79284291400159 - 0.85373472095314*r;}
vec4 grad4(float j, vec4 ip){
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p, s;
  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz = p.xyz + (s.xyz*2.0 - 1.0) * s.www;
  return p;
}
float snoise(vec4 v){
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
  vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0);
  vec4 p0 = grad4(j0, ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4,p4));
  vec3 m0 = max(0.6 - vec3(dot(x0,x0), dot(x1,x1), dot(x2,x2)), 0.0);
  vec2 m1 = max(0.6 - vec2(dot(x3,x3), dot(x4,x4)), 0.0);
  m0 = m0 * m0;
  m1 = m1 * m1;
  return 49.0 * (dot(m0*m0, vec3(dot(p0,x0), dot(p1,x1), dot(p2,x2)))
               + dot(m1*m1, vec2(dot(p3,x3), dot(p4,x4))));
}
`;

export const POINTS_VERT = /* glsl */ `
precision highp float;
in vec3 position;     // surface: (x, 0, z) grid position; dust: (x, y, z) with aKind = 1
in vec4 aRand;        // x: sparkle selector, y: twinkle/drift phase, z: brightness variation, w: size variation
in float aKind;       // 0 = surface dot, 1 = floating dust

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 cameraPosition;

uniform float uPhase;      // loop phase, 0..2pi
uniform float uPxScale;    // drawing-buffer height / 2160
uniform float uProjPx;     // drawing-buffer height / (2 tan(fov/2))
uniform float uFocus;
uniform float uCocScale;
uniform float uCocPower;
uniform float uCocScaleFar;
uniform float uCocMax;
uniform float uDustCocMax;  // separate (smaller) blur cap for the floating dust bokeh, px @4K
uniform float uDotWorld;
uniform float uMinDot;

uniform vec4 uWaveK[4];    // xy: wave vector, z: whole cycles per loop, w: phase
uniform vec2 uWaveA[4];    // x: amplitude, y: swell
uniform vec3 uNoise;       // amp, scale, time-circle radius
uniform vec4 uRidgeA;      // z, slant, curve, width
uniform vec4 uRidgeB;      // x0, xSpread, amp, breathePower

uniform vec3 uKeyDir;
uniform vec3 uDotColor;
uniform vec3 uDotShadow;
uniform vec3 uSparkleColor;
uniform vec3 uDustColor;
uniform float uDotIntensity;
uniform vec2 uFocusBoost;   // amount, coc falloff (px @4K)
uniform float uDustIntensity;
uniform float uRimStrength;
uniform float uRimPower;
uniform float uRidgeGlow;
uniform float uRidgeBlur;
uniform vec3 uRidgeGlowColor;
uniform vec4 uPool;        // x, z, radius, floor
uniform float uFog;
uniform vec3 uNearFade;     // start, end, floor (camera distance)
uniform vec3 uFarFade;      // start, end, floor (camera distance)
uniform vec4 uSparkle;     // fraction, sizeMul, brightnessMul, twinkle cycles
uniform vec3 uDust;        // drift cycles, drift amp, unused

out vec3 vColor;
out float vSize;

${SIMPLEX4}

float heightAt(vec2 p) {
  float h = 0.0;
  float breathe = 0.5 - 0.5 * cos(uPhase); // 0 at loop start/end, 1 mid-loop
  for (int i = 0; i < 4; i++) {
    float a = uWaveA[i].x * (1.0 - uWaveA[i].y * breathe);
    h += a * sin(dot(p, uWaveK[i].xy) - uWaveK[i].z * uPhase + uWaveK[i].w);
  }
  vec2 tc = vec2(cos(uPhase), sin(uPhase)) * uNoise.z;
  h += uNoise.x * snoise(vec4(p * uNoise.y, tc));
  // far ridge
  float zc = uRidgeA.x + uRidgeA.y * p.x + uRidgeA.z * sin(0.35 * p.x + uPhase);
  float u = (p.y - zc) / uRidgeA.w;
  float vx = (p.x - uRidgeB.x) / uRidgeB.y;
  float env = pow(0.5 + 0.5 * cos(uPhase), uRidgeB.w);
  h += uRidgeB.z * env * exp(-u * u) * exp(-vx * vx);
  return h;
}

void main() {
  vec3 pos;
  vec3 col;
  float bright;
  float extraCoc = 0.0;
  float sparkle = 0.0;
  float sizeMul = 0.85 + 0.3 * aRand.w;

  if (aKind < 0.5) {
    vec2 p = position.xz;
    float h = heightAt(p);
    const float e = 0.06;
    float hx = heightAt(p + vec2(e, 0.0));
    float hz = heightAt(p + vec2(0.0, e));
    vec3 n = normalize(vec3(-(hx - h) / e, 1.0, -(hz - h) / e));
    pos = vec3(p.x, h, p.y);
    vec3 V = normalize(cameraPosition - pos);
    float lambert = clamp(dot(n, normalize(uKeyDir)) * 0.5 + 0.5, 0.0, 1.0);
    col = mix(uDotShadow, uDotColor, lambert);
    float rim = pow(1.0 - clamp(abs(dot(n, V)), 0.0, 1.0), uRimPower) * uRimStrength;
    vec2 dp = p - uPool.xy;
    float pool = mix(uPool.w, 1.0, exp(-dot(dp, dp) / (uPool.z * uPool.z)));
    bright = uDotIntensity * pool * (1.0 + rim) * (0.35 + 1.3 * aRand.z * aRand.z);
    // back light caught along the far ridge's crest line
    float zc = uRidgeA.x + uRidgeA.y * p.x + uRidgeA.z * sin(0.35 * p.x + uPhase);
    float u = (p.y - zc) / uRidgeA.w;
    float vx = (p.x - uRidgeB.x) / uRidgeB.y;
    float crest = pow(0.5 + 0.5 * cos(uPhase), uRidgeB.w) * exp(-60.0 * u * u) * exp(-vx * vx);
    // the glow fades in from the left (where the ridge comes closer and its rows would read as beads)
    crest *= smoothstep(uRidgeB.x - 2.4, uRidgeB.x - 0.4, p.x);
    col = mix(col, uRidgeGlowColor, clamp(crest * 1.5, 0.0, 1.0));
    // the back light is blocked by the ridge: the strip just in front of it (towards the camera)
    // falls into its shadow, so the lit crest floats above a dark gap like a separate strand of light
    float envR = pow(0.5 + 0.5 * cos(uPhase), uRidgeB.w);
    float shade = envR * exp(-pow((u - 3.0) / 2.0, 2.0)) * exp(-0.5 * vx * vx);
    bright *= 1.0 - 0.8 * shade;
    bright *= 1.0 + uRidgeGlow * crest;
    extraCoc = uRidgeBlur * sqrt(crest); // the whole lit band defocuses, not just its centre line
    if (aRand.x < uSparkle.x) {
      float tw = 0.6 + 0.4 * sin(uSparkle.w * uPhase + aRand.y * 6.2831853);
      sparkle = uSparkle.z * tw;
      col = uSparkleColor;
      sizeMul *= uSparkle.y;
    }
  } else {
    float ph = uDust.x * uPhase + aRand.y * 6.2831853;
    pos = position + uDust.y * vec3(sin(ph), 0.45 * sin(ph * 2.0 + aRand.z * 6.28), cos(ph));
    col = uDustColor;
    bright = uDustIntensity * (0.4 + 0.6 * aRand.z);
    sizeMul *= 1.4;
  }

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, 0.05);

  float fog = exp(-pow(d * uFog, 2.0));
  if (aKind < 0.5) {
    fog *= mix(uNearFade.z, 1.0, smoothstep(uNearFade.x, uNearFade.y, d));
    fog *= mix(1.0, uFarFade.z, smoothstep(uFarFade.x, uFarFade.y, d));
  }
  float corePx = uDotWorld * sizeMul * uProjPx / d;
  float cocK = d < uFocus ? uCocScale : uCocScaleFar;
  float cocCap = aKind > 0.5 ? uDustCocMax : uCocMax;
  float coc = min(cocK * uPxScale * pow(abs(d - uFocus) / d, uCocPower), cocCap * uPxScale);
  coc += extraCoc * uPxScale;
  // glitter only reads where it is in focus; defocused glitter melts into the haze
  if (sparkle > 0.0) bright *= mix(1.0, sparkle, exp(-coc / (35.0 * uPxScale)));
  // ...and its cyan-white colour melts back into the dot blue (no grey-white bokeh discs)
  if (sparkle > 0.0) col = mix(uDotColor, col, exp(-coc / (20.0 * uPxScale)));
  if (aKind < 0.5) bright *= 1.0 + uFocusBoost.x * exp(-coc / (uFocusBoost.y * uPxScale));
  float minPx = uMinDot * uPxScale;
  float diam = max(sqrt(corePx * corePx + coc * coc), minPx);
  // energy conservation: a blurred (or sub-pixel) dot spreads the same light over a larger area
  float energy = (corePx * corePx) / (diam * diam);
  gl_PointSize = diam;
  vSize = diam;
  vColor = col * bright * fog * energy;
}
`;

export const POINTS_FRAG = /* glsl */ `
precision highp float;
in vec3 vColor;
in float vSize;
out vec4 outColor;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  // soft-edged disc; small dots get a ~1.5 px edge so they stay round, and large out-of-focus
  // discs get a wide, soft falloff so they read as haze rather than hard lens bokeh
  float edge = clamp(max(3.0 / vSize, smoothstep(4.0, 24.0, vSize)), 0.04, 1.0);
  float a = 1.0 - smoothstep(1.0 - edge, 1.0, r);
  if (a <= 0.0) discard;
  // normalise so the disc's total energy is roughly independent of the soft edge
  outColor = vec4(vColor * a * mix(1.27, 2.6, smoothstep(4.0, 24.0, vSize)), 1.0);
}
`;

export const FULLSCREEN_VERT = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// 4-tap bilinear downsample (box filter over 4x4 source texels when scale = 4).
export const DOWNSAMPLE_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uSrcTexel;
out vec4 outColor;
void main() {
  vec2 o = uSrcTexel;
  vec3 c = texture(tSrc, vUv + vec2(-o.x, -o.y)).rgb + texture(tSrc, vUv + vec2(o.x, -o.y)).rgb
         + texture(tSrc, vUv + vec2(-o.x, o.y)).rgb + texture(tSrc, vUv + vec2(o.x, o.y)).rgb;
  outColor = vec4(c * 0.25, 1.0);
}
`;

// Separable Gaussian, 13 taps, sigma given in texels.
export const BLUR_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uDir;      // texel step in the blur direction
uniform float uSigma;   // in texels
out vec4 outColor;
void main() {
  float stepT = max(uSigma / 2.5, 1.0);
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = -6; i <= 6; i++) {
    float x = float(i) * stepT;
    float w = exp(-0.5 * x * x / (uSigma * uSigma));
    acc += texture(tSrc, vUv + uDir * x).rgb * w;
    wsum += w;
  }
  outColor = vec4(acc / wsum, 1.0);
}
`;

export const FINAL_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tHDR;
uniform sampler2D tBloom1;
uniform sampler2D tBloom2;
uniform float uExposure;
uniform float uBlackPoint;
uniform float uBloom1;
uniform float uBloom2;
uniform vec3 uBgCentre;
uniform vec3 uBgEdge;
uniform float uVignette;
uniform float uVigRound;
uniform float uAspect;
uniform float uGrain;
uniform float uGrainCell;   // in drawing-buffer px
uniform float uFrame;       // loop-wrapped frame index
out vec4 outColor;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec3 hdr = texture(tHDR, vUv).rgb * uExposure
           + texture(tBloom1, vUv).rgb * uBloom1
           + texture(tBloom2, vUv).rgb * uBloom2;
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  float rr = length(q) / (0.5 * length(vec2(uAspect, 1.0)));
  vec3 bg = mix(uBgCentre, uBgEdge, smoothstep(0.0, 1.0, rr));
  vec3 col = max(bg + hdr - uBlackPoint, 0.0) / (1.0 - uBlackPoint);
  col = 1.0 - exp(-col);                       // per-channel exponential tone map
  vec2 vq = (vUv - 0.5) * 2.0;
  vq.x /= uVigRound;
  // mostly a side vignette (the left and right edges fall off; top and bottom stay hazy)
  float vig = 1.0 - uVignette * smoothstep(0.25, 1.35, length(vq * vec2(1.0, 0.55)));
  col *= vig;
  vec3 s = toSRGB(col);
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  vec2 cell = floor(gl_FragCoord.xy / uGrainCell);
  float g = (hash(vec3(cell, uFrame)) + hash(vec3(cell + 17.0, uFrame + 101.0)) - 1.0); // triangular
  s += uGrain * g * smoothstep(0.0, 0.04, l);
  float dith = (hash(vec3(gl_FragCoord.xy, uFrame + 7.0)) - 0.5) / 255.0;
  s += dith * step(0.5 / 255.0, l) * step(l, 254.5 / 255.0);
  outColor = vec4(s, 1.0);
}
`;
