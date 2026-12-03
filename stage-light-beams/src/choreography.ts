import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import data from "./data/choreography.json";
import {
  CAMERA,
  CAMERA_MOVE_V2,
  COLUMN_COLORS,
  FLARES,
  FLARE_POSE,
  FLARE_RAMP_SECONDS,
  FPS,
  RIG,
  SPARKLE_COUNT,
  TILT,
  type BeamColorName,
} from "./config";
import { mulberry32 } from "./random";

export type Fixture = {
  position: Vector3;
  color: BeamColorName;
  column: number;
  row: number;
  side: 1 | -1; // -1 = left half (uses the measured angle), 1 = right (mirrored)
  gain: number; // tiny per-fixture brightness variation, seeded
  streak: number; // per-fixture lens-streak length factor, seeded
};

// Seeded at module level so every render worker gets the same values.
const rand = mulberry32(20260319);

export const FIXTURES: Fixture[] = [];
for (let row = 0; row < 2; row++) {
  for (let column = 0; column < RIG.columns; column++) {
    FIXTURES.push({
      position: new Vector3(
        (column - (RIG.columns - 1) / 2) * RIG.spacing,
        RIG.topRowY - row * RIG.rowGap,
        RIG.z,
      ),
      color: COLUMN_COLORS[column],
      column,
      row,
      side: column < RIG.columns / 2 ? -1 : 1,
      gain: 0.92 + rand() * 0.16,
      streak: 0.6 + rand() * 0.9,
    });
  }
}

// Small dim lights along the lower chord of the truss, running past both
// ends of the rig (the "sparkle" dots in the reference). Seeded positions.
export const SPARKLES = Array.from({ length: SPARKLE_COUNT }, (_, i) => {
  const t = (i + 0.2 + rand() * 0.6) / SPARKLE_COUNT;
  return {
    position: new Vector3(-8.5 + t * 17, RIG.topRowY - RIG.rowGap - 0.1 - rand() * 0.12, RIG.z + 0.1),
    color: COLUMN_COLORS[Math.floor(rand() * COLUMN_COLORS.length)],
    gain: 0.4 + rand() * 0.6,
  };
});

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 0..1: how far into a "flare" (all fixtures aimed at the lens) we are.
const SWAY_PHASE: Record<BeamColorName, number> = { purple: 0.0, orange: 2.1, blue: 4.2 };

export const flareAmount = (frame: number) => {
  const t = frame / FPS;
  let f = 0;
  for (const { start, end } of FLARES) {
    // ramps are centred on the measured start / end times
    const h = FLARE_RAMP_SECONDS / 2;
    const up = smoothstep(start - h, start + h, t);
    const down = 1 - smoothstep(end - h, end + h, t);
    f = Math.max(f, Math.min(up, down));
  }
  return f;
};

// Measured screen-space swing angle (degrees) of a colour group, left fixture.
export const swingAngle = (group: BeamColorName, frame: number) => {
  const samples = data[group] as number[];
  const u = Math.min(Math.max(frame / data.sampleEveryFrames, 0), samples.length - 1);
  const i = Math.floor(u);
  const f = u - i;
  const a = samples[i];
  const b = samples[Math.min(i + 1, samples.length - 1)];
  return a + (b - a) * f;
};

const makeCamera = (
  position: [number, number, number],
  yaw: number,
  pitch: number,
) => {
  const cam = new PerspectiveCamera(CAMERA.fovDeg, 16 / 9, 0.1, 100);
  cam.position.set(...position);
  cam.rotation.order = "YXZ";
  cam.rotation.set(pitch, yaw, 0);
  cam.updateMatrixWorld(true);
  return cam;
};

// The reference camera. Beam directions are always defined against it.
export const REFERENCE_CAMERA = makeCamera(CAMERA.position, CAMERA.yaw, CAMERA.pitch);

const easeInOut = (t: number) => t * t * (3 - 2 * t);

// Version 2 camera: slow orbit + push-in + rise over the whole video.
export const movingCamera = (frame: number, durationInFrames: number) => {
  const m = CAMERA_MOVE_V2;
  const t = easeInOut(Math.min(1, Math.max(0, frame / (durationInFrames - 1))));
  const orbit = ((m.orbitDegStart + (m.orbitDegEnd - m.orbitDegStart) * t) * Math.PI) / 180;
  const dist = m.distanceStart + (m.distanceEnd - m.distanceStart) * t;
  const height = m.heightStart + (m.heightEnd - m.heightStart) * t;
  const cam = new PerspectiveCamera(CAMERA.fovDeg, 16 / 9, 0.1, 100);
  cam.position.set(m.pivot[0] + Math.sin(orbit) * dist, height, m.pivot[2] + Math.cos(orbit) * dist);
  cam.lookAt(m.pivot[0], m.lookAtY, m.pivot[2]);
  cam.updateMatrixWorld(true);
  return cam;
};

const camRight = new Vector3();
const camUp = new Vector3();
const toCam = new Vector3();
const basis = new Matrix4();

// World-space beam direction of every fixture at a frame.
export const beamDirections = (frame: number): Vector3[] => {
  const flare = flareAmount(frame);
  basis.extractRotation(REFERENCE_CAMERA.matrixWorld);
  camRight.setFromMatrixColumn(basis, 0).normalize();
  camUp.setFromMatrixColumn(basis, 1).normalize();
  return FIXTURES.map((fx) => {
    const tracked = swingAngle(fx.color, frame);
    const swing = Math.min(1, Math.abs(tracked) / 80);
    const tiltDeg =
      TILT.minDeg + (TILT.maxDeg - TILT.minDeg) * Math.pow(swing, TILT.curve);
    const sway = Math.sin((2 * Math.PI * frame) / (FPS * FLARE_POSE.swayPeriodSeconds) + SWAY_PHASE[fx.color]);
    const poseAlpha = FLARE_POSE.alphaDeg[fx.color] + FLARE_POSE.swayDeg[fx.color] * sway;
    const poseTilt = FLARE_POSE.tiltDeg[fx.color] + FLARE_POSE.swayTiltDeg[fx.color] * sway;
    const measured = tracked + (poseAlpha - tracked) * flare;
    const alpha = ((fx.side < 0 ? measured : -measured) * Math.PI) / 180;
    const phi = ((tiltDeg + (poseTilt - tiltDeg) * flare) * Math.PI) / 180;
    // In-picture direction at screen angle alpha (0 = straight down) ...
    const inPlane = camRight
      .clone()
      .multiplyScalar(Math.sin(alpha))
      .addScaledVector(camUp, -Math.cos(alpha));
    // ... tipped toward the lens by phi. Moving toward the lens doesn't change
    // the on-screen angle, only how long and soft the beam looks.
    toCam.copy(REFERENCE_CAMERA.position).sub(fx.position).normalize();
    return inPlane.multiplyScalar(Math.cos(phi)).addScaledVector(toCam, Math.sin(phi)).normalize();
  });
};
