import { BloomEffect, BlendFunction, Effect, EffectComposer, EffectPass, KernelSize, RenderPass } from "postprocessing";
import * as THREE from "three";
import { Look } from "./look";

/** Final grade: exposure + per-channel exponential tone curve, vignette,
 *  film grain (hash of pixel and frame, faded out in black), ±1/255 dither. */
class GradeEffect extends Effect {
  constructor() {
    super(
      "GradeEffect",
      /* glsl */ `
uniform float uExposure, uGrain, uDither, uVignette, uFrame, uSoft;
float h(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x & 0xffffffu) / 16777216.0;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  // mild lens softness: 5-tap cross blur, radius uSoft in 1080p pixels (resolution independent)
  vec2 o = texelSize * uSoft * (resolution.x / 1920.0);
  vec3 src = inputColor.rgb * 0.4
    + 0.15 * (texture2D(inputBuffer, uv + vec2(o.x, 0.0)).rgb + texture2D(inputBuffer, uv - vec2(o.x, 0.0)).rgb
            + texture2D(inputBuffer, uv + vec2(0.0, o.y)).rgb + texture2D(inputBuffer, uv - vec2(0.0, o.y)).rgb);
  vec3 c = 1.0 - exp(-max(src, 0.0) * uExposure);
  vec2 d = uv - 0.5;
  c *= 1.0 - uVignette * dot(d, d) * 2.0;
  uvec3 q = uvec3(uvec2(gl_FragCoord.xy), uint(uFrame) * 3u + 11u);
  float g = (h(q) + h(q + uvec3(0u, 0u, 7919u)) + h(q + uvec3(0u, 0u, 104729u)) - 1.5) * 2.0; // ~N(0,1)
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float fade = smoothstep(0.0, 0.03, lum);
  c += g * uGrain / 255.0 * fade;
  c += (h(q + uvec3(0u, 0u, 31u)) - h(q + uvec3(0u, 0u, 57u))) * uDither / 255.0 * fade;
  outputColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`,
      {
        blendFunction: BlendFunction.SET,
        uniforms: new Map<string, THREE.Uniform>([
          ["uExposure", new THREE.Uniform(1)],
          ["uGrain", new THREE.Uniform(0)],
          ["uDither", new THREE.Uniform(1)],
          ["uVignette", new THREE.Uniform(0)],
          ["uFrame", new THREE.Uniform(0)],
          ["uSoft", new THREE.Uniform(0)],
        ]),
      },
    );
  }
}

export type PostFX = { composer: EffectComposer; grade: GradeEffect; bloom: BloomEffect };

export function makePostFX(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, look: Look): PostFX {
  const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  composer.autoRenderToScreen = true;
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({
    // Kernel (Kawase) blur, not the mipmap chain: the mip chain rings on very bright HDR cores.
    mipmapBlur: false,
    kernelSize: KernelSize.HUGE,
    resolutionScale: 0.5,
    luminanceThreshold: look.bloom.threshold,
    luminanceSmoothing: look.bloom.smoothing,
    intensity: look.bloom.intensity,
  });
  const grade = new GradeEffect();
  composer.addPass(new EffectPass(camera, bloom));
  composer.addPass(new EffectPass(camera, grade));
  return { composer, grade, bloom };
}

export function applyLook(fx: PostFX, look: Look, frame: number) {
  fx.grade.uniforms.get("uExposure")!.value = look.exposure;
  fx.grade.uniforms.get("uGrain")!.value = look.grain;
  fx.grade.uniforms.get("uDither")!.value = look.dither;
  fx.grade.uniforms.get("uVignette")!.value = look.vignette;
  fx.grade.uniforms.get("uFrame")!.value = frame;
  fx.grade.uniforms.get("uSoft")!.value = look.softness;
  fx.bloom.luminanceMaterial.threshold = look.bloom.threshold;
  fx.bloom.luminanceMaterial.smoothing = look.bloom.smoothing;
  fx.bloom.intensity = look.bloom.intensity;
}
