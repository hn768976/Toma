import * as THREE from "three";
import { CAMERA, CellKind, HEROES, Palette, POPULATION, SEED, FPS } from "../config";
import { LOOK } from "../look";
import { mulberry32 } from "../rng";
import { BG_FRAG, BLUR_FRAG, CELL_FRAG, CELL_VERT, COPY_FRAG, FINAL_FRAG, LAYER_FRAG, QUAD_VERT } from "./shaders";

// ---------------------------------------------------------------------------
// Cell data (generated once, deterministically, at module level)
// ---------------------------------------------------------------------------
type Cell = {
  kind: CellKind;
  p0: THREE.Vector3; // world position at t = 0
  vel: THREE.Vector3;
  q0: THREE.Quaternion;
  spinAxis: THREE.Vector3;
  spin: number;
  r: number;
  h: number;
  bend: number;
  seed: number;
};

const rand = mulberry32(SEED);
const rr = (a: number, b: number) => a + (b - a) * rand();
const tanHalf = Math.tan(((CAMERA.fovY / 2) * Math.PI) / 180);
const ASPECT = 16 / 9;

const uvzToWorld = (u: number, v: number, z: number) =>
  new THREE.Vector3((2 * u - 1) * tanHalf * ASPECT * z, (1 - 2 * v) * tanHalf * z, -z);

const randomAxis = () => {
  const z = rr(-1, 1);
  const t = rr(0, Math.PI * 2);
  const s = Math.sqrt(1 - z * z);
  return new THREE.Vector3(s * Math.cos(t), s * Math.sin(t), z);
};

// orientation: capsule long axis (+y) to an on-screen angle, leaning toward camera
const screenQuat = (angleDeg: number, tiltDeg: number) => {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ((angleDeg - 90) * Math.PI) / 180);
  const t = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (tiltDeg * Math.PI) / 180);
  return q.multiply(t);
};

const buildCells = (): Cell[] => {
  const cells: Cell[] = [];
  // camera offset at the last frame (camera only translates)
  const [hu, hv] = CAMERA.headingUV;
  const endCam = new THREE.Vector3((2 * hu - 1) * tanHalf * ASPECT, (1 - 2 * hv) * tanHalf, -1).normalize().multiplyScalar(CAMERA.travel);
  const heroCell = (h: (typeof HEROES)[number]): Cell => {
    const base = uvzToWorld(h.u, h.v, h.z);
    return {
      kind: h.kind,
      p0: h.atEnd ? base.add(endCam) : base,
      vel: randomAxis().multiplyScalar(POPULATION.drift * 0.5),
      q0: h.a !== undefined ? screenQuat(h.a, h.tilt ?? 0) : new THREE.Quaternion().setFromAxisAngle(randomAxis(), rr(0, 6.28)),
      spinAxis: ((ax) => (h.inPlane ? new THREE.Vector3(0, 0, 1) : ax))(randomAxis()),
      spin: h.spin ?? rr(0.05, 0.2),
      r: h.r,
      h: h.h ?? 0,
      bend: h.bend ?? 0,
      seed: rr(0, 100),
    };
  };
  // opening heroes first, then the random population, then late arrivals
  // (keeps the seeded population identical when late heroes are edited)
  for (const h of HEROES.filter((x) => !x.atEnd && !x.extra)) cells.push(heroCell(h));
  const P = POPULATION;
  const z3a = P.zMin ** 3;
  const z3b = P.zMax ** 3;
  const startLen = cells.length;
  for (let i = 0; i < P.count; i++) {
    // uniform density in the frustum volume: pdf(z) ~ z^2
    const z = Math.cbrt(z3a + rand() * (z3b - z3a));
    const u = 0.5 + (rand() - 0.5) * P.lateralMargin;
    const v = 0.5 + (rand() - 0.5) * P.lateralMargin;
    const k = rand();
    const m = P.mix;
    const kindRoll = k < m.coccus ? "coccus" : k < m.coccus + m.rod ? "rod" : k < m.coccus + m.rod + m.spiky ? "spiky" : "chain";
    const base: Omit<Cell, "kind" | "r" | "h" | "p0"> = {
      vel: randomAxis().multiplyScalar(P.drift * rr(0.3, 1)),
      q0: new THREE.Quaternion().setFromAxisAngle(randomAxis(), rr(0, Math.PI * 2)),
      spinAxis: randomAxis(),
      spin: rr(P.spin[0], P.spin[1]),
      bend: 0,
      seed: rr(0, 100),
    };
    const p0 = uvzToWorld(u, v, z);
    if (kindRoll === "coccus") {
      cells.push({ ...base, kind: "coccus", p0, r: rr(P.coccusRadius[0], P.coccusRadius[1]), h: 0 });
    } else if (kindRoll === "rod") {
      cells.push({ ...base, kind: "rod", p0, r: rr(P.rodRadius[0], P.rodRadius[1]), h: rr(P.rodHalfLen[0], P.rodHalfLen[1]), bend: rand() < 0.3 ? rr(0.05, 0.25) : 0 });
    } else if (kindRoll === "spiky") {
      cells.push({ ...base, kind: "spiky", p0, r: rr(0.11, 0.15), h: rr(P.spikyHalfLen[0], P.spikyHalfLen[1]) });
    } else {
      // short chain of 2-4 small cocci that travel together
      const n = 2 + Math.floor(rand() * 3);
      const r = rr(0.1, 0.2);
      const axis = randomAxis();
      for (let j = 0; j < n; j++) {
        const off = axis.clone().multiplyScalar((j - (n - 1) / 2) * r * 2.05);
        cells.push({ ...base, kind: "coccus", p0: p0.clone().add(off), r, h: 0, spin: 0, seed: base.seed + j });
      }
    }
  }
  const kept = cells.slice(0, startLen).concat(cells.slice(startLen).filter((c) => pathClear(c, endCam)));
  cells.length = 0;
  cells.push(...kept);
  for (const h of HEROES.filter((x) => x.atEnd || x.extra)) cells.push(heroCell(h));
  return cells;
};

// Keep the dolly path clear: random cells whose centre passes within CLEAR of the
// camera path would become frame-filling blurs. (Generated first, then dropped, so
// the seeded sequence of every other cell is unchanged.)
const CLEAR = 2.3;
const pathClear = (c: Cell, endCam: THREE.Vector3) => {
  const seg = endCam.clone();
  const t = Math.min(1, Math.max(0, c.p0.dot(seg) / seg.lengthSq()));
  return c.p0.distanceTo(seg.multiplyScalar(t)) > CLEAR + c.r + c.h;
};

const CELLS = buildCells();

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const makeGeo = (radial: number, height: number) => new THREE.CapsuleGeometry(1, 2, 20, radial, height);

// ---------------------------------------------------------------------------
// Layer buckets for depth of field. Blur sigma levels (fraction of frame height).
// ---------------------------------------------------------------------------
const LEVELS = [0, 0.0015, 0.003, 0.006, 0.012, 0.024, 0.048, 0.096];
// Composite order, back to front: back buckets (largest blur first), focus, front buckets.
const NL = LEVELS.length;
const layerIndex = (side: "back" | "front", lvl: number) => (side === "back" ? NL - 1 - lvl : NL - 1 + lvl);
const LAYER_COUNT = 2 * NL - 1;
const layerSigma = (layer: number) => LEVELS[layer < NL ? NL - 1 - layer : layer - (NL - 1)];

const fsGeo = new THREE.PlaneGeometry(2, 2);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const quadMat = (frag: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) => {
  const m = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending });
  if (blending === THREE.CustomBlending) {
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  }
  return m;
};

const rt = (w: number, h: number, samples = 0, depthBuffer = false) =>
  new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer,
    samples,
  });

export class MicrobeWorld {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  meshes: THREE.Mesh[] = [];
  mats: THREE.ShaderMaterial[] = [];
  quad = new THREE.Mesh(fsGeo);
  quadScene = new THREE.Scene();
  w = 0;
  h = 0;
  layerRT!: THREE.WebGLRenderTarget;
  accRT!: THREE.WebGLRenderTarget;
  down: THREE.WebGLRenderTarget[] = [];
  tmp: THREE.WebGLRenderTarget[] = [];
  copyMat = quadMat(COPY_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
  blurMat = quadMat(BLUR_FRAG, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() }, uSigma: { value: 1 } });
  bgMat: THREE.ShaderMaterial;
  layerMat = quadMat(LAYER_FRAG, { tSrc: { value: null }, uFade: { value: 0 }, uSolid: { value: 0 }, uFog: { value: new THREE.Color() } }, THREE.CustomBlending);
  finalMat = quadMat(FINAL_FRAG, {
    tSrc: { value: null },
    uExposure: { value: LOOK.exposure },
    uTone: { value: LOOK.toneMapping === "aces" ? 1 : 0 },
    uGrain: { value: LOOK.grain },
    uVignette: { value: LOOK.vignette },
    uFrame: { value: 0 },
    uRes: { value: new THREE.Vector2() },
    tDiffuse: { value: null },
    uDiffusion: { value: LOOK.diffusion },
  });
  fogBack = new THREE.Color();
  fogFront = new THREE.Color();
  // per-cell per-layer opacity, recomputed every frame
  assign: { layer: number; op: number }[][] = [];

  constructor(renderer: THREE.WebGLRenderer, palette: Palette) {
    this.renderer = renderer;
    this.camera = new THREE.PerspectiveCamera(CAMERA.fovY, ASPECT, CAMERA.near, CAMERA.far);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    const col = (hex: string) => new THREE.Color(hex); // sRGB hex -> linear working space
    this.bgMat = quadMat(BG_FRAG, { uBg: { value: col(palette.background) } });
    this.fogBack = col(palette.fog);
    this.fogFront = col(palette.background).lerp(col(palette.cellRim), 0.25);
    const geos = { coccus: makeGeo(56, 2), rod: makeGeo(56, 24), spiky: makeGeo(192, 120) };
    for (const c of CELLS) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: CELL_VERT,
        fragmentShader: CELL_FRAG,
        // Solid bodies: depth test + depth write, no blending. A front cell fully covers
        // whatever is behind it inside a layer; layers are composited back to front.
        transparent: false,
        depthTest: true,
        depthWrite: true,
        blending: THREE.NoBlending,
        uniforms: {
          uRadius: { value: c.r },
          uHalfLen: { value: c.h / c.r },
          uBend: { value: c.bend },
          uSeed: { value: c.seed },
          uLumpAmp: { value: c.kind === "spiky" ? LOOK.lumpAmp * 0.5 : LOOK.lumpAmp },
          uLumpFreq: { value: LOOK.lumpFreq },
          uFin: { value: c.kind === "spiky" ? LOOK.spikeLength : 0 },
          uInner: { value: c.kind === "spiky" ? col(palette.cellInner).multiplyScalar(0.78) : col(palette.cellInner) },
          uRim: { value: col(palette.cellRim) },
          uFog: { value: col(palette.fog) },
          uKeyDir: { value: new THREE.Vector3(...LOOK.keyDir) },
          uKeyAmount: { value: LOOK.keyAmount },
          uRimPower: { value: LOOK.rimPower },
          uAlphaCenter: { value: LOOK.alphaCenter },
          uAlphaRim: { value: LOOK.alphaRim },
          uMottleAmp: { value: LOOK.mottleAmp },
          uMottleFreq: { value: LOOK.mottleFreq },
          uBumpAmp: { value: LOOK.bumpAmp },
          uBumpFreq: { value: LOOK.bumpFreq },
          uFogStart: { value: LOOK.fogStart },
          uFogDensity: { value: LOOK.fogDensity },
          uOpacity: { value: 1 },
          uRimGlow: { value: LOOK.rimGlow },
          uOutline: { value: LOOK.outline },
          uRimGlowColor: { value: col(LOOK.rimGlowColor) },
        },
      });
      const mesh = new THREE.Mesh(geos[c.kind], mat);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = true;
      this.scene.add(mesh);
      this.meshes.push(mesh);
      this.mats.push(mat);
    }
  }

  private ensureTargets(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    [this.layerRT, this.accRT, ...this.down, ...this.tmp].forEach((t) => t?.dispose());
    this.layerRT = rt(w, h, 4, true);
    this.accRT = rt(w, h);
    this.down = [];
    this.tmp = [];
    for (let k = 1; k <= 6; k++) {
      this.down.push(rt(Math.ceil(w / 2 ** k), Math.ceil(h / 2 ** k)));
      this.tmp.push(rt(Math.ceil(w / 2 ** k), Math.ceil(h / 2 ** k)));
    }
  }

  private pass(mat: THREE.Material, target: THREE.WebGLRenderTarget | null, clear = false) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    if (clear) this.renderer.clear(true, false, false);
    this.renderer.render(this.quadScene, quadCam);
  }

  /** Blur a full-res texture by sigma (pixels at full res); returns the blurred texture. */
  private blurLayer(sigmaPx: number, source?: THREE.Texture): THREE.Texture {
    if (sigmaPx < 0.4) return this.layerRT.texture;
    // pick a downsample level so the remaining sigma is <= ~3.5 texels
    let k = 0;
    while (k < 6 && sigmaPx / 2 ** k > 3.5) k++;
    let src: THREE.Texture = source ?? this.layerRT.texture;
    let sw = this.w;
    let sh = this.h;
    for (let i = 0; i < k; i++) {
      this.copyMat.uniforms.tSrc.value = src;
      this.copyMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
      this.pass(this.copyMat, this.down[i]);
      src = this.down[i].texture;
      sw = this.down[i].width;
      sh = this.down[i].height;
    }
    // each 2x downsample already blurs by ~0.5 texel of the new grid
    const s = Math.max(0.5, Math.sqrt(Math.max(0.25, (sigmaPx / 2 ** k) ** 2 - (k > 0 ? 0.35 : 0))));
    if (k === 0) return this.fullResBlur(s);
    const a = this.tmp[k - 1];
    const b = this.down[k - 1];
    this.blurMat.uniforms.uSigma.value = s;
    this.blurMat.uniforms.tSrc.value = src;
    this.blurMat.uniforms.uDir.value.set(1 / sw, 0);
    this.pass(this.blurMat, a);
    this.blurMat.uniforms.tSrc.value = a.texture;
    this.blurMat.uniforms.uDir.value.set(0, 1 / sh);
    this.pass(this.blurMat, b);
    return b.texture;
  }

  private fullA?: THREE.WebGLRenderTarget;
  private fullB?: THREE.WebGLRenderTarget;
  private fullResBlur(s: number): THREE.Texture {
    if (!this.fullA || this.fullA.width !== this.w || this.fullA.height !== this.h) {
      this.fullA?.dispose();
      this.fullB?.dispose();
      this.fullA = rt(this.w, this.h);
      this.fullB = rt(this.w, this.h);
    }
    this.blurMat.uniforms.uSigma.value = s;
    this.blurMat.uniforms.tSrc.value = this.layerRT.texture;
    this.blurMat.uniforms.uDir.value.set(1 / this.w, 0);
    this.pass(this.blurMat, this.fullA);
    this.blurMat.uniforms.tSrc.value = this.fullA.texture;
    this.blurMat.uniforms.uDir.value.set(0, 1 / this.h);
    this.pass(this.blurMat, this.fullB!);
    return this.fullB!.texture;
  }

  /** Camera pose at time t (seconds). moveScale lets V2-type variants re-use the rig. */
  cameraAt(t: number, duration: number) {
    const [hu, hv] = CAMERA.headingUV;
    const dir = new THREE.Vector3((2 * hu - 1) * tanHalf * ASPECT, (1 - 2 * hv) * tanHalf, -1).normalize();
    const s = (t / duration) * CAMERA.travel;
    return { pos: dir.clone().multiplyScalar(s), focus: CAMERA.focusStart + (CAMERA.focusEnd - CAMERA.focusStart) * (t / duration) };
  }

  render(frame: number, durationFrames: number) {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ensureTargets(size.x, size.y);
    const t = frame / FPS;
    const { pos, focus } = this.cameraAt(t, durationFrames / FPS);
    this.camera.position.copy(pos);
    this.camera.quaternion.identity();
    this.camera.updateMatrixWorld(true);
    const view = this.camera.matrixWorldInverse;

    // layer assignment for every cell
    const perLayer: { mesh: number; op: number }[][] = Array.from({ length: LAYER_COUNT }, () => []);
    const tmpV = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    CELLS.forEach((c, i) => {
      const mesh = this.meshes[i];
      mesh.position.copy(c.p0).addScaledVector(c.vel, t);
      tmpQ.setFromAxisAngle(c.spinAxis, c.spin * t);
      mesh.quaternion.copy(tmpQ).multiply(c.q0);
      tmpV.copy(mesh.position).applyMatrix4(view);
      const z = -tmpV.z;
      const ext = c.r * (1 + c.h / Math.max(c.r, 1e-3)) + c.r;
      if (z + ext < CAMERA.near || z > CAMERA.far) return;
      // cheap frustum test with generous margins (blur spreads beyond the silhouette)
      const lim = (z + ext) * tanHalf;
      if (Math.abs(tmpV.y) > lim * 1.6 + ext || Math.abs(tmpV.x) > lim * ASPECT * 1.6 + ext) return;
      const zz = Math.max(z, 0.05);
      const sigma = Math.max(LOOK.dofMin, Math.min(LOOK.dofMax, (LOOK.dofK * Math.abs(zz - focus)) / zz));
      const side = zz >= focus ? "back" : "front";
      // find the bracketing levels (log spacing above the first step)
      let lvl = 0;
      while (lvl < NL - 2 && sigma > LEVELS[lvl + 1]) lvl++;
      const lo = LEVELS[lvl];
      const hi = LEVELS[lvl + 1];
      let w = lvl === 0 ? sigma / hi : Math.log(sigma / lo) / Math.log(hi / lo);
      w = Math.min(1, Math.max(0, w));
      const lessBlur = layerIndex(side, lvl);
      const moreBlur = layerIndex(side, lvl + 1);
      // composite: the layer drawn later sits on top. Keep total coverage ~= alpha.
      const a = 1.0; // cells are opaque
      const laterIsLess = side === "back";
      const mLater = laterIsLess ? 1 - w : w;
      const mEarlier = (1 - mLater) / Math.max(1e-3, 1 - a * mLater);
      const later = laterIsLess ? lessBlur : moreBlur;
      const earlier = laterIsLess ? moreBlur : lessBlur;
      if (mLater > 0.002) perLayer[later].push({ mesh: i, op: mLater });
      if (mEarlier > 0.002) perLayer[earlier].push({ mesh: i, op: Math.min(1, mEarlier) });
    });

    const r = this.renderer;
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    // background
    this.pass(this.bgMat, this.accRT, true);
    for (let L = 0; L < LAYER_COUNT; L++) {
      const items = perLayer[L];
      if (items.length === 0) continue;
      this.meshes.forEach((m) => (m.visible = false));
      for (const it of items) {
        this.meshes[it.mesh].visible = true;
        this.mats[it.mesh].uniforms.uOpacity.value = it.op;
      }
      r.setRenderTarget(this.layerRT);
      r.clear(true, true, false);
      r.render(this.scene, this.camera);
      const tex = this.blurLayer(layerSigma(L) * this.h);
      this.layerMat.uniforms.tSrc.value = tex;
      // only layers behind the focus plane dissolve into the medium; foreground blur stays dense
      this.layerMat.uniforms.uFade.value = (L < NL ? LOOK.defocusFade : LOOK.frontFade) * Math.min(1, Math.sqrt(layerSigma(L) / LEVELS[NL - 1]));
      this.layerMat.uniforms.uFog.value = L < NL ? this.fogBack : this.fogFront;
      // in-focus and near-camera layers are solid; far bokeh keeps its natural soft coverage
      this.layerMat.uniforms.uSolid.value = L >= NL - 1 ? 1 : 0;
      this.pass(this.layerMat, this.accRT);
    }
    this.finalMat.uniforms.tDiffuse.value = this.blurLayer(LOOK.diffusionSigma * this.h, this.accRT.texture);
    this.finalMat.uniforms.tSrc.value = this.accRT.texture;
    this.finalMat.uniforms.uFrame.value = frame;
    this.finalMat.uniforms.uRes.value.set(this.w, this.h);
    this.pass(this.finalMat, null, true);
  }
}
