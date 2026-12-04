import { Effect, BlendFunction } from "postprocessing";
import { Uniform } from "three";

/**
 * Frame-seeded film grain (a hash of pixel position and frame number - no clock).
 * Faded out in pure black so black stays black. Runs in the final pass.
 */
const frag = /* glsl */ `
uniform float uFrame;
uniform float uAmount;
uniform float uSize;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 lin2srgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 srgb2lin(vec3 s) { return mix(s / 12.92, pow(max((s + 0.055) / 1.055, 0.0), vec3(2.4)), step(0.04045, s)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 s = lin2srgb(inputColor.rgb); // grain is measured/added in display space
  vec2 px = floor(uv * resolution / uSize);
  float f = mod(uFrame, 997.0);
  float n = hash12(px + vec2(f * 17.13, f * 9.71)) + hash12(px * 1.7 + vec2(f * 3.1, f * 21.7)) - 1.0;
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float fade = smoothstep(0.0, 0.06, l) * (1.0 - smoothstep(0.94, 1.0, l));
  outputColor = vec4(srgb2lin(s + n * uAmount * fade), inputColor.a);
}`;

export class GrainEffect extends Effect {
  constructor(amount: number, size = 1) {
    super("GrainEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["uFrame", new Uniform(0)],
        ["uAmount", new Uniform(amount)],
        ["uSize", new Uniform(size)],
      ]),
    });
  }
  setFrame(f: number) {
    (this.uniforms.get("uFrame") as Uniform<number>).value = f;
  }
}
