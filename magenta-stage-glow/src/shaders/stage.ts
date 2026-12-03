/**
 * Stage-glow fragment shader (WebGL 2 / GLSL ES 3.00).
 * All lighting is computed in linear light in full float precision, then encoded to sRGB once,
 * with a triangular ±1/255 dither (faded out at pure black/white) to prevent banding.
 */
export const MAX_POOLS = 5;

export const STAGE_FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 uRes;        // backing-store pixels
uniform vec2 uCompRes;    // composition pixels (3840x2160)
uniform float uFrame;

uniform float uPools[${MAX_POOLS * 8}]; // cx cy pa pb pc r g b
uniform float uPoolCount;

uniform vec3 uBase;       // ambient fill (linear)
uniform vec2 uSide;       // side darkening: amount, exponent
uniform vec3 uTopCore;  uniform vec2 uTopCoreSize;   // colour, (half-width, height) in frame-height units
uniform vec3 uTopHalo;  uniform vec2 uTopHaloSize;
uniform vec3 uBotCore;  uniform vec2 uBotCoreSize;
uniform vec3 uBotHalo;  uniform vec2 uBotHaloSize;
uniform float uPal[9];    // linear-light palette matrix (column-major)
uniform float uExposure;
uniform float uDither;    // in 1/255 units
uniform float uGrain;     // film grain std-dev in 1/255 units (0 = clean, like the reference)

out vec4 outColor;

float hash13(vec3 p3) {
  p3 = fract(p3 * .1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 encodeSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 strip(float dx, float dy, vec3 col, vec2 size) {
  float a = dx / size.x, b = dy / size.y;
  return col * exp(-0.5 * (a * a + b * b));
}

void main() {
  // frame coordinates: x 0..1 left->right, y 0..1 top->bottom (same as the analysis tools)
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uCompRes.x / uCompRes.y;

  vec3 acc = uBase;
  for (int k = 0; k < ${MAX_POOLS}; k++) {
    if (float(k) >= uPoolCount) break;
    int o = k * 8;
    float dx = (uv.x - uPools[o]) * aspect;
    float dy = uv.y - uPools[o + 1];
    float q = uPools[o + 2] * dx * dx + 2.0 * uPools[o + 3] * dx * dy + uPools[o + 4] * dy * dy;
    acc += vec3(uPools[o + 5], uPools[o + 6], uPools[o + 7]) * exp(-0.5 * q);
  }
  float side = clamp(1.0 - uSide.x * pow(abs(2.0 * uv.x - 1.0), uSide.y), 0.0, 1.0);
  vec3 L = side * acc;

  float sx = (uv.x - 0.5) * aspect;
  L += strip(sx, uv.y, uTopCore, uTopCoreSize) + strip(sx, uv.y, uTopHalo, uTopHaloSize);
  L += strip(sx, 1.0 - uv.y, uBotCore, uBotCoreSize) + strip(sx, 1.0 - uv.y, uBotHalo, uBotHaloSize);

  mat3 pal = mat3(uPal[0], uPal[1], uPal[2], uPal[3], uPal[4], uPal[5], uPal[6], uPal[7], uPal[8]);
  L = max(pal * L, 0.0) * uExposure;

  vec3 s = encodeSRGB(L);
  // composition-pixel coordinates so the noise pattern does not depend on render scale
  vec2 cp = floor(gl_FragCoord.xy * (uCompRes.x / uRes.x));
  float n1 = hash13(vec3(cp, mod(uFrame, 997.0) + 1.0));
  float n2 = hash13(vec3(cp + 17.0, mod(uFrame, 997.0) + 7.0));
  float tri = n1 + n2 - 1.0;                    // triangular, -1..1
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.0, 2.0 / 255.0, lum) * (1.0 - smoothstep(253.0 / 255.0, 1.0, lum));
  s += keep * (tri * uDither + (n1 - 0.5) * 3.4641 * uGrain) / 255.0;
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
