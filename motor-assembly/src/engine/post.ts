import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  Pass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import * as THREE from "three";

export interface PostLook {
  toneMapping: "AGX" | "ACES_FILMIC" | "NEUTRAL";
  exposure: number; // linear multiplier before tone mapping
  bloom: {
    threshold: number;
    smoothing: number;
    intensity: number;
    radius: number; // 0..1 mipmap blur spread
  };
  grain: number; // std-dev of grain in display units (0..1), faded out in black
  vignette: number; // 0 = none, 1 = corners fully dark
  vignetteRoundness: number;
  chromaticAberration: number; // UV offset at the frame edge
  lift: [number, number, number]; // added in display space after tone mapping (black level / tint)
  gain: [number, number, number]; // multiplied in display space
  saturation: number;
  contrast: number; // display-space contrast around pivot
  contrastPivot: number;
  soften: number; // 0..1 mix of a tiny lens blur (radius = 0.11% of frame height)
  /** optional depth of field: focus range in world units, bokeh radius at 1080p */
  dof?: { focusRange: number; bokehScale: number };
}

const finalFrag = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uFrame;
uniform float uGrain;
uniform float uVignette;
uniform float uVigRound;
uniform float uCA;
uniform vec3 uLift;
uniform vec3 uGain;
uniform float uSat;
uniform float uContrast;
uniform float uPivot;
uniform float uSoften;
varying vec2 vUv;

// integer hash (pcg-ish) -> deterministic per pixel and per frame
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h3(uvec3 p){ return float(pcg(p.x + pcg(p.y + pcg(p.z)))) / 4294967295.0; }

vec3 toSRGB(vec3 c){
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
}

void main(){
  vec2 uv = vUv;
  vec2 d = uv - 0.5;
  // chromatic aberration grows with distance from centre
  vec2 off = d * uCA * dot(d, d) * 4.0;
  vec3 col;
  col.r = texture2D(tDiffuse, uv - off).r;
  col.g = texture2D(tDiffuse, uv).g;
  col.b = texture2D(tDiffuse, uv + off).b;
  // lens softness, resolution independent (offset in fractions of frame height)
  vec2 px = vec2(uResolution.y / uResolution.x, 1.0) * 0.0011;
  vec3 blur = (texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb
             + texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb) * 0.25;
  col = mix(col, blur, uSoften);
  // display space grade
  vec3 s = toSRGB(col);
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s = mix(vec3(l), s, uSat);
  s = (s - uPivot) * uContrast + uPivot;
  s = s * uGain + uLift * (1.0 - s);
  // vignette
  vec2 vd = d * vec2(uResolution.x / uResolution.y, 1.0) / (0.5 * uResolution.x / uResolution.y);
  float r = pow(pow(abs(vd.x), uVigRound) + pow(abs(vd.y * 1.6), uVigRound), 1.0 / uVigRound);
  s *= 1.0 - uVignette * smoothstep(0.35, 1.35, r);
  // film grain: gaussian-ish (sum of 3 uniforms), faded out in pure black
  uvec3 p = uvec3(uvec2(gl_FragCoord.xy), uint(uFrame));
  float g = (h3(p) + h3(p + uvec3(7u, 131u, 977u)) + h3(p + uvec3(31u, 17u, 4099u)) - 1.5) * 2.0;
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s += g * uGrain * smoothstep(0.0, 0.08, lum);
  // +-1/255 triangular dither (never on exact black)
  float t = h3(p + uvec3(911u, 3u, 61u)) - h3(p + uvec3(5u, 711u, 17u));
  s += (t / 255.0) * step(0.5 / 255.0, lum);
  gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

const quadVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Final display pass: written raw so nothing else touches colour after it. */
class FinishPass extends Pass {
  material: THREE.ShaderMaterial;
  constructor() {
    super("FinishPass");
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uFrame: { value: 0 },
        uGrain: { value: 0 },
        uVignette: { value: 0 },
        uVigRound: { value: 2 },
        uCA: { value: 0 },
        uLift: { value: new THREE.Vector3() },
        uGain: { value: new THREE.Vector3(1, 1, 1) },
        uSat: { value: 1 },
        uContrast: { value: 1 },
        uPivot: { value: 0.2 },
        uSoften: { value: 0 },
      },
      vertexShader: quadVert,
      fragmentShader: finalFrag,
      depthTest: false,
      depthWrite: false,
    });
    this.fullscreenMaterial = this.material;
    this.needsSwap = false;
  }
  render(
    renderer: THREE.WebGLRenderer,
    inputBuffer: THREE.WebGLRenderTarget,
    outputBuffer: THREE.WebGLRenderTarget,
  ) {
    this.material.uniforms.tDiffuse.value = inputBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer);
    renderer.render(this.scene, this.camera);
  }
  setSize(w: number, h: number) {
    this.material.uniforms.uResolution.value.set(w, h);
  }
}

export interface PostChain {
  composer: EffectComposer;
  renderPass: RenderPass;
  dof: DepthOfFieldEffect | null;
  render: (frame: number) => void;
  setLook: (look: PostLook) => void;
  dispose: () => void;
}

export function createPost(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  look: PostLook,
  opts: { multisampling?: number; extraPasses?: Pass[] } = {},
): PostChain {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: opts.multisampling ?? 4,
  });
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  for (const p of opts.extraPasses ?? []) composer.addPass(p);
  const dbs = new THREE.Vector2();
  renderer.getDrawingBufferSize(dbs);
  let dof: DepthOfFieldEffect | null = null;
  if (look.dof) {
    dof = new DepthOfFieldEffect(camera, {
      focusDistance: 5,
      focusRange: look.dof.focusRange,
      // bokeh is in render pixels: scale with the drawing buffer so 1080p and 4K match
      bokehScale: look.dof.bokehScale * (dbs.y / 1080),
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
  });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode[look.toneMapping] });
  composer.addPass(new EffectPass(camera, bloom, tone));
  const finish = new FinishPass();
  composer.addPass(finish);

  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  composer.setSize(size.x / renderer.getPixelRatio(), size.y / renderer.getPixelRatio(), false);
  finish.setSize(size.x, size.y);

  const setLook = (l: PostLook) => {
    bloom.luminanceMaterial.threshold = l.bloom.threshold;
    bloom.luminanceMaterial.smoothing = l.bloom.smoothing;
    bloom.intensity = l.bloom.intensity;
    bloom.mipmapBlurPass.radius = l.bloom.radius;
    tone.mode = ToneMappingMode[l.toneMapping];
    renderer.toneMappingExposure = l.exposure;
    const u = finish.material.uniforms;
    u.uGrain.value = l.grain;
    u.uVignette.value = l.vignette;
    u.uVigRound.value = l.vignetteRoundness;
    u.uCA.value = l.chromaticAberration;
    u.uLift.value.set(...l.lift);
    u.uGain.value.set(...l.gain);
    u.uSat.value = l.saturation;
    u.uContrast.value = l.contrast;
    u.uPivot.value = l.contrastPivot;
    u.uSoften.value = l.soften;
  };
  setLook(look);

  return {
    composer,
    renderPass,
    dof,
    setLook,
    render: (frame: number) => {
      finish.material.uniforms.uFrame.value = frame;
      // delta 0: no effect may advance its own clock
      composer.render(0);
    },
    dispose: () => composer.dispose(),
  };
}
