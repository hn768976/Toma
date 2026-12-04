/**
 * lens-flares — editable data: timing, counts and the Version 2 palette.
 * Flare shapes/colours (fitted to the reference) are in flares.data.ts.
 */
export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  /** 9.009 s reference × 30 fps = 270.27 → 270 frames (9.000 s, −0.009 s). */
  durationInFrames: 270,
} as const;

/**
 * Each flare: pops in at ~55 % for `PRE_FRAMES` frames (only one streak),
 * jumps to full on the 4th frame, then fades by intensity to pure black.
 * Start/end frames and fade curves are in flares.data.ts (measured).
 */
export const PRE_FRAMES = 3;

/**
 * Version 2 — palette change. Target hue (degrees) for each of the six flares,
 * in order. Saturation and brightness of every fitted colour are kept; only
 * the hue moves, so shapes, timing and exposure are identical to Version 1.
 * V1 hues for comparison: 32° warm white, 202° steel, 216° blue,
 * 251° lavender, 0° red, 97° green.
 */
export const V2_HUES = [168, 40, 318, 135, 222, 24] as const;
