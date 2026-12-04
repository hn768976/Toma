// Cell-field fragment shader (WebGL 2 / GLSL ES 3.00).
// Anisotropic, multiplicatively weighted Voronoi distance field: dark at each seed, rising toward cell borders,
// a soft bright ridge where two cells meet. Computed in fp32 in one pass, dithered
// at output.
export const MAX_SEEDS = 10;
export const N_RAMP = 15;
export const N_SPECKS = 3;
export const SPECK_LIFE = 24; // frames

export const CELLS_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uFrame;
uniform float uTime;

uniform vec3 uSeeds[${MAX_SEEDS}];   // x, y (frame units: x 0..16/9, y 0..1 from top), weight
uniform float uAx;        // horizontal stretch of the distance metric
uniform float uS;         // distance scale of the darkening around a seed
uniform float uWr;        // ridge width
uniform float uRidge;     // ridge brightness
uniform float uLo;        // luminance at a seed
uniform float uHi;        // luminance far from seeds

// camera: zoom about a centre, roll (radians), centre offset (frame units)
uniform float uZoom;
uniform float uRoll;
uniform vec2 uCamCentre;

uniform float uRampL[${N_RAMP}];
uniform vec3 uRampC[${N_RAMP}];

uniform float uRidgeSharp;  // soft glow along the borders (wider than the fitted line)
uniform float uRidgeSharpW;
uniform float uRidgeWidthMul; // widens the fitted hairline into a soft seam
uniform float uMottle;
uniform float uRidgeVar;    // brightness variation along the borders (0..1)      // smoky, low-contrast variation inside cells
uniform float uBend;        // amplitude of the low-frequency bend (frame heights)
uniform float uWarp;        // gentle domain warp, keeps borders organic
uniform float uSmoothK;     // smooth-min radius: rounds the brightness crest along borders
uniform float uGrain;
uniform float uVignette;
uniform float uExposure;
uniform float uSpecks;      // brightness of the tiny drifting dust specks (0 = none)
uniform float uSpeckSize;   // speck radius (frame heights)

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}

vec3 ramp(float L) {
  if (L <= uRampL[0]) return uRampC[0] * (L / max(uRampL[0], 1e-4));
  for (int i = 1; i < ${N_RAMP}; i++) {
    if (L <= uRampL[i]) {
      float t = (L - uRampL[i - 1]) / (uRampL[i] - uRampL[i - 1]);
      return mix(uRampC[i - 1], uRampC[i], t);
    }
  }
  return uRampC[${N_RAMP - 1}];
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(frag.x / uRes.y, 1.0 - frag.y / uRes.y); // y from top, x 0..aspect
  // camera
  vec2 c = vec2(aspect * 0.5, 0.5);
  vec2 q = (p - c) / uZoom;
  float cs = cos(uRoll), sn = sin(uRoll);
  q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
  p = q + c + uCamCentre;
  vec2 pw = p; // field position before the warp (specks live here)
  // low-frequency bend: turns the straight Voronoi bisectors into long curved arcs
  p += uBend * 2.0 * (vec2(vnoise2(p * 1.4 + 5.0 + uTime * 0.05), vnoise2(p * 1.4 + 23.0 - uTime * 0.04)) - 0.5);
  // gentle warp
  p += uWarp * (vec2(vnoise2(p * 2.1 + uTime * 0.15), vnoise2(p * 2.1 + 17.0 - uTime * 0.12)) - 0.5);

  float F1 = 1e9;
  int i1 = 0;
  float dist[${MAX_SEEDS}];
  for (int i = 0; i < ${MAX_SEEDS}; i++) {
    vec2 d = p - uSeeds[i].xy;
    d.x /= uAx;
    float dd = length(d) / uSeeds[i].z;
    dist[i] = dd;
    if (dd < F1) { F1 = dd; i1 = i; }
  }
  // second-nearest, ignoring seeds that sit on top of the nearest one (they would
  // draw a false border through the middle of a cell)
  float F2 = 1e9;
  int i2 = 0;
  vec2 s1 = uSeeds[i1].xy;
  for (int i = 0; i < ${MAX_SEEDS}; i++) {
    vec2 ds = uSeeds[i].xy - s1;
    ds.x /= uAx;
    if (i != i1 && length(ds) > 0.18 && dist[i] < F2) { F2 = dist[i]; i2 = i; }
  }
  // smooth minimum (log-sum-exp) of the distances, relative to F1 for precision
  // darkness distance: tiny cells (weight < 0.45, growing or shrinking) are
  // softened so they don't punch a dark dot into the field
  float dk[${MAX_SEEDS}];
  float D1 = 1e9;
  for (int i = 0; i < ${MAX_SEEDS}; i++) {
    float w = uSeeds[i].z;
    dk[i] = dist[i] * w / max(w, 0.45) + 1.5 * max(0.45 - w, 0.0);
    D1 = min(D1, dk[i]);
  }
  float acc = 0.0;
  for (int i = 0; i < ${MAX_SEEDS}; i++) acc += exp(-(dk[i] - D1) / uSmoothK);
  float F1s = max(D1 - uSmoothK * log(acc), 0.0);
  float L = uLo + (uHi - uLo) * (1.0 - exp(-(F1s / uS) * (F1s / uS)));
  // border light: a thin line plus a soft glow; faded for tiny (growing/shrinking) cells
  float e = F2 - F1;
  float wmin = min(uSeeds[i1].z, uSeeds[i2].z);
  // ...and in the dark zone close to a cell centre (lines there read as clutter)
  float ridgeFade = smoothstep(0.25, 0.6, wmin) * smoothstep(0.1, 0.3, F1s);
  // uneven, wispy brightness along each border
  ridgeFade *= 1.0 - uRidgeVar + 2.0 * uRidgeVar * vnoise2(p * 4.3 + uTime * 0.1);
  float wr = uWr * uRidgeWidthMul;
  // the thin core line shows only between full-size cells and where the glow is already bright
  float lineFade = ridgeFade * smoothstep(0.45, 0.85, wmin) * smoothstep(0.22, 0.55, L);
  L += lineFade * uRidge * exp(-(e / wr) * (e / wr));
  L += ridgeFade * uRidgeSharp * exp(-(e / uRidgeSharpW) * (e / uRidgeSharpW));
  // smoky mottling: two octaves of slow noise, strongest in the dark interiors
  float m = vnoise2(p * 3.1 + vec2(uTime * 0.05, -uTime * 0.04)) * 0.65 + vnoise2(p * 9.0 - uTime * 0.08) * 0.35;
  L += uMottle * (m - 0.5) * (1.0 - smoothstep(0.15, 0.45, L));
  L *= uExposure;

  vec3 col = ramp(L);
  // dust specks: ${N_SPECKS} slots, each shows a tiny pale-cyan dot for ${SPECK_LIFE} frames at a
  // hashed position, then moves on; they fade in over the first seconds like the reference's
  float sp = 0.0;
  for (int i = 0; i < ${N_SPECKS}; i++) {
    float fi = float(i);
    float tt = uFrame + fi * ${(SPECK_LIFE / N_SPECKS).toFixed(3)};
    float n = floor(tt / ${SPECK_LIFE}.0);
    float ph = fract(tt / ${SPECK_LIFE}.0);
    vec2 pos = vec2(hash12(vec2(fi * 7.1 + 3.0, n * 1.37 + 11.0)) * aspect, hash12(vec2(n * 2.13 + 5.0, fi * 3.7 + 1.0)));
    pos += vec2(0.004, -0.002) * ph * ${SPECK_LIFE}.0 / 30.0; // slow drift
    vec2 dp = (pw - pos) * uZoom;  // size stays the same on screen
    float r2 = dot(dp, dp) / (uSpeckSize * uSpeckSize);
    sp += sin(3.14159 * ph) * exp(-r2);
  }
  col += uSpecks * smoothstep(20.0, 70.0, uFrame) * sp * vec3(0.78, 0.97, 0.95);
  vec2 v = vec2(frag.x / uRes.x, frag.y / uRes.y) - 0.5;
  col *= 1.0 - uVignette * smoothstep(0.25, 0.75, dot(v, v) * 2.0);
  float g = hash12(frag + vec2(uFrame * 37.0, uFrame * 17.0)) + hash12(frag * 1.37 + uFrame * 11.0) - 1.0;
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += g * uGrain * smoothstep(0.0, 0.03, lum);
  float dth = (hash12(frag + 0.5 + uFrame * 3.1) + hash12(frag.yx + 1.7 + uFrame * 5.3) - 1.0) / 255.0;
  outColor = vec4(clamp(col + dth, 0.0, 1.0), 1.0);
}
`;
