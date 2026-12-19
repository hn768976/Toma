import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useVideoConfig } from "remotion";
import {
  Color,
  FloatType,
  DataUtils,
  HalfFloatType,
  LinearSRGBColorSpace,
  Mesh,
  MeshPhysicalMaterial,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
} from "three";
import { RenderTarget, WebGPURenderer } from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { applyCamera } from "./CoinSceneV2";
import { loadCoinAssets } from "./coinAssets";
import { HDRI_FILES, LOOK2, PATHTRACE_FRAME, RIG_V1 } from "./config";
import { makeEnvEquirect } from "./rig";
import { makeSkyTexture } from "./sky";
import { createStage, LAYER_NO_CONTACT } from "./stage";

// Ground-truth still: frame 240 of V1-coin-growth-arrows-v2 path traced with
// three-gpu-pathtracer (the installed 0.0.31 ships only WebGPUPathTracer; Chromium's
// WebGPU runs on SwiftShader here). Same stage, materials, HDRI + Lightformer environment
// (rebuilt on the CPU), backdrop and key light; the MeshReflectorMaterial top becomes an
// equivalent glossy MeshPhysicalMaterial; post effects off except tone mapping.
// Khronos PBR Neutral tone mapping (as three.js / postprocessing implement it)
const neutral = (r: number, g: number, b: number): [number, number, number] => {
  const start = 0.8 - 0.04;
  const desat = 0.15;
  const x = Math.min(r, g, b);
  const off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  r -= off;
  g -= off;
  b -= off;
  const peak = Math.max(r, g, b);
  if (peak < start) return [r, g, b];
  const d = 1 - start;
  const np = 1 - (d * d) / (peak + d - start);
  const k = np / peak;
  r *= k;
  g *= k;
  b *= k;
  const gg = 1 - 1 / (desat * (peak - np) + 1);
  return [r + (np - r) * gg, g + (np - g) * gg, b + (np - b) * gg];
};
const enc = (v: number) => {
  const c = Math.max(0, Math.min(1, v));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
};
const FLIP_Y = false;

export const PathtraceCoin: React.FC<{ samples: number; budgetMinutes?: number; frame?: number }> = ({
  samples,
  budgetMinutes = 70,
  frame = PATHTRACE_FRAME,
}) => {
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("path tracing", { timeoutInMilliseconds: (budgetMinutes + 30) * 60_000 }));
  const [status, setStatus] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const dpr = window.devicePixelRatio;
      const canvas = canvasRef.current!;
      const W = Math.max(1, Math.round(width * dpr));
      const H = Math.max(1, Math.round(height * dpr));
      // Headless Chromium cannot create a WebGPU swap chain for a page canvas here, so the
      // path tracer accumulates into an HDR render target that is read back, tone mapped with
      // the raster's curve (Khronos PBR Neutral) and drawn into a 2D canvas.
      const renderer = new WebGPURenderer({ antialias: false });
      await renderer.init();
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      renderer.toneMapping = NoToneMapping;
      const rt = new RenderTarget(W, H, { type: HalfFloatType, colorSpace: LinearSRGBColorSpace, depthBuffer: false });
      renderer.setRenderTarget(rt);

      const assets = await loadCoinAssets();
      const exr = new EXRLoader();
      exr.setDataType(FloatType);
      const hdri = await exr.loadAsync(staticFile(HDRI_FILES[LOOK2.hdri]));
      const sky = makeSkyTexture(RIG_V1, 1024, 512);
      const env = makeEnvEquirect(hdri, sky, RIG_V1, 1024, 512);

      const scene = new Scene();
      scene.background = sky;
      scene.environment = env; // already × environmentIntensity
      const stage = createStage(RIG_V1, assets);
      scene.add(stage.root);
      // pedestal top: glossy dielectric standing in for MeshReflectorMaterial
      const top = new Mesh(
        stage.top.geometry,
        new MeshPhysicalMaterial({ vertexColors: true, color: new Color(1, 1, 1), roughness: LOOK2.reflector.roughness, metalness: 0, ior: 1.5 }),
      );
      top.matrixAutoUpdate = false;
      top.matrix.copy(stage.top.matrix);
      scene.add(top);

      const camera = new PerspectiveCamera(24, width / height, 0.1, 400);
      camera.layers.enable(LAYER_NO_CONTACT);
      applyCamera(camera, frame, width / height);
      stage.update(frame, camera);
      scene.updateMatrixWorld(true);

      const pt = new WebGPUPathTracer(renderer);
      pt.renderDelay = 0;
      pt.fadeDuration = 0;
      pt.minSamples = 1;
      pt.maxSamples = samples;
      pt.maxBounces = 8;
      pt.stableNoise = true;
      pt.adaptiveFrameBudget = false;
      setStatus("building");
      await pt.setScene(scene, camera);
      let n = 0;
      let avg = 0;
      const t0 = performance.now();
      while (alive) {
        pt.renderSample();
        n++;
        if (n % 8 === 0) {
          const c = await pt.getSampleCountsAsync();
          avg = c.avg;
          setStatus(`${Math.round(avg)} spp`);
          console.log(`pathtrace: ${avg.toFixed(1)} spp (min ${c.min}) after ${((performance.now() - t0) / 1000).toFixed(0)} s`);
          // stop at the target, or when the time budget (software WebGPU here) runs out
          if (c.min >= samples || performance.now() - t0 > budgetMinutes * 60_000) break;
        } else {
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      pt.renderSample(); // write the finished accumulation into the render target
      const px = (await renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H)) as Uint16Array | Float32Array;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      const img = ctx.createImageData(W, H);
      const half = px instanceof Uint16Array;
      const rowLen = (px.length / H) | 0; // may include row padding
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * rowLen + x * 4;
          const c = [0, 1, 2].map((k) => (half ? DataUtils.fromHalfFloat(px[i + k]) : px[i + k]));
          const [r, g, b] = neutral(c[0], c[1], c[2]);
          const o = ((FLIP_Y ? H - 1 - y : y) * W + x) * 4;
          img.data[o] = enc(r);
          img.data[o + 1] = enc(g);
          img.data[o + 2] = enc(b);
          img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      // record the sample count reached (read back by the render script from the page title)
      document.title = `pathtrace ${avg.toFixed(1)} spp`;
      canvas.dataset.spp = avg.toFixed(1);
      console.log(`pathtrace done: ${avg.toFixed(1)} spp in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
      await new Promise((r) => setTimeout(r, 50));
      continueRender(handle);
    })().catch((e) => cancelRender(e));
    return () => {
      alive = false;
    };
  }, [handle, width, height, samples, frame, budgetMinutes]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} data-status={status} />
    </AbsoluteFill>
  );
};
