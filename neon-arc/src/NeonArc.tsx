import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CIRCLE, CYCLE_FRAMES, DURATION_IN_FRAMES, FPS, ERASER, FRONT_SOFTNESS, REDRAW, WAVE_DX, WAVE_X0, WAVE_Y } from "./config";
import { GlCanvas } from "./gl/GlCanvas";
import { CAMERA_V2, LOOK, PALETTE_BLUE } from "./look";
import { FINAL_FRAG, SCENE_FRAG } from "./shaders";

export type NeonArcProps = {
  /** "front" = Version 1 (straight-on, as the reference), "tilt" = Version 2 (raised, tilted camera). */
  camera: "front" | "tilt";
  /** Look-dev only: show this time (seconds) instead of the timeline. */
  stillAtSeconds?: number;
};

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Camera basis for the design plane (X right, Y down, Z toward the viewer). */
const cameraBasis = () => {
  const { pitch, yaw, roll, fov, target, distance } = CAMERA_V2;
  const ph = (pitch * Math.PI) / 180;
  const yw = (yaw * Math.PI) / 180;
  const T: V3 = [target[0], target[1], 0];
  // orbit the target: yaw swings the camera sideways, pitch moves it down (negative) and looks up
  const pos: V3 = [
    T[0] + distance * Math.cos(ph) * Math.sin(yw),
    T[1] - distance * Math.sin(ph),
    distance * Math.cos(ph) * Math.cos(yw),
  ];
  const fwd = norm(sub(T, pos));
  let right: V3 = norm([Math.cos(yw), 0, -Math.sin(yw)]);
  let up = cross(fwd, right);
  const r = (roll * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  [right, up] = [
    [right[0] * c + up[0] * s, right[1] * c + up[1] * s, right[2] * c + up[2] * s],
    [up[0] * c - right[0] * s, up[1] * c - right[1] * s, up[2] * c - right[2] * s],
  ];
  return { pos, fwd, right, up, tanHalf: Math.tan(((fov / 2) * Math.PI) / 180) };
};

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Fraction of the stroke (angles 8..172 deg) lit for given fronts (same rule as the shader). */
const litFraction = (eraser: number, redraw: number) => {
  let sum = 0;
  let n = 0;
  for (let a = 8; a <= 172; a += 2) {
    const notErased = ss(eraser - FRONT_SOFTNESS, eraser + FRONT_SOFTNESS, a);
    const redrawn = 1 - ss(redraw - FRONT_SOFTNESS, redraw + FRONT_SOFTNESS, a);
    sum += Math.max(notErased, redrawn);
    n++;
  }
  return sum / n;
};

export const NeonArc: React.FC<NeonArcProps> = ({ camera, stillAtSeconds }) => {
  const frame = useCurrentFrame();
  // (Stills run at 1 fps, so look-dev times use the project FPS.)
  const f = stillAtSeconds !== undefined ? Math.round(stillAtSeconds * FPS) : frame;
  const u = (((f % CYCLE_FRAMES) + CYCLE_FRAMES) % CYCLE_FRAMES) / CYCLE_FRAMES;
  const eraser = ERASER.a * u * u + ERASER.b * u + ERASER.c;
  const redraw = REDRAW.a * u * u + REDRAW.b * u + REDRAW.c;

  const pal = useMemo(() => new Float32Array(PALETTE_BLUE.flat()), []);
  const waveY = useMemo(() => new Float32Array(WAVE_Y), []);
  const cam = useMemo(() => cameraBasis(), []);
  const R = LOOK.ring;
  const W = LOOK.wave;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000021" }}>
      <GlCanvas
        sceneFrag={SCENE_FRAG}
        finalFrag={FINAL_FRAG}
        scene={{
          uCircle: ["3f", CIRCLE],
          uWaveX0: ["1f", WAVE_X0],
          uWaveDx: ["1f", WAVE_DX],
          uWaveY: ["1fv", waveY],
          uEraser: ["1f", eraser],
          uRedraw: ["1f", redraw],
          uSoft: ["1f", FRONT_SOFTNESS],
          uTaper: ["1f", LOOK.taperMinWidth],
          uLit: ["1f", litFraction(eraser, redraw)],
          uLitGlowExp: ["1f", LOOK.litGlowExp],
          uWaveTight: ["1f", LOOK.waveTight],
          uHazeAsym: ["1f", LOOK.hazeAsym],
          uEdgeHaze: ["1f", LOOK.edgeHaze],
          uEdgeLen: ["1f", LOOK.edgeLen],
          uRing: ["1fv", [R.hotCore, R.hotWidth, R.core, R.coreWidth, R.glow, R.glowLen, R.asym, R.haze, R.hazeLen]],
          uWave: ["1fv", [W.mergeDist, W.glow, W.glowLen, W.haze, W.hazeLen]],
          uUseCam: ["1i", camera === "tilt" ? 1 : 0],
          uCamPos: ["3f", cam.pos],
          uCamRight: ["3f", cam.right],
          uCamUp: ["3f", cam.up],
          uCamFwd: ["3f", cam.fwd],
          uTanHalf: ["1f", cam.tanHalf],
          uWidthComp: ["1f", camera === "tilt" ? CAMERA_V2.widthComp : 0],
          uJoinGlow: ["1f", LOOK.wave.joinGlow],
          uJoinLen: ["1f", LOOK.wave.joinLen],
          uLegWiden: ["1f", LOOK.ring.legWiden],
        }}
        final={{
          uGrain: ["1f", LOOK.grain],
          uTint: ["3f", LOOK.glowTint],
          uDither: ["1f", LOOK.dither],
          // grain seed wraps with the loop, so frame 302 is pixel-identical to frame 0
          uFrame: ["1f", ((f % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES],
          uPal: ["3fv", pal],
        }}
      />
    </AbsoluteFill>
  );
};
