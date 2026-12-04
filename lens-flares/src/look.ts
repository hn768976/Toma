/**
 * Look settings shared by Version 1 and Version 2. The flare shapes and
 * colours themselves live in src/flares.data.ts (fitted to the reference).
 */
export const LOOK = {
  /** Global exposure multiplier on every flare (1 = as fitted). */
  exposure: 1.0,
  /** Animated grain in 1/255 units (faded out in pure black). */
  grain: 0.6,
  /** Independent per-channel grain in 1/255 units (codec-like colour noise). */
  grainChroma: 2.0,
  /** Highlight shoulder start (0–1); values above roll off softly to white. 1 = hard clip. */
  highlightKnee: 0.7,
  /** ±1/255 triangular dither against banding in the soft washes. */
  dither: 1.0,
  /** Samples per pixel: 4 = 2×2 rotated grid (anti-aliased streaks), 1 = off. */
  supersample: 4,
} as const;
