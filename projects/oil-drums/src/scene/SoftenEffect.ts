import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import * as THREE from "three";

// Lens softness: a small 9-tap gaussian. The radius is given in pixels of a
// 1080p frame and scaled with the output height, so 1080p and 4K renders
// get the same softness relative to the frame.
const fragment = /* glsl */ `
uniform float uRadius;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 t = texelSize * uRadius * (resolution.y / 1080.0);
  vec4 c = texture2D(inputBuffer, uv) * 0.25;
  c += texture2D(inputBuffer, uv + vec2(t.x, 0.0)) * 0.125;
  c += texture2D(inputBuffer, uv - vec2(t.x, 0.0)) * 0.125;
  c += texture2D(inputBuffer, uv + vec2(0.0, t.y)) * 0.125;
  c += texture2D(inputBuffer, uv - vec2(0.0, t.y)) * 0.125;
  c += texture2D(inputBuffer, uv + t) * 0.0625;
  c += texture2D(inputBuffer, uv - t) * 0.0625;
  c += texture2D(inputBuffer, uv + vec2(t.x, -t.y)) * 0.0625;
  c += texture2D(inputBuffer, uv + vec2(-t.x, t.y)) * 0.0625;
  outputColor = c;
}
`;

export class SoftenEffect extends Effect {
  constructor(radius = 0.7) {
    super("SoftenEffect", fragment, {
      blendFunction: BlendFunction.SRC,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([["uRadius", new THREE.Uniform(radius)]]),
    });
  }
}
