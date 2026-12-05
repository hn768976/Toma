// Aurora curtain fragment shader (WebGL 2 / GLSL ES 3.00).
// Everything is computed in fp32 in a single pass (no intermediate 8-bit buffers),
// then dithered by +-1/255 at output, so soft gradients don't band.
export const N_CP = 10; // control points per curtain layer
export const N_RAMP = 14; // colour ramp stops
export const N_GAIN = 56; // per-column brightness gain samples

export const AURORA_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uFrame;
uniform float uTime;

// curtain layers: lower-edge height (0 top .. 1 bottom, >1 below frame) and brightness
uniform float uEdge0[${N_CP}];
uniform float uAmp0[${N_CP}];
uniform float uEdge1[${N_CP}];
uniform float uAmp1[${N_CP}];
uniform vec3 uProfile;      // up, down, peak (frame-height units)
uniform float uUpScale;     // <1 = rays fade faster upward
uniform float uShadowSat;   // saturation kept where there is little curtain light
uniform float uUnderGlow;   // long soft tail of light below the curtain's edge
uniform float uGain[${N_GAIN}]; // per-column brightness gain (fit)
uniform float uGainAmt;     // 0 = ignore gain, 1 = full
uniform float uGainMax;     // cap, avoids single clipped hotspots

// rays
uniform float uRayContrast; // 0 = smooth band, 1 = fully streaked
uniform float uRayScale;    // base ray frequency across the frame width
uniform float uRayDrift;    // leftward drift of the ray pattern (frame widths per second, measured from the reference)
uniform float uRayTilt;     // ray lean, as a factor of the edge slope
uniform float uRayHeightVar;// variation of ray height
uniform float uFineRays;    // share of the fine vertical ray comb

// background (top, mid, bottom) and luminance at those heights
uniform vec3 uBgTop;
uniform vec3 uBgMid;
uniform vec3 uBgBot;
uniform float uBgL[9];      // per-ninth background luminance (fit)

// luminance -> colour ramp (measured from the reference)
uniform float uRampL[${N_RAMP}];
uniform vec3 uRampC[${N_RAMP}];
uniform vec3 uHighTint;     // tint added to the upper, dimmer parts of the rays
uniform float uHighTintAmt;

// look
uniform float uExposure;
uniform float uShoulder;    // highlight roll-off level (luminance units)
uniform float uVeil;        // grey haze lifted over the curtain glow
uniform vec3 uVeilColor;
uniform float uHalo;        // share of emission spread as a wide soft halo
uniform float uGrain;
uniform float uVignette;

// ---------- noise ----------
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(float x) {
  float i = floor(x); float f = fract(x);
  float u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(hash11(i), hash11(i + 1.0), u);
}
float vnoise2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}

// ---------- curves ----------
float cpAt(float arr[${N_CP}], int i) { return arr[clamp(i, 0, ${N_CP - 1})]; }
float catmull(float arr[${N_CP}], float x) {
  float pos = (x + 0.1) / 1.2 * float(${N_CP - 1});
  int i = int(clamp(floor(pos), 0.0, float(${N_CP - 2})));
  float t = pos - float(i);
  float p0 = cpAt(arr, i - 1), p1 = cpAt(arr, i), p2 = cpAt(arr, i + 1), p3 = cpAt(arr, i + 2);
  return 0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t * t * t);
}

float profile(float d, vec3 pr) {
  float q = d - pr.z;
  // rounded corner at the peak so the edge has no hard crease
  const float k = 0.035;
  return q >= 0.0 ? exp(-(sqrt(q * q + k * k) - k) / pr.x)
                  : mix(exp(-(q / pr.y) * (q / pr.y)), exp(q / 0.3), uUnderGlow);
}

float gainAt(float x) {
  float p = clamp(x * float(${N_GAIN}) - 0.5, 0.0, float(${N_GAIN - 1}));
  int i = int(floor(p));
  int j = min(i + 1, ${N_GAIN - 1});
  float f = p - float(i);
  f = f * f * (3.0 - 2.0 * f);
  return mix(1.0, min(mix(uGain[i], uGain[j], f), uGainMax), uGainAmt);
}

// streak pattern, mean ~1; it changes shape slowly so rays persist while they drift
float rays(float x, float t, float seed) {
  float s = uRayScale;
  float n = 0.0;
  n += 0.50 * vnoise2(vec2(x * s + seed, t * 0.12));
  n += 0.30 * vnoise2(vec2(x * s * 2.3 + seed * 1.7, t * 0.2 + 3.1));
  n += 0.20 * vnoise2(vec2(x * s * 5.1 + seed * 2.9, t * 0.3 + 7.3));
  // sharpen into streaks; E[pow(n,2.2)*k] ~ 1
  float r = pow(clamp(n, 0.0, 1.0), 2.2) * 3.6;
  return mix(1.0, r, uRayContrast);
}

float layer(float x, float y, float t, float edgeArr[${N_CP}], float ampArr[${N_CP}], float seed, out float hOut) {
  // Same geometry as scripts/fit-curtain.py: rays lean toward the side where the
  // edge rises, so each pixel samples the curtain at the foot of its ray (x0).
  float e = catmull(edgeArr, x);
  float slope = (catmull(edgeArr, x + 0.15) - catmull(edgeArr, x - 0.15)) / 0.3;
  slope = 1.0 * tanh(slope / 1.0);   // capped lean: steep edges must not fold rays over
  float hh = 0.5 * (1.0 - exp(-max(e - y, 0.0) / 0.5));
  float x0 = x + uRayTilt * slope * hh;
  float e0 = catmull(edgeArr, x0);
  float a = max(catmull(ampArr, x0), 0.0);
  // fine wobble on the edge
  e0 += 0.012 * (vnoise((x0 + t * uRayDrift) * 9.0 + seed + t * 0.2) - 0.5);
  float h = e0 - y;                          // height above the edge
  float xr = x0 + t * uRayDrift;
  // broad ray clusters and the fine comb of thin rays both follow the curtain's lean,
  // so ray tops don't form a sawtooth against a diagonal edge
  float rv = mix(rays(xr, t, seed), rays(xr * 2.0, t, seed + 31.0), uFineRays);
  // each ray reaches its own height
  float hv = 1.0 + uRayHeightVar * (vnoise(xr * uRayScale * 0.7 + seed * 5.0) - 0.5) * 2.0;
  vec3 pr = vec3(uProfile.x * hv * uUpScale, uProfile.y, uProfile.z);
  float core = profile(h, pr);
  float halo = profile(h, uProfile);
  hOut = h;
  return a * mix(core * rv, halo, uHalo);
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

float bgLum(float y) {
  float p = clamp(y * 9.0 - 0.5, 0.0, 8.0);
  int i = int(floor(p));
  int j = min(i + 1, 8);
  return mix(uBgL[i], uBgL[j], p - float(i));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float x = frag.x / uRes.x;
  float y = 1.0 - frag.y / uRes.y;   // 0 at top
  float t = uTime;

  float h0, h1;
  float E = layer(x, y, t, uEdge0, uAmp0, 11.0, h0) + layer(x, y, t, uEdge1, uAmp1, 47.0, h1);
  E *= gainAt(x);
  E *= uExposure;
  // soft highlight roll-off: lifts the mids, keeps cores from clipping
  E = uShoulder * (1.0 - exp(-E / uShoulder));

  vec3 bg = y < 0.5 ? mix(uBgTop, uBgMid, y / 0.5) : mix(uBgMid, uBgBot, (y - 0.5) / 0.5);
  float bl = bgLum(y);
  float L = bl + E;
  vec3 col = bg + (ramp(L) - ramp(bl));
  // neutral, charcoal darks: desaturate where the curtain light is faint
  float lc = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lc), col, mix(uShadowSat, 1.0, smoothstep(0.02, 0.2, E)));
  // upper parts of the rays lean toward the high tint
  float up = smoothstep(0.05, 0.45, h0) * clamp(E * 4.0, 0.0, 1.0);
  col = mix(col, col * uHighTint, up * uHighTintAmt);

  // haze veil: a desaturated wide glow around the curtain, lifting the darks
  vec3 wpr = vec3(uProfile.x * 2.2, uProfile.y * 3.0, uProfile.z);
  float wide = max(catmull(uAmp0, x), 0.0) * profile(catmull(uEdge0, x) - y, wpr)
             + max(catmull(uAmp1, x), 0.0) * profile(catmull(uEdge1, x) - y, wpr);
  col += uVeil * uVeilColor * wide * gainAt(x);

  // vignette (corner darkening, multiplicative)
  vec2 c = vec2(x, y) - 0.5;
  col *= 1.0 - uVignette * smoothstep(0.25, 0.75, dot(c, c) * 2.0);

  // film grain: hash of pixel + frame, faded out in pure black
  float g = hash12(frag + vec2(uFrame * 37.0, uFrame * 17.0)) + hash12(frag * 1.37 + uFrame * 11.0) - 1.0;
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += g * uGrain * smoothstep(0.0, 0.03, lum);

  // +-1/255 triangular dither
  float dth = (hash12(frag + 0.5 + uFrame * 3.1) + hash12(frag.yx + 1.7 + uFrame * 5.3) - 1.0) / 255.0;
  col += dth;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
