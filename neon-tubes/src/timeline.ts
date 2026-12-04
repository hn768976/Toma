import { FLICKER_OFF, GROW, HUM, TubeGroup, VIDEO } from "./config";

const offByFrame = new Map<number, Set<TubeGroup>>();
for (const [f, groups] of FLICKER_OFF) offByFrame.set(f, new Set(groups));

/** 0..1: how much of the tube (from the top down) is lit at this frame. Pure function of frame. */
export const growth = (group: TubeGroup, frame: number): number => {
  const { start, frames } = GROW[group];
  const t = Math.min(Math.max((frame - start) / frames, 0), 1);
  // ease-out quad, fitted to the lit length measured in the reference at frames 5/10/15/20/25
  return 1 - (1 - t) * (1 - t);
};

/** Brightness multiplier (0 = off) including flicker and mains hum. */
export const brightness = (group: TubeGroup, frame: number, index: number): number => {
  if (offByFrame.get(frame)?.has(group)) return 0;
  const phase = (2 * Math.PI * HUM.cyclesPerLoop * frame) / VIDEO.durationInFrames;
  // per-tube phase offset (deterministic from index) so the pairs don't hum in lock-step
  return 1 + HUM.amount * Math.sin(phase + index * 1.7);
};
