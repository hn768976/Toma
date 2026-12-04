import { Effect, BlendFunction } from "postprocessing";

/**
 * +-1/255 ordered (blue-ish hash) dither, last effect of the final pass, against banding
 * in soft gradients. Static pattern (not time based) so it never flickers; skipped on
 * pure black / pure white so keyed backgrounds stay exact.
 */
const frag = /* glsl */ `
float ditherHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 lin2srgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 srgb2lin(vec3 s) { return mix(s / 12.92, pow(max((s + 0.055) / 1.055, 0.0), vec3(2.4)), step(0.04045, s)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 s = lin2srgb(inputColor.rgb); // dither in display space: exactly +-1/255
  float d = (ditherHash(floor(uv * resolution)) - 0.5) * (2.0 / 255.0);
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float keep = step(1.5 / 255.0, l) * step(l, 253.5 / 255.0);
  outputColor = vec4(srgb2lin(s + d * keep), inputColor.a);
}`;

export class DitherEffect extends Effect {
  constructor() {
    super("DitherEffect", frag, { blendFunction: BlendFunction.NORMAL });
  }
}
