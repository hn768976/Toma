import * as THREE from 'three';
import {
  CAMERA,
  DOTS,
  FLYOVER,
  HEIGHT,
  Palette,
  PLEXUS,
  SEED,
  TERRAIN,
  WIDTH,
} from '../config';
import { Look } from '../look';
import { mulberry32 } from '../random';
import {
  BLUR_FRAG,
  DOT_FRAG,
  DOT_VERT,
  DOWN_FRAG,
  FINAL_FRAG,
  LINE_FRAG,
  LINE_VERT,
  QUAD_VERT,
  SPRITE_FRAG,
  SPRITE_VERT,
  UPSAMPLE_FRAG,
} from './shaders';

const DEPTH = TERRAIN.period * TERRAIN.periodsInView;
const GUARD_4K = 160; // px at 4K on every side
const SOFT_DIV = 4; // soft (blurred) dots render at 1/4 resolution
const SOFT_SPLIT = 7; // full-res blur radius (px) where dots cross into the soft layer

// ---------- Lattice data (built once, seeded; periodic in z for the fly-over) ----------
const buildDots = () => {
  const cols = Math.round((TERRAIN.xMax - TERRAIN.xMin) / DOTS.dx) + 1;
  const rowsPerPeriod = Math.round(TERRAIN.period / DOTS.dz);
  const dz = TERRAIN.period / rowsPerPeriod;
  const rows = rowsPerPeriod * TERRAIN.periodsInView;
  const data = new Float32Array(cols * rows * 4);
  const data2 = new Float32Array(cols * rows * 4);
  // per-(col,row-in-period) randomness so the lattice repeats every period
  const rnd = mulberry32(SEED + 1);
  const table = new Float32Array(cols * rowsPerPeriod);
  for (let i = 0; i < table.length; i++) table[i] = rnd();
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      data[k * 4] = TERRAIN.xMin + c * DOTS.dx;
      data[k * 4 + 1] = TERRAIN.zFar + r * dz;
      data2[k * 4] = table[(r % rowsPerPeriod) * cols + c];
      k++;
    }
  }
  return { data, data2, count: cols * rows };
};

const buildPlexus = () => {
  const cols = Math.round((TERRAIN.xMax - TERRAIN.xMin) / PLEXUS.spacingX) + 1;
  const rowsPerPeriod = Math.round(TERRAIN.period / PLEXUS.spacingZ);
  const sz = TERRAIN.period / rowsPerPeriod;
  const rows = rowsPerPeriod * TERRAIN.periodsInView;
  const rnd = mulberry32(SEED + 2);
  // random table per (col, row-in-period)
  type NodeRand = {
    jx: number;
    jz: number;
    lift: number;
    colour: number;
    bright: number;
    orbitK: number;
    orbitPhase: number;
    diag: number;
    keepH: number;
    keepV: number;
    keepD: number;
  };
  const table: NodeRand[] = [];
  for (let i = 0; i < cols * rowsPerPeriod; i++) {
    table.push({
      jx: (rnd() * 2 - 1) * PLEXUS.jitter * PLEXUS.spacingX,
      jz: (rnd() * 2 - 1) * PLEXUS.jitter * sz,
      lift: rnd() * rnd() * PLEXUS.liftRandom,
      colour: rnd() < PLEXUS.magentaShare ? 1 : 0,
      bright: 0.55 + rnd() * 0.65,
      orbitK: rnd() < 0.5 ? 1 : -1,
      orbitPhase: rnd(),
      diag: rnd(),
      keepH: rnd(),
      keepV: rnd(),
      keepD: rnd(),
    });
  }
  const T = (c: number, r: number) =>
    table[(((r % rowsPerPeriod) + rowsPerPeriod) % rowsPerPeriod) * cols + c];
  const nodeA = (c: number, r: number, zOffset = 0) => {
    const t = T(c, r);
    return [
      TERRAIN.xMin + c * PLEXUS.spacingX + t.jx,
      TERRAIN.zFar + (r + 0.5) * sz + t.jz + zOffset,
      t.lift,
      0,
    ];
  };
  const nodeB = (c: number, r: number) => {
    const t = T(c, r);
    return [t.colour, t.bright, t.orbitK, t.orbitPhase];
  };
  const nodes: number[] = [];
  const nodes2: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      nodes.push(...nodeA(c, r));
      nodes2.push(...nodeB(c, r));
    }
  }
  const a: number[] = [];
  const a2: number[] = [];
  const b: number[] = [];
  const b2: number[] = [];
  const edge = (c0: number, r0: number, c1: number, r1: number) => {
    // rows wrap around the lattice depth: the far neighbour is shifted by DEPTH
    const wrap = r1 >= rows ? DEPTH : 0;
    a.push(...nodeA(c0, r0));
    a2.push(...nodeB(c0, r0));
    b.push(...nodeA(c1, r1 % rows, wrap));
    b2.push(...nodeB(c1, r1 % rows));
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = T(c, r);
      if (c + 1 < cols && t.keepH < PLEXUS.edgeKeep) edge(c, r, c + 1, r);
      if (t.keepV < PLEXUS.edgeKeep) edge(c, r, c, r + 1);
      if (c + 1 < cols && t.keepD < PLEXUS.edgeKeep) {
        if (t.diag < 0.5) edge(c, r, c + 1, r + 1);
        else edge(c + 1, r, c, r + 1);
      }
    }
  }
  return {
    nodes: new Float32Array(nodes),
    nodes2: new Float32Array(nodes2),
    nodeCount: cols * rows,
    a: new Float32Array(a),
    a2: new Float32Array(a2),
    b: new Float32Array(b),
    b2: new Float32Array(b2),
    edgeCount: a.length / 4,
  };
};

const DOT_DATA = buildDots();
const PLEXUS_DATA = buildPlexus();

const col = (hex: string) => new THREE.Color(hex); // stored linear (ColorManagement)
const disp = (hex: string) => {
  // display-space (sRGB) components, for the background gradient shader
  const c = new THREE.Color();
  c.setStyle(hex, THREE.SRGBColorSpace);
  const o = { r: 0, g: 0, b: 0 };
  c.getRGB(o, THREE.SRGBColorSpace);
  return new THREE.Vector3(o.r, o.g, o.b);
};

export type RenderParams = {
  frame: number;
  loopFrames: number;
  flyover: boolean;
  palette: Palette;
  look: Look;
};

export class PlexusRenderer {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  quadScene: THREE.Scene;
  quadCam: THREE.OrthographicCamera;
  quad: THREE.Mesh;
  sceneRT: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[] = [];
  tmps: THREE.WebGLRenderTarget[] = [];
  common: Record<string, THREE.IUniform>;
  dotMat: THREE.ShaderMaterial;
  dotSoftMat: THREE.ShaderMaterial;
  upMat: THREE.ShaderMaterial;
  softScene: THREE.Scene;
  softRT: THREE.WebGLRenderTarget;
  nodeMat: THREE.ShaderMaterial;
  lineMat: THREE.ShaderMaterial;
  blurMat: THREE.ShaderMaterial;
  downMat: THREE.ShaderMaterial;
  finalMat: THREE.ShaderMaterial;
  w: number;
  h: number;
  gw: number;
  gh: number;
  guard: number;
  pxScale: number;

  constructor(canvas: HTMLCanvasElement, dpr: number) {
    this.pxScale = dpr;
    this.w = Math.round(WIDTH * dpr);
    this.h = Math.round(HEIGHT * dpr);
    // Guard band: the emissive layers render into a buffer larger than the frame, so
    // blurred sprites whose centres sit just outside the frame still reach into it.
    this.guard = Math.round(GUARD_4K * dpr);
    this.gw = this.w + 2 * this.guard;
    this.gh = this.h + 2 * this.guard;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.w, this.h, false);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = false;

    const rtOpts = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };
    this.sceneRT = new THREE.WebGLRenderTarget(this.gw, this.gh, rtOpts);
    this.softRT = new THREE.WebGLRenderTarget(Math.ceil(this.gw / SOFT_DIV), Math.ceil(this.gh / SOFT_DIV), rtOpts);
    let mw = this.gw;
    let mh = this.gh;
    for (let i = 0; i < 5; i++) {
      mw = Math.max(1, Math.round(mw / 2));
      mh = Math.max(1, Math.round(mh / 2));
      this.mips.push(new THREE.WebGLRenderTarget(mw, mh, rtOpts));
      this.tmps.push(new THREE.WebGLRenderTarget(mw, mh, rtOpts));
    }

    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, WIDTH / HEIGHT, CAMERA.near, CAMERA.far);
    this.camera.position.set(...CAMERA.position);
    this.camera.lookAt(new THREE.Vector3(...CAMERA.target));
    this.camera.rotateZ(THREE.MathUtils.degToRad(CAMERA.roll));
    this.camera.updateMatrixWorld(true);
    // widen the projection to cover the guard band (frame stays exactly the same)
    this.camera.projectionMatrix.premultiply(
      new THREE.Matrix4().makeScale(this.w / this.gw, this.h / this.gh, 1),
    );
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();

    this.common = {
      uPhase: { value: 0 },
      uScroll: { value: 0 },
      uZFar: { value: TERRAIN.zFar },
      uDepth: { value: DEPTH },
      uFocus: { value: 9 },
      uAperture: { value: 400 },
      uFogStart: { value: 10 },
      uFogDensity: { value: 0.05 },
      uPxScale: { value: dpr },
      uRes: { value: new THREE.Vector2(this.gw, this.gh) },
    };
    const additive = {
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    };

    // Dots
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    // Dots are GL points: one vertex per dot keeps the terrain evaluation cheap.
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOT_DATA.count * 3), 3));
    dotGeo.setAttribute('aData', new THREE.BufferAttribute(DOT_DATA.data, 4));
    dotGeo.setAttribute('aData2', new THREE.BufferAttribute(DOT_DATA.data2, 4));
    this.dotMat = new THREE.ShaderMaterial({
      vertexShader: DOT_VERT,
      fragmentShader: DOT_FRAG,
      uniforms: {
        ...this.common,
        uSparkle: { value: 0.9 },
        uSparkleCol: { value: new THREE.Color() },
        uTintPink: { value: new THREE.Color() },
        uTintCyan: { value: new THREE.Color() },
        uLayer: { value: 0 },
        uLayerScale: { value: 1 },
        uSplit: { value: SOFT_SPLIT },
        uShade: { value: DOTS.shade },
        uLightDir: { value: new THREE.Vector3(...DOTS.lightDir) },
        uRadius: { value: DOTS.radius },
        uCocMax: { value: 60 },
        uEnergy: { value: 1 },
        uDrift: { value: 0 },
        uLift: { value: 0 },
        uFollow: { value: 1 },
        uNearFade: { value: 2 },
        uColA: { value: new THREE.Color() },
        uColB: { value: new THREE.Color() },
        uColC: { value: new THREE.Color() },
      },
      ...additive,
    });
    const dots = new THREE.Points(dotGeo, this.dotMat);
    dots.frustumCulled = false;
    // soft layer: same dots, drawn into a quarter-resolution buffer when blurred
    this.dotSoftMat = this.dotMat.clone();
    this.dotSoftMat.uniforms = { ...this.dotMat.uniforms, uLayer: { value: 1 }, uLayerScale: { value: 1 / SOFT_DIV } };
    const dotsSoft = new THREE.Points(dotGeo, this.dotSoftMat);
    dotsSoft.frustumCulled = false;
    this.softScene = new THREE.Scene();
    this.softScene.add(dotsSoft);

    // Nodes
    const nodeGeo = new THREE.InstancedBufferGeometry();
    nodeGeo.index = quadGeo.index;
    nodeGeo.setAttribute('position', quadGeo.getAttribute('position'));
    nodeGeo.setAttribute('aData', new THREE.InstancedBufferAttribute(PLEXUS_DATA.nodes, 4));
    nodeGeo.setAttribute('aData2', new THREE.InstancedBufferAttribute(PLEXUS_DATA.nodes2, 4));
    nodeGeo.instanceCount = PLEXUS_DATA.nodeCount;
    this.nodeMat = new THREE.ShaderMaterial({
      vertexShader: SPRITE_VERT,
      fragmentShader: SPRITE_FRAG,
      uniforms: {
        ...this.common,
        uKind: { value: 1 },
        uCore: { value: 0 },
        uShade: { value: 0 },
        uLightDir: { value: new THREE.Vector3(0, 1, 0) },
        uRadius: { value: PLEXUS.nodeRadius },
        uCocMax: { value: 200 },
        uEnergy: { value: 1 },
        uDrift: { value: PLEXUS.drift },
        uLift: { value: PLEXUS.lift },
        uFollow: { value: PLEXUS.follow },
        uNearFade: { value: 2 },
        uColA: { value: new THREE.Color() },
        uColB: { value: new THREE.Color() },
        uColC: { value: new THREE.Color() },
      },
      ...additive,
    });
    const nodes = new THREE.Mesh(nodeGeo, this.nodeMat);
    nodes.frustumCulled = false;

    // Lines
    const lineGeo = new THREE.InstancedBufferGeometry();
    lineGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3),
    );
    lineGeo.setIndex([0, 1, 2, 0, 2, 3]);
    lineGeo.setAttribute('aA', new THREE.InstancedBufferAttribute(PLEXUS_DATA.a, 4));
    lineGeo.setAttribute('aA2', new THREE.InstancedBufferAttribute(PLEXUS_DATA.a2, 4));
    lineGeo.setAttribute('aB', new THREE.InstancedBufferAttribute(PLEXUS_DATA.b, 4));
    lineGeo.setAttribute('aB2', new THREE.InstancedBufferAttribute(PLEXUS_DATA.b2, 4));
    lineGeo.instanceCount = PLEXUS_DATA.edgeCount;
    this.lineMat = new THREE.ShaderMaterial({
      vertexShader: LINE_VERT,
      fragmentShader: LINE_FRAG,
      uniforms: {
        ...this.common,
        uWidth: { value: PLEXUS.lineWidth },
        uCocMax: { value: 200 },
        uEnergy: { value: 1 },
        uDrift: { value: PLEXUS.drift },
        uLift: { value: PLEXUS.lift },
        uFollow: { value: PLEXUS.follow },
        uNearFade: { value: 2 },
        uColA: { value: new THREE.Color() },
        uColC: { value: new THREE.Color() },
      },
      ...additive,
    });
    const lines = new THREE.Mesh(lineGeo, this.lineMat);
    lines.frustumCulled = false;

    this.scene = new THREE.Scene();
    // fixed draw order: dots, lines, nodes (additive, so order only matters for float rounding)
    dots.renderOrder = 0;
    lines.renderOrder = 1;
    nodes.renderOrder = 2;
    this.scene.add(dots, lines, nodes);

    // Fullscreen passes
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.upMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: UPSAMPLE_FRAG,
      uniforms: { tSrc: { value: this.softRT.texture }, uSrcSize: { value: new THREE.Vector2(this.softRT.width, this.softRT.height) } },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    this.downMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: DOWN_FRAG,
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.finalMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: FINAL_FRAG,
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tB0: { value: this.mips[0].texture },
        tB1: { value: this.mips[1].texture },
        tB2: { value: this.mips[2].texture },
        tB3: { value: this.mips[3].texture },
        tB4: { value: this.mips[4].texture },
        uBloomW: { value: new THREE.Vector4() },
        uBloomW4: { value: 0 },
        uBloom: { value: 0 },
        uBloomTint: { value: new THREE.Color() },
        uExposure: { value: 1 },
        uBgTL: { value: new THREE.Vector3() },
        uBgTR: { value: new THREE.Vector3() },
        uBgBL: { value: new THREE.Vector3() },
        uBgBR: { value: new THREE.Vector3() },
        uBgGlow: { value: new THREE.Vector3() },
        uBgGlowPos: { value: new THREE.Vector2(0.5, 0.0) },
        uBgGlowSize: { value: 0.5 },
        uVignette: { value: 0 },
        uDither: { value: 1 },
        uGrain: { value: 0 },
        uFrame: { value: 0 },
        uAspect: { value: WIDTH / HEIGHT },
        uCrop: { value: new THREE.Vector4(this.guard / this.gw, this.guard / this.gh, this.w / this.gw, this.h / this.gh) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.finalMat);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  render(p: RenderParams) {
    const { look, palette } = p;
    const phase = (p.frame / p.loopFrames) * Math.PI * 2;
    const scroll = p.flyover
      ? (p.frame / p.loopFrames) * TERRAIN.period * FLYOVER.periodsPerLoop
      : 0;
    const c = this.common;
    c.uPhase.value = phase;
    c.uScroll.value = scroll;
    c.uFocus.value = look.focus;
    c.uAperture.value = look.aperture;
    c.uFogStart.value = look.fogStart;
    c.uFogDensity.value = look.fogDensity;

    const du = this.dotMat.uniforms;
    du.uColA.value = col(palette.dotLow);
    du.uColB.value = col(palette.dotHigh);
    du.uColC.value = col(palette.dotFar);
    du.uCocMax.value = look.cocMaxDots;
    du.uSparkle.value = look.crestSparkle;
    du.uSparkleCol.value = col(palette.sparkle);
    du.uTintPink.value = col(palette.nodeB);
    du.uTintCyan.value = col(palette.nodeA);
    du.uEnergy.value = look.dotEnergy;
    du.uNearFade.value = look.dotNearFade;
    const nu = this.nodeMat.uniforms;
    nu.uColA.value = col(palette.nodeA);
    nu.uColB.value = col(palette.nodeB);
    nu.uColC.value = col(palette.dotFar);
    nu.uCocMax.value = look.cocMaxNodes;
    nu.uEnergy.value = look.nodeEnergy;
    nu.uNearFade.value = look.nearFade;
    nu.uCore.value = look.nodeCore;
    const lu = this.lineMat.uniforms;
    lu.uColA.value = col(palette.line);
    lu.uColC.value = col(palette.dotFar);
    lu.uCocMax.value = look.cocMaxNodes;
    lu.uEnergy.value = look.lineEnergy;
    lu.uNearFade.value = look.nearFade;

    // 1. emissive layers into the half-float buffer: blurred dots at 1/4 res,
    //    then sharp dots, lines and nodes at full res, then the soft layer added in
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.setRenderTarget(this.softRT);
    this.renderer.clear(true, false, false);
    this.renderer.render(this.softScene, this.camera);
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear(true, false, false);
    this.renderer.render(this.scene, this.camera);
    this.pass(this.upMat, this.sceneRT);

    // 2. bloom mip chain: downsample + separable gaussian per level
    let src: THREE.WebGLRenderTarget = this.sceneRT;
    for (let i = 0; i < this.mips.length; i++) {
      this.downMat.uniforms.tSrc.value = src.texture;
      this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.pass(this.downMat, this.tmps[i]);
      this.blurMat.uniforms.tSrc.value = this.tmps[i].texture;
      this.blurMat.uniforms.uDir.value.set(1 / this.tmps[i].width, 0);
      this.pass(this.blurMat, this.mips[i]);
      this.blurMat.uniforms.tSrc.value = this.mips[i].texture;
      this.blurMat.uniforms.uDir.value.set(0, 1 / this.mips[i].height);
      this.pass(this.blurMat, this.tmps[i]);
      // copy back via blur-free downsample is unnecessary: swap roles
      const t = this.mips[i];
      this.mips[i] = this.tmps[i];
      this.tmps[i] = t;
      src = this.mips[i];
    }

    // 3. composite: background + emissive + bloom -> ACES -> sRGB -> lens -> dither
    const fu = this.finalMat.uniforms;
    fu.tScene.value = this.sceneRT.texture;
    fu.tB0.value = this.mips[0].texture;
    fu.tB1.value = this.mips[1].texture;
    fu.tB2.value = this.mips[2].texture;
    fu.tB3.value = this.mips[3].texture;
    fu.tB4.value = this.mips[4].texture;
    const r = look.bloomRadius;
    const w = [1, r, r * r, r * r * r, r * r * r * r];
    const sum = w.reduce((a, b) => a + b, 0);
    fu.uBloomW.value.set(w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum);
    fu.uBloomW4.value = w[4] / sum;
    fu.uBloom.value = look.bloomStrength;
    fu.uBloomTint.value = col(palette.bloomTint).multiplyScalar(1.6);
    fu.uExposure.value = look.exposure;
    fu.uBgTL.value = disp(palette.bgTopLeft);
    fu.uBgTR.value = disp(palette.bgTopRight);
    fu.uBgBL.value = disp(palette.bgBottomLeft);
    fu.uBgBR.value = disp(palette.bgBottomRight);
    fu.uBgGlow.value = disp(palette.bgGlow);
    fu.uBgGlowPos.value.set(look.bgGlowPos[0], look.bgGlowPos[1]);
    fu.uBgGlowSize.value = look.bgGlowSize;
    fu.uVignette.value = look.vignette;
    fu.uDither.value = look.dither;
    fu.uGrain.value = look.grain;
    fu.uFrame.value = p.frame;
    this.pass(this.finalMat, null);
  }

  dispose() {
    this.sceneRT.dispose();
    this.softRT.dispose();
    this.mips.forEach((m) => m.dispose());
    this.tmps.forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
