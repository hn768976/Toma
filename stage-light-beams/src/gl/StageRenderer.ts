import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  RawShaderMaterial,
  RGBAFormat,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
} from "three";
import {
  COMPOSITE_FRAG,
  DOWN_FRAG,
  FINAL_FRAG,
  FULLSCREEN_VERT,
  UP_FRAG,
  VOLUME_FRAG,
} from "./shaders";

const BLOOM_LEVELS = 6;

export type FrameState = {
  frame: number;
  camera: PerspectiveCamera;
  fixturePositions: Vector3[];
  fixtureDirections: Vector3[];
  fixtureColors: Vector3[];
  fixtureFacing: number[];
  fixtureScreen: Vector2[]; // output px, origin bottom-left
  fixtureVisible: number[];
  fixtureStreak: number[];
  sparkles: Vector3[]; // screen px x, y, visible
  sparkleColors: Vector3[];
  look: {
    coneK: number;
    spillK: number;
    spill: number;
    haze: number;
    noiseAmt: number;
    noiseScale: Vector3;
    drift: Vector3;
    hazeBox: Vector4;
    hazeCeil: Vector2;
    g: number;
    falloff: number;
    marchStart: number;
    marchEnd: number;
    steps: number;
    beamGain: number;
    smoke: number;
    smokeScale: number;
    coreR: number;
    coreWhite: number;
    coreI: number;
    haloR: number;
    haloI: number;
    facingHalo: number;
    facingHaloR: number;
    streakL: number;
    streakT: number;
    streakI: number;
    sparkleR: number;
    sparkleI: number;
    facingStreak: number;
    bloomStrength: number;
    bloomRadius: number;
    exposure: number;
    vignette: number;
    saturation: number;
    ditherAmount: number;
    ditherCellPx: number;
    grain: number;
  };
};

const rt = (w: number, h: number) =>
  new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    type: HalfFloatType, // half-float targets: no banding in soft glows
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });

const material = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: FULLSCREEN_VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

/**
 * Multi-pass renderer: volume (low res) -> composite (full res) -> bloom mip
 * chain -> final (tone map, grain, dither) to the canvas. Nothing here keeps
 * time: render() draws exactly the state it is given.
 */
export class StageRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: Mesh;
  private volumeRT: WebGLRenderTarget;
  private compRT: WebGLRenderTarget;
  private down: WebGLRenderTarget[] = [];
  private up: WebGLRenderTarget[] = [];
  private volumeMat: RawShaderMaterial;
  private compMat: RawShaderMaterial;
  private downMat: RawShaderMaterial;
  private upMat: RawShaderMaterial;
  private finalMat: RawShaderMaterial;

  constructor(
    canvas: HTMLCanvasElement,
    private width: number,
    private height: number,
    volumeDivisor: number,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.autoClear = false;

    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.volumeRT = rt(Math.round(width / volumeDivisor), Math.round(height / volumeDivisor));
    this.compRT = rt(width, height);
    let w = width;
    let h = height;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      this.down.push(rt(w, h));
      this.up.push(rt(w, h));
    }
    const arr = (n: number, f: () => unknown) => Array.from({ length: n }, f);
    this.volumeMat = material(VOLUME_FRAG, {
      uCamPos: { value: new Vector3() },
      uCamWorld: { value: null },
      uProjInv: { value: null },
      uFixPos: { value: arr(12, () => new Vector3()) },
      uFixDir: { value: arr(12, () => new Vector3()) },
      uFixCol: { value: arr(12, () => new Vector3()) },
      uConeK: { value: 0 },
      uSpillK: { value: 0 },
      uSpill: { value: 0 },
      uTime: { value: 0 },
      uHaze: { value: 1 },
      uNoiseAmt: { value: 0 },
      uNoiseScale: { value: new Vector3() },
      uDrift: { value: new Vector3() },
      uHazeBox: { value: new Vector4() },
      uHazeCeil: { value: new Vector2() },
      uG: { value: 0 },
      uFalloff: { value: 1 },
      uMarchStart: { value: 1 },
      uMarchEnd: { value: 30 },
      uSteps: { value: 64 },
    });
    this.compMat = material(COMPOSITE_FRAG, {
      uVolume: { value: this.volumeRT.texture },
      uVolTexel: { value: new Vector2(1 / this.volumeRT.width, 1 / this.volumeRT.height) },
      uRes: { value: new Vector2(width, height) },
      uPxScale: { value: width / 768 },
      uFixScreen: { value: arr(12, () => new Vector2()) },
      uFixFacing: { value: arr(12, () => 0) },
      uFixVisible: { value: arr(12, () => 1) },
      uFixStreak: { value: arr(12, () => 1) },
      uSparkle: { value: arr(24, () => new Vector3()) },
      uSparkleCol: { value: arr(24, () => new Vector3()) },
      uSparkleR: { value: 1 },
      uSparkleI: { value: 0 },
      uFixCol: { value: arr(12, () => new Vector3()) },
      uBeamGain: { value: 1 },
      uCoreR: { value: 1 },
      uCoreWhite: { value: 0.5 },
      uCoreI: { value: 1 },
      uHaloR: { value: 1 },
      uHaloI: { value: 1 },
      uFacingHalo: { value: 1 },
      uFacingHaloR: { value: 1 },
      uStreakL: { value: 1 },
      uStreakT: { value: 1 },
      uStreakI: { value: 1 },
      uFacingStreak: { value: 1 },
      uTime: { value: 0 },
      uSmoke: { value: 0 },
      uSmokeScale: { value: 1 },
    });
    this.downMat = material(DOWN_FRAG, { uSrc: { value: null }, uTexel: { value: new Vector2() } });
    this.upMat = material(UP_FRAG, {
      uSrc: { value: null },
      uBase: { value: null },
      uTexel: { value: new Vector2() },
      uRadius: { value: 1 },
    });
    this.finalMat = material(FINAL_FRAG, {
      uScene: { value: this.compRT.texture },
      uBloom: { value: this.up[0].texture },
      uBloomStrength: { value: 0 },
      uBloomNorm: { value: 1 / BLOOM_LEVELS },
      uExposure: { value: 1 },
      uVignette: { value: 0 },
      uSaturation: { value: 1 },
      uDither: { value: 1 },
      uDitherCell: { value: 1 },
      uGrain: { value: 0 },
      uFrame: { value: 0 },
      uRes: { value: new Vector2(width, height) },
    });
    this.quad = new Mesh(geo, this.volumeMat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  private pass(mat: RawShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  render(s: FrameState) {
    const L = s.look;
    const v = this.volumeMat.uniforms;
    v.uCamPos.value.copy(s.camera.position);
    v.uCamWorld.value = s.camera.matrixWorld;
    v.uProjInv.value = s.camera.projectionMatrixInverse;
    for (let i = 0; i < 12; i++) {
      v.uFixPos.value[i].copy(s.fixturePositions[i]);
      v.uFixDir.value[i].copy(s.fixtureDirections[i]);
      v.uFixCol.value[i].copy(s.fixtureColors[i]);
    }
    v.uConeK.value = L.coneK;
    v.uSpillK.value = L.spillK;
    v.uSpill.value = L.spill;
    v.uTime.value = s.frame / 30;
    v.uHaze.value = L.haze;
    v.uNoiseAmt.value = L.noiseAmt;
    v.uNoiseScale.value.copy(L.noiseScale);
    v.uDrift.value.copy(L.drift);
    v.uHazeBox.value.copy(L.hazeBox);
    v.uHazeCeil.value.copy(L.hazeCeil);
    v.uG.value = L.g;
    v.uFalloff.value = L.falloff;
    v.uMarchStart.value = L.marchStart;
    v.uMarchEnd.value = L.marchEnd;
    v.uSteps.value = L.steps;
    this.pass(this.volumeMat, this.volumeRT);

    const c = this.compMat.uniforms;
    for (let i = 0; i < 12; i++) {
      c.uFixScreen.value[i].copy(s.fixtureScreen[i]);
      c.uFixFacing.value[i] = s.fixtureFacing[i];
      c.uFixVisible.value[i] = s.fixtureVisible[i];
      c.uFixCol.value[i].copy(s.fixtureColors[i]);
      c.uFixStreak.value[i] = s.fixtureStreak[i];
    }
    for (let i = 0; i < 24; i++) {
      c.uSparkle.value[i].copy(s.sparkles[i]);
      c.uSparkleCol.value[i].copy(s.sparkleColors[i]);
    }
    c.uSparkleR.value = L.sparkleR;
    c.uSparkleI.value = L.sparkleI;
    c.uBeamGain.value = L.beamGain;
    c.uTime.value = s.frame / 30;
    c.uSmoke.value = L.smoke;
    c.uSmokeScale.value = L.smokeScale;
    c.uCoreR.value = L.coreR;
    c.uCoreWhite.value = L.coreWhite;
    c.uCoreI.value = L.coreI;
    c.uHaloR.value = L.haloR;
    c.uHaloI.value = L.haloI;
    c.uFacingHalo.value = L.facingHalo;
    c.uFacingHaloR.value = L.facingHaloR;
    c.uStreakL.value = L.streakL;
    c.uStreakT.value = L.streakT;
    c.uStreakI.value = L.streakI;
    c.uFacingStreak.value = L.facingStreak;
    this.pass(this.compMat, this.compRT);

    // Bloom mip chain.
    let src = this.compRT;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      this.downMat.uniforms.uSrc.value = src.texture;
      this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.pass(this.downMat, this.down[i]);
      src = this.down[i];
    }
    let coarse = this.down[BLOOM_LEVELS - 1];
    for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
      this.upMat.uniforms.uSrc.value = coarse.texture;
      this.upMat.uniforms.uBase.value = this.down[i].texture;
      this.upMat.uniforms.uTexel.value.set(1 / coarse.width, 1 / coarse.height);
      this.upMat.uniforms.uRadius.value = L.bloomRadius;
      this.pass(this.upMat, this.up[i]);
      coarse = this.up[i];
    }

    const f = this.finalMat.uniforms;
    f.uBloomStrength.value = L.bloomStrength;
    f.uExposure.value = L.exposure;
    f.uVignette.value = L.vignette;
    f.uSaturation.value = L.saturation;
    f.uDither.value = L.ditherAmount;
    f.uDitherCell.value = Math.max(1, Math.round(L.ditherCellPx * (this.height / 1080)));
    f.uGrain.value = L.grain;
    f.uFrame.value = s.frame;
    this.pass(this.finalMat, null);
    // Make sure the GPU (or SwiftShader) has finished before Remotion
    // screenshots the canvas.
    this.renderer.getContext().finish();
  }

  get size() {
    return { width: this.width, height: this.height };
  }

  dispose() {
    [this.volumeRT, this.compRT, ...this.down, ...this.up].forEach((t) => t.dispose());
    [this.volumeMat, this.compMat, this.downMat, this.upMat, this.finalMat].forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
