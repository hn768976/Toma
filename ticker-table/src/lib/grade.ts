import { Effect, BlendFunction } from "postprocessing";
import { Color, Uniform, Vector3 } from "three";

/**
 * Display-space colour grade, applied after tone mapping:
 * black/white point, gamma, saturation and a shadow/highlight split tone.
 */
const frag = /* glsl */ `
uniform float uBlack;
uniform float uLift;
uniform float uWhite;
uniform float uGamma;
uniform float uSat;
uniform vec3 uShadow;
uniform vec3 uHigh;
vec3 g_lin2srgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 g_srgb2lin(vec3 s) { return mix(s / 12.92, pow(max((s + 0.055) / 1.055, 0.0), vec3(2.4)), step(0.04045, s)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 s = g_lin2srgb(inputColor.rgb);
  s = clamp((s - uBlack) / max(uWhite - uBlack, 1e-4), 0.0, 1.0);
  s = pow(s, vec3(uGamma));
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s = mix(vec3(l), s, uSat);
  vec3 tint = mix(uShadow, uHigh, smoothstep(0.1, 0.8, l));
  s *= tint;
  s = uLift + s * (1.0 - uLift); // output black level (milky blacks of the reference)
  outputColor = vec4(g_srgb2lin(s), inputColor.a);
}`;

const srgb = (hex: string) => {
  const c = new Color();
  c.setStyle(hex, "srgb-linear"); // keep the raw sRGB numbers (no conversion)
  return new Vector3(c.r, c.g, c.b);
};

export type GradeParams = {
  black: number;
  /** output black level, 0..1 display */
  lift: number;
  white: number;
  gamma: number;
  saturation: number;
  shadowTint: string;
  highlightTint: string;
};

export class GradeEffect extends Effect {
  constructor(p: GradeParams) {
    super("GradeEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["uBlack", new Uniform(p.black)],
        ["uLift", new Uniform(p.lift)],
        ["uWhite", new Uniform(p.white)],
        ["uGamma", new Uniform(p.gamma)],
        ["uSat", new Uniform(p.saturation)],
        ["uShadow", new Uniform(srgb(p.shadowTint))],
        ["uHigh", new Uniform(srgb(p.highlightTint))],
      ]),
    });
  }
}
