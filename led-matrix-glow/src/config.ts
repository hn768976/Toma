/**
 * Everything about WHAT is on screen: grid, palettes, timing, noise.
 * (HOW it looks — glow sizes, exposure, grain — lives in look.ts.)
 *
 * Units: positions/sizes are in "reference pixels" of a 898×506 frame, which the
 * shader scales to whatever resolution is rendered (4K comp → ×4.276).
 */
export const FPS = 30;
export const DURATION_FRAMES = 300; // 10.000 s — the reference is exactly 300 frames
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const REF_W = 898;
export const REF_H = 506;

/** LED grid. Visible LEDs are cols 0..12 × rows 0..6; one extra ring of LEDs
 *  just outside the frame (cols -1 and 13, rows -1 and 7) only leaks glow in. */
export const GRID = {
  x0: 35.0, // centre of the first visible column (ref px)
  pitchX: 69.0,
  y0: 12.0, // centre of the first visible row (ref px, top-down)
  pitchY: 80.1,
  colMin: -1,
  colMax: 13,
  rowMin: -1,
  rowMax: 7,
} as const;
export const COLS = GRID.colMax - GRID.colMin + 1; // 15
export const ROWS = GRID.rowMax - GRID.rowMin + 1; // 9
export const LED_COUNT = COLS * ROWS; // 135

/** Colour of the glow/fog as linear-light channel ratios (G = 1).
 *  The core is always white; over-exposure turns the halo near it white too. */
export type Palette = { name: string; glowR: number; glowG: number; glowB: number };
export const PALETTE_V1: Palette = { name: "green", glowR: 0.0211, glowG: 1, glowB: 0.0710 }; // fitted to the reference
export const PALETTE_V2: Palette = { name: "amber", glowR: 1, glowG: 0.32, glowB: 0.02 }; // V2: warm tungsten amber instead of green

/** LED brightness field: seeded 4D simplex noise. Two axes are the grid, the
 *  other two trace a circle in time so frame DURATION_FRAMES === frame 0. */
export const FIELD = {
  seed: "led-matrix-glow",
  spatialScaleX: 0.13, // noise units per column  (sets blob size: ~3 LEDs)
  spatialScaleY: 0.15, // noise units per row
  timeRadius: 1.8, // radius of the time circle in noise units (sets flicker speed: ~0.5 s)
  bandAngleDeg: 45, // patches run as diagonal bands, upper-left to lower-right (rows count downward)
  bandStretch: 1.6, // band length / width (1 = round patches)
  octave2: 0.25, // weight of a 2x finer octave (some size variation inside a patch)
  threshold: -0.14, // noise value at which an LED switches fully off (~70 % of LEDs clearly lit)
  range: 0.6, // noise span from off to fully on
  gamma: 1.0, // shaping of the on-ramp (applied before levelCurve)
  /** Piecewise-linear remap of the raw level (quantile-matched to the levels fitted
   *  on the reference frames): [input, output] knots. */
  levelCurve: [
    [0, 0],
    [0.089, 0.1],
    [0.171, 0.3],
    [0.31, 0.55],
    [0.521, 0.8],
    [0.782, 0.95],
    [1, 1],
  ] as [number, number][],
};
