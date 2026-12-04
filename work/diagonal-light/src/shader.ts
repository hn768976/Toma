export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;            // drawing-buffer size in px
uniform sampler2D uField;     // GW x GH light field for this frame (R32F, texelFetch)
uniform ivec2 uGrid;
uniform vec3 uRamp[8];        // colour ramp, linear-in-sRGB-code-values
uniform vec3 uHot;            // hot-spot colour the brightest light blends towards
uniform float uHotStart;
uniform float uFrame;

uniform float uAngle, uStripW, uJitter, uQuant, uSlide, uGainVar, uSeed;
uniform float uHaze;
uniform float uExposure, uOffset, uGamma, uEdgeAmt, uEdgeW, uEdgeSoft, uVignette, uDither, uGrain;

out vec4 outColor;

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float hashI(int i) { return float(pcg(uint(i + 100000) ^ (uint(uSeed) * 2654435761u))) / 4294967295.0; }
float hashI2(int i) { return float(pcg(uint(i + 300000) * 3u + uint(uSeed))) / 4294967295.0; }
float hashPix(vec2 p, float f) {
  uint x = uint(p.x) + 8192u * uint(p.y);
  return float(pcg(x ^ pcg(uint(f) + 17u))) / 4294967295.0;
}

float fetchF(int x, int y) {
  x = clamp(x, 0, uGrid.x - 1); y = clamp(y, 0, uGrid.y - 1);
  return texelFetch(uField, ivec2(x, y), 0).r;
}
// Catmull-Rom weights (interpolating cubic: passes through the measured grid values)
vec4 bspl(float t) {
  float t2 = t * t, t3 = t2 * t;
  return vec4(-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1.0, -1.5 * t3 + 2.0 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2);
}
// Smooth bicubic sample of the light field at screen uv (0..1, y down).
float field(vec2 uv) {
  vec2 g = uv * vec2(uGrid) - 0.5;
  vec2 i = floor(g); vec2 f = g - i;
  vec4 wx = bspl(f.x), wy = bspl(f.y);
  float acc = 0.0;
  for (int y = 0; y < 4; y++) {
    float row = 0.0;
    for (int x = 0; x < 4; x++) row += wx[x] * fetchF(int(i.x) + x - 1, int(i.y) + y - 1);
    acc += wy[y] * row;
  }
  return acc;
}

float aspect() { return uRes.x / uRes.y; }
// p: centred coords in frame-height units, y up.
float lightAt(vec2 p) { return field(vec2(0.5 + p.x / aspect(), 0.5 - p.y)); }

float bnd(int j) { return (float(j) + (hashI(j) - 0.5) * uJitter) * uStripW; }

// Light inside strip k (centre vc) at pixel (u, v).
float stripLight(int k, float u, float v, float vc, vec2 du, vec2 dv) {
  float slide = (hashI2(k) - 0.5) * 2.0 * uSlide;
  float gain = 1.0 + (hashI2(k + 7777) - 0.5) * 2.0 * uGainVar;
  float vq = mix(v, vc, uQuant);
  return gain * lightAt(du * (u + slide) + dv * vq);
}

vec3 ramp(float k) {
  // above 1.0 the last segment is extended a little (rare hot spots), as in the reference
  float hot = smoothstep(uHotStart, 1.15, k);
  k = clamp(k, 0.0, 1.0) * 7.0;
  int i = int(min(floor(k), 6.0));
  return mix(mix(uRamp[i], uRamp[i + 1], k - float(i)), uHot, hot);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;            // y up, height = 1
  vec2 du = vec2(cos(uAngle), sin(uAngle));          // along the panel edges
  vec2 dv = vec2(-du.y, du.x);                       // across them
  float u = dot(p, du), v = dot(p, dv);

  int j0 = int(floor(v / uStripW));
  int k = j0;
  for (int t = -1; t <= 1; t++) {
    if (bnd(j0 + t) <= v && v < bnd(j0 + t + 1)) k = j0 + t;
  }
  float b0 = bnd(k), b1 = bnd(k + 1);
  float d0 = v - b0, d1 = b1 - v;
  bool upper = d1 < d0;
  int nb = upper ? k + 1 : k - 1;
  float d = min(d0, d1);

  float Lk = stripLight(k, u, v, 0.5 * (b0 + b1), du, dv);
  float Ln = stripLight(nb, u, v, 0.5 * (bnd(nb) + bnd(nb + 1)), du, dv);

  float w = 0.5 + 0.5 * smoothstep(0.0, uEdgeSoft, d);
  float L = mix(Ln, Lk, w);
  // bevel: the brighter side of a step gets a thin highlight, the darker side a thin shadow
  L += uEdgeAmt * (Lk - Ln) * exp(-d / uEdgeW) * smoothstep(0.0, uEdgeSoft * 0.5, d);

  // haze: let the unstripped light spill over the strip edges (soft, milky glow)
  L = mix(L, lightAt(p), uHaze);

  // vignette (optional extra)
  vec2 q = frag / uRes - 0.5;
  L *= 1.0 - uVignette * dot(q, q) * 2.0;

  float kk = max(L * uExposure + uOffset, 0.0);
  kk = pow(kk, uGamma);
  vec3 col = ramp(kk);

  // triangular dither (+/- 1 code value) and optional grain, both seeded by pixel + frame
  float n1 = hashPix(frag, uFrame), n2 = hashPix(frag + 4096.0, uFrame);
  col += (n1 + n2 - 1.0) * uDither;
  // grain mostly in blue, like the reference's sensor/compression noise
  float n3 = hashPix(frag + 9000.0, uFrame);
  col += vec3(0.25, 0.45, 1.0) * (n3 - 0.5) * uGrain * smoothstep(0.0, 0.08, dot(col, vec3(0.333)));
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
