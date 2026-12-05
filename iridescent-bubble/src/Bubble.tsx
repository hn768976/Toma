import React, { useLayoutEffect, useMemo, useRef } from "react";
import {
  AbsoluteFill,
  Easing,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import {
  BUBBLE,
  CAMERA,
  CAMERA_V2,
  ENV_LIGHTS,
  GLINTS,
} from "./config";
import { LOOK } from "./look";
import {
  LIGHTGRID_B64,
  LIGHTGRID_FPS,
  LIGHTGRID_FRAMES,
  LIGHTGRID_RINGS,
  LIGHTGRID_SECTORS,
} from "./lightgrid";
import { BUBBLE_FRAG, BUBBLE_VERT, FINISH_FRAG, HALO_FRAG } from "./shaders";

export type BubbleProps = {
  /** "v1" = locked-off reference framing, "v2" = orbit + push-in camera move */
  camera: "v1" | "v2";
  /** optional fixed frames (LookDev): composition frame i shows frame frameOverride[i] */
  frameOverride?: number[];
};

const srgbToLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

/** the measured light map (src/lightgrid.ts), decoded once, as linear RGB per frame/ring/sector */
const GRID_LINEAR: Float32Array = (() => {
  const bin = atob(LIGHTGRID_B64);
  const out = new Float32Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = srgbToLinear(bin.charCodeAt(i));
  return out;
})();
const GRID_CELLS = LIGHTGRID_RINGS * LIGHTGRID_SECTORS;

/** light map at time t (s), linearly interpolated between reference frames, as half floats (RGBA) */
const GRID_TMP = new Float64Array(GRID_CELLS * 3);
const gridAtTime = (tSec: number, out: Uint16Array) => {
  const f = Math.min(Math.max(tSec * LIGHTGRID_FPS, 0), LIGHTGRID_FRAMES - 1);
  const i = Math.min(Math.floor(f), LIGHTGRID_FRAMES - 2);
  const a = f - i;
  const o0 = i * GRID_CELLS * 3;
  const o1 = (i + 1) * GRID_CELLS * 3;
  // interpolate in time, then expand the contrast around the frame's mean luminance
  // (scale each cell by (Y / mY)^(C-1), so hues are kept): the cell medians average the
  // reference's light-and-dark contrast away. The outer two rings (the rim light) are then
  // pulled toward their ring mean so the rim stays lit all the way round.
  const tmp = GRID_TMP;
  let mY = 0;
  for (let c = 0; c < GRID_CELLS; c++) {
    for (let k = 0; k < 3; k++) {
      tmp[c * 3 + k] = GRID_LINEAR[o0 + c * 3 + k] * (1 - a) + GRID_LINEAR[o1 + c * 3 + k] * a;
    }
    mY += (0.2126 * tmp[c * 3] + 0.7152 * tmp[c * 3 + 1] + 0.0722 * tmp[c * 3 + 2]) / GRID_CELLS;
  }
  mY = Math.max(mY, 1e-4);
  for (let c = 0; c < GRID_CELLS; c++) {
    const Y = Math.max(0.2126 * tmp[c * 3] + 0.7152 * tmp[c * 3 + 1] + 0.0722 * tmp[c * 3 + 2], 1e-5);
    const g = Math.pow(Y / mY, LOOK.lightMapContrast - 1);
    for (let k = 0; k < 3; k++) tmp[c * 3 + k] *= g;
  }
  for (let ring = LIGHTGRID_RINGS - 2; ring < LIGHTGRID_RINGS; ring++) {
    const m = [0, 0, 0];
    for (let sct = 0; sct < LIGHTGRID_SECTORS; sct++)
      for (let k = 0; k < 3; k++) m[k] += tmp[(ring * LIGHTGRID_SECTORS + sct) * 3 + k] / LIGHTGRID_SECTORS;
    for (let sct = 0; sct < LIGHTGRID_SECTORS; sct++)
      for (let k = 0; k < 3; k++) {
        const i = (ring * LIGHTGRID_SECTORS + sct) * 3 + k;
        tmp[i] = tmp[i] * (1 - LOOK.rimEven) + m[k] * LOOK.rimEven;
      }
  }
  for (let c = 0; c < GRID_CELLS; c++) {
    for (let k = 0; k < 3; k++) out[c * 4 + k] = THREE.DataUtils.toHalfFloat(tmp[c * 3 + k] * LOOK.lightMapGain);
    out[c * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
};

type Three = {
  halo: THREE.Mesh;
  grid: THREE.DataTexture;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  finish: ShaderPass;
  camera: THREE.PerspectiveCamera;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  size: [number, number];
};

export const Bubble: React.FC<BubbleProps> = ({ camera, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ? frameOverride[current] : current;
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const three = useRef<Three | null>(null);
  const initHandle = useRef<number | null>(null);
  if (initHandle.current === null) {
    initHandle.current = delayRender("Setting up three.js bubble");
  }

  const dpr =
    typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);

  // ---------- everything below is a pure function of `frame` ----------
  const state = useMemo(() => {
    const t = frame / fps;
    // camera
    let az = 0;
    let el = 0;
    let dist = CAMERA.distance;
    let offset = 0;
    if (camera === "v2") {
      const p = interpolate(frame, [0, durationInFrames - 1], [0, 1], {
        easing: Easing.inOut(Easing.sin),
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const { from, to } = CAMERA_V2;
      az = from.azimuthDeg + (to.azimuthDeg - from.azimuthDeg) * p;
      el = from.elevationDeg + (to.elevationDeg - from.elevationDeg) * p;
      dist = from.distance + (to.distance - from.distance) * p;
      offset =
        CAMERA_V2.frameOffsetFrom +
        (CAMERA_V2.frameOffsetTo - CAMERA_V2.frameOffsetFrom) * p;
    }
    // slow swell over the clip, eased
    const grow = interpolate(frame, [0, durationInFrames - 1], [BUBBLE.growFrom, BUBBLE.growTo], {
      easing: Easing.inOut(Easing.sin),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return { t, az, el, dist, offset, grow };
  }, [frame, fps, camera, durationInFrames]);

  useLayoutEffect(() => {
    try {
      if (!three.current) {
        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current!,
          antialias: false,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(1);
        renderer.setSize(pw, ph, false);
        renderer.setClearColor(0x000000, 1);
        renderer.toneMapping =
          LOOK.toneMapping === "aces"
            ? THREE.ACESFilmicToneMapping
            : LOOK.toneMapping === "agx"
              ? THREE.AgXToneMapping
              : LOOK.toneMapping === "neutral"
                ? THREE.NeutralToneMapping
                : THREE.NoToneMapping;
        renderer.toneMappingExposure = LOOK.exposure;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x000000);
        const cam = new THREE.PerspectiveCamera(CAMERA.fovDeg, pw / ph, 0.1, 100);

        const grid = new THREE.DataTexture(
          new Uint16Array(GRID_CELLS * 4),
          LIGHTGRID_SECTORS,
          LIGHTGRID_RINGS,
          THREE.RGBAFormat,
          THREE.HalfFloatType,
        );
        grid.wrapS = THREE.RepeatWrapping;
        grid.wrapT = THREE.ClampToEdgeWrapping;
        grid.magFilter = THREE.LinearFilter;
        grid.minFilter = THREE.LinearFilter;
        grid.generateMipmaps = false;
        grid.colorSpace = THREE.NoColorSpace;
        grid.needsUpdate = true;
        const material = new THREE.ShaderMaterial({
          vertexShader: BUBBLE_VERT,
          fragmentShader: BUBBLE_FRAG,
          transparent: false,
          depthWrite: true,
          side: THREE.FrontSide,
          uniforms: {
            uTime: { value: 0 },
            uWobble: { value: BUBBLE.wobbleAmount },
            uWobbleFreq: { value: BUBBLE.wobbleFreq },
            uWobbleSpeed: { value: BUBBLE.wobbleSpeed },
            uCaustic: { value: LOOK.caustics },
            uInnerMottle: { value: LOOK.innerMottle },
            uInnerTint: { value: LOOK.innerTint },
            uRimPeak: { value: LOOK.rimPeak },
            uRimWidth: { value: LOOK.rimWidth },
            uRimSat: { value: LOOK.rimSaturation },
            uRimMottle: { value: LOOK.rimMottle },
            uRimNorm: { value: LOOK.rimStreakGain },
          uRimSheen: { value: LOOK.rimSheen },
          uRimGlitter: { value: LOOK.rimGlitter },
          uRimHue: { value: new THREE.Vector3(...LOOK.rimHue) },
            uSpecGain: { value: LOOK.specGain },
            uFilm: { value: new THREE.Vector2(...BUBBLE.filmThickness) },
            uFilmFlow: { value: BUBBLE.filmFlow },
            uLightDir: { value: ENV_LIGHTS.map((l) => new THREE.Vector3(...l.dir)) },
            uLightCol: { value: ENV_LIGHTS.map((l) => new THREE.Vector3(...l.color)) },
            uLightSize: { value: ENV_LIGHTS.map((l) => l.size) },
            uGlintP: {
              value: GLINTS.map(
                (g) => new THREE.Vector4((g.angleDeg * Math.PI) / 180, (g.length * Math.PI) / 180, g.gain, g.twinkle),
              ),
            },
            uGlintPhase: { value: GLINTS.map((g) => g.phase) },
            uGlintGain: { value: LOOK.glintGain },
            uGlintTint: { value: LOOK.glintTint },
            uGrid: { value: grid },
            uGridScale: { value: LOOK.lightMapScale },
            uRimFloor: { value: LOOK.rimFloor },
            uRimZone: { value: new THREE.Vector2(...LOOK.rimZone) },
            uGain: { value: 1 },
            uInnerMapGain: { value: LOOK.innerMapGain },
            uArcs: { value: LOOK.arcs },
            uArcBase: { value: LOOK.arcBase },
            uArcGain: { value: LOOK.arcGain },
          },
        });
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(BUBBLE.radius, BUBBLE.segments, BUBBLE.segments / 2),
          material,
        );
        scene.add(mesh);
        // soft fringe shell (additive, drawn after the bubble)
        const haloMaterial = new THREE.ShaderMaterial({
          vertexShader: BUBBLE_VERT,
          fragmentShader: HALO_FRAG,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
          uniforms: {
            uTime: material.uniforms.uTime,
            uWobble: { value: BUBBLE.wobbleAmount / LOOK.haloScale },
            uWobbleFreq: { value: BUBBLE.wobbleFreq },
            uWobbleSpeed: { value: BUBBLE.wobbleSpeed },
            uGrid: { value: grid },
            uHaloScale: { value: LOOK.haloScale },
            uHaloW: { value: LOOK.haloWidth },
            uHaloGain: { value: LOOK.haloGain },
            uHaloTint: { value: new THREE.Vector3(...LOOK.haloTint) },
          },
        });
        const halo = new THREE.Mesh(mesh.geometry, haloMaterial);
        halo.renderOrder = 1;
        scene.add(halo);

        // half-float targets with 4x MSAA for the scene pass
        const target = new THREE.WebGLRenderTarget(pw, ph, {
          type: THREE.HalfFloatType,
          samples: 4,
        });
        const composer = new EffectComposer(renderer, target);
        composer.setPixelRatio(1);
        composer.setSize(pw, ph);
        composer.addPass(new RenderPass(scene, cam));
        const bloom = new UnrealBloomPass(
          new THREE.Vector2(pw, ph),
          LOOK.bloomStrength,
          LOOK.bloomRadius,
          LOOK.bloomThreshold,
        );
        bloom.compositeMaterial.uniforms.bloomFactors.value = LOOK.bloomMipWeights;
        // wide threshold knee: the default (0.01) switches bloom on along a hard contour
        (bloom.highPassUniforms as Record<string, THREE.IUniform>).smoothWidth.value = LOOK.bloomKnee;
        composer.addPass(bloom);
        composer.addPass(new OutputPass());
        const finish = new ShaderPass({
          uniforms: {
            tDiffuse: { value: null },
            uFrame: { value: 0 },
            uGrain: { value: LOOK.grain },
            uDither: { value: LOOK.dither },
            uBlack: { value: LOOK.blackClamp },
            uSoft: { value: 0 },
            uSat: { value: LOOK.saturation },
            uShoulder: { value: LOOK.toneMapping === "shoulder" ? LOOK.shoulderStart : 10.0 },
            uRes: { value: new THREE.Vector2(pw, ph) },
          },
          vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: FINISH_FRAG,
        });
        composer.addPass(finish);
        three.current = { halo, grid, renderer, composer, bloom, finish, camera: cam, material, mesh, size: [pw, ph] };
      }

      const T = three.current;
      if (T.size[0] !== pw || T.size[1] !== ph) {
        T.renderer.setSize(pw, ph, false);
        T.composer.setSize(pw, ph);
        T.camera.aspect = pw / ph;
        T.size = [pw, ph];
      }

      // camera: orbit around the bubble, then shift the framing sideways
      const az = THREE.MathUtils.degToRad(state.az);
      const el = THREE.MathUtils.degToRad(state.el);
      const cam = T.camera;
      cam.position.set(
        state.dist * Math.sin(az) * Math.cos(el),
        state.dist * Math.sin(el),
        state.dist * Math.cos(az) * Math.cos(el),
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(0, 0, 0);
      cam.aspect = pw / ph;
      // view offset moves the bubble across the frame without changing perspective
      cam.setViewOffset(pw, ph, -state.offset * pw, 0, pw, ph);
      cam.updateProjectionMatrix();

      const u = T.material.uniforms;
      T.mesh.scale.setScalar(state.grow);
      T.halo.scale.setScalar(state.grow * LOOK.haloScale);
      u.uTime.value = state.t;
      gridAtTime(state.t, T.grid.image.data as Uint16Array);
      T.grid.needsUpdate = true;
      T.finish.uniforms.uFrame.value = frame;
      T.finish.uniforms.uSoft.value = LOOK.softness * (ph / 1080);
      (T.finish.uniforms.uRes.value as THREE.Vector2).set(pw, ph);

      T.composer.render(0);
      T.renderer.getContext().finish();

      if (initHandle.current !== null && initHandle.current >= 0) {
        continueRender(initHandle.current);
        initHandle.current = -1;
      }
    } catch (e) {
      cancelRender(e);
    }
  }, [state, frame, pw, ph]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};
