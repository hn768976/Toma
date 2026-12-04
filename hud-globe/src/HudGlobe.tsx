import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/fonts";
import * as THREE from "three";
import { BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { globe as G, PAN_PER_SECOND, HUD_ZOOM_PER_SECOND, PALETTE_V1, PALETTE_V2, DESIGN_W, Palette } from "./config";
import { look as L } from "./look";
import { buildLandCanvas } from "./earth";
import { drawHud } from "./hud/draw";
import { BG_FS, FINISH_FS, FULLSCREEN_VS, GLOBE_FS, GLOBE_VS, HUD_FS } from "./gl/shaders";

export type Variant = "v1" | "v2";

let fontPromise: Promise<unknown> | null = null;
const ensureFonts = () => {
  if (!fontPromise) {
    fontPromise = Promise.all([
      loadFont({ family: "Rajdhani", url: staticFile("fonts/Rajdhani-Medium.woff2"), weight: "500" }),
      loadFont({ family: "Rajdhani", url: staticFile("fonts/Rajdhani-SemiBold.woff2"), weight: "600" }),
      loadFont({ family: "ShareTechMono", url: staticFile("fonts/ShareTechMono-Regular.woff2") }),
    ]);
  }
  return fontPromise;
};

const col = (hex: string) => new THREE.Color(hex); // sRGB hex → linear working colour
const srgb = (hex: string) => new THREE.Vector3(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255); // raw sRGB 0..1

class Pipeline {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  composer: EffectComposer;
  globeGroup = new THREE.Group();
  globe: THREE.Mesh;
  globeMat: THREE.ShaderMaterial;
  bgMat: THREE.ShaderMaterial;
  hudMat: THREE.ShaderMaterial;
  hudCanvas = document.createElement("canvas");
  hudTex: THREE.CanvasTexture;
  finish: Effect;
  dist: number;
  halfH: number;

  constructor(canvas: HTMLCanvasElement, public W: number, public H: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    this.renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the effect pass
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const aspect = W / H;
    this.camera = new THREE.PerspectiveCamera(G.fov, aspect, 0.1, 100);
    const tanH = Math.tan(((G.fov / 2) * Math.PI) / 180);
    this.dist = 1 / Math.sin(Math.atan(G.radius * 2 * tanH));
    this.halfH = this.dist * tanH;
    this.camera.position.set(0, 0, this.dist);

    // ---- background (full-screen, drawn first)
    this.bgMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: BG_FS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cNeb: { value: new THREE.Color() }, cNeb2: { value: new THREE.Color() },
        cStar: { value: new THREE.Color() }, cHalo: { value: new THREE.Color() },
        uAspect: { value: aspect }, uT: { value: 0 }, uPan: { value: 0 }, uNeb: { value: L.nebulaStrength },
        uStarD: { value: L.starDensity }, uBotDark: { value: L.bottomDarken }, uStarB: { value: L.starBrightness }, uExposure: { value: L.exposure },
        uGlobeC: { value: new THREE.Vector2(G.center[0], G.center[1]) }, uGlobeR: { value: G.radius },
        uHalo: { value: L.haloStrength }, uHaloW: { value: L.haloWidth }, uHaloWide: { value: L.haloWide }, uHaloWideS: { value: L.haloWideStrength }, uRing: { value: L.ringStrength },
      },
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bgMat);
    bg.frustumCulled = false;
    bg.renderOrder = 0;
    this.scene.add(bg);

    // ---- globe
    const landTex = new THREE.CanvasTexture(buildLandCanvas());
    landTex.colorSpace = THREE.NoColorSpace;
    landTex.anisotropy = 4;
    landTex.wrapS = THREE.RepeatWrapping;
    landTex.generateMipmaps = true;
    landTex.minFilter = THREE.LinearMipmapLinearFilter;
    this.globeMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VS,
      fragmentShader: GLOBE_FS,
      transparent: true, // the globe turns semi-transparent (glassy) once the HUD is built
      uniforms: {
        uLand: { value: landTex },
        cOcean: { value: new THREE.Color() }, cOceanDeep: { value: new THREE.Color() }, cLandDark: { value: new THREE.Color() }, cLand: { value: new THREE.Color() },
        cLandBright: { value: new THREE.Color() }, cIce: { value: new THREE.Color() }, cRim: { value: new THREE.Color() }, cFill: { value: new THREE.Color() }, cKey: { value: new THREE.Color() },
        uKeyDir: { value: new THREE.Vector3(...L.keyDir) }, uFillDir: { value: new THREE.Vector3(...L.fillDir) },
        uKey: { value: L.keyStrength }, uWrap: { value: L.keyWrap }, uFill: { value: L.fillStrength }, uAmb: { value: L.ambient },
        uRimPow: { value: L.rimPower }, uRim: { value: L.rimStrength }, uRimTop: { value: L.rimTopBias }, uHaze: { value: L.innerHaze },
        uExposure: { value: L.exposure }, uContrast: { value: L.landContrast }, uAlpha: { value: 1 },
      },
    });
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 128), this.globeMat);
    this.globe.renderOrder = 1;
    this.globeGroup.add(this.globe);
    this.globeGroup.rotation.set((G.viewLat * Math.PI) / 180, 0, (G.roll * Math.PI) / 180);
    this.globeGroup.position.set((G.center[0] - 0.5) * 2 * this.halfH * aspect, (0.5 - G.center[1]) * 2 * this.halfH, 0);
    this.scene.add(this.globeGroup);

    // ---- HUD (Canvas 2D texture on a full-screen quad, in front)
    this.hudCanvas.width = W;
    this.hudCanvas.height = H;
    this.hudTex = new THREE.CanvasTexture(this.hudCanvas);
    this.hudTex.colorSpace = THREE.SRGBColorSpace;
    this.hudTex.premultiplyAlpha = true;
    this.hudTex.generateMipmaps = true; // mip levels give the HUD its soft glow
    this.hudTex.minFilter = THREE.LinearMipmapLinearFilter;
    this.hudMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: HUD_FS,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uHud: { value: this.hudTex }, uOpacity: { value: L.hud.opacity }, uBottomFade: { value: L.hud.bottomFade }, uGlow: { value: L.hud.glow }, uExposure: { value: L.exposure } },
    });
    const hud = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.hudMat);
    hud.frustumCulled = false;
    hud.renderOrder = 2;
    this.scene.add(hud);

    // ---- post: half-float buffers, bloom → ACES → vignette/grain/dither
    this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: L.bloom.threshold, luminanceSmoothing: L.bloom.smoothing, intensity: L.bloom.intensity, radius: L.bloom.radius });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    this.finish = new Effect("Finish", FINISH_FS, {
      uniforms: new Map<string, THREE.Uniform>([
        ["uVig", new THREE.Uniform(L.vignette.strength)], ["uVigR", new THREE.Uniform(L.vignette.radius)], ["uVigS", new THREE.Uniform(L.vignette.softness)],
        ["uGrain", new THREE.Uniform(L.grain)], ["uDither", new THREE.Uniform(L.dither)], ["uSeed", new THREE.Uniform(1)], ["uAspect", new THREE.Uniform(aspect)], ["uSoft", new THREE.Uniform(L.lensSoftness)], ["uLift", new THREE.Uniform(srgb(L.blackLift))],
      ]),
      attributes: EffectAttribute.CONVOLUTION,
    });
    this.composer.addPass(new EffectPass(this.camera, bloom, tone));
    this.composer.addPass(new EffectPass(this.camera, this.finish));
  }

  setPalette(p: Palette) {
    const u = this.globeMat.uniforms;
    u.cOcean.value = col(p.ocean); u.cOceanDeep.value = col(p.oceanDeep); u.cLandDark.value = col(p.landDark); u.cLand.value = col(p.land);
    u.cLandBright.value = col(p.landBright); u.cIce.value = col(p.ice); u.cRim.value = col(p.rim); u.cFill.value = col(p.fill); u.cKey.value = col(p.key);
    const b = this.bgMat.uniforms;
    b.cA.value = col(p.bgA); b.cB.value = col(p.bgB); b.cNeb.value = col(p.nebula); b.cNeb2.value = col(p.nebula2); b.cStar.value = col(p.star); b.cHalo.value = col(p.atmosphere);
  }

  render(t: number, frame: number, p: Palette) {
    this.setPalette(p);
    const pan = PAN_PER_SECOND * t; // fraction of frame width (positive = HUD and background move right)
    this.globe.rotation.y = (-(G.startLon + G.degPerSecond * t) * Math.PI) / 180;
    const b = this.bgMat.uniforms;
    b.uT.value = t;
    b.uPan.value = pan;
    b.uGlobeC.value.set(G.center[0], G.center[1]);
    this.globeMat.uniforms.uAlpha.value = 1 - (1 - L.globeGhost) * Math.min(1, Math.max(0, (t - 3) / 4));
    // HUD
    const ctx = this.hudCanvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const s = this.W / DESIGN_W;
    // slow HUD push-in about the frame centre plus the rightward drift
    const z = 1 + HUD_ZOOM_PER_SECOND * t;
    ctx.setTransform(s * z, 0, 0, s * z, this.W / 2 - (this.W / 2) * z + pan * this.W, this.H / 2 - (this.H / 2) * z);
    drawHud({ ctx, t, p });
    this.hudTex.needsUpdate = true;
    this.finish.uniforms.get("uSeed")!.value = (frame % 64) + 1;
    this.composer.render(0);
    this.renderer.getContext().finish();
  }
}

export const HudGlobe: React.FC<{ variant: Variant; times?: number[] }> = ({ variant, times }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = times ? times[Math.min(frame, times.length - 1)] : frame / fps;
  const canvas = useRef<HTMLCanvasElement>(null);
  const pipe = useRef<Pipeline | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("fonts + earth texture"));

  useLayoutEffect(() => {
    ensureFonts()
      .then(() => {
        buildLandCanvas();
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle, continueRender, cancelRender]);

  useLayoutEffect(() => {
    if (!ready || !canvas.current) return;
    // device resolution: 3840×2160 at --scale=1, 1920×1080 at --scale=0.5
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const W = Math.round(width * dpr),
      H = Math.round(height * dpr);
    if (!pipe.current || pipe.current.W !== W) pipe.current = new Pipeline(canvas.current, W, H);
    pipe.current.render(t, frame, variant === "v2" ? PALETTE_V2 : PALETTE_V1);
  }, [ready, t, frame, variant, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvas} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
