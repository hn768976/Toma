// Post-processing chain (pmndrs `postprocessing`), shared by every composition.
// HDR scene → depth of field → multi-scale mipmap bloom → exposure + vignette → AgX/ACES tone
// mapping → film grain (hash of pixel + frame, faded out in black) → sRGB encode → ±1/255 dither.
// Everything is driven by uniforms that the caller sets from the current frame.
import {
  BlendFunction,
  BloomEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import * as THREE from "three";

export type PostLook = {
  exposure: number;
  toneMapping: "agx" | "aces";
  bloom: { threshold: number; smoothing: number; intensity: number; radius: number; levels: number };
  dof: { enabled: boolean; focusDistance: number; focusRange: number; bokehScale: number };
  vignette: { strength: number; radius: number; softness: number };
  grain: number; // amplitude in display space (0..1) of the film grain
  // Final colour grade applied after tone mapping (display space):
  lift: [number, number, number]; // added to shadows (raises the black level with a colour)
  gain: [number, number, number]; // multiplied
  saturation: number;
};

const preFrag = /* glsl */ `
uniform float exposure;
uniform float vigStrength;
uniform float vigRadius;
uniform float vigSoftness;
uniform float aspect;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 d = (uv - 0.5) * vec2(aspect, 1.0);
  float r = length(d) / length(vec2(aspect, 1.0) * 0.5);
  float v = 1.0 - vigStrength * smoothstep(vigRadius, vigRadius + vigSoftness, r);
  outputColor = vec4(inputColor.rgb * exposure * v, inputColor.a);
}`;

const postFrag = /* glsl */ `
uniform float frameIndex;
uniform float grainAmount;
uniform float grainCell;
uniform vec3 lift;
uniform vec3 gain;
uniform float saturation;
// Hash without sine (Dave Hoskins), deterministic.
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, saturation);
  c = c * gain + lift * (1.0 - clamp(l * 3.0, 0.0, 1.0));
  // grain at a fixed 1080p-equivalent cell size, so it looks the same at any render scale
  vec2 cell = floor(gl_FragCoord.xy / grainCell);
  float n = hash13(vec3(cell, frameIndex)) + hash13(vec3(cell + 17.0, frameIndex + 0.5)) - 1.0;
  float fade = smoothstep(0.0, 0.03, l);
  c += n * grainAmount * fade * (0.6 + 0.4 * sqrt(clamp(l, 0.0, 1.0)));
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`;

export class PreGradeEffect extends Effect {
  constructor() {
    super("PreGrade", preFrag, {
      blendFunction: BlendFunction.SET,
      uniforms: new Map<string, THREE.Uniform>([
        ["exposure", new THREE.Uniform(1)],
        ["vigStrength", new THREE.Uniform(0)],
        ["vigRadius", new THREE.Uniform(0.5)],
        ["vigSoftness", new THREE.Uniform(0.5)],
        ["aspect", new THREE.Uniform(16 / 9)],
      ]),
    });
  }
}

export class PostGradeEffect extends Effect {
  constructor() {
    super("PostGrade", postFrag, {
      blendFunction: BlendFunction.SET,
      uniforms: new Map<string, THREE.Uniform>([
        ["frameIndex", new THREE.Uniform(0)],
        ["grainAmount", new THREE.Uniform(0)],
        ["grainCell", new THREE.Uniform(1)],
        ["lift", new THREE.Uniform(new THREE.Vector3())],
        ["gain", new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ["saturation", new THREE.Uniform(1)],
      ]),
    });
  }
}

export type Post = {
  composer: EffectComposer;
  dof: DepthOfFieldEffect | null;
  bloom: BloomEffect;
  pre: PreGradeEffect;
  postGrade: PostGradeEffect;
  apply: (look: PostLook, frame: number) => void;
  render: () => void;
};

export const createPost = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  look: PostLook,
  pxW: number,
  pxH: number,
  multisampling: number,
): Post => {
  // Resolution factor relative to 1080p, so blur sizes are the same fraction of the frame
  // whether this renders at 1080p (--scale=0.5) or at full 4K.
  const k = pxH / 1080;
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling,
  });
  composer.addPass(new RenderPass(scene, camera));

  let dof: DepthOfFieldEffect | null = null;
  if (look.dof.enabled) {
    dof = new DepthOfFieldEffect(camera, {
      focusDistance: look.dof.focusDistance,
      focusRange: look.dof.focusRange,
      bokehScale: look.dof.bokehScale * k,
      resolutionScale: 0.5,
    });
    composer.addPass(new EffectPass(camera, dof));
  }

  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: look.bloom.threshold,
    luminanceSmoothing: look.bloom.smoothing,
    intensity: look.bloom.intensity,
    radius: look.bloom.radius,
    levels: look.bloom.levels + Math.round(Math.log2(Math.max(k, 1))),
  });
  const pre = new PreGradeEffect();
  composer.addPass(new EffectPass(camera, bloom));
  const tone = new ToneMappingEffect({
    mode: look.toneMapping === "agx" ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC,
  });
  const postGrade = new PostGradeEffect();
  const finalPass = new EffectPass(camera, pre, tone, postGrade);
  finalPass.dithering = true; // ±1/255 ordered dither after the sRGB encode
  composer.addPass(finalPass);
  composer.setSize(pxW, pxH, false);

  const apply = (l: PostLook, frame: number) => {
    const u = pre.uniforms;
    u.get("exposure")!.value = l.exposure;
    u.get("vigStrength")!.value = l.vignette.strength;
    u.get("vigRadius")!.value = l.vignette.radius;
    u.get("vigSoftness")!.value = l.vignette.softness;
    u.get("aspect")!.value = pxW / pxH;
    const g = postGrade.uniforms;
    g.get("frameIndex")!.value = frame % 997;
    g.get("grainAmount")!.value = l.grain;
    g.get("grainCell")!.value = Math.max(1, k);
    (g.get("lift")!.value as THREE.Vector3).set(...l.lift);
    (g.get("gain")!.value as THREE.Vector3).set(...l.gain);
    g.get("saturation")!.value = l.saturation;
    if (dof) {
      dof.cocMaterial.focusDistance = l.dof.focusDistance;
      dof.cocMaterial.focusRange = l.dof.focusRange;
      dof.bokehScale = l.dof.bokehScale * k;
    }
  };
  apply(look, 0);
  return { composer, dof, bloom, pre, postGrade, apply, render: () => composer.render(0) };
};
