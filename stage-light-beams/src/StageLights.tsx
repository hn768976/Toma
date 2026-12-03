import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Vector2, Vector3, Vector4, type PerspectiveCamera } from "three";
import { BEAM, FLARE_POSE, LIGHT_COLORS } from "./config";
import {
  FIXTURES,
  SPARKLES,
  REFERENCE_CAMERA,
  beamDirections,
  flareAmount,
  movingCamera,
} from "./choreography";
import { StageRenderer, type FrameState } from "./gl/StageRenderer";
import { LOOK as LOOK_BASE } from "./look";
const LOOK = LOOK_BASE;

export type StageLightsProps = {
  camera: "locked" | "crane";
  // Look-dev only: render this frame of the show instead of the current one.
  frameOverride?: number;
  // Optional overrides of look.ts values (handy for --props experiments).
  look?: Partial<typeof LOOK>;
};

const deg = Math.PI / 180;

const buildState = (
  frame: number,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  LOOK: typeof LOOK_BASE,
): FrameState => {
  const dirs = beamDirections(frame);
  const toCam = new Vector3();
  const ndc = new Vector3();
  const view = new Vector3();
  const fixtureScreen: Vector2[] = [];
  const fixtureVisible: number[] = [];
  const fixtureFacing: number[] = [];
  FIXTURES.forEach((fx, i) => {
    ndc.copy(fx.position).project(camera);
    fixtureScreen.push(new Vector2((ndc.x * 0.5 + 0.5) * width, (ndc.y * 0.5 + 0.5) * height));
    view.copy(fx.position).applyMatrix4(camera.matrixWorldInverse);
    fixtureVisible.push(view.z < 0 ? 1 : 0);
    toCam.copy(camera.position).sub(fx.position).normalize();
    const aimed = Math.min(1, Math.max(0, (dirs[i].dot(toCam) - 0.6) / 0.4));
    fixtureFacing.push(Math.max(aimed, flareAmount(frame) * FLARE_POSE.glare));
  });
  const sparkles = SPARKLES.map((sp) => {
    ndc.copy(sp.position).project(camera);
    view.copy(sp.position).applyMatrix4(camera.matrixWorldInverse);
    return new Vector3((ndc.x * 0.5 + 0.5) * width, (ndc.y * 0.5 + 0.5) * height, view.z < 0 ? 1 : 0);
  });
  const sigma = BEAM.coneSigmaDeg * deg;
  const spill = BEAM.wideSpillSigmaDeg * deg;
  return {
    frame,
    camera,
    fixturePositions: FIXTURES.map((f) => f.position),
    fixtureDirections: dirs,
    fixtureColors: FIXTURES.map((f) => new Vector3(...LIGHT_COLORS[f.color]).multiplyScalar(f.gain * BEAM.intensity)),
    fixtureFacing,
    fixtureScreen,
    fixtureVisible,
    fixtureStreak: FIXTURES.map((f) => f.streak),
    sparkles,
    sparkleColors: SPARKLES.map((sp) => new Vector3(...LIGHT_COLORS[sp.color]).multiplyScalar(sp.gain)),
    look: {
      // gaussian in angle: exp(-theta^2 / (2 sigma^2)), with 1 - cos ~ theta^2 / 2
      coneK: 1 / (sigma * sigma),
      spillK: 1 / (spill * spill),
      spill: BEAM.wideSpill,
      haze: LOOK.hazeDensity,
      noiseAmt: LOOK.hazeNoiseAmount,
      noiseScale: new Vector3(...LOOK.hazeNoiseScale),
      drift: new Vector3(...LOOK.hazeDrift),
      hazeBox: new Vector4(...LOOK.hazeBox),
      // during the flat "flare" moments the haze glows up around and above the rig
      hazeCeil: new Vector2(LOOK.hazeCeiling[0] + flareAmount(frame) * LOOK.flareCeilingLift, LOOK.hazeCeiling[1]),
      g: LOOK.phaseG,
      falloff: LOOK.falloff,
      marchStart: LOOK.marchStart,
      marchEnd: LOOK.marchEnd,
      steps: LOOK.marchSteps,
      beamGain: LOOK.beamGain,
      smoke: LOOK.smoke,
      smokeScale: LOOK.smokeScale,
      coreR: LOOK.coreRadiusPx,
      coreWhite: LOOK.coreWhite,
      coreI: LOOK.coreIntensity,
      haloR: LOOK.haloRadiusPx,
      haloI: LOOK.haloIntensity,
      facingHalo: LOOK.facingHalo,
      facingHaloR: LOOK.facingHaloRadiusPx,
      streakL: LOOK.streakLengthPx,
      streakT: LOOK.streakThicknessPx,
      streakI: LOOK.streakIntensity,
      sparkleR: LOOK.sparkleRadiusPx,
      sparkleI: LOOK.sparkleIntensity,
      facingStreak: LOOK.facingStreak,
      bloomStrength: LOOK.bloomStrength,
      bloomRadius: LOOK.bloomRadius,
      exposure: LOOK.exposure,
      vignette: LOOK.vignette,
      saturation: LOOK.saturation,
      ditherAmount: LOOK.ditherAmount,
      ditherCellPx: LOOK.ditherCellPx,
      grain: LOOK.grain,
    },
  };
};

export const StageLights: React.FC<StageLightsProps> = ({ camera, frameOverride, look }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height, durationInFrames } = useVideoConfig();
  // Render at the output resolution: --scale=0.5 gives devicePixelRatio 0.5,
  // so the 4K composition renders its canvas at 1920x1080 (and at 3840x2160
  // with --scale=1). Capped at 1 so a HiDPI Studio preview isn't 8K.
  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<StageRenderer | null>(null);

  useLayoutEffect(() => {
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [pw, ph]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!rendererRef.current) {
      rendererRef.current = new StageRenderer(canvas, pw, ph, LOOK.volumeDivisor);
    }
    const cam = camera === "crane" ? movingCamera(frame, durationInFrames) : REFERENCE_CAMERA;
    cam.aspect = width / height;
    cam.updateProjectionMatrix();
    rendererRef.current.render(buildState(frame, cam, pw, ph, { ...LOOK_BASE, ...look }));
  }, [frame, camera, pw, ph, width, height, durationInFrames, look]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      <canvas ref={canvasRef} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};

// Look development: the three key moments as a 3-frame composition.
export const LOOKDEV_MOMENTS = [12, 180, 450];
export const StageLookDev: React.FC<{ look?: Partial<typeof LOOK> }> = ({ look }) => {
  const frame = useCurrentFrame();
  return <StageLights camera="locked" frameOverride={LOOKDEV_MOMENTS[frame % 3]} look={look} />;
};
