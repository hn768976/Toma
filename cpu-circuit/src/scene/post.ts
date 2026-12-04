import * as THREE from "three";
import {
  BlendFunction,
  BloomEffect,
  BrightnessContrastEffect,
  ChromaticAberrationEffect,
  HueSaturationEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { LOOK } from "../look";

// Film grain + ±1/255 dither, applied in display (sRGB) space and converted
// back so the final sRGB encode lands on the dithered value. The pattern is a
// hash of the pixel (on a fixed 1920×1080 grid, so 1080p and 4K look the same)
// and the frame number: deterministic, never Math.random().
const grainFrag = /* glsl */ `
uniform float uFrame;
uniform float uAmount;
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 s = toSRGB(clamp(inputColor.rgb, 0.0, 1.0));
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  vec2 g = floor(uv * vec2(1920.0, 1080.0));
  float n = (hash13(vec3(g, uFrame)) + hash13(vec3(g + 17.0, uFrame + 3.0)) - 1.0);
  float d = hash13(vec3(gl_FragCoord.xy, uFrame + 101.0)) - 0.5;
  float keep = smoothstep(0.0, 0.03, l); // nothing added to pure black
  s += (n * uAmount * (1.0 - l * 0.6) + d / 255.0) * keep;
  outputColor = vec4(toLin(clamp(s, 0.0, 1.0)), inputColor.a);
}
`;

class GrainEffect extends Effect {
  constructor() {
    super("GrainEffect", grainFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uFrame", new THREE.Uniform(0)],
        ["uAmount", new THREE.Uniform(LOOK.grain)],
      ]),
    });
  }
}

export const buildPost = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
) => {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: 4,
  });
  composer.addPass(new RenderPass(scene, camera));

  const dof = new DepthOfFieldEffect(camera, {
    worldFocusDistance: 6,
    worldFocusRange: LOOK.dof.focusRange,
    bokehScale: 1,
    resolutionY: LOOK.dof.height,
  });
  composer.addPass(new EffectPass(camera, dof));

  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: LOOK.bloom.threshold,
    luminanceSmoothing: LOOK.bloom.smoothing,
    intensity: LOOK.bloom.intensity,
    radius: LOOK.bloom.radius,
    resolutionY: LOOK.bloom.height,
  });
  const ca = new ChromaticAberrationEffect({
    offset: new THREE.Vector2(LOOK.chromaticAberration, LOOK.chromaticAberration * 0.6),
    radialModulation: true,
    modulationOffset: 0.25,
  });
  composer.addPass(new EffectPass(camera, bloom));
  const vignette = new VignetteEffect({ offset: LOOK.vignette.offset, darkness: LOOK.vignette.darkness });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const grain = new GrainEffect();
  const sat = new HueSaturationEffect({ saturation: LOOK.saturation });
  composer.addPass(new EffectPass(camera, ca));
  const bc = new BrightnessContrastEffect({ brightness: LOOK.brightness, contrast: LOOK.contrast });
  composer.addPass(new EffectPass(camera, vignette, tone, sat, bc, grain));

  return { composer, dof, bloom, grain };
};
