import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { cameras, CameraPreset, DURATION_IN_FRAMES, dust as dustCfg, grid, palette } from "./config";
import { look } from "./look";
import { mulberry32 } from "./random";
import { DUST_FRAG, DUST_VERT, FINAL_FRAG, FINAL_VERT, GRID_FRAG, GRID_VERT } from "./shaders";

// ---------------------------------------------------------------------------
// Colour helpers. Background colours are given in display sRGB; we solve for the
// scene-linear value that the ACES Filmic + sRGB output maps back onto them.
// ---------------------------------------------------------------------------
const hexToRgb = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const srgbToLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linToSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const mat = (m: number[][], v: number[]) => [0, 1, 2].map((r) => m[0][r] * v[0] + m[1][r] * v[1] + m[2][r] * v[2]);
const IN = [[0.59719, 0.076, 0.0284], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]];
const OUT = [[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]];
const rrt = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const acesDisplay = (lin: number[], exposure: number) => {
  const c = mat(IN, lin.map((x) => (x * exposure) / 0.6));
  return mat(OUT, c.map(rrt)).map((x) => linToSrgb(Math.min(1, Math.max(0, x))));
};
/** scene-linear colour whose ACES + sRGB output equals the given display colour */
const sceneLinearFor = (hex: string, exposure: number): THREE.Vector3 => {
  const target = hexToRgb(hex);
  let x = target.map(srgbToLin);
  for (let it = 0; it < 200; it++) {
    const y = acesDisplay(x, exposure);
    x = x.map((xi, i) => Math.max(0, xi + (target[i] - y[i]) * 0.8 * Math.max(xi, 0.05)));
  }
  return new THREE.Vector3(x[0], x[1], x[2]);
};
const linColor = (hex: string) => new THREE.Vector3(...hexToRgb(hex).map(srgbToLin));

// ---------------------------------------------------------------------------
// Dust: generated once at module level from a seeded PRNG.
// ---------------------------------------------------------------------------
const dustAttributes = (() => {
  const rnd = mulberry32(dustCfg.seed);
  const n = dustCfg.fineCount + dustCfg.moteCount;
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const bright = new Float32Array(n);
  const phase = new Float32Array(n); // where in its one-loop lifetime each particle starts
  const T = dustCfg.tileCells;
  for (let i = 0; i < n; i++) {
    let u = (rnd() - 0.5) * T;
    let v = (rnd() - 0.5) * T;
    let h: number;
    if (i < dustCfg.fineCount) {
      // most fine specks gather along the grid lines, the rest drift between them
      if (rnd() < 0.85) {
        const along = rnd() < 0.5;
        const off = (rnd() - 0.5) * 0.12 * (0.3 + rnd());
        if (along) u = Math.round(u) + off;
        else v = Math.round(v) + off;
      }
      h = Math.pow(rnd(), 2) * 0.08;
      size[i] = look.dustSizePx * (0.55 + 0.9 * rnd());
      bright[i] = 0.35 + 0.65 * Math.pow(rnd(), 1.5);
    } else {
      h = 0.03 + Math.pow(rnd(), 1.3) * 0.35;
      size[i] = look.moteSizePx * (0.7 + 0.8 * rnd());
      bright[i] = 0.4 + 0.6 * rnd();
    }
    phase[i] = rnd();
    pos.set([u, v, h], i * 3);
  }
  return { pos, size, bright, phase, n };
})();

const deg = Math.PI / 180;

type Res = {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  rt: THREE.WebGLRenderTarget;
  gridMat: THREE.ShaderMaterial;
  dustMat: THREE.ShaderMaterial;
  moteMat: THREE.ShaderMaterial;
  finalMat: THREE.ShaderMaterial;
  tri: THREE.BufferGeometry;
  dispose: () => void;
};

const buildResources = (camera: CameraPreset): Res => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(camera.fovDeg, 16 / 9, 0.05, 400);
  cam.rotation.order = "YXZ";
  cam.rotation.set(-camera.pitchDeg * deg, camera.yawDeg * deg, 0);
  cam.position.set(0, camera.height * grid.cell, 0);
  cam.updateMatrixWorld(true);

  const yaw = grid.yawDeg * deg;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  // GLSL mat2 is column-major: mat2(a, b, c, d) = [[a, c], [b, d]]
  const w2g = [c, s, -s, c];
  const g2w = [c, -s, s, c];

  // tile centre: the ground point the camera looks at, in grid coordinates
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  const depthScale = camera.focusDistance / cameras.v1.focusDistance;
  const tFocus = fwd.y < -1e-3 ? -cam.position.y / fwd.y : camera.focusDistance;
  const ground = cam.position.clone().add(fwd.multiplyScalar(Math.min(tFocus, 14)));
  const tc = new THREE.Vector2(c * ground.x + -s * ground.z, s * ground.x + c * ground.z).divideScalar(grid.cell);

  const common = {
    uOffset: { value: new THREE.Vector2() },
    uCell: { value: grid.cell },
    uFocus: { value: camera.focusDistance * grid.cell },
    uAperture: { value: look.aperture },
    uPxScale: { value: 1 },
    uFogDensity: { value: look.fogDensity / (depthScale * grid.cell) },
    // fog and near fade are tuned for Version 1's focus distance; they scale with the
    // focus distance so a different camera keeps the same depth layering
    uFogStart: { value: look.fogStart * depthScale * grid.cell },
  };

  const gridMat = new THREE.ShaderMaterial({
    vertexShader: GRID_VERT,
    fragmentShader: GRID_FRAG,
    uniforms: {
      ...common,
      uWorldToGrid: { value: new THREE.Matrix2().fromArray(w2g) },
      uLineW: { value: look.lineWidth },
      uLineI: { value: look.lineIntensity },
      uDotR: { value: look.dotRadius },
      uDotI: { value: look.dotIntensity },
      uHalo: { value: look.dotHalo },
      uHaloSize: { value: look.dotHaloSize },
      uSubN: { value: look.speckGrid },
      uRipple: { value: look.gridRipple },
      uLoopPh: { value: 0 },
      uSubDensity: { value: look.speckDensity },
      uSubR: { value: look.speckRadius },
      uSubI: { value: look.speckIntensity },
      uNearFade: { value: new THREE.Vector2(...look.nearFade).multiplyScalar(depthScale * grid.cell) },
      uLineCol: { value: linColor(palette.line) },
      uDotCol: { value: linColor(palette.dot) },
    },
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), gridMat);
  plane.rotation.x = -Math.PI / 2;
  plane.frustumCulled = false;
  scene.add(plane);

  const mkDust = (from: number, to: number, intensity: number, onlyDefocused: boolean) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((to - from) * 3), 3));
    geo.setAttribute("aGrid", new THREE.BufferAttribute(dustAttributes.pos.slice(from * 3, to * 3), 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(dustAttributes.size.slice(from, to), 1));
    geo.setAttribute("aBright", new THREE.BufferAttribute(dustAttributes.bright.slice(from, to), 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(dustAttributes.phase.slice(from, to), 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        ...common,
        uGridToWorld: { value: new THREE.Matrix2().fromArray(g2w) },
        uTile: { value: dustCfg.tileCells },
        uTileCenter: { value: tc },
        uLoop: { value: 0 },
        uShift: { value: new THREE.Vector2(grid.loopCells[0], grid.loopCells[1]) },
        uIntensity: { value: intensity },
        uOnlyDefocused: { value: onlyDefocused ? 1 : 0 },
        uColor: { value: linColor(palette.dust) },
      },
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    });
    const pts = new THREE.Points(geo, m);
    pts.frustumCulled = false;
    scene.add(pts);
    return m;
  };
  const dustMat = mkDust(0, dustCfg.fineCount, look.dustIntensity, false);
  const moteMat = mkDust(dustCfg.fineCount, dustAttributes.n, look.moteIntensity, true);

  const rt = new THREE.WebGLRenderTarget(16, 16, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });

  const finalMat = new THREE.ShaderMaterial({
    vertexShader: FINAL_VERT,
    fragmentShader: FINAL_FRAG,
    uniforms: {
      tScene: { value: rt.texture },
      uBgCenter: { value: sceneLinearFor(palette.bgCenter, look.exposure) },
      uBgEdge: { value: sceneLinearFor(palette.bgEdge, look.exposure) },
      uGlowC: { value: new THREE.Vector2(...look.bgGlowCenter) },
      uGlowR: { value: new THREE.Vector2(...look.bgGlowRadius) },
      uExposure: { value: look.exposure },
      uGrain: { value: look.grain },
      uFrame: { value: 0 },
      uVignette: { value: look.vignette },
      uBgNoise: { value: look.bgNoise },
      uDiffuse: { value: look.diffusion },
      uDiffuseR: { value: look.diffusionRadiusPx },
      uHaze: { value: look.haze },
      uHazeY: { value: look.hazeBand[0] },
      uHazeH: { value: look.hazeBand[1] },
      uCompW: { value: 3840 },
      uRes: { value: new THREE.Vector2(1, 1) },
    },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

  return {
    scene,
    cam,
    rt,
    gridMat,
    dustMat,
    moteMat,
    finalMat,
    tri,
    dispose: () => {
      rt.dispose();
      [gridMat, dustMat, moteMat, finalMat].forEach((m) => m.dispose());
      tri.dispose();
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
  };
};

/** 0..1 position of a frame inside the loop. */
export const loopPhase = (frame: number) =>
  (((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES) / DURATION_IN_FRAMES;

/** Grid offset (in cells) for a frame: whole cells per loop, so it loops seamlessly. */
export const gridOffset = (frame: number): [number, number] => {
  const k = loopPhase(frame);
  return [grid.loopCells[0] * k, grid.loopCells[1] * k];
};

const Pipeline: React.FC<{ frame: number; camera: CameraPreset; compWidth: number }> = ({ frame, camera, compWidth }) => {
  const gl = useThree((s) => s.gl);
  const defaultScene = useThree((s) => s.scene);
  const defaultCamera = useThree((s) => s.camera);
  const res = useMemo(() => buildResources(camera), [camera]);
  useEffect(() => () => res.dispose(), [res]);

  // Render the 3D layers into the half-float target, then the final pass to the
  // canvas, synchronously for this frame (no useFrame / no clock).
  useLayoutEffect(() => {
    const handle = delayRender(`data-grid frame ${frame}`);
    const size = gl.getDrawingBufferSize(new THREE.Vector2());
    if (res.rt.width !== size.x || res.rt.height !== size.y) res.rt.setSize(size.x, size.y);
    const pxScale = size.x / 1920;
    const [ou, ov] = gridOffset(frame);
    for (const m of [res.gridMat, res.dustMat, res.moteMat]) {
      m.uniforms.uOffset.value.set(ou, ov);
      m.uniforms.uPxScale.value = pxScale;
    }
    for (const m of [res.dustMat, res.moteMat]) m.uniforms.uLoop.value = loopPhase(frame);
    res.gridMat.uniforms.uLoopPh.value = loopPhase(frame);
    res.finalMat.uniforms.uFrame.value = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES; // grain repeats with the loop
    res.finalMat.uniforms.uRes.value.set(size.x, size.y);
    res.finalMat.uniforms.uCompW.value = compWidth;

    gl.autoClear = true;
    gl.setRenderTarget(res.rt);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    gl.render(res.scene, res.cam);
    gl.setRenderTarget(null);
    gl.render(defaultScene, defaultCamera);
    gl.getContext().finish();
    continueRender(handle);
  }, [frame, gl, res, defaultScene, defaultCamera, compWidth]);

  return <mesh frustumCulled={false} geometry={res.tri} material={res.finalMat} />;
};

export const GridScene: React.FC<{ camera: CameraPreset; frameOverride?: number }> = ({ camera, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  // Backing store follows the render scale (--scale=0.5 -> devicePixelRatio 0.5), capped at 1.
  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={dpr}
        flat
        linear
        gl={{ preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: "high-performance" }}
      >
        <Pipeline frame={frame} camera={camera} compWidth={width} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
