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


export const FULLSCREEN_VERT = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Pass 1: pigment density field (half-float target, reduced resolution).
export const FIELD_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform float uAspect;
uniform float uPhase;       // loop phase 0..2pi
uniform float uScale;
uniform float uLacunarity;
uniform float uGain;
uniform float uWarp1;
uniform float uWarp2;
uniform float uTimeRadius;
uniform vec2 uOffset;       // which part of the (infinite) noise field is framed
out vec4 outColor;
${SIMPLEX4}

// fractal noise on the time circle; 'seed' offsets each independent field
float fbm(vec2 p, vec2 tc, float seed) {
  float a = 0.5, s = 0.0, n = 0.0;
  for (int i = 0; i < OCTAVES; i++) {
    s += a * snoise(vec4(p + seed * 17.13, tc + seed * 3.7));
    n += a;
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * uLacunarity;  // rotate each octave to hide grid alignment
    tc *= 1.1;                                         // finer octaves evolve only slightly faster
    a *= uGain;
  }
  return s / n;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * uScale + uOffset;
  vec2 tc = vec2(cos(uPhase), sin(uPhase)) * uTimeRadius;
  // two levels of domain warping give the curling, billowing cloud shapes
  vec2 q = vec2(fbm(p, tc, 1.0), fbm(p + vec2(5.2, 1.3), tc, 2.0));
  vec2 r = vec2(fbm(p + uWarp1 * q + vec2(1.7, 9.2), tc, 3.0),
                fbm(p + uWarp1 * q + vec2(8.3, 2.8), tc, 4.0));
  float f = fbm(p + uWarp2 * r * 1.6, tc, 5.0);
  float d = clamp(0.5 + 0.62 * f, 0.0, 1.0);
  // a second, slower and larger field modulates where the dark pigment pools gather
  float m = fbm(p * 0.45 + 3.3, tc * 0.6, 6.0);
  outColor = vec4(d, m, length(q), 1.0);
}
`;

// Pass 2: watercolour shading, paper, palette, grain, dither (full resolution).
export const FINAL_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tField;
uniform vec2 uFieldTexel;
uniform float uAspect;
uniform vec3 uPaper;
uniform vec3 uWash1;
uniform vec3 uWash2;
uniform vec3 uWash3;
uniform vec3 uAccent;
uniform float uStops[5];
uniform float uContrast;
uniform vec3 uWashT;        // wash thresholds
uniform float uEdgeDarken;
uniform vec2 uTilt;        // gentle pigment gradient across the sheet (x, y)
uniform float uEdgeRough;   // fine fractal roughening of the wash boundaries (field units)
uniform float uRimWidth;    // width of the pooled tide-line rim (field units)
uniform float uGranulation;
uniform float uPaperTooth;
uniform float uPaperCell;   // drawing-buffer px
uniform float uMottle;
uniform float uGrain;
uniform float uGrainCell;   // drawing-buffer px
uniform float uSoften;      // field-texel radius of the final softening
uniform float uVignette;
uniform float uMidLift;     // how much lighter the washes get at the loop midpoint (field units)
uniform float uSpecks;      // density of tiny dark pigment specks in the washes
uniform vec2 uBreath;       // mid-loop change of character: (+contrast, +softness) at the loop midpoint
uniform float uFrame;
uniform float uPhase;
out vec4 outColor;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
// value noise for the (static) paper texture
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 0.0)), b = hash(vec3(i + vec2(1, 0), 0.0));
  float c = hash(vec3(i + vec2(0, 1), 0.0)), d = hash(vec3(i + vec2(1, 1), 0.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// per-frame value noise for the grain
float gnoise(vec2 p, float fr) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, fr)), b = hash(vec3(i + vec2(1, 0), fr));
  float c = hash(vec3(i + vec2(0, 1), fr)), d = hash(vec3(i + vec2(1, 1), fr));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 ramp(float t) {
  // colours are interpolated in linear light
  vec3 c = toLinear(uPaper);
  c = mix(c, toLinear(uWash1), smoothstep(uStops[0], uStops[1], t));
  c = mix(c, toLinear(uWash2), smoothstep(uStops[1], uStops[2], t));
  c = mix(c, toLinear(uWash3), smoothstep(uStops[2], uStops[3], t));
  c = mix(c, toLinear(uAccent), smoothstep(uStops[3], uStops[4], t));
  return c;
}

void main() {
  // soft 5-tap read of the field (bilinear upsampling + slight softening)
  // 0 at the loop start/end, 1 at the midpoint (periodic, so the loop stays seamless)
  float breathe = 0.5 - 0.5 * cos(uPhase);
  vec2 o = uFieldTexel * uSoften * (1.0 + uBreath.y * breathe);
  vec4 F = 0.4 * texture(tField, vUv)
         + 0.15 * (texture(tField, vUv + vec2(o.x, 0.0)) + texture(tField, vUv - vec2(o.x, 0.0))
                 + texture(tField, vUv + vec2(0.0, o.y)) + texture(tField, vUv - vec2(0.0, o.y)));
  float d = F.r;
  float pool = F.g;

  // paper coordinates in composition px (independent of render scale)
  vec2 px = gl_FragCoord.xy;
  // medium-scale mottling of the wash (static, like uneven pigment load)
  vec2 uvA = (vUv - 0.5) * vec2(uAspect, 1.0);
  float mott = vnoise(uvA * 18.0) * 0.6 + vnoise(uvA * 41.0) * 0.4 - 0.5;
  d += uMottle * mott;
  // the wash is a little heavier towards the lower right, as in the reference sheet
  d += uTilt.x * (vUv.x - 0.5) + uTilt.y * (0.5 - vUv.y);
  d = clamp(0.5 + (d - 0.5) * uContrast * (1.0 + uBreath.x * breathe), 0.0, 1.0);
  // ...and at the midpoint the pigment thins out into lighter, whiter smoke
  d -= uMidLift * breathe;

  // dark pigment gathers where the slow field is high
  float t = d + 0.3 * smoothstep(0.15, 0.55, pool) * smoothstep(0.5, 0.75, d);

  // pigment edges follow the paper fibres: a fine, static, multi-scale roughening of the field
  float fine = vnoise(uvA * 90.0) * 0.5 + vnoise(uvA * 230.0 + 11.0) * 0.3
             + vnoise(uvA * 520.0 + 23.0) * 0.2 - 0.5;
  float te = t + uEdgeRough * fine;

  vec3 col = ramp(te);

  // tide lines: each wash boundary pools a thin, darker rim just inside the wet (pigment) side
  float edge = 0.0;
  for (int i = 0; i < 3; i++) {
    float x = (te - uWashT[i]) / uRimWidth - 0.6;
    edge += exp(-x * x * 2.0);
  }
  col *= 1.0 - uEdgeDarken * clamp(edge, 0.0, 1.5);

  // paper tooth: fine relief + granulation of pigment into the tooth
  vec2 pc = px / uPaperCell;
  float tooth = vnoise(pc) * 0.55 + vnoise(pc * 2.3 + 7.0) * 0.3 + vnoise(pc * 0.37 + 3.0) * 0.15 - 0.5;
  float pigment = smoothstep(uStops[0], uStops[3], t);
  col *= 1.0 + uPaperTooth * tooth * 2.0 - uGranulation * pigment * (tooth + 0.15) * 2.0;

  // tiny dark pigment specks that settled in the paper (static, only where there is pigment)
  vec2 sc = floor(px / max(uPaperCell * 0.7, 1.0));
  float speck = step(1.0 - uSpecks, hash(vec3(sc, 91.0))) * smoothstep(0.3, 0.8, pigment);
  col *= 1.0 - 0.22 * speck;

  // very slight vignette
  vec2 vq = (vUv - 0.5) * 2.0;
  col *= 1.0 - uVignette * smoothstep(0.4, 1.4, length(vq));

  vec3 s = toSRGB(col);
  // soft, blotchy paper grain: smoothly interpolated value noise, fixed to the paper (the reference's
  // texture does not flicker), so it never changes between frames
  vec2 gp = px / uGrainCell;
  float g = (gnoise(gp, 0.0) - 0.5) * 0.65 + (gnoise(gp * 2.1 + 3.1, 57.0) - 0.5) * 0.35;
  // grain gathers in the pigment (paper-like), lighter on bare paper
  s += uGrain * g * 2.0 * mix(0.5, 1.5, pigment);
  s += (hash(vec3(px, uFrame + 7.0)) - 0.5) / 255.0;   // +-0.5 LSB dither
  outColor = vec4(s, 1.0);
}
`;
