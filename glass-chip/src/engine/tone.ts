// Tone curve shared by the shaders (GLSL) and the config (JS), so colours can be
// written as *display* values (0..255, what you measure on screen) and turned
// into the scene-linear values that produce them after tone mapping.
//
// Curve: exposure -> ACES filmic (Narkowicz fit) -> sRGB encode.

const acesFwd = (x: number) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);

const acesInv = (y: number) => {
  // y(x(2.43x+0.59)+0.14) = x(2.51x+0.03)  ->  a x^2 + b x + c = 0
  const a = 2.43 * y - 2.51;
  const b = 0.59 * y - 0.03;
  const c = 0.14 * y;
  if (Math.abs(a) < 1e-9) return -c / b;
  const d = Math.sqrt(Math.max(0, b * b - 4 * a * c));
  const r1 = (-b - d) / (2 * a);
  const r2 = (-b + d) / (2 * a);
  return r1 >= 0 ? r1 : r2;
};

const srgbToLin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
export const linToSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

/** display value 0..255 -> scene-linear radiance (before exposure). */
export const D = (v255: number, exposure = 1) => {
  const y = Math.min(0.995, Math.max(0, v255 / 255));
  return acesInv(srgbToLin(y)) / exposure;
};
/** scene-linear -> display 0..255 (for checks). */
export const toDisplay = (x: number, exposure = 1) => 255 * linToSrgb(Math.min(1, acesFwd(x * exposure)));

export const GLSL_TONE = /* glsl */ `
vec3 acesFitted(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 linearToSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
`;
