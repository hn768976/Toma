import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

/**
 * Unsharp mask (5-tap cross); a negative amount softens instead (used by hud-tunnel).
 * this restores the edge contrast that the soft DOF/AA chain takes away.
 * Runs in its own EffectPass (it samples neighbouring pixels).
 */
const frag = /* glsl */ `
uniform float uAmount;
uniform float uRadius;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 t = texelSize * uRadius;
  vec3 blur = (texture2D(inputBuffer, uv + vec2(t.x, 0.0)).rgb + texture2D(inputBuffer, uv - vec2(t.x, 0.0)).rgb +
               texture2D(inputBuffer, uv + vec2(0.0, t.y)).rgb + texture2D(inputBuffer, uv - vec2(0.0, t.y)).rgb) * 0.25;
  outputColor = vec4(max(inputColor.rgb + uAmount * (inputColor.rgb - blur), 0.0), inputColor.a);
}`;

export class SharpenEffect extends Effect {
  constructor(amount: number, radius: number) {
    super("SharpenEffect", frag, {
      blendFunction: BlendFunction.SET,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["uAmount", new Uniform(amount)],
        ["uRadius", new Uniform(radius)],
      ]),
    });
  }
}
