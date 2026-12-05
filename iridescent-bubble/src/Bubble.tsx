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
import { noise2D } from "@remotion/noise";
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
  INNER_KEYS,
  KEY_STEP_S,
  RIM_KEYS,
  SPOT_KEYS,
} from "./config";
import { LOOK } from "./look";
import { BUBBLE_FRAG, BUBBLE_VERT, FINISH_FRAG } from "./shaders";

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

/** linear interpolation of a keyframe table sampled every KEY_STEP_S seconds */
const sampleKeys = <T extends number[]>(keys: T[], tSec: number): number[] => {
  const f = Math.min(Math.max(tSec / KEY_STEP_S, 0), keys.length - 1);
  const i = Math.min(Math.floor(f), keys.length - 2);
  const a = f - i;
  return keys[i].map((v, k) => v * (1 - a) + keys[i + 1][k] * a);
};

/**
 * shape normalisation so that the mean interior colour equals the keyframe colour.
 * Mean over the disc rho < 0.75 of shape * shade * (1 + amount * scale * gaussian), with the
 * spot at a typical offset; split into a constant part and a spot part so the norm can
 * follow the per-frame spot damping: norm(scale) = 1 / (A + scale * B).
 */
const INNER_NORM_PARTS = (() => {
  let a = 0;
  let b = 0;
  let n = 0;
  for (let y = -0.75; y <= 0.75; y += 0.01) {
    for (let x = -0.75; x <= 0.75; x += 0.01) {
      const r2 = x * x + y * y;
      if (r2 > 0.5625) continue;
      const shape = 1 + LOOK.innerEdgeLift * r2 * r2;
      const d2 = (x - 0.45) ** 2 + y * y; // typical highlight offset
      const shade =
        1 - LOOK.shadeOpposite * 0.5 * Math.max(0, Math.min(1, (-x / 0.75 + 0.2) / 1.1));
      a += shape * shade;
      b += shape * shade * LOOK.spotAmount * Math.exp(-d2 / (2 * LOOK.spotRadius ** 2));
      n++;
    }
  }
  return { a: a / n, b: b / n };
})();
const innerNorm = (spotScale: number) =>
  1 / (INNER_NORM_PARTS.a + spotScale * INNER_NORM_PARTS.b);

/** rim normalisation: mean of the band profile over the measured annulus 0.88..1.0 */
const RIM_NORM = (() => {
  let s = 0;
  let w = 0;
  for (let r = 0.88; r <= 1.0; r += 0.001) {
    const band = Math.exp(-0.5 * ((r - LOOK.rimPeak) / LOOK.rimWidth) ** 2);
    const inside =
      Math.exp(-0.5 * ((r - LOOK.rimPeak) / (LOOK.rimWidth * 3.2)) ** 2) * 0.1;
    s += (band + inside) * r;
    w += r;
  }
  // the measured annulus reaches 1.04 R: about 1/3 of it lies outside the bubble
  return (w / s) * 1.35;
})();

type Three = {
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
    const ik = sampleKeys(INNER_KEYS, t);
    const rk = sampleKeys(RIM_KEYS, t);
    const sk = sampleKeys(SPOT_KEYS, t);
    // seeded, frame-safe flicker on top of the 0.2 s keyframes
    const fl =
      1 + BUBBLE.innerFlicker * noise2D("inner-flicker", t * BUBBLE.innerFlickerSpeed, 0) * 1.4;
    const rf =
      1 + BUBBLE.rimFlicker * noise2D("rim-flicker", t * BUBBLE.innerFlickerSpeed, 3) * 1.4;
    const inner = ik.map((v) => srgbToLinear(v) * Math.max(fl, 0.05) * LOOK.innerGain);
    const rim = rk.map((v) => srgbToLinear(v) * rf * LOOK.rimGain);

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
    // damp the spot for already-bright keys so flashes stay cyan instead of clipping white
    const kl = 0.2126 * inner[0] + 0.7152 * inner[1] + 0.0722 * inner[2];
    const bright = Math.min(Math.max((kl - 0.25) / 0.6, 0), 1);
    const spotScale = 1 - LOOK.brightDamp * bright * bright * (3 - 2 * bright);
    const sx = sk[0] * LOOK.spotOffsetGain;
    const sy = -sk[1] * LOOK.spotOffsetGain;
    const sl = Math.hypot(sx, sy);
    const lim = sl > 0.75 ? 0.75 / sl : 1;
    // slow swell over the clip, eased
    const grow = interpolate(frame, [0, durationInFrames - 1], [BUBBLE.growFrom, BUBBLE.growTo], {
      easing: Easing.inOut(Easing.sin),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return { t, inner, rim, spot: [sx * lim, sy * lim], spotScale, az, el, dist, offset, grow };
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
            uInner: { value: new THREE.Vector3() },
            uRim: { value: new THREE.Vector3() },
            uSpot: { value: new THREE.Vector2() },
            uInnerEdgeLift: { value: LOOK.innerEdgeLift },
            uSpotAmount: { value: LOOK.spotAmount },
            uSpotScale: { value: 1 },
            uShade: { value: LOOK.shadeOpposite },
            uRimDir: { value: LOOK.rimDirectional },
            uCaustic: { value: LOOK.caustics },
            uSpotWhite: { value: LOOK.spotWhite },
            uSpotWhiteR: { value: LOOK.spotWhiteRadius },
            uSpotRadius: { value: LOOK.spotRadius },
            uInnerMottle: { value: LOOK.innerMottle },
            uInnerTint: { value: LOOK.innerTint },
            uInnerNorm: { value: innerNorm(1) },
            uRimPeak: { value: LOOK.rimPeak },
            uRimWidth: { value: LOOK.rimWidth },
            uRimSat: { value: LOOK.rimSaturation },
            uRimMottle: { value: LOOK.rimMottle },
            uRimNorm: { value: RIM_NORM },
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
          },
        });
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(BUBBLE.radius, BUBBLE.segments, BUBBLE.segments / 2),
          material,
        );
        scene.add(mesh);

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
        three.current = { renderer, composer, bloom, finish, camera: cam, material, mesh, size: [pw, ph] };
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
      u.uTime.value = state.t;
      (u.uInner.value as THREE.Vector3).set(state.inner[0], state.inner[1], state.inner[2]);
      (u.uRim.value as THREE.Vector3).set(state.rim[0], state.rim[1], state.rim[2]);
      (u.uSpot.value as THREE.Vector2).set(state.spot[0], state.spot[1]);
      u.uSpotScale.value = state.spotScale;
      u.uInnerNorm.value = innerNorm(state.spotScale);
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
