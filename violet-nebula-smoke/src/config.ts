/**
 * violet-nebula-smoke — everything you might want to change lives here or in look.ts.
 *
 *  - FPS / size / duration (the 18.018 s reference -> round(18.018 * 30) = 541 frames)
 *  - light-pool keyframes (src/data/lights.json): where the light sits in the smoke and how it
 *    moves, keyed evenly over the loop
 *  - CAMERA_V2: the Version 2 camera move (push-in and lateral drift, one whole cycle per loop)
 *  - dust counts and sizes are in look.ts (dust)
 */
import lights from "./data/lights.json";
import type { LightData } from "./lightModel";

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const DURATION_IN_FRAMES = 541; // round(18.018 s * 30)

export const LIGHTS = lights as unknown as LightData;

export type Camera = { zoom: number; pan: [number, number] };

/** Version 1: locked-off camera, like the reference. */
export const cameraV1 = (_phase: number): Camera => ({ zoom: 1, pan: [0, 0] });

/**
 * Version 2: a slow push-in through the nebula and back out, with a sideways drift.
 * Smoke body, near wisps and dust sit at different depths, so they separate with parallax.
 * Everything is a whole cosine/sine cycle over the loop, so the last frame flows into the first.
 */
export const CAMERA_V2 = {
  maxZoom: 1.45, // zoom at the middle of the loop
  panX: 0.06, // lateral drift amplitude (fraction of frame width)
  panY: 0.025,
};
export const cameraV2 = (phase: number): Camera => {
  const tau = Math.PI * 2;
  const push = (1 - Math.cos(tau * phase)) / 2; // 0 -> 1 -> 0
  return {
    zoom: 1 + (CAMERA_V2.maxZoom - 1) * push,
    pan: [CAMERA_V2.panX * Math.sin(tau * phase), -CAMERA_V2.panY * Math.sin(tau * phase)],
  };
};

/** The three look-development moments (composition frames): start, middle, peak. */
export const LOOKDEV_FRAMES = [0, 270, 387] as const; // 387 = brightest reference frame
