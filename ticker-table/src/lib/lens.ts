import { Effect } from "postprocessing";
import { Uniform } from "three";

/**
 * Radial lens distortion (k < 0 = barrel), applied as a UV remap in the final pass.
 * The scene is rendered with a slightly wider field of view (see overscanFor) so the
 * corners never sample outside the frame.
 * Distortion model (centred, in frame-height units): p_distorted = p * (1 + k |p|^2).
 */
const frag = /* glsl */ `
uniform float uK;
uniform float uAspect;
uniform float uOverscan;
void mainUv(inout vec2 uv) {
  vec2 pd = (uv - 0.5) * 2.0 * vec2(uAspect, 1.0);
  // invert p_d = p_u (1 + k r_u^2) with a few Newton steps
  vec2 pu = pd;
  for (int i = 0; i < 4; i++) {
    float r2 = dot(pu, pu);
    pu = pd / (1.0 + uK * r2);
  }
  pu *= uOverscan;
  uv = pu / (2.0 * vec2(uAspect, 1.0)) + 0.5;
}`;

/** scale factor between the rendered (wider) frame and the distorted output */
export const overscanFor = (k: number, aspect: number) => {
  // corner of the output in height units
  const rd2 = aspect * aspect + 1;
  let ru2 = rd2;
  for (let i = 0; i < 8; i++) ru2 = rd2 / Math.pow(1 + k * ru2, 2);
  const ru = Math.sqrt(ru2);
  return Math.min(1, Math.sqrt(rd2) / ru); // < 1 for barrel
};

export class LensEffect extends Effect {
  constructor(k: number, aspect: number) {
    super("LensEffect", frag, {
      uniforms: new Map<string, Uniform>([
        ["uK", new Uniform(k)],
        ["uAspect", new Uniform(aspect)],
        ["uOverscan", new Uniform(overscanFor(k, aspect))],
      ]),
    });
  }
}
