import { BlendFunction, Effect } from "postprocessing";
import { Uniform, Vector3 } from "three";

// Exposure in front of the tone curve (postprocessing's ToneMappingEffect has no exposure input).
export class ExposureEffect extends Effect {
  constructor(exposure: number, grade: [number, number, number] = [1, 1, 1]) {
    super(
      "ExposureEffect",
      `uniform float uExposure; uniform vec3 uGrade;
       void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
         outputColor = vec4(inputColor.rgb * uExposure * uGrade, inputColor.a);
       }`,
      {
        blendFunction: BlendFunction.SRC,
        uniforms: new Map<string, Uniform>([
          ["uExposure", new Uniform(exposure)],
          ["uGrade", new Uniform(new Vector3(...grade))],
        ]),
      },
    );
  }
  setExposure(v: number) {
    (this.uniforms.get("uExposure") as Uniform<number>).value = v;
  }
}
