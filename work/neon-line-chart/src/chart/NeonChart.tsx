import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from "postprocessing";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ARROW, DURATION_FRAMES, DUST, FPS, LINES, LINE_FLOAT } from "../config";
import { LOOK } from "../look";
import { applyCamera } from "../camera";
import { mulberry32 } from "../random";
import { buildPolyline, buildRibbon, sampleAt, Polyline } from "./geometry";
import { arrowMaterial, blurMaterial, boardMaterial, dustMaterial, neonMaterial, reflCompositeMaterial } from "./materials";
import { buildLabels, FONT_FAMILY } from "./labels";
import { FinishEffect } from "./finish";

// ---- font: loaded once, behind delayRender -------------------------------------------
let fontPromise: Promise<void> | null = null;
const loadFont = () => {
  if (!fontPromise) {
    const face = new FontFace(FONT_FAMILY, `url(${staticFile("fonts/Barlow-Regular.woff2")})`, { weight: "400" });
    fontPromise = face.load().then((f) => {
      document.fonts.add(f);
    });
  }
  return fontPromise;
};

// ---- dust motes: seeded at module level ----------------------------------------------
const rand = mulberry32(DUST.seed);
const DUST_DATA = Array.from({ length: DUST.count }, () => ({
  x: DUST.minX + rand() * (DUST.maxX - DUST.minX),
  y: DUST.minY + rand() * (DUST.maxY - DUST.minY),
  z: DUST.minZ + rand() * (DUST.maxZ - DUST.minZ),
  b: 0.25 + 0.75 * rand() ** 2,
  phase: rand() * Math.PI * 2,
  turns: 1 + Math.floor(rand() * 2), // whole cycles per loop → seamless
}));

type Built = {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  camera: THREE.PerspectiveCamera;
  finish: FinishEffect;
  board: THREE.ShaderMaterial;
  dust: { points: THREE.Points; mat: THREE.ShaderMaterial };
  lines: {
    poly: Polyline;
    def: (typeof LINES)[number];
    mats: THREE.ShaderMaterial[];
    arrow: THREE.Mesh;
    arrowRefl: THREE.Mesh;
  }[];
  refl: { scene: THREE.Scene; rtA: THREE.WebGLRenderTarget; rtB: THREE.WebGLRenderTarget; blurScene: THREE.Scene; blurCam: THREE.OrthographicCamera; blur: THREE.ShaderMaterial; sigma: number };
  dispose: () => void;
};

const build = (canvas: HTMLCanvasElement, width: number, height: number, pr: number): Built => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(pr);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // FinishEffect encodes sRGB itself
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 200);
  const pxScale = (height * pr) / 1080;

  // board
  const board = boardMaterial();
  board.uniforms.uPxScale.value = pxScale;
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), board);
  boardMesh.position.set(10, 8, 0);
  boardMesh.renderOrder = 0;
  scene.add(boardMesh);

  // labels
  const labels = buildLabels();
  scene.add(labels.group);

  // reflection buffer: the lines mirrored under the glossy board, rendered sharp at
  // quarter resolution and blurred, then added onto the board by a full-screen quad
  const reflScene = new THREE.Scene();
  const bw = Math.round((width * pr) / 4);
  const bh = Math.round((height * pr) / 4);
  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const rtA = new THREE.WebGLRenderTarget(bw, bh, rtOpts);
  const rtB = new THREE.WebGLRenderTarget(bw, bh, rtOpts);
  const blur = blurMaterial();
  const blurScene = new THREE.Scene();
  const blurQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blur);
  blurQuad.frustumCulled = false;
  blurScene.add(blurQuad);
  const blurCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const composite = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), reflCompositeMaterial(rtA.texture));
  composite.frustumCulled = false;
  composite.renderOrder = 2;
  scene.add(composite);

  // neon lines
  const lines = LINES.map((def) => {
    const poly = buildPolyline(def.points);
    const c = LOOK.neon[def.id];
    const refl = LOOK.neon.reflection;
    const reflMat = neonMaterial(c.core, c.glow, true, refl[def.id], refl.width);
    const reflMesh = new THREE.Mesh(buildRibbon(poly, refl.width * 3.5, -refl.depth), reflMat);
    reflScene.add(reflMesh);
    const mat = neonMaterial(c.core, c.glow, false, 0, 0, c.innerWidth, c.halo);
    const mesh = new THREE.Mesh(buildRibbon(poly, LOOK.neon.ribbonHalfWidth, LINE_FLOAT), mat);
    mesh.renderOrder = 4;
    scene.add(mesh);
    // arrowheads: quad in local space, tip at origin pointing +x
    const span = ARROW.length + 0.5;
    const quad = new THREE.PlaneGeometry(span + 0.5, ARROW.halfWidth * 2 + 1.0);
    quad.translate(-span / 2 + 0.25, 0, 0);
    const aMat = arrowMaterial(c.core, c.glow, false, 0, c.innerWidth);
    const arrow = new THREE.Mesh(quad, aMat);
    arrow.renderOrder = 5;
    const quadR = new THREE.PlaneGeometry(span + 2.2, ARROW.halfWidth * 2 + 2.2);
    quadR.translate(-span / 2 + 0.25, 0, 0);
    const aReflMat = arrowMaterial(c.core, c.glow, true, refl[def.id] * 0.8);
    const arrowRefl = new THREE.Mesh(quadR, aReflMat);
    reflScene.add(arrowRefl);
    for (const m of [aMat, aReflMat]) {
      m.uniforms.uL.value = ARROW.length;
      m.uniforms.uW.value = ARROW.halfWidth;
      m.uniforms.uN.value = ARROW.notch;
    }
    scene.add(arrow);
    return { poly, def, mats: [mat, reflMat, aMat, aReflMat], arrow, arrowRefl };
  });

  // dust motes floating above the board
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DUST.count * 3), 3));
  dustGeo.setAttribute("aBright", new THREE.BufferAttribute(new Float32Array(DUST_DATA.map((d) => d.b)), 1));
  const dustMat = dustMaterial();
  dustMat.uniforms.uPxScale.value = pxScale;
  const points = new THREE.Points(dustGeo, dustMat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  scene.add(points);

  // post: half-float buffers, mipmap bloom, then the finishing pass
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: LOOK.bloom.threshold,
    luminanceSmoothing: LOOK.bloom.smoothing,
    intensity: LOOK.bloom.intensity,
    radius: LOOK.bloom.radius,
    levels: LOOK.bloom.levels,
  });
  composer.addPass(new EffectPass(camera, bloom));
  const finish = new FinishEffect();
  finish.uniforms.get("uExposure")!.value = LOOK.exposure;
  finish.uniforms.get("uGrain")!.value = LOOK.grain;
  finish.uniforms.get("uVig")!.value.set(LOOK.vignette.offset, LOOK.vignette.darkness);
  finish.uniforms.get("uSoft")!.value = LOOK.softness;
  finish.uniforms.get("uSat")!.value = LOOK.saturation;
  composer.addPass(new EffectPass(camera, finish));
  composer.setSize(width, height, false);

  const dispose = () => {
    composer.dispose();
    labels.tex.dispose();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) mat.dispose();
    });
    renderer.dispose();
  };
  const refl = { scene: reflScene, rtA, rtB, blurScene, blurCam, blur, sigma: (LOOK.neon.reflection.blurPx * (height * pr)) / 1080 / 4 };
  const disposeAll = () => {
    dispose();
    rtA.dispose();
    rtB.dispose();
  };
  return { renderer, composer, camera, finish, board, dust: { points, mat: dustMat }, lines, refl, dispose: disposeAll };
};

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

/** Apply the timeline at time t (seconds) to the built scene. Pure function of t. */
const update = (b: Built, variant: "v1" | "v2", t: number, frame: number, duration: number) => {
  applyCamera(b.camera, variant, t, duration);
  for (const l of b.lines) {
    const { def, poly } = l;
    const total = poly.total;
    const headF = clamp01((t - def.drawStart) / (def.drawEnd - def.drawStart));
    const tailF = clamp01((t - def.eraseStart) / (def.eraseEnd - def.eraseStart));
    const head = headF * total;
    const tail = tailF * total;
    const alive = t >= def.drawStart && tailF < 1;
    // line stops inside the arrowhead
    const lineHead = alive ? Math.max(head - ARROW.length * 0.55, 0) : -1;
    const lineTail = alive ? tail : 1e9;
    for (const m of [l.mats[0], l.mats[1]]) {
      m.uniforms.uHead.value = lineHead;
      m.uniforms.uTail.value = lineTail;
    }
    // arrowhead rides on the head; grows in over 0.15 s, shrinks away as the tail arrives
    const grow = clamp01((t - def.drawStart) / 0.15);
    const remaining = total - tail; // path left between tail and tip
    const shrink = clamp01(remaining / (ARROW.length * 1.2));
    const scale = alive ? grow * shrink : 0;
    const { p, t: dir } = sampleAt(poly, Math.max(head, 0.02));
    const ang = Math.atan2(dir.y, dir.x);
    l.arrow.position.set(p.x, p.y, LINE_FLOAT + 0.002);
    l.arrow.rotation.set(0, 0, ang);
    l.arrowRefl.position.set(p.x, p.y, -LOOK.neon.reflection.depth);
    l.arrowRefl.rotation.set(0, 0, ang);
    l.mats[2].uniforms.uScale.value = scale;
    // the arrowhead burns hotter while it is moving
    const fl = LOOK.neon.arrowFlare;
    l.mats[2].uniforms.uFlare.value = fl.resting + (fl.drawing - fl.resting) * (1 - clamp01((t - def.drawEnd) / 0.5)) * (t >= def.drawStart ? 1 : 0);
    l.mats[3].uniforms.uScale.value = scale;
    l.arrow.visible = scale > 0;
    l.arrowRefl.visible = scale > 0;
  }
  // dust: tiny looping drift (whole cycles over the composition → seamless loop)
  const pos = b.dust.points.geometry.attributes.position as THREE.BufferAttribute;
  DUST_DATA.forEach((d, i) => {
    const a = d.phase + (2 * Math.PI * d.turns * t) / duration;
    pos.setXYZ(i, d.x + DUST.drift * Math.cos(a), d.y + DUST.drift * Math.sin(a), d.z);
  });
  pos.needsUpdate = true;
  b.finish.uniforms.get("uFrame")!.value = frame % DURATION_FRAMES; // frame 300 ≡ frame 0 (seamless loop)
};

export const NeonChart: React.FC<{ variant: "v1" | "v2"; timeOverride?: number }> = ({ variant, timeOverride }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const builtRef = useRef<Built | null>(null);
  const [fontHandle] = useState(() => delayRender("Loading chart font"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadFont()
      .then(() => {
        setReady(true);
        continueRender(fontHandle);
      })
      .catch((e) => {
        throw e;
      });
  }, [fontHandle]);

  const pr = useMemo(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1), []);

  useEffect(
    () => () => {
      builtRef.current?.dispose();
      builtRef.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    if (!builtRef.current) builtRef.current = build(canvasRef.current, width, height, pr);
    const b = builtRef.current;
    const handle = delayRender(`Rendering chart frame ${frame}`);
    const t = timeOverride ?? frame / fps;
    // the loop length is always the full piece (also for the 3-frame LookDev composition)
    update(b, variant, t, frame, DURATION_FRAMES / FPS);
    // reflection buffer → blur (two separable iterations) → composited inside the main scene
    const r = b.refl;
    b.renderer.setRenderTarget(r.rtA);
    b.renderer.setClearColor(0x000000, 1);
    b.renderer.clear();
    b.renderer.render(r.scene, b.camera);
    for (let i = 0; i < 2; i++) {
      r.blur.uniforms.uSigma.value = r.sigma / Math.SQRT2;
      r.blur.uniforms.uTex.value = r.rtA.texture;
      r.blur.uniforms.uDir.value.set(1 / r.rtA.width, 0);
      b.renderer.setRenderTarget(r.rtB);
      b.renderer.render(r.blurScene, r.blurCam);
      r.blur.uniforms.uTex.value = r.rtB.texture;
      r.blur.uniforms.uDir.value.set(0, 1 / r.rtA.height);
      b.renderer.setRenderTarget(r.rtA);
      b.renderer.render(r.blurScene, r.blurCam);
    }
    b.renderer.setRenderTarget(null);
    b.composer.render();
    continueRender(handle);
  });

  return <canvas ref={canvasRef} width={width * pr} height={height * pr} style={{ width, height, display: "block" }} />;
};
