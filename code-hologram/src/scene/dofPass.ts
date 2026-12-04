import { Pass } from "postprocessing";
import * as THREE from "three";
import { SLICE } from "./materials";

/**
 * Exact depth of field for an all-additive scene.
 *
 * Because every element is light added onto the background (no occlusion), the
 * frame equals the sum of its depth slices. Each slice is rendered on its own
 * (materials weight fragments into it with a tent in 1/depth, so slices
 * cross-fade), blurred by that slice's circle of confusion and added up.
 * Large blurs run on downsampled copies; all buffers are half-float.
 *
 * Replaces RenderPass at the head of the post chain: writes into inputBuffer.
 */
export interface DofConfig {
  slices: number;
  nearDepth: number; // nearest depth that gets its own slice centre
  farDepth: number;
  cocScale: number; // px at 1080p per unit of |1/focus - 1/depth|
  maxCoc: number; // px at 1080p
}

const quadVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

function fsMat(frag: string, uniforms: Record<string, THREE.IUniform>, additive = false) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: quadVert,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NoBlending,
    transparent: additive,
  });
}

export class SliceDofPass extends Pass {
  private cfg: DofConfig;
  private sceneToRender: THREE.Scene;
  private cam: THREE.PerspectiveCamera;
  private bg: THREE.Mesh;
  private bgScene = new THREE.Scene();
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private sliceRT!: THREE.WebGLRenderTarget;
  private levels: { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget }[] = [];
  private copyMat: THREE.ShaderMaterial;
  private downMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private addMat: THREE.ShaderMaterial;
  focus = 12;
  /** Blur strength (cfg.cocScale by default); can be changed per frame. */
  cocScale = 0;
  private h = 1080;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, background: THREE.ShaderMaterial, cfg: DofConfig) {
    super("SliceDofPass");
    this.cfg = cfg;
    this.cocScale = cfg.cocScale;
    this.sceneToRender = scene;
    this.cam = camera;
    this.needsSwap = false;
    const geo = new THREE.PlaneGeometry(2, 2);
    this.bg = new THREE.Mesh(geo, background);
    this.bg.frustumCulled = false;
    this.bgScene.add(this.bg);
    this.quad = new THREE.Mesh(geo);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.copyMat = fsMat(`uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv); }`, { tSrc: { value: null } });
    this.downMat = fsMat(
      `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
       void main(){ vec4 s = texture2D(tSrc, vUv + uTexel * vec2(-0.5,-0.5)) + texture2D(tSrc, vUv + uTexel * vec2(0.5,-0.5))
                           + texture2D(tSrc, vUv + uTexel * vec2(-0.5,0.5)) + texture2D(tSrc, vUv + uTexel * vec2(0.5,0.5));
                    gl_FragColor = s * 0.25; }`,
      { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } },
    );
    this.blurMat = fsMat(
      `uniform sampler2D tSrc; uniform vec2 uDir; uniform float uSigma; varying vec2 vUv;
       void main(){
         vec4 acc = vec4(0.0); float wsum = 0.0;
         float stepPx = max(uSigma * 2.6 / 8.0, 0.5);
         for (int i = -8; i <= 8; i++) {
           float x = float(i) * stepPx;
           float w = exp(-0.5 * x * x / (uSigma * uSigma));
           acc += texture2D(tSrc, vUv + uDir * x) * w; wsum += w;
         }
         gl_FragColor = acc / wsum;
       }`,
      { tSrc: { value: null }, uDir: { value: new THREE.Vector2() }, uSigma: { value: 1 } },
    );
    this.addMat = fsMat(`uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv); }`, { tSrc: { value: null } }, true);
  }

  setSize(width: number, height: number) {
    this.h = height;
    const opts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.sliceRT?.dispose();
    this.sliceRT = new THREE.WebGLRenderTarget(width, height, { ...opts, samples: 4 });
    for (const l of this.levels) {
      l.a.dispose();
      l.b.dispose();
    }
    this.levels = [];
    for (let i = 0; i <= 4; i++) {
      const w = Math.max(1, Math.round(width / 2 ** i));
      const h = Math.max(1, Math.round(height / 2 ** i));
      this.levels.push({ a: new THREE.WebGLRenderTarget(w, h, opts), b: new THREE.WebGLRenderTarget(w, h, opts) });
    }
    SLICE.uRes.value.set(width, height);
    SLICE.uPxScale.value = height / 1080;
    (this.bg.material as THREE.ShaderMaterial).uniforms.uAspect.value = width / height;
  }

  private draw(renderer: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(this.quadScene, this.quadCam);
  }

  /** CoC radius in render pixels for a depth given as 1/depth. */
  private coc(inv: number) {
    const px = this.cocScale * Math.abs(1 / this.focus - inv);
    return Math.min(px, this.cfg.maxCoc) * (this.h / 1080);
  }

  render(renderer: THREE.WebGLRenderer, inputBuffer: THREE.WebGLRenderTarget) {
    const prevAuto = renderer.autoClear;
    renderer.autoClear = false;
    // background
    renderer.setRenderTarget(inputBuffer);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, false, false);
    renderer.render(this.bgScene, this.quadCam);

    const n = this.cfg.slices;
    const invNear = 1 / this.cfg.nearDepth;
    const invFar = 1 / this.cfg.farDepth;
    const spacing = (invNear - invFar) / (n - 1);
    SLICE.uSliceAll.value = 0;
    SLICE.uSliceS.value = spacing;
    SLICE.uFocus.value = this.focus;
    for (let i = 0; i < n; i++) {
      const c = invFar + spacing * i; // i = 0 farthest
      SLICE.uSliceC.value = c;
      SLICE.uSliceEdge.value = i === 0 ? -1 : i === n - 1 ? 1 : 0;
      renderer.setRenderTarget(this.sliceRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, false, false);
      renderer.render(this.sceneToRender, this.cam);

      const r = this.coc(c);
      if (r < 0.6) {
        this.addMat.uniforms.tSrc.value = this.sliceRT.texture;
        this.draw(renderer, this.addMat, inputBuffer);
        continue;
      }
      // pick a level so the blur sigma there stays <= ~3 px
      let L = 0;
      while (L < 4 && r / 2 ** L > 3.5) L++;
      // copy slice into level 0 (resolves MSAA), then downsample to L
      this.copyMat.uniforms.tSrc.value = this.sliceRT.texture;
      this.draw(renderer, this.copyMat, this.levels[0].a);
      for (let k = 1; k <= L; k++) {
        const src = this.levels[k - 1].a;
        this.downMat.uniforms.tSrc.value = src.texture;
        this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        this.draw(renderer, this.downMat, this.levels[k].a);
      }
      const lv = this.levels[L];
      const sigma = Math.max(0.5, (r / 2 ** L) * 0.6);
      this.blurMat.uniforms.uSigma.value = sigma;
      this.blurMat.uniforms.tSrc.value = lv.a.texture;
      this.blurMat.uniforms.uDir.value.set(1 / lv.a.width, 0);
      this.draw(renderer, this.blurMat, lv.b);
      this.blurMat.uniforms.tSrc.value = lv.b.texture;
      this.blurMat.uniforms.uDir.value.set(0, 1 / lv.a.height);
      this.draw(renderer, this.blurMat, lv.a);
      this.addMat.uniforms.tSrc.value = lv.a.texture;
      this.draw(renderer, this.addMat, inputBuffer);
    }
    SLICE.uSliceAll.value = 1;
    renderer.autoClear = prevAuto;
  }

  dispose() {
    this.sliceRT?.dispose();
    for (const l of this.levels) {
      l.a.dispose();
      l.b.dispose();
    }
  }
}
