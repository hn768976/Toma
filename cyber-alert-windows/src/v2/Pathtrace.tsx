import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useVideoConfig } from "remotion";
import {
  CanvasTexture,
  Color,
  DataTexture,
  DataUtils,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  FloatType,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,

  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { RenderTarget, WebGPURenderer } from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { CAMERA_V1, FOV, FPS } from "../config";
import { cameraAt } from "../CyberWorld";
import { bodyGradient, slabGeometry } from "./glass";
import { buildLayout } from "./layout";
import { COLORS2, LOOK2 } from "./look2";
import { applyFrameState, buildWorld } from "./SceneV2";
import { loadFontsV2 } from "./textures";

// Ground-truth still: frame 240 of V1-cyber-alert-windows-v2, path traced with
// three-gpu-pathtracer. The installed 0.0.31 ships only WebGPUPathTracer (no WebGL path
// tracer any more); Chromium's WebGPU runs on SwiftShader here. Same layout, textures, warnings,
// code columns, HDRI + Lightformer environment (rebuilt on the CPU as one equirect map), key
// light and backdrop. MeshTransmissionMaterial → MeshPhysicalMaterial transmission with the same
// values; post effects off except the tone curve. The raster-only front coat (rim line /
// highlight sweep shader) has no path-traced equivalent and is left out.
export const PATHTRACE_FRAME = 240;

// the raster's tone curve (src/engine/HuePreservingToneEffect.ts, knee 0.6, white 0.7 @ 4..20)
const hueTone = (r: number, g: number, b: number, exposure: number): [number, number, number] => {
  r = Math.max(0, r * exposure);
  g = Math.max(0, g * exposure);
  b = Math.max(0, b * exposure);
  const m = Math.max(r, g, b);
  const k = 0.6;
  const t = m <= k ? m : k + (1 - k) * (1 - Math.exp(-(m - k) / (1 - k)));
  const s = t / Math.max(m, 1e-6);
  const x = Math.min(1, Math.max(0, (m - 4) / 16));
  const w = 0.7 * x * x * (3 - 2 * x);
  return [r * s + (t - r * s) * w, g * s + (t - g * s) * w, b * s + (t - b * s) * w];
};
const enc = (v: number) => {
  const c = Math.max(0, Math.min(1, v));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
};

// HDRI × envIntensity plus the Lightformer rectangles, as seen from the origin (what drei's
// <Environment> portal renders into its cube map), rotated like environmentRotation.
const LIGHTFORMERS: { pos: [number, number, number]; scale: [number, number]; color: string; intensity: number }[] = [
  { pos: [-7, 6, 7], scale: [9, 5], color: LOOK2.key.color, intensity: LOOK2.key.intensity },
  { pos: [-9, 0, -5], scale: [0.7, 12], color: LOOK2.rim.color, intensity: LOOK2.rim.intensity },
  { pos: [9, 0, -5], scale: [0.7, 12], color: LOOK2.rim.color, intensity: LOOK2.rim.intensity },
  { pos: [0, 10, 0], scale: [16, 7], color: LOOK2.top.color, intensity: LOOK2.top.intensity },
  { pos: [0, -6, 8], scale: [16, 6], color: LOOK2.bounce.color, intensity: LOOK2.bounce.intensity },
];
const buildEnv = (hdri: DataTexture, W: number, H: number) => {
  const src = hdri.image as { data: Float32Array; width: number; height: number };
  const sw = src.width;
  const sh = src.height;
  const ch = src.data.length / (sw * sh);
  const out = new Float32Array(W * H * 4);
  const rects = LIGHTFORMERS.map((l) => {
    const c = new Vector3(...l.pos);
    const m = new Matrix4().lookAt(c, new Vector3(0, 0, 0), new Vector3(0, 1, 0));
    const ux = new Vector3().setFromMatrixColumn(m, 0);
    const uy = new Vector3().setFromMatrixColumn(m, 1);
    const n = c.clone().normalize().negate();
    const col = new Color(l.color).multiplyScalar(l.intensity);
    return { c, ux, uy, n, sx: l.scale[0] / 2, sy: l.scale[1] / 2, col };
  });
  const rot = -LOOK2.envRotationY;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const d = new Vector3();
  for (let y = 0; y < H; y++) {
    const theta = ((y + 0.5) / H - 0.5) * Math.PI;
    for (let x = 0; x < W; x++) {
      const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
      // world direction of this texel (three's equirect convention)
      d.set(Math.cos(theta) * Math.cos(phi), Math.sin(theta), Math.cos(theta) * Math.sin(phi));
      // into portal space (undo environmentRotation)
      const px = d.x * cr + d.z * sr;
      const pz = -d.x * sr + d.z * cr;
      const pd = new Vector3(px, d.y, pz);
      const u = Math.atan2(pd.z, pd.x) / (2 * Math.PI) + 0.5;
      const v = Math.asin(Math.max(-1, Math.min(1, pd.y))) / Math.PI + 0.5;
      const sx = Math.min(sw - 1, Math.floor(u * sw));
      const sy = Math.min(sh - 1, Math.floor(v * sh));
      const si = (sy * sw + sx) * ch;
      let r = src.data[si];
      let g = src.data[si + 1];
      let b = src.data[si + 2];
      for (const R of rects) {
        const dn = pd.dot(R.n);
        if (dn >= -1e-4) continue;
        const t = R.c.dot(R.n) / dn;
        if (t <= 0) continue;
        const p = pd.clone().multiplyScalar(t).sub(R.c);
        if (Math.abs(p.dot(R.ux)) <= R.sx && Math.abs(p.dot(R.uy)) <= R.sy) {
          r += R.col.r;
          g += R.col.g;
          b += R.col.b;
        }
      }
      const o = (y * W + x) * 4;
      out[o] = r * LOOK2.envIntensity;
      out[o + 1] = g * LOOK2.envIntensity;
      out[o + 2] = b * LOOK2.envIntensity;
      out[o + 3] = 1;
    }
  }
  const t = new DataTexture(out, W, H, RGBAFormat, FloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = LinearSRGBColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};

const backdropTexture = () => {
  const W = 512;
  const H = 288;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(W, H);
  const top = new Color(COLORS2.bgTop);
  const bot = new Color(COLORS2.bgBottom);
  const ss = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < H; y++) {
    const vy = 1 - (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const vx = (x + 0.5) / W;
      const k = ss(0.1, 1, vy);
      const dx = (vx - 0.5) * 1.78;
      const dy = vy - 0.42;
      const hz = Math.exp(-(dx * dx + dy * dy) * 0.7);
      const c = new Color().lerpColors(bot, top, k);
      c.r += 0.004 * hz;
      c.g += 0.014 * hz;
      c.b += 0.05 * hz;
      const o = (y * W + x) * 4;
      c.convertLinearToSRGB();
      img.data[o] = c.r * 255;
      img.data[o + 1] = c.g * 255;
      img.data[o + 2] = c.b * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
};

// unlit premultiplied face material → black, emissive, alpha from the same map
const toEmissive = (m: MeshBasicMaterial) =>
  new MeshStandardMaterial({
    color: 0x000000,
    roughness: 1,
    metalness: 0,
    map: m.map,
    emissiveMap: m.map,
    emissive: m.color.clone(),
    emissiveIntensity: 1,
    transparent: true,
    opacity: m.opacity,
    alphaTest: m.alphaTest,
    side: DoubleSide,
  });

export const PathtraceCyber: React.FC<{ samples: number; budgetMinutes?: number; frame?: number; stampSpp?: boolean }> = ({
  samples,
  budgetMinutes = 55,
  frame = PATHTRACE_FRAME,
  stampSpp = false,
}) => {
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("path tracing", { timeoutInMilliseconds: (budgetMinutes + 30) * 60_000 }));

  useEffect(() => {
    let alive = true;
    (async () => {
      const dpr = window.devicePixelRatio;
      const canvas = canvasRef.current!;
      const W = Math.max(1, Math.round(width * dpr));
      const H = Math.max(1, Math.round(height * dpr));
      await loadFontsV2(staticFile("fonts/JetBrainsMono-500.woff2"));
      const renderer = new WebGPURenderer({ antialias: false });
      await renderer.init();
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      renderer.toneMapping = NoToneMapping;
      const rt = new RenderTarget(W, H, { type: HalfFloatType, colorSpace: LinearSRGBColorSpace, depthBuffer: false });
      renderer.setRenderTarget(rt);

      const exr = new EXRLoader();
      exr.setDataType(FloatType);
      const hdri = (await exr.loadAsync(staticFile(`hdri/${LOOK2.hdri}.exr`))) as DataTexture;
      const scene = new Scene();
      scene.environment = buildEnv(hdri, 1024, 512);
      scene.background = new Color(COLORS2.bgTop);

      const t = frame / FPS;
      // textures sized 2x on screen for this still (the path tracer packs them all into one atlas;
      // 4K-sized ones ran out of memory)
      const ppu = (d: number) => H / (2 * Math.tan((FOV * Math.PI) / 360) * d);
      const layout = buildLayout();
      const world = buildWorld(layout, ppu, 2048, H);
      applyFrameState(world, t);
      const convert = (root: Object3D) => {
        const drop: Object3D[] = [];
        root.traverse((o) => {
          const m = o as Mesh;
          if (!m.isMesh) return;
          if (m.layers.isEnabled(0) && m.userData.pt) {
            // warning glyph (shader material in the raster): red shape as emissive map
            const g = (m.material as { uniforms?: { uGain: { value: number }; uOpacity: { value: number } } }).uniforms;
            const map = (m.userData.pt as () => Texture)();
            m.material = new MeshStandardMaterial({
              color: 0x000000,
              map,
              emissiveMap: map,
              emissive: new Color(1, 1, 1).multiplyScalar((g?.uGain.value ?? 1.5) * 1.6),
              transparent: true,
              opacity: g?.uOpacity.value ?? 1,
              side: DoubleSide,
            });
            return;
          }
          if (!m.layers.isEnabled(0) || !(m.material instanceof MeshBasicMaterial)) {
            drop.push(m); // front coats (raster shader) and the through-glass warning copies
            return;
          }
          m.material = toEmissive(m.material as MeshBasicMaterial);
        });
        drop.forEach((o) => o.removeFromParent());
      };
      convert(world.code);
      scene.add(world.code);
      layout.forEach((s) => {
        if (s.tier === "code") return;
        const g = world.extras.get(s.id)!;
        convert(g);
        const hq = s.tier === "hero" || s.tier === "mid";
        const P = LOOK2.mtm;
        const emi = (s.tier === "hero" ? LOOK2.emissive.hero : s.tier === "mid" ? LOOK2.emissive.mid : s.tier === "near" ? (s.unique ? LOOK2.emissive.near : LOOK2.emissive.flythrough) : LOOK2.emissive.far) ;
        const glass = new MeshPhysicalMaterial({
          transmission: hq ? P.transmission : LOOK2.far.transmission,
          thickness: hq ? P.thickness : LOOK2.far.thickness,
          roughness: s.tier === "hero" ? P.heroRoughness : hq ? P.roughness : LOOK2.far.roughness,
          ior: P.ior,
          color: new Color(hq ? COLORS2.glass : LOOK2.far.color),
          attenuationColor: new Color(COLORS2.attenuation),
          attenuationDistance: hq ? P.attenuationDistance : LOOK2.far.attenuationDistance,
          // the raster draws the frosted glow once (back face only); a ray here crosses two faces
          emissive: new Color(COLORS2.glassEmissive),
          emissiveMap: bodyGradient(),
          emissiveIntensity: emi * 0.5,
          metalness: 0,
          side: DoubleSide,
        });
        const slab = new Mesh(slabGeometry(s.w, s.h), glass);
        g.add(slab);
        g.position.set(s.x, s.y, s.z);
        g.rotation.set(s.pitch, s.yaw, 0);
        scene.add(g);
      });
      // backdrop: the raster's screen-space gradient on a far emissive plane facing the camera
      const camera = new PerspectiveCamera(FOV, width / height, 0.1, 400);
      const c = cameraAt(CAMERA_V1, t);
      camera.position.copy(c.pos);
      camera.lookAt(c.target);
      camera.rotateZ(c.roll);
      camera.updateMatrixWorld();
      const dist = 120;
      const hh = Math.tan((FOV * Math.PI) / 360) * dist;
      const back = new Mesh(
        new PlaneGeometry(hh * 2 * (width / height), hh * 2),
        new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: backdropTexture() }),
      );
      back.position.copy(camera.position).add(camera.getWorldDirection(new Vector3()).multiplyScalar(dist));
      back.quaternion.copy(camera.quaternion);
      scene.add(back);
      const key = new DirectionalLight(LOOK2.key.color, LOOK2.keyLight);
      key.position.set(-7, 6, 7);
      scene.add(key);
      scene.updateMatrixWorld(true);

      const pt = new WebGPUPathTracer(renderer);
      pt.renderDelay = 0;
      pt.fadeDuration = 0;
      pt.minSamples = 1;
      pt.maxSamples = samples;
      pt.maxBounces = 10;
      pt.stableNoise = true;
      pt.adaptiveFrameBudget = false;
      await pt.setScene(scene, camera);
      let n = 0;
      let avg = 0;
      const t0 = performance.now();
      while (alive) {
        pt.renderSample();
        n++;
        if (n % 8 === 0) {
          const cnt = await pt.getSampleCountsAsync();
          avg = cnt.avg;
           
          console.warn(`pathtrace: ${avg.toFixed(1)} spp (min ${cnt.min}) after ${((performance.now() - t0) / 1000).toFixed(0)} s`);
          if (cnt.min >= samples || performance.now() - t0 > budgetMinutes * 60_000) break;
        } else {
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      pt.renderSample();
      const px = (await renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H)) as Uint16Array | Float32Array;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      const img = ctx.createImageData(W, H);
      const half = px instanceof Uint16Array;
      const rowLen = (px.length / H) | 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * rowLen + x * 4;
          const v = [0, 1, 2].map((k) => (half ? DataUtils.fromHalfFloat(px[i + k]) : px[i + k]));
          const [r, g, b] = hueTone(v[0] * LOOK2.grade[0], v[1] * LOOK2.grade[1], v[2] * LOOK2.grade[2], LOOK2.exposure);
          const o = (y * W + x) * 4;
          img.data[o] = enc(r);
          img.data[o + 1] = enc(g);
          img.data[o + 2] = enc(b);
          img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (stampSpp) {
        // measurement runs only: the browser console is not forwarded here, so print the count
        const secs = ((performance.now() - t0) / 1000).toFixed(0);
        ctx.fillStyle = "#fff";
        ctx.font = "28px monospace";
        ctx.fillText(`${avg.toFixed(1)} spp / ${secs} s`, 20, 40);
      }
      document.title = `pathtrace ${avg.toFixed(1)} spp`;
      canvas.dataset.spp = avg.toFixed(1);
       
      console.warn(`pathtrace done: ${avg.toFixed(1)} spp in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
      await new Promise((r) => setTimeout(r, 50));
      continueRender(handle);
    })().catch((e) => cancelRender(e));
    return () => {
      alive = false;
    };
  }, [handle, width, height, samples, frame, budgetMinutes, stampSpp]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};
