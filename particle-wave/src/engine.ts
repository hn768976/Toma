import * as THREE from "three";
import {
  CameraPreset,
  DUST,
  DURATION_IN_FRAMES,
  FAR_RIDGE,
  GRID,
  NOISE,
  SEED,
  SPARKLE,
  WAVES,
} from "./config";
import { LOOK } from "./look";
import { hexToLinear, mulberry32 } from "./rng";
import {
  BLUR_FRAG,
  DOWNSAMPLE_FRAG,
  FINAL_FRAG,
  FULLSCREEN_VERT,
  POINTS_FRAG,
  POINTS_VERT,
} from "./shaders";

// ---- Static point data, generated once at module level from a fixed seed -----------------------
const buildPointData = () => {
  const rand = mulberry32(SEED);
  const cols = Math.floor((GRID.xMax - GRID.xMin) / GRID.dotSpacing) + 1;
  const rows = Math.floor((GRID.zNear - GRID.zFar) / GRID.rowSpacing) + 1;
  const n = cols * rows + DUST.count;
  const position = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 4);
  const kind = new Float32Array(n);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    const z = GRID.zNear - r * GRID.rowSpacing;
    const off = 0; // rows are aligned (square grid), as in the reference
    for (let c = 0; c < cols; c++) {
      const x = GRID.xMin + c * GRID.dotSpacing + off + (rand() - 0.5) * GRID.jitter * GRID.dotSpacing;
      position.set([x, 0, z], i * 3);
      rnd.set([rand(), rand(), rand(), rand()], i * 4);
      kind[i] = 0;
      i++;
    }
  }
  for (let d = 0; d < DUST.count; d++) {
    const x = (rand() * 2 - 1) * DUST.xRange;
    const y = DUST.yMin + rand() * (DUST.yMax - DUST.yMin);
    const z = DUST.zNear + rand() * (DUST.zFar - DUST.zNear);
    position.set([x, y, z], i * 3);
    rnd.set([1, rand(), rand(), rand()], i * 4);
    kind[i] = 1;
    i++;
  }
  return { position, rnd, kind, count: n };
};

const POINT_DATA = buildPointData();

const v3 = (hex: string) => new THREE.Vector3(...hexToLinear(hex));

export type Engine = {
  render: (frame: number) => void;
  dispose: () => void;
};

export const createEngine = (
  canvas: HTMLCanvasElement,
  bw: number,
  bh: number,
  cam: CameraPreset,
): Engine => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(1);
  renderer.setSize(bw, bh, false);
  renderer.autoClear = false;

  const pxScale = bh / 2160;

  // ---- Scene: one Points object (surface + dust) ---------------------------------------------
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(POINT_DATA.position, 3));
  geom.setAttribute("aRand", new THREE.BufferAttribute(POINT_DATA.rnd, 4));
  geom.setAttribute("aKind", new THREE.BufferAttribute(POINT_DATA.kind, 1));
  geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1e5);

  const camera = new THREE.PerspectiveCamera(cam.fov, bw / bh, 0.05, 300);
  camera.position.set(...cam.position);
  camera.lookAt(new THREE.Vector3(...cam.target));
  camera.updateMatrixWorld();

  const projPx = bh / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));

  const pointsMat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: POINTS_VERT,
    fragmentShader: POINTS_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPhase: { value: 0 },
      uPxScale: { value: pxScale },
      uProjPx: { value: projPx },
      uFocus: { value: cam.focusDistance },
      uCocScale: { value: LOOK.cocScale * cam.dofScale },
      uCocPower: { value: LOOK.cocPower },
      uCocScaleFar: { value: LOOK.cocScaleFar * cam.dofScale },
      uCocMax: { value: LOOK.cocMaxPx },
      uDustCocMax: { value: LOOK.dustCocMaxPx },
      uDotWorld: { value: LOOK.dotWorldSize },
      uMinDot: { value: LOOK.minDotPx },
      uWaveK: {
        value: WAVES.map((w) => new THREE.Vector4(w.k[0], w.k[1], w.cycles, w.phase)),
      },
      uWaveA: { value: WAVES.map((w) => new THREE.Vector2(w.amp, w.swell)) },
      uNoise: { value: new THREE.Vector3(NOISE.amp, NOISE.scale, NOISE.circleRadius) },
      uRidgeA: {
        value: new THREE.Vector4(FAR_RIDGE.z, FAR_RIDGE.slant, FAR_RIDGE.curve, FAR_RIDGE.width),
      },
      uRidgeB: {
        value: new THREE.Vector4(FAR_RIDGE.x0, FAR_RIDGE.xSpread, FAR_RIDGE.amp, FAR_RIDGE.breathePower),
      },
      uKeyDir: { value: new THREE.Vector3(...LOOK.keyLightDir) },
      uDotColor: { value: v3(LOOK.dotColor) },
      uDotShadow: { value: v3(LOOK.dotShadowColor) },
      uSparkleColor: { value: v3(LOOK.sparkleColor) },
      uDustColor: { value: v3(LOOK.dustColor) },
      uDotIntensity: { value: LOOK.dotIntensity },
      uFocusBoost: { value: new THREE.Vector2(LOOK.focusBoost, LOOK.focusBoostCocPx) },
      uDustIntensity: { value: LOOK.dustIntensity },
      uRimStrength: { value: LOOK.rimStrength },
      uRimPower: { value: LOOK.rimPower },
      uRidgeGlow: { value: LOOK.ridgeGlow },
      uRidgeBlur: { value: LOOK.ridgeBlurPx },
      uRidgeGlowColor: { value: v3(LOOK.ridgeGlowColor) },
      uPool: {
        value: new THREE.Vector4(LOOK.pool.x, LOOK.pool.z, LOOK.pool.radius, LOOK.pool.floor),
      },
      uFog: { value: LOOK.fogDensity },
      uFarFade: {
        value: new THREE.Vector3(
          cam.focusDistance + LOOK.farFade.start,
          cam.focusDistance + LOOK.farFade.end,
          LOOK.farFade.floor,
        ),
      },
      uNearFade: {
        value: new THREE.Vector3(
          cam.focusDistance + LOOK.nearFade.start,
          cam.focusDistance + LOOK.nearFade.end,
          LOOK.nearFade.floor,
        ),
      },
      uSparkle: {
        value: new THREE.Vector4(
          SPARKLE.fraction,
          SPARKLE.sizeMul,
          SPARKLE.brightnessMul,
          SPARKLE.twinkleCycles,
        ),
      },
      uDust: { value: new THREE.Vector3(DUST.driftCycles, DUST.driftAmp, 0) },
    },
  });
  const points = new THREE.Points(geom, pointsMat);
  points.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(points);

  // ---- Render targets: half-float HDR, two bloom levels ---------------------------------------
  const rtOpts = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    stencilBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  } as const;
  const hdr = new THREE.WebGLRenderTarget(bw, bh, rtOpts);
  const w1 = Math.max(1, Math.round(bw / 4));
  const h1 = Math.max(1, Math.round(bh / 4));
  const w2 = Math.max(1, Math.round(bw / 16));
  const h2 = Math.max(1, Math.round(bh / 16));
  const b1a = new THREE.WebGLRenderTarget(w1, h1, rtOpts);
  const b1b = new THREE.WebGLRenderTarget(w1, h1, rtOpts);
  const b2a = new THREE.WebGLRenderTarget(w2, h2, rtOpts);
  const b2b = new THREE.WebGLRenderTarget(w2, h2, rtOpts);

  const quadGeom = new THREE.PlaneGeometry(2, 2);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mkPass = (frag: string, uniforms: Record<string, THREE.IUniform>) => {
    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: frag,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const s = new THREE.Scene();
    const m = new THREE.Mesh(quadGeom, mat);
    m.frustumCulled = false;
    s.add(m);
    return { scene: s, mat };
  };
  const down = mkPass(DOWNSAMPLE_FRAG, {
    tSrc: { value: null },
    uSrcTexel: { value: new THREE.Vector2() },
  });
  const blur = mkPass(BLUR_FRAG, {
    tSrc: { value: null },
    uDir: { value: new THREE.Vector2() },
    uSigma: { value: 1 },
  });
  const final = mkPass(FINAL_FRAG, {
    tHDR: { value: hdr.texture },
    tBloom1: { value: b1a.texture },
    tBloom2: { value: b2a.texture },
    uExposure: { value: LOOK.exposure * cam.exposureScale },
    uBlackPoint: { value: LOOK.blackPoint },
    uBloom1: { value: LOOK.bloomTight },
    uBloom2: { value: LOOK.bloomWide },
    uBgCentre: { value: v3(LOOK.bgCentre) },
    uBgEdge: { value: v3(LOOK.bgEdge) },
    uVignette: { value: LOOK.vignette },
    uVigRound: { value: LOOK.vignetteRoundness },
    uAspect: { value: bw / bh },
    uGrain: { value: LOOK.grain },
    uGrainCell: { value: Math.max(1, LOOK.grainCellPx * pxScale) },
    uFrame: { value: 0 },
  });

  const pass = (p: { scene: THREE.Scene }, target: THREE.WebGLRenderTarget | null) => {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(p.scene, quadCam);
  };
  const downsample = (src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget) => {
    down.mat.uniforms.tSrc.value = src.texture;
    // offset of one source texel puts each bilinear tap at the centre of a 2x2 block
    down.mat.uniforms.uSrcTexel.value.set(1 / src.width, 1 / src.height);
    pass(down, dst);
  };
  const blurInto = (a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, sigma: number) => {
    blur.mat.uniforms.uSigma.value = sigma;
    blur.mat.uniforms.tSrc.value = a.texture;
    blur.mat.uniforms.uDir.value.set(1 / a.width, 0);
    pass(blur, b);
    blur.mat.uniforms.tSrc.value = b.texture;
    blur.mat.uniforms.uDir.value.set(0, 1 / b.height);
    pass(blur, a);
  };

  const render = (frame: number) => {
    const f = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
    // Every time term advances by whole cycles per loop, so the loop phase is computed from the
    // wrapped frame: frame DURATION_IN_FRAMES is then exactly frame 0 (checked by LoopCheck). With an
    // unwrapped phase, float32 rounding of e.g. 47 * 2pi flips a few hundred sprite-edge pixels.
    pointsMat.uniforms.uPhase.value = (2 * Math.PI * f) / DURATION_IN_FRAMES;
    renderer.setRenderTarget(hdr);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    downsample(hdr, b1a);
    blurInto(b1a, b1b, Math.max(0.5, (LOOK.bloomTightRadiusPx * pxScale) / 4));
    downsample(b1a, b2a);
    blurInto(b2a, b2b, Math.max(0.5, (LOOK.bloomWideRadiusPx * pxScale) / 16));
    final.mat.uniforms.uFrame.value = f;
    pass(final, null);
  };

  const dispose = () => {
    [hdr, b1a, b1b, b2a, b2b].forEach((t) => t.dispose());
    geom.dispose();
    quadGeom.dispose();
    pointsMat.dispose();
    down.mat.dispose();
    blur.mat.dispose();
    final.mat.dispose();
    renderer.dispose();
  };

  return { render, dispose };
};
