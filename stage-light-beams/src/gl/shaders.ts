// GLSL 3.00 ES shaders (WebGL 2). Every input that changes over time comes in
// as a uniform computed from the frame number.

export const FULLSCREEN_VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const NOISE = /* glsl */ `
float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash13(i), b = hash13(i + vec3(1,0,0)), c = hash13(i + vec3(0,1,0)), d = hash13(i + vec3(1,1,0));
  float e = hash13(i + vec3(0,0,1)), g = hash13(i + vec3(1,0,1)), h = hash13(i + vec3(0,1,1)), k = hash13(i + vec3(1,1,1));
  return mix(mix(mix(a,b,f.x), mix(c,d,f.x), f.y), mix(mix(e,g,f.x), mix(h,k,f.x), f.y), f.z);
}
`;

// Pass 1: raymarched in-scattering of 12 spot beams through drifting haze.
export const VOLUME_FRAG = /* glsl */ `
precision highp float;
#define NF 12
uniform vec3 uCamPos;
uniform mat4 uCamWorld;
uniform mat4 uProjInv;
uniform vec3 uFixPos[NF];
uniform vec3 uFixDir[NF];
uniform vec3 uFixCol[NF];
uniform float uConeK;       // 1 / (2 sigma^2) in (1 - cos) units
uniform float uSpillK;
uniform float uSpill;
uniform float uTime;
uniform float uHaze;
uniform float uNoiseAmt;
uniform vec3 uNoiseScale;
uniform vec3 uDrift;
uniform vec4 uHazeBox; // zFront, zBack, fade, floorY
uniform vec2 uHazeCeil; // y where the haze starts thinning, thinning distance
uniform float uG;
uniform float uFalloff; // 1 = inverse-square
uniform float uMarchStart;
uniform float uMarchEnd;
uniform int uSteps;
in vec2 vUv;
out vec4 outColor;
${NOISE}
float haze(vec3 p) {
  // Rotate the noise lattice so it never lines up with the picture's
  // horizontal (avoids regular stripes), stretch it into layers, and warp it
  // with a second noise so the smoke looks mottled rather than banded.
  const mat3 R = mat3(0.8660, 0.0, -0.5, 0.1294, 0.9659, 0.2241, 0.4830, -0.2588, 0.8365);
  vec3 q = (R * p) * uNoiseScale + uDrift * uTime;
  q += vec3(vnoise(q * 0.7 + 11.3), vnoise(q * 0.7 + 4.1), vnoise(q * 0.7 + 8.9)) * 1.6;
  float n = vnoise(q) * 0.42 + vnoise(q * 2.13 + 7.1) * 0.26 + vnoise(q * 4.7 + 3.3) * 0.18 + vnoise(q * 9.9 + 1.7) * 0.14;
  // The haze fills the stage, not the auditorium: it fades out before the
  // camera, toward the back, and near the floor.
  float box = smoothstep(uHazeBox.x, uHazeBox.x - uHazeBox.z, p.z)
    * smoothstep(uHazeBox.y, uHazeBox.y + uHazeBox.z, p.z)
    * smoothstep(uHazeBox.w, uHazeBox.w + 1.5, p.y)
    * (1.0 - smoothstep(uHazeCeil.x, uHazeCeil.x + uHazeCeil.y, p.y));
  return uHaze * box * max(0.0, 1.0 + uNoiseAmt * (n * 2.0 - 1.0));
}
// Henyey-Greenstein phase function.
float phaseHG(float c, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (12.566 * pow(max(1e-4, 1.0 + g2 - 2.0 * g * c), 1.5));
}
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec4 v = uProjInv * vec4(ndc, 1.0, 1.0);
  vec3 rd = normalize(mat3(uCamWorld) * (v.xyz / v.w));
  // Fixed per-pixel jitter (interleaved gradient noise): same every frame,
  // so it never flickers; the composite pass filters it away.
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float dt = (uMarchEnd - uMarchStart) / float(uSteps);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 256; i++) {
    if (i >= uSteps) break;
    float t = uMarchStart + (float(i) + jit) * dt;
    vec3 p = uCamPos + rd * t;
    vec3 L = vec3(0.0);
    for (int j = 0; j < NF; j++) {
      vec3 q = p - uFixPos[j];
      float r2 = dot(q, q);
      vec3 qn = q * inversesqrt(r2);
      float c = dot(qn, uFixDir[j]);
      float oc = 1.0 - c;
      float cone = exp(-oc * uConeK) + uSpill * exp(-oc * uSpillK);
      if (cone < 1e-4) continue;
      L += uFixCol[j] * cone * phaseHG(dot(qn, -rd), uG) / pow(r2 + 0.35, uFalloff);
    }
    acc += L * haze(p) * dt;
  }
  outColor = vec4(acc, 1.0);
}`;

// Pass 2: upsample the soft volume (9-tap tent) and add the sharp fixtures:
// white-hot cores, tinted halos, horizontal lens streaks, glare when a
// fixture aims at the lens.
export const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
#define NF 12
uniform sampler2D uVolume;
uniform vec2 uVolTexel;
uniform vec2 uRes;          // output size in px
uniform float uPxScale;     // output px per reference px (768 wide)
uniform vec2 uFixScreen[NF];   // px, origin bottom-left
uniform float uFixFacing[NF];  // 0..1, 1 = aimed straight at the lens
uniform float uFixVisible[NF];
uniform float uFixStreak[NF];  // per-fixture streak length factor (seeded)
#define NS 24
uniform vec3 uSparkle[NS];      // screen px (x, y) + visibility
uniform vec3 uSparkleCol[NS];
uniform float uSparkleR, uSparkleI;
uniform vec3 uFixCol[NF];
uniform float uBeamGain;
uniform float uCoreWhite;
uniform float uCoreR, uCoreI, uHaloR, uHaloI, uFacingHalo, uFacingHaloR;
uniform float uStreakL, uStreakT, uStreakI, uFacingStreak;
uniform float uTime;                 // seconds (frame / fps)
uniform float uSmoke, uSmokeScale;   // fine drifting smoke texture on the beams
in vec2 vUv;
out vec4 outColor;
${NOISE}
void main() {
  vec2 o = uVolTexel;
  vec3 vol = texture(uVolume, vUv).rgb * 4.0
    + (texture(uVolume, vUv + vec2(o.x, 0)).rgb + texture(uVolume, vUv - vec2(o.x, 0)).rgb
     + texture(uVolume, vUv + vec2(0, o.y)).rgb + texture(uVolume, vUv - vec2(0, o.y)).rgb) * 2.0
    + texture(uVolume, vUv + o).rgb + texture(uVolume, vUv - o).rgb
    + texture(uVolume, vUv + vec2(o.x, -o.y)).rgb + texture(uVolume, vUv + vec2(-o.x, o.y)).rgb;
  vec2 px = vUv * uRes;
  // fine smoke wisps rising slowly through the beams (reference-px scale)
  // stretched sideways: the reference's haze lies in soft horizontal streaks
  vec2 sp = px / uPxScale * uSmokeScale * vec2(0.3, 1.0);
  vec3 q = vec3(sp.x, sp.y - uTime * 0.6, uTime * 0.3);
  float n = vnoise(q) * 0.55 + vnoise(q * 2.3 + 5.1) * 0.3 + vnoise(q * 5.1 + 2.7) * 0.15;
  vol *= max(0.0, 1.0 + uSmoke * (n - 0.5) * 2.0);
  vec3 col = vol / 16.0 * uBeamGain;
  for (int j = 0; j < NF; j++) {
    vec2 d = (px - uFixScreen[j]) / uPxScale;
    float r = length(d);
    float f = uFixFacing[j];
    vec3 tint = uFixCol[j];
    vec3 hot = mix(tint, vec3(1.0), uCoreWhite);
    float core = exp(-(r * r) / (uCoreR * uCoreR)) * uCoreI;
    float halo = exp(-r / uHaloR) * uHaloI + exp(-r / uFacingHaloR) * uFacingHalo * pow(f, 6.0);
    // two layered streaks of different length and softness per fixture
    float L1 = uStreakL * uFixStreak[j] * (1.0 + 0.6 * f);
    // aimed at the lens, the streaks thicken into a smeared band across the rig
    float T = uStreakT * (1.0 + 2.0 * f * f);
    float streak = (exp(-abs(d.y) / T) * exp(-pow(abs(d.x) / L1, 1.3))
      + 0.5 * exp(-abs(d.y) / (uStreakT * 2.5)) * exp(-abs(d.x) / (L1 * 0.45)))
      * uStreakI * (1.0 + uFacingStreak * pow(f, 4.0));
    col += (hot * core + tint * (halo + streak)) * uFixVisible[j];
  }
  for (int k = 0; k < NS; k++) {
    vec2 d = (px - uSparkle[k].xy) / uPxScale;
    float r2 = dot(d, d);
    col += uSparkleCol[k] * (exp(-r2 / (uSparkleR * uSparkleR)) + 0.15 * exp(-sqrt(r2) / (uSparkleR * 3.0))) * uSparkleI * uSparkle[k].z;
  }
  outColor = vec4(col, 1.0);
}`;

// Bloom: 13-tap downsample (Jimenez 2014) ...
export const DOWN_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel; // of the source
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 t = uTexel;
  vec3 a = texture(uSrc, vUv + t * vec2(-2, 2)).rgb, b = texture(uSrc, vUv + t * vec2(0, 2)).rgb, c = texture(uSrc, vUv + t * vec2(2, 2)).rgb;
  vec3 d = texture(uSrc, vUv + t * vec2(-2, 0)).rgb, e = texture(uSrc, vUv).rgb, f = texture(uSrc, vUv + t * vec2(2, 0)).rgb;
  vec3 g = texture(uSrc, vUv + t * vec2(-2, -2)).rgb, h = texture(uSrc, vUv + t * vec2(0, -2)).rgb, i = texture(uSrc, vUv + t * vec2(2, -2)).rgb;
  vec3 j = texture(uSrc, vUv + t * vec2(-1, 1)).rgb, k = texture(uSrc, vUv + t * vec2(1, 1)).rgb;
  vec3 l = texture(uSrc, vUv + t * vec2(-1, -1)).rgb, m = texture(uSrc, vUv + t * vec2(1, -1)).rgb;
  vec3 s = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  outColor = vec4(s, 1.0);
}`;

// ... and 3x3 tent upsample, added onto the next finer level.
export const UP_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uSrc;    // coarser (already accumulated) level
uniform sampler2D uBase;   // same-size downsampled level
uniform vec2 uTexel;       // of uSrc
uniform float uRadius;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 t = uTexel * uRadius;
  vec3 s = texture(uSrc, vUv).rgb * 4.0
    + (texture(uSrc, vUv + vec2(t.x, 0)).rgb + texture(uSrc, vUv - vec2(t.x, 0)).rgb + texture(uSrc, vUv + vec2(0, t.y)).rgb + texture(uSrc, vUv - vec2(0, t.y)).rgb) * 2.0
    + texture(uSrc, vUv + t).rgb + texture(uSrc, vUv - t).rgb + texture(uSrc, vUv + vec2(t.x, -t.y)).rgb + texture(uSrc, vUv + vec2(-t.x, t.y)).rgb;
  outColor = vec4(texture(uBase, vUv).rgb + s / 16.0, 1.0);
}`;

// Final: bloom mix, exposure, ACES filmic, sRGB, vignette, grain, dither.
export const FINAL_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uBloomNorm;
uniform float uExposure;
uniform float uVignette;
uniform float uSaturation;
uniform float uGrain;
uniform float uDither, uDitherCell;
uniform float uFrame;
uniform vec2 uRes;
in vec2 vUv;
out vec4 outColor;
vec3 aces(vec3 x) { // Narkowicz fit of ACES filmic
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 bloom = texture(uBloom, vUv).rgb * uBloomNorm;
  vec3 hdr = mix(scene, bloom, uBloomStrength) * uExposure;
  vec2 q = vUv - 0.5;
  hdr *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(q * vec2(1.0, 0.75)) * 1.4);
  vec3 c = aces(hdr);
  c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSaturation), 0.0);
  c = toSRGB(c);
  // Grain + dither keyed to pixel and frame; faded out in pure black so the
  // background stays exactly #000000.
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.004, 0.03, lum);
  vec2 cell = floor(vUv * uRes);
  float g = hash12(cell + uFrame * vec2(37.1, 17.3)) + hash12(cell * 1.7 + uFrame * vec2(11.9, 53.7)) - 1.0;
  // triangular dither in uDitherCell-px cells, strong enough to survive H.264 at CRF 16
  vec2 dcell = floor(vUv * uRes / uDitherCell);
  float dith = (hash12(dcell * 0.73 + uFrame * vec2(5.3, 91.7)) + hash12(dcell * 1.37 + uFrame * vec2(23.1, 7.9)) - 1.0) / 255.0 * uDither;
  c += (g * uGrain * sqrt(lum) + dith) * keep;
  outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
