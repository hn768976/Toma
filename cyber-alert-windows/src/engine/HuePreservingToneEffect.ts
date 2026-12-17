import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

// Hue-preserving tone curve. A filmic curve (ACES, AgX) or Khronos Neutral pulls every
// bright saturated colour towards white, so a 5× emissive red shows as pink and the cyan
// glass shifts to teal. Here the curve is applied to the brightest channel only and the
// colour is scaled with it, so hue and saturation survive: a hot red stays red, and its
// HDR energy still feeds the bloom (which runs before this pass). A small, late roll-off
// to white keeps the very hottest pixels (glass rims, bloom cores) from looking flat.
const fragmentShader = /* glsl */ `
uniform float uExposure;
uniform float uKnee;   // linear value where the shoulder starts (below it: identity)
uniform float uWhite;  // 0..1, how far the hottest pixels drift towards white
uniform float uWhiteStart;
uniform float uWhiteEnd;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb * uExposure, 0.0);
  float m = max(max(c.r, c.g), c.b);
  float k = uKnee;
  // shoulder: identity up to k, then an exponential approach to 1.0
  float t = m <= k ? m : k + (1.0 - k) * (1.0 - exp(-(m - k) / (1.0 - k)));
  vec3 h = c * (t / max(m, 1e-6));
  float w = uWhite * smoothstep(uWhiteStart, uWhiteEnd, m);
  outputColor = vec4(mix(h, vec3(t), w), inputColor.a);
}
`;

export class HuePreservingToneEffect extends Effect {
  constructor({ exposure = 1, knee = 0.6, white = 0.25, whiteStart = 1.5, whiteEnd = 8.0 } = {}) {
    super("HuePreservingToneEffect", fragmentShader, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, Uniform>([
        ["uExposure", new Uniform(exposure)],
        ["uKnee", new Uniform(knee)],
        ["uWhite", new Uniform(white)],
        ["uWhiteStart", new Uniform(whiteStart)],
        ["uWhiteEnd", new Uniform(whiteEnd)],
      ]),
    });
  }
}
