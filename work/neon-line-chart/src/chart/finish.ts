import * as THREE from "three";
import { BlendFunction, Effect } from "postprocessing";

/**
 * Final pass: softness → exposure → saturation → ACES Filmic → sRGB encode → vignette → film grain → ±1/255 dither.
 * Grain and dither are a hash of (pixel, frame) and are faded out in pure black, so a black
 * background stays exactly 0.
 */
const frag = /* glsl */ `
  uniform float uExposure;
  uniform float uGrain;
  uniform float uFrame;
  uniform vec2 uVig; // offset, darkness
  uniform float uSoft;
  uniform float uSat;

  // ACES filmic (Narkowicz fit of the RRT+ODT)
  vec3 aces(vec3 x) {
    const float a = 2.51; const float b = 0.03; const float c = 2.43; const float d = 0.59; const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }
  vec3 toSRGB(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }
  float hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    // gentle lens softness: 9-tap gaussian, radius in 1080p pixels
    vec2 o = vec2(1.0 / 1920.0, 1.0 / 1080.0) * uSoft;
    vec3 acc = inputColor.rgb * 4.0;
    acc += (texture2D(inputBuffer, uv + vec2(o.x, 0.0)).rgb + texture2D(inputBuffer, uv - vec2(o.x, 0.0)).rgb
          + texture2D(inputBuffer, uv + vec2(0.0, o.y)).rgb + texture2D(inputBuffer, uv - vec2(0.0, o.y)).rgb) * 2.0;
    acc += texture2D(inputBuffer, uv + o).rgb + texture2D(inputBuffer, uv - o).rgb
         + texture2D(inputBuffer, uv + vec2(o.x, -o.y)).rgb + texture2D(inputBuffer, uv + vec2(-o.x, o.y)).rgb;
    vec3 lin = max(acc / 16.0, 0.0) * uExposure;
    // colour grade: saturation in linear light (greys are untouched)
    float luma = dot(lin, vec3(0.2126, 0.7152, 0.0722));
    lin = max(mix(vec3(luma), lin, uSat), 0.0);
    // vignette in linear light
    float r = length((uv - 0.5) * 2.0); // 0 centre, ~1.41 corners
    lin *= 1.0 - uVig.y * smoothstep(uVig.x, 1.45, r);
    vec3 s = toSRGB(aces(lin));
    float black = step(0.5 / 255.0, max(max(s.r, s.g), s.b)); // 0 only for pure black
    // grain sized for the 1080p grid so it looks the same at both render scales
    vec2 px = floor(uv * vec2(1920.0, 1080.0));
    float n = hash(vec3(px, uFrame)) + hash(vec3(px + 17.0, uFrame + 3.0)) - 1.0;
    float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
    s += n * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.25, lum)) * black;
    float dither = (hash(vec3(gl_FragCoord.xy, uFrame + 11.0)) - 0.5) / 255.0;
    s += dither * black;
    outputColor = vec4(clamp(s, 0.0, 1.0), 1.0);
  }
`;

export class FinishEffect extends Effect {
  constructor() {
    super("FinishEffect", frag, {
      blendFunction: BlendFunction.SET,
      uniforms: new Map<string, THREE.Uniform>([
        ["uExposure", new THREE.Uniform(1)],
        ["uGrain", new THREE.Uniform(0.01)],
        ["uFrame", new THREE.Uniform(0)],
        ["uVig", new THREE.Uniform(new THREE.Vector2(0.35, 0.45))],
        ["uSoft", new THREE.Uniform(0)],
        ["uSat", new THREE.Uniform(1)],
      ]),
    });
  }
}
