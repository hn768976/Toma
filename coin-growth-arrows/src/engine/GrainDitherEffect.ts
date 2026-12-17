import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

// Final-pass film grain + ±1/255 dither, both seeded from the frame number (no clock).
// Grain and dither fade out in pure black and pure white so clean backgrounds stay clean.
const fragmentShader = /* glsl */ `
uniform float uFrame;
uniform float uGrain;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 px = floor(gl_FragCoord.xy);
  float n1 = hash12(px + vec2(uFrame * 17.31, uFrame * 3.7));
  float n2 = hash12(px.yx + vec2(11.0 + uFrame * 7.13, 5.0));
  vec3 c = max(inputColor.rgb, 0.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.0, 0.004, l) * (1.0 - smoothstep(0.996, 1.0, l));
  // work in display (gamma) space so grain and dither are perceptually even
  vec3 s = pow(c, vec3(1.0 / 2.2));
  s += (n1 - 0.5) * uGrain * keep;
  s += (n1 + n2 - 1.0) * (1.0 / 255.0) * keep;
  outputColor = vec4(pow(max(s, 0.0), vec3(2.2)), inputColor.a);
}
`;

export class GrainDitherEffect extends Effect {
  constructor(grain: number) {
    super("GrainDitherEffect", fragmentShader, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, Uniform>([
        ["uFrame", new Uniform(0)],
        ["uGrain", new Uniform(grain)],
      ]),
    });
  }
  setFrame(frame: number) {
    (this.uniforms.get("uFrame") as Uniform<number>).value = frame % 997;
  }
}
