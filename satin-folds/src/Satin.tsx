import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, cancelRender, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CAMERA_FOV_DEG, CameraKey, Palette, SWEEP } from "./config";
import { Camera, FrameParams, SatinRenderer, Vec3 } from "./SatinRenderer";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const rotZ = (v: Vec3, a: number): Vec3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
// Rodrigues rotation of v around unit axis k
const rotAxis = (v: Vec3, k: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a);
  const d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2];
  const x: Vec3 = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d * (1 - c)) as Vec3;
};

/** Camera from a key: look at (targetX*aspect, targetY, 0) from `distance` x the reference distance. */
export const cameraFromKey = (k: CameraKey, aspect: number): Camera => {
  const tanHalf = Math.tan(((CAMERA_FOV_DEG / 2) * Math.PI) / 180);
  const d0 = 0.5 / tanHalf; // straight down at d0, the frame covers exactly 1 frame-height of fabric
  const deg = Math.PI / 180;
  // straight down: forward -z, right +x, image-up = -y (fabric v runs down the frame)
  let f: Vec3 = [0, 0, -1];
  let r: Vec3 = [1, 0, 0];
  let u: Vec3 = [0, -1, 0];
  // pitch: tilt the view towards image-up, around the right axis
  f = rotAxis(f, r, -k.pitch * deg);
  u = rotAxis(u, r, -k.pitch * deg);
  // yaw around world z
  f = rotZ(f, k.yaw * deg);
  r = rotZ(r, k.yaw * deg);
  u = rotZ(u, k.yaw * deg);
  // roll around forward
  r = rotAxis(r, f, k.roll * deg);
  u = rotAxis(u, f, k.roll * deg);
  const target: Vec3 = [k.targetX * aspect, k.targetY, 0];
  const dist = d0 * k.distance;
  const pos: Vec3 = [target[0] - f[0] * dist, target[1] - f[1] * dist, target[2] - f[2] * dist];
  return { pos, f, r, u, tanHalf };
};

/** Interpolate camera keys over the whole duration with a slow ease in/out. */
export const cameraAt = (keys: CameraKey[], progress: number): CameraKey => {
  if (keys.length === 1) return keys[0];
  const e = Easing.inOut(Easing.sin)(Math.min(1, Math.max(0, progress)));
  const a = keys[0], b = keys[keys.length - 1];
  const lerp = (x: number, y: number) => x + (y - x) * e;
  return {
    targetX: lerp(a.targetX, b.targetX),
    targetY: lerp(a.targetY, b.targetY),
    distance: a.distance * Math.pow(b.distance / a.distance, e),
    pitch: lerp(a.pitch, b.pitch),
    roll: lerp(a.roll, b.roll),
    yaw: lerp(a.yaw, b.yaw),
  };
};

export const sweepAt = (t: number, aspect: number): FrameParams["sweep"] => {
  const I = interpolate(t, [SWEEP.start, SWEEP.full[0], SWEEP.full[1], SWEEP.end], [0, 1, 1, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.sin),
  });
  const x = interpolate(t, [...SWEEP.pathT], [...SWEEP.pathX], clamp) * aspect;
  return [x, SWEEP.pathY, SWEEP.height, I];
};

export const Satin: React.FC<{ palette: Palette; camera: CameraKey[]; timeOverride?: number }> = ({
  palette,
  camera,
  timeOverride,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const t = timeOverride ?? frame / fps;
  const noiseFrame = timeOverride !== undefined ? Math.round(timeOverride * fps) : frame;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<SatinRenderer | null>(null);

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    try {
      if (!rendererRef.current) rendererRef.current = new SatinRenderer(canvasRef.current);
      const aspect = width / height;
      // camera progress uses the full composition length so V2's move spans the whole clip
      const total = timeOverride !== undefined ? 15 : (durationInFrames - 1) / fps;
      const cam = cameraFromKey(cameraAt(camera, t / total), aspect);
      rendererRef.current.render({ time: t, frame: noiseFrame, camera: cam, sweep: sweepAt(t, aspect), palette });
    } catch (e) {
      cancelRender(e as Error);
    }
  }, [t, noiseFrame, width, height, palette, camera, fps, durationInFrames, timeOverride]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#120038" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
