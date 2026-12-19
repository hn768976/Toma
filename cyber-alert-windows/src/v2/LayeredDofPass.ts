import { Pass } from "postprocessing";
import {
  Camera,
  Color,
  CustomBlending,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoBlending,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

// Layered depth of field (replaces a single gather DOF, which tore, stair-stepped and haloed at
// the hard depth jumps between floating glass panels).
//
// Every frame, each "unit" (a glass panel with its content, a panel's warning icons, a code
// column) gets a circle of confusion from its view depth relative to the hero plane. Units are
// sorted into depth bins; each non-empty bin is rendered on its own into a transparent HDR
// target and blurred with a separable Gaussian (at a downscaled mip for big radii), then the
// frame is composited back to front with premultiplied alpha:
//   backdrop → far bins (most blurred first) → far warnings → sharp middle layer (renders with
//   depth, for N8AO) → near bins (least blurred first) → near warnings.
// A near bin's blurred alpha spreads softly over the sharp pixels behind it (no hard cut, no dark
// rim). Warnings get their own bins with a capped blur, drawn after the glass, so defocused
// triangles keep straight sides and stay red. Radii are in 1080p pixels, scaled with the drawing
// buffer (so --scale only changes resolution). Motion blur: the whole layered frame is rendered
// per sub-frame and averaged in HDR; the centre sub-frame's middle-layer depth is kept.
// Everything comes from the frame number: deterministic.

export type DofUnit = { meshes: Object3D[]; masks: number[]; center: Vector3; kind: "body" | "alert" };

export const L_BACK = 3;
export const L_MID = 4;
const FAR0 = 5; // far bins: 5..(5+nFar-1)
const NEAR0 = 12; // near bins
const L_FAR_ALERT = 20;
const L_NEAR_ALERT = 21;

const quadVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const blurFS = /* glsl */ `
uniform sampler2D tMap; uniform vec2 uDir; uniform float uSigma; uniform float uLod; varying vec2 vUv;
void main() {
  // separable Gaussian, linear-filtered taps (premultiplied RGBA: rgb and alpha blur together)
  vec4 acc = textureLod(tMap, vUv, uLod);
  float wsum = 1.0;
  float s2 = 2.0 * uSigma * uSigma;
  int n = int(min(40.0, ceil(uSigma * 2.6)));
  for (int i = 1; i <= 40; i++) {
    if (i > n) break;
    float w = exp(-float(i * i) / s2);
    vec2 o = uDir * float(i);
    acc += (textureLod(tMap, vUv + o, uLod) + textureLod(tMap, vUv - o, uLod)) * w;
    wsum += 2.0 * w;
  }
  gl_FragColor = acc / wsum;
}`;

const copyFS = `uniform sampler2D tMap; uniform float uW; varying vec2 vUv; void main(){ vec4 c = texture2D(tMap, vUv); c.a = clamp(c.a, 0.0, 1.0); gl_FragColor = c * uW; }`;

export type DofConfig = {
  tol: number; // relative depth offset that stays sharp
  gain: number;
  nearMax: number; // max radius (1080p px) in front of the hero plane
  farMax: number; // behind it
  alertCap: number; // max radius for warning icons
  farBins: number[]; // representative radii (1080p px)
  nearBins: number[];
  sharpBelow: number; // radius under which a unit stays in the sharp middle layer
};

export class LayeredDofPass extends Pass {
  subTimes: number[] = [];
  centerTime = 0;
  place: (t: number) => void = () => {};
  prepare: (renderer: WebGLRenderer) => void = () => {};
  units: DofUnit[] = [];
  /** view-space distance of the focus plane for the current camera */
  focus: () => number = () => 10;
  pxScale = 1; // drawing-buffer height / 1080
  stats = { far: 0, near: 0, mid: 0 };

  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: Mesh;
  private blurMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uDir: { value: new Vector2() }, uSigma: { value: 1 }, uLod: { value: 0 } },
    vertexShader: quadVS,
    fragmentShader: blurFS,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  private overMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uW: { value: 1 } },
    vertexShader: quadVS,
    fragmentShader: copyFS,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    depthTest: false,
    depthWrite: false,
  });
  private addMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uW: { value: 1 } },
    vertexShader: quadVS,
    fragmentShader: copyFS,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    depthTest: false,
    depthWrite: false,
  });
  private copyMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uW: { value: 1 } },
    vertexShader: quadVS,
    fragmentShader: copyFS,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  private bin = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: true,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  private small = new Map<number, [WebGLRenderTarget, WebGLRenderTarget]>();
  private sum = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private tmp = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: true });
  private w = 1;
  private h = 1;
  private v = new Vector3();

  constructor(
    private readonly scn: Scene,
    private readonly cam: Camera,
    private readonly cfg: DofConfig,
  ) {
    super("LayeredDofPass");
    this.needsSwap = false;
    (this as unknown as { needsDepthBlit: boolean }).needsDepthBlit = true;
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.copyMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  setSize(width: number, height: number) {
    this.w = width;
    this.h = height;
    this.bin.setSize(width, height);
    this.sum.setSize(width, height);
    this.tmp.setSize(width, height);
    this.small.forEach(([a, b], ds) => {
      a.setSize(Math.max(1, Math.round(width / ds)), Math.max(1, Math.round(height / ds)));
      b.setSize(Math.max(1, Math.round(width / ds)), Math.max(1, Math.round(height / ds)));
    });
  }

  private pair(ds: number) {
    let p = this.small.get(ds);
    if (!p) {
      const mk = () => {
        const t = new WebGLRenderTarget(Math.max(1, Math.round(this.w / ds)), Math.max(1, Math.round(this.h / ds)), {
          type: HalfFloatType,
          depthBuffer: false,
        });
        t.texture.minFilter = LinearFilter;
        return t;
      };
      p = [mk(), mk()];
      this.small.set(ds, p);
    }
    return p;
  }

  private drawQuad(renderer: WebGLRenderer, mat: ShaderMaterial, tex: Texture, target: WebGLRenderTarget | null, w = 1) {
    this.quad.material = mat;
    mat.uniforms.tMap.value = tex;
    if (mat.uniforms.uW) mat.uniforms.uW.value = w;
    renderer.setRenderTarget(target);
    renderer.render(this.quadScene, this.quadCam);
  }

  private coc(d: number, F: number) {
    const { tol, gain, nearMax, farMax } = this.cfg;
    const rel = Math.abs(d - F) / Math.max(d, 1e-3);
    const c = Math.min(1, Math.max(0, (rel - tol) * gain));
    return { r: c * (d < F ? nearMax : farMax), near: d < F };
  }

  // assign every unit a layer for the current camera; returns radius per used bin layer
  private assign() {
    const cam = this.cam as PerspectiveCamera;
    cam.updateMatrixWorld();
    const F = this.focus();
    const used = new Map<number, number>();
    const pick = (bins: number[], r: number) => {
      let best = 0;
      for (let i = 1; i < bins.length; i++) if (Math.abs(Math.log(bins[i] / r)) < Math.abs(Math.log(bins[best] / r))) best = i;
      return best;
    };
    this.stats = { far: 0, near: 0, mid: 0 };
    for (const u of this.units) {
      this.v.copy(u.center).applyMatrix4(cam.matrixWorldInverse);
      const d = -this.v.z;
      let layer = L_MID;
      let radius = 0;
      if (d > 0.05) {
        const { r, near } = this.coc(d, F);
        if (u.kind === "alert") {
          const rc = Math.min(r, this.cfg.alertCap);
          if (rc >= this.cfg.sharpBelow) {
            layer = near ? L_NEAR_ALERT : L_FAR_ALERT;
            radius = this.cfg.alertCap;
          }
        } else if (r >= this.cfg.sharpBelow) {
          const bins = near ? this.cfg.nearBins : this.cfg.farBins;
          const i = pick(bins, r);
          layer = (near ? NEAR0 : FAR0) + i;
          radius = bins[i];
        }
      }
      if (layer === L_MID) this.stats.mid++;
      else if (layer >= NEAR0) this.stats.near++;
      else this.stats.far++;
      if (layer !== L_MID) used.set(layer, radius);
      for (let i = 0; i < u.meshes.length; i++) u.meshes[i].layers.mask = u.masks[i] | (1 << layer);
    }
    return used;
  }

  // render one bin, blur it, composite it over `target`
  private bin1(renderer: WebGLRenderer, layer: number, radius: number, target: WebGLRenderTarget | null) {
    const cam = this.cam;
    renderer.setRenderTarget(this.bin);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    cam.layers.set(layer);
    renderer.render(this.scn, cam);
    // Gaussian with sigma = radius / 2 (radius ~ visible blur extent), downscaled for big ones
    const sigma = Math.max(0.5, (radius * this.pxScale) / 2);
    const ds = sigma > 20 ? 8 : sigma > 10 ? 4 : sigma > 5 ? 2 : 1;
    const lod = Math.log2(ds);
    const [a, b] = this.pair(ds);
    const sd = sigma / ds;
    const m = this.blurMat;
    m.uniforms.uSigma.value = sd;
    m.uniforms.uLod.value = lod;
    m.uniforms.uDir.value.set(1 / a.width, 0);
    this.drawQuad(renderer, m, this.bin.texture, a);
    m.uniforms.uLod.value = 0;
    m.uniforms.uDir.value.set(0, 1 / a.height);
    this.drawQuad(renderer, m, a.texture, b);
    this.drawQuad(renderer, this.overMat, b.texture, target);
  }

  private renderLayered(renderer: WebGLRenderer, target: WebGLRenderTarget | null) {
    const cam = this.cam;
    const mask = cam.layers.mask;
    const used = this.assign();
    const clear = new Color();
    renderer.getClearColor(clear);
    const clearA = renderer.getClearAlpha();
    // backdrop
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, true, false);
    cam.layers.set(L_BACK);
    renderer.render(this.scn, cam);
    // far bins, most blurred (farthest) first
    const far = [...used.entries()].filter(([l]) => l >= FAR0 && l < NEAR0).sort((x, y) => y[1] - x[1]);
    for (const [l, r] of far) this.bin1(renderer, l, r, target);
    if (used.has(L_FAR_ALERT)) this.bin1(renderer, L_FAR_ALERT, used.get(L_FAR_ALERT)!, target);
    // sharp middle layer, with depth
    renderer.setRenderTarget(target);
    renderer.clear(false, true, false);
    cam.layers.set(L_MID);
    renderer.render(this.scn, cam);
    // near bins, least blurred (farthest from the camera) first
    const near = [...used.entries()].filter(([l]) => l >= NEAR0 && l < L_FAR_ALERT).sort((x, y) => x[1] - y[1]);
    for (const [l, r] of near) this.bin1(renderer, l, r, target);
    if (used.has(L_NEAR_ALERT)) this.bin1(renderer, L_NEAR_ALERT, used.get(L_NEAR_ALERT)!, target);
    renderer.setClearColor(clear, clearA);
    cam.layers.mask = mask;
  }

  render(renderer: WebGLRenderer, inputBuffer: WebGLRenderTarget | null) {
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      const n = this.subTimes.length;
      if (n > 1) {
        renderer.setRenderTarget(this.sum);
        renderer.setClearColor(0x000000, 1);
        renderer.clear(true, false, false);
        for (const t of this.subTimes) {
          this.place(t);
          this.prepare(renderer);
          this.renderLayered(renderer, this.tmp);
          this.drawQuad(renderer, this.addMat, this.tmp.texture, this.sum, 1 / n);
        }
      }
      this.place(this.centerTime);
      this.prepare(renderer);
      const target = this.renderToScreen ? null : inputBuffer;
      this.renderLayered(renderer, target);
      if (n > 1) this.drawQuad(renderer, this.copyMat, this.sum.texture, target);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  dispose() {
    this.bin.dispose();
    this.sum.dispose();
    this.tmp.dispose();
    this.small.forEach(([a, b]) => {
      a.dispose();
      b.dispose();
    });
    super.dispose();
  }
}
