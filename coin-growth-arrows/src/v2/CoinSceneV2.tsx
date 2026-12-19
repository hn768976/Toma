import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useLoader, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ThreeCanvas } from "@remotion/three";
import { SMAAEffect, SMAAPreset, ToneMappingMode } from "postprocessing";
import React, { use, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Fog, HalfFloatType, Matrix4, Mesh, MeshStandardMaterial, Object3D, PCFShadowMap, Quaternion, Vector3 } from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { FPS } from "../config";
import { cameraAt } from "../CoinWorld";
import { GrainDitherEffect } from "../engine/GrainDitherEffect";
import { loadCoinAssets } from "./coinAssets";
import { HDRI_FILES, LOOK2, RigPalette } from "./config";
import { hdriSphereMaterial, lightformers } from "./rig";
import { makeSkyTexture } from "./sky";
import { createStage, LAYER_NO_CONTACT } from "./stage";

type Props = { palette: RigPalette; frame: number };

// camera: the version-1 Catmull-Rom path (keys in ../config CAMERA_KEYS)
export const applyCamera = (camera: import("three").PerspectiveCamera, frame: number, aspect: number) => {
  const cam = cameraAt(frame / FPS);
  camera.position.copy(cam.pos);
  camera.fov = cam.fov;
  camera.aspect = aspect;
  camera.near = 0.1;
  camera.far = 400;
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};

const Post: React.FC<{ frame: number }> = ({ frame }) => {
  const invalidate = useThree((s) => s.invalidate);
  const smaa = useMemo(() => new SMAAEffect({ preset: SMAAPreset.ULTRA }), []);
  const dither = useMemo(() => new GrainDitherEffect(LOOK2.grain), []);
  const composerRef = useRef<import("postprocessing").EffectComposer | null>(null);
  useLayoutEffect(() => {
    dither.setFrame(frame);
  }, [dither, frame]);

  // Hold the first frame until SMAA's lookup images are decoded and the composer has its
  // passes; otherwise a cold-start frame would render without AA (or without post) and
  // differ from the same frame inside a sequence.
  const [handle] = useState(() => delayRender("v2: post-processing ready"));
  useEffect(() => {
    let alive = true;
    const w = smaa as unknown as { weightsMaterial: { searchTexture: unknown; areaTexture: unknown } };
    let loaded = !!(w.weightsMaterial.searchTexture && w.weightsMaterial.areaTexture);
    const onLoad = () => (loaded = true);
    (smaa as unknown as { addEventListener: (t: string, f: () => void) => void }).addEventListener("load", onLoad);
    const tick = () => {
      if (!alive) return;
      const passes = composerRef.current?.passes.length ?? 0;
      if (loaded && passes >= 4) {
        invalidate();
        continueRender(handle);
      } else setTimeout(tick, 20);
    };
    tick();
    return () => {
      alive = false;
    };
  }, [smaa, invalidate, handle]);

  const mode = ToneMappingMode[LOOK2.toneMapping];
  return (
    <EffectComposer ref={composerRef} multisampling={0} frameBufferType={HalfFloatType}>
      <N8AO
        aoRadius={LOOK2.n8ao.aoRadius}
        distanceFalloff={LOOK2.n8ao.distanceFalloff}
        intensity={LOOK2.n8ao.intensity}
        aoSamples={LOOK2.n8ao.aoSamples}
        denoiseSamples={LOOK2.n8ao.denoiseSamples}
        denoiseRadius={LOOK2.n8ao.denoiseRadius}
      />
      <Bloom
        mipmapBlur
        intensity={LOOK2.bloom.intensity}
        luminanceThreshold={LOOK2.bloom.threshold}
        luminanceSmoothing={LOOK2.bloom.smoothing}
        radius={LOOK2.bloom.radius}
        levels={LOOK2.bloom.levels}
      />
      <ToneMapping mode={mode} />
      <Vignette offset={LOOK2.vignette.offset} darkness={LOOK2.vignette.darkness} />
      <primitive object={smaa} />
      <primitive object={dither} />
    </EffectComposer>
  );
};

// three replaces a material's envMapIntensity by scene.environmentIntensity whenever the
// material takes scene.environment implicitly. Bind the environment explicitly so each
// material keeps its own response (coins full, pedestal top faint), all × environmentIntensity.
const EnvBinder: React.FC<{ roots: (Object3D | null)[] }> = ({ roots }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const env = scene.environment;
    if (!env) return;
    for (const r of roots) {
      r?.traverse((o) => {
        const mats = (o as Mesh).material;
        if (!mats) return;
        for (const m of Array.isArray(mats) ? mats : [mats]) {
          const std = m as MeshStandardMaterial;
          if (!std.isMeshStandardMaterial) continue;
          if (std.userData.envK === undefined) std.userData.envK = std.envMapIntensity;
          std.envMap = env;
          std.envMapIntensity = std.userData.envK * LOOK2.environmentIntensity;
          std.needsUpdate = true;
        }
      });
    }
  });
  return null;
};

const Scene: React.FC<Props & { post: boolean }> = ({ palette, frame, post }) => {
  const assets = use(loadCoinAssets());
  const hdri = useLoader(EXRLoader, staticFile(HDRI_FILES[LOOK2.hdri]));
  const stage = useMemo(() => createStage(palette, assets), [palette, assets]);
  const sky = useMemo(() => makeSkyTexture(palette), [palette]);
  const hdriMat = useMemo(() => hdriSphereMaterial(hdri, sky), [hdri, sky]);
  const { camera, scene, size, viewport } = useThree();
  // reflection buffer ∝ drawing-buffer width (0.3×: 1152 at 4K, 288 at --scale=0.25), so the
  // reflected stacks are never magnified into blocks; one-texel blur steps (no stair-steps)
  const reflRes = Math.max(128, Math.round(size.width * viewport.dpr * LOOK2.reflector.resScale));
  const [topMesh, setTopMesh] = useState<Mesh | null>(null);
  const topPose = useMemo(() => {
    const pos = new Vector3(), quat = new Quaternion(), scl = new Vector3();
    new Matrix4().copy(stage.top.matrix).decompose(pos, quat, scl);
    return { pos, quat };
  }, [stage]);

  useLayoutEffect(() => {
    scene.background = sky;
    scene.fog = new Fog(palette.fog, 34, 95);
    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene, sky, palette]);
  useEffect(() => () => stage.dispose(), [stage]);

  useLayoutEffect(() => {
    const cam = camera as import("three").PerspectiveCamera;
    cam.layers.enable(LAYER_NO_CONTACT);
    applyCamera(cam, frame, size.width / size.height);
    // the backdrop haze builds over the first 2 s, as in the reference's dark opening
    const u = Math.min(1, Math.max(0, frame / FPS / LOOK2.bgRampSeconds));
    scene.backgroundIntensity = LOOK2.bgStartIntensity + (1 - LOOK2.bgStartIntensity) * u * u * (3 - 2 * u);
    stage.update(frame, cam);
  }, [camera, frame, stage, size, scene]);

  return (
    <>
      <Environment resolution={256} environmentIntensity={LOOK2.environmentIntensity} background={false}>
        <mesh material={hdriMat}>
          <sphereGeometry args={[500, 64, 32]} />
        </mesh>
        {lightformers(palette).map((f) => (
          <Lightformer key={f.name} form="rect" color={f.color} intensity={f.intensity} position={f.position} scale={f.scale} />
        ))}
      </Environment>
      <primitive object={stage.root} />
      <EnvBinder roots={[stage.root, topMesh]} />
      <mesh ref={setTopMesh} geometry={stage.top.geometry} position={topPose.pos} quaternion={topPose.quat} receiveShadow>
        <MeshReflectorMaterial
          vertexColors
          color="#ffffff"
          metalness={LOOK2.reflector.metalness}
          roughness={LOOK2.reflector.roughness}
          mirror={LOOK2.reflector.mirror}
          blur={[reflRes, reflRes]}
          mixBlur={LOOK2.reflector.mixBlur} // drei blends blur by mixBlur × roughness (2 × 0.35 = 70 % blurred)
          mixStrength={LOOK2.reflector.mixStrength}
          mixContrast={1}
          resolution={reflRes}
          depthScale={0}
          envMapIntensity={LOOK2.reflector.envMapIntensity}
        />
      </mesh>
      <ContactShadows
        position={[0.3, 0.002, 0]}
        scale={[14, 8]}
        opacity={LOOK2.contactShadow.opacity}
        blur={LOOK2.contactShadow.blur}
        far={LOOK2.contactShadow.far}
        resolution={LOOK2.contactShadow.resolution}
        color={LOOK2.contactShadow.color}
        frames={Infinity}
      />
      {post ? <Post frame={frame} /> : null}
    </>
  );
};

export type LookOverride = Partial<{ [K in keyof typeof LOOK2]: (typeof LOOK2)[K] }>;

export const CoinGrowthV2: React.FC<{
  palette: RigPalette;
  frameOverride?: number;
  post?: boolean;
  look?: LookOverride; // look-dev only (--props), never set by the compositions
  rig?: Partial<RigPalette>;
}> = ({ palette, frameOverride, post = true, look, rig }) => {
  if (look) Object.assign(LOOK2, look);
  const pal = useMemo(() => ({ ...palette, ...(rig ?? {}) }), [palette, rig]);
  const { width, height } = useVideoConfig();
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  // respect --scale: render at the real device pixel ratio (R3F would clamp it to ≥ 1)
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={dpr}
        flat
        shadows={{ type: PCFShadowMap, enabled: true }}
        camera={{ fov: 24, near: 0.1, far: 400, position: [0, 3, 27] }}
        gl={{ antialias: false, preserveDrawingBuffer: true, stencil: false, powerPreference: "high-performance" }}
      >
        <Scene palette={pal} frame={frame} post={post} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
