// Post chain: depth of field + bloom (HDR, half-float buffers) -> grade.
// The grade pass does tone mapping, palette mapping, vignette, film grain and a
// ±1/255 dither, all seeded from the frame number (no clocks).
import { BlendFunction, BloomEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, RenderPass } from "postprocessing";
import * as THREE from "three";
import { Palette } from "../config";
import { GLSL_TONE } from "./tone";

const GRADE_FRAG = /* glsl */ `
${GLSL_TONE}
uniform float uExposure;
uniform float uFrame;
uniform float uGrain;
uniform float uVignette;
uniform float uMapMix;
uniform vec3 uShadow;
uniform vec3 uMid;
uniform vec3 uHigh;

vec3 gradientMap(float l) {
  vec3 a = mix(uShadow, uMid, smoothstep(0.0, 0.5, l));
  return mix(a, uHigh, smoothstep(0.5, 1.0, l));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, vec3(0.0)) * uExposure;
  vec3 d = linearToSrgb(acesFitted(c));            // display space 0..1
  float l = dot(d, vec3(0.2126, 0.7152, 0.0722));
  vec3 g = vec3(l);                                 // greyscale (V1)
  g = mix(g, gradientMap(l), uMapMix);              // palette map (V2)
  // vignette (corner darkening, display space)
  vec2 q = uv - 0.5;
  g *= 1.0 - uVignette * smoothstep(0.25, 0.75, length(q * vec2(1.0, 0.75)) * 1.25);
  // film grain: hash of pixel + frame, faded out in pure black
  vec2 px = floor(gl_FragCoord.xy);
  float n = hash12(px + uFrame * 17.31) + hash12(px * 1.37 + uFrame * 7.77) - 1.0;
  float lg = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g += n * uGrain * smoothstep(0.0, 0.08, lg);
  // ±1/255 triangular dither against banding (never on pure black / white)
  float dth = (hash12(px + 0.5 + uFrame * 3.1) - hash12(px * 0.71 + 9.2 + uFrame * 1.7)) / 255.0;
  float keep = step(0.5 / 255.0, lg) * step(lg, 254.5 / 255.0);
  g += dth * keep;
  outputColor = vec4(clamp(g, 0.0, 1.0), 1.0);
}
`;

export class GradeEffect extends Effect {
  constructor() {
    super("GradeEffect", GRADE_FRAG, {
      blendFunction: BlendFunction.SET,
      uniforms: new Map<string, THREE.Uniform>([
        ["uExposure", new THREE.Uniform(1)],
        ["uFrame", new THREE.Uniform(0)],
        ["uGrain", new THREE.Uniform(0)],
        ["uVignette", new THREE.Uniform(0)],
        ["uMapMix", new THREE.Uniform(0)],
        ["uShadow", new THREE.Uniform(new THREE.Vector3())],
        ["uMid", new THREE.Uniform(new THREE.Vector3())],
        ["uHigh", new THREE.Uniform(new THREE.Vector3())],
      ]),
    });
  }
  setPalette(p: Palette) {
    this.uniforms.get("uMapMix")!.value = p.mapMix;
    (this.uniforms.get("uShadow")!.value as THREE.Vector3).set(...p.shadow);
    (this.uniforms.get("uMid")!.value as THREE.Vector3).set(...p.mid);
    (this.uniforms.get("uHigh")!.value as THREE.Vector3).set(...p.highlight);
  }
}

export type PostSettings = {
  exposure: number;
  grain: number;
  vignette: number;
  bloom: { threshold: number; smoothing: number; intensity: number; radius: number; levels1080: number };
  dof?: { focusDistance: number; focusRange: number; bokeh1080: number };
};

export const createComposer = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  pxWidth: number,
  pxHeight: number,
  s: PostSettings,
  palette: Palette,
  overlay?: THREE.Scene, // drawn after depth of field (sharp-edged sprites that carry their own blur)
) => {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  composer.setSize(pxWidth, pxHeight, false);
  composer.addPass(new RenderPass(scene, camera));
  // keep blur sizes the same fraction of the frame at 1080p and 4K
  const k = pxWidth / 1920;
  const extraLevels = Math.round(Math.log2(Math.max(1, k)));
  const effects: Effect[] = [];
  let dof: DepthOfFieldEffect | null = null;
  if (s.dof) {
    dof = new DepthOfFieldEffect(camera, {
      focusDistance: s.dof.focusDistance,
      focusRange: s.dof.focusRange,
      bokehScale: s.dof.bokeh1080 * k,
      resolutionScale: 0.5,
    });
    effects.push(dof);
  }
  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: s.bloom.threshold,
    luminanceSmoothing: s.bloom.smoothing,
    intensity: s.bloom.intensity,
    radius: s.bloom.radius,
    levels: s.bloom.levels1080 + extraLevels,
  });
  effects.push(bloom);
  // DOF needs its own pass (convolution); bloom can share a pass after it.
  if (dof) composer.addPass(new EffectPass(camera, dof));
  if (overlay) {
    const op = new RenderPass(overlay, camera);
    op.clear = false;
    composer.addPass(op);
  }
  composer.addPass(new EffectPass(camera, bloom));
  const grade = new GradeEffect();
  grade.setPalette(palette);
  grade.uniforms.get("uExposure")!.value = s.exposure;
  grade.uniforms.get("uGrain")!.value = s.grain;
  grade.uniforms.get("uVignette")!.value = s.vignette;
  composer.addPass(new EffectPass(camera, grade));
  return { composer, grade, dof, bloom };
};
