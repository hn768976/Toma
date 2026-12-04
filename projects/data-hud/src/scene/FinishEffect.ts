import { BlendFunction, Effect } from "postprocessing";
import * as THREE from "three";

// Final grade pass: exposure -> ACES filmic tone map -> (sRGB space) film
// grain + ±1/255 dither.  Grain and dither are a hash of the pixel position
// and the frame number (deterministic) and are faded out in pure black, so
// a pure black background stays exactly #000000.
const fragment = /* glsl */ `
uniform float uExposure;
uniform float uFrame;
uniform float uGrain;      // std-dev in 8-bit code values
uniform float uDither;     // amplitude in 8-bit code values (1.0 = ±1/255)
uniform float uToneMap;    // 1 = ACES, 0 = linear clamp
uniform float uBlackPoint; // display-space black crush (0..1)

vec3 fx_rrtOdt(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 fx_aces(vec3 color) {
  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  color /= 0.6;
  color = inM * color;
  color = fx_rrtOdt(color);
  color = outM * color;
  return clamp(color, 0.0, 1.0);
}
float fx_hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec3 fx_toSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 fx_toLin(vec3 c) {
  c = max(c, 0.0);
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * uExposure;
  c = uToneMap > 0.5 ? fx_aces(c) : clamp(c, 0.0, 1.0);
  vec3 s = fx_toSRGB(c);
  s = max(s - uBlackPoint, 0.0) / (1.0 - uBlackPoint);
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  // fade grain/dither out in pure black and pure white
  float mask = smoothstep(0.0, 0.012, l) * (1.0 - smoothstep(0.985, 1.0, l));
  vec2 p = floor(gl_FragCoord.xy);
  // approx. gaussian grain: sum of 3 uniforms (variance 3/12 -> std 0.5)
  float g = fx_hash(vec3(p, uFrame)) + fx_hash(vec3(p + 71.3, uFrame + 17.0)) + fx_hash(vec3(p + 13.7, uFrame + 41.0)) - 1.5;
  s += vec3(g * 2.0 * uGrain / 255.0) * mask;
  float d = fx_hash(vec3(p + 5.1, uFrame + 101.0)) + fx_hash(vec3(p + 9.9, uFrame + 203.0)) - 1.0; // triangular, ±1
  s += vec3(d * uDither / 255.0) * mask;
  outputColor = vec4(fx_toLin(s), inputColor.a);
}
`;

export class FinishEffect extends Effect {
  constructor({ exposure = 1, grain = 1, dither = 1, toneMap = true, blackPoint = 0 } = {}) {
    super("FinishEffect", fragment, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, THREE.Uniform>([
        ["uExposure", new THREE.Uniform(exposure)],
        ["uFrame", new THREE.Uniform(0)],
        ["uGrain", new THREE.Uniform(grain)],
        ["uDither", new THREE.Uniform(dither)],
        ["uToneMap", new THREE.Uniform(toneMap ? 1 : 0)],
        ["uBlackPoint", new THREE.Uniform(blackPoint)],
      ]),
    });
  }
  setFrame(f: number) {
    this.uniforms.get("uFrame")!.value = f % 997;
  }
}
