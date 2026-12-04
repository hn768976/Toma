// ---------------------------------------------------------------------------
// led-wall — everything you may want to change lives here (layout, timing, the
// light-show cue list).  Look / colour settings live in src/look.ts.
// ---------------------------------------------------------------------------

export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
// Reference: 10.040 s → round(10.04 × 30) = 301 frames (10.0333 s, −0.0067 s).
export const DURATION_IN_FRAMES = 301;

// Bulb grid (measured from the reference: 24 × 14, pitch 37.42 × 36.14 px at 898 px wide).
export const COLS = 24;
export const ROWS = 14;
export const CELL_W = WIDTH / COLS; // 160 px
export const CELL_H = HEIGHT / ROWS; // 154.29 px
export const BULB_RADIUS = 0.405 * CELL_W; // disc radius in 4K px

// Brightness response of a bulb (in frames): how fast it switches on / off.
export const ATTACK_FRAMES = 0.45;
export const DECAY_FRAMES = 1.0;
// Residual glow of "off" bulbs (0..1) and how much it flickers.
export const RESIDUAL = 0.04;
// Random shimmer of lit bulbs (0 = perfectly even).
export const SHIMMER = 0.1;
// Overall drive of lit bulbs (1 = nominal; >1 pushes lit cores towards clipping).
export const DRIVE = 1.0;
// Global offset (s) applied to every cue start after the first (0 = as listed).
export const CUE_LEAD = 0.05;
// Fraction of lit bulbs that throw a star glint at any moment.
export const GLINT_RATE = 0.0;

export const SEED = 4711;

// ---------------------------------------------------------------------------
// The light show.  Each cue starts at `t` seconds and holds until the next.
//
// kind "rows": `rows` gives one entry per row (top → bottom):
//    0..9  → level 0..1
//    "x"   → random scatter (≈45 % of the row lit)
//    "h"   → lit row with holes (≈25 % off)
//    "g"   → ramp dark → bright from left to right
//    "G"   → ramp bright → dark from left to right
//    "L"   → lit from the left up to a random column
//    "R"   → lit from the right
//    "c"   → a lit block around the centre of the row
// kind "cols": `cols` gives 24 levels 0..9, one per column (left → right).
// kind "fill" / "noise" / "stripes" / "wipe": a scalar field is thresholded so
//    that a fraction `mean` of the wall is lit (solved per frame), giving
//    exact control of the overall exposure while the shape moves.
//    angle  — direction in degrees (0 = left→right, 90 = top→bottom)
//    period — stripe period in cells, speed — cells / second
// flash: multiplies brightness (>1 over-drives the bulbs into bloom).
// ---------------------------------------------------------------------------
export type RowCode = number | "x" | "h" | "g" | "G" | "L" | "R" | "c";
export type Cue =
  | {t: number; kind: "rows"; rows: RowCode[]; flash?: number}
  | {t: number; kind: "cols"; cols: number[]; flash?: number}
  | {t: number; kind: "fill"; mean: number; flash?: number}
  | {t: number; kind: "noise"; mean: number; scale: number; speed: number; flash?: number}
  | {
      t: number;
      kind: "stripes";
      mean: number;
      angle: number;
      period: number;
      speed: number;
      flash?: number;
    }
  | {t: number; kind: "wipe"; mean: number; angle: number; speed: number; flash?: number};

export const CUES: Cue[] = [
  {t: 0.0, kind: "rows", rows: [0, 0, 2, 9, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0]},
  {t: 0.12, kind: "rows", rows: ["x", 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0]},
  {t: 0.2, kind: "rows", rows: [0, 0, "x", 9, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0]},
  {t: 0.36, kind: "rows", rows: [0, 9, 2, 2, 0, "x", 0, 0, 0, 0, 0, 2, 0, 0]},
  {t: 0.44, kind: "rows", rows: ["x", 0, 0, "x", "h", 0, 0, 0, 2, "x", 0, "x", 0, 0]},
  {t: 0.52, kind: "rows", rows: [9, 9, "x", "x", 0, 0, 2, 9, 9, 9, 9, 9, "h", 9]},
  {t: 0.6, kind: "rows", rows: [9, "x", 0, 0, 0, "x", "h", 2, 9, 0, 2, 2, "x", 0]},
  {t: 0.68, kind: "rows", rows: ["h", 9, 9, 9, 9, 0, 0, "x", 9, "h", "h", 9, "h", 0]},
  {t: 0.76, kind: "rows", rows: ["h", 9, 9, 9, 9, 2, 0, 0, 2, "h", "h", "h", 9, 0]},
  {t: 0.80, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 0.88, kind: "rows", rows: ["h", 9, 9, 9, 9, 2, 0, 0, 2, "h", "h", "h", 9, 0]},
  {t: 0.92, kind: "noise", mean: 0.5, scale: 0.3, speed: 1.0},
  {t: 1.0, kind: "rows", rows: ["G", "h", 9, 9, 9, 9, 9, 9, 9, "h", "h", "h", "h", 0]},
  {t: 1.08, kind: "rows", rows: [2, 9, 9, 9, 9, 9, "x", 0, 0, 2, "x", 2, 0, 0]},
  {t: 1.16, kind: "rows", rows: ["x", 9, 9, 0, "x", 2, "x", "h", "h", 9, 9, 9, 9, "x"]},
  {t: 1.24, kind: "rows", rows: [2, 9, 9, 2, "x", 9, 0, "g", "x", 9, "h", 9, 9, 0]},
  {t: 1.32, kind: "rows", rows: [9, 9, 9, "h", 9, 2, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 1.4, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 1.6, kind: "rows", rows: ["h", 9, "h", "x", 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 1.68, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 1.8, kind: "rows", rows: [9, 9, 2, 2, 9, 9, 9, 9, 9, 9, 9, 9, 9, "g"]},
  {t: 1.88, kind: "rows", rows: ["x", "h", 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, "x"]},
  {t: 1.96, kind: "rows", rows: ["x", 9, 9, 9, "x", 9, 9, "x", 0, "x", "x", "x", "x", "x"]},
  {t: 2.04, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 2.4, kind: "rows", rows: [9, 9, 9, 9, "h", "x", "x", "h", "x", "x", "h", 9, 9, 9]},
  {t: 2.48, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 2.56, kind: "rows", rows: ["h", 9, 9, "h", "h", 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 2.64, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 2.72, kind: "rows", rows: ["x", 9, 9, "h", 9, 9, 9, 2, 9, "h", 9, 9, 9, 9]},
  {t: 2.8, kind: "rows", rows: [9, 9, "x", "x", "x", "x", "x", "x", "x", "x", 0, 2, 9, 9]},
  {t: 2.88, kind: "rows", rows: [9, 9, 9, 9, 9, "x", 2, 2, 9, "x", 2, "h", 2, 2]},
  {t: 2.96, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 3.04, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 3.12, kind: "rows", rows: [9, 9, 9, "x", 9, "h", 0, 0, "x", 0, "g", 9, 9, 9]},
  {t: 3.16, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 3.24, kind: "rows", rows: [9, 9, 9, "x", 9, "h", 0, 0, "x", 0, "g", 9, 9, 9]},
  {t: 3.28, kind: "rows", rows: [9, 9, 9, 9, "x", 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 3.4, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, "x", 9, 9]},
  {t: 3.48, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, "x", 9, 9, 9, 9, 9]},
  {t: 3.56, kind: "rows", rows: [9, 9, 9, 9, 9, "x", "x", "h", 9, 9, 9, "h", 9, 9]},
  {t: 3.64, kind: "rows", rows: [9, "h", 2, "h", 9, "h", 9, "x", 9, 9, "h", 9, 9, 9]},
  {t: 3.72, kind: "rows", rows: ["x", 9, 9, 9, 9, 9, 9, 9, 9, 9, "h", 9, 9, 9]},
  {t: 3.8, kind: "rows", rows: [2, 9, "x", 9, 9, 9, 9, "h", "x", 9, 9, 9, 9, 9]},
  {t: 3.88, kind: "rows", rows: [9, 9, 9, 9, 2, 0, "x", 9, "x", "h", 9, "x", 9, "g"]},
  {t: 3.96, kind: "rows", rows: [9, "x", "h", 9, 0, 0, 2, 9, 9, 9, "x", 2, "h", 9]},
  {t: 4.04, kind: "rows", rows: [9, "G", 0, 0, "x", "h", "x", 9, 2, 2, 9, 2, "g", 9]},
  {t: 4.12, kind: "rows", rows: ["h", 9, 9, "h", "g", 9, 0, 0, 9, 2, 9, 9, 0, 0]},
  {t: 4.2, kind: "rows", rows: ["h", 9, 9, 9, 2, 0, "x", 9, "h", "x", 2, 2, "G", "g"]},
  {t: 4.28, kind: "noise", mean: 0.5, scale: 0.3, speed: 1.0},
  {t: 4.36, kind: "rows", rows: ["h", "x", 2, 2, 9, 9, 9, 9, 9, 9, "G", 9, 9, 9]},
  {t: 4.44, kind: "rows", rows: ["x", 2, 2, 9, 9, "g", 9, "h", 9, 2, "x", "x", "h", 9]},
  {t: 4.52, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 4.72, kind: "noise", mean: 0.9, scale: 0.22, speed: 0.5},
  {t: 4.8, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 5.0, kind: "noise", mean: 0.62, scale: 0.17, speed: 0.8},
  {t: 5.08, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 5.16, kind: "noise", mean: 0.62, scale: 0.17, speed: 0.8},
  {t: 5.24, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 5.32, kind: "rows", rows: ["x", 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 5.4, kind: "noise", mean: 0.8, scale: 0.17, speed: 0.8},
  {t: 5.48, kind: "noise", mean: 0.8, scale: 0.17, speed: 0.8},
  {t: 5.56, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 5.68, kind: "noise", mean: 0.66, scale: 0.35, speed: 1.2},
  {t: 5.76, kind: "noise", mean: 0.66, scale: 0.35, speed: 1.2},
  {t: 5.84, kind: "noise", mean: 0.47, scale: 0.3, speed: 1.0},
  {t: 5.92, kind: "noise", mean: 0.47, scale: 0.3, speed: 1.0},
  {t: 6.0, kind: "noise", mean: 0.76, scale: 0.4, speed: 1.4},
  {t: 6.08, kind: "noise", mean: 0.76, scale: 0.4, speed: 1.4},
  {t: 6.16, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 6.24, kind: "noise", mean: 0.81, scale: 0.55, speed: 1.6},
  {t: 6.32, kind: "noise", mean: 0.81, scale: 0.55, speed: 1.6},
  {t: 6.4, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 6.72, kind: "noise", mean: 0.85, scale: 0.6, speed: 1.6},
  {t: 6.76, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 6.84, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 6.92, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 6.96, kind: "noise", mean: 0.85, scale: 0.6, speed: 1.6},
  {t: 7.04, kind: "wipe", mean: 0.68, angle: 35, speed: 8},
  {t: 7.12, kind: "wipe", mean: 0.68, angle: 35, speed: 8},
  {t: 7.2, kind: "stripes", mean: 0.74, angle: 60, period: 5, speed: 6},
  {t: 7.28, kind: "stripes", mean: 0.74, angle: 60, period: 5, speed: 6},
  {t: 7.32, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 7.44, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 7.6, kind: "noise", mean: 0.24, scale: 0.25, speed: 1.2},
  {t: 7.68, kind: "rows", rows: [9, 9, "x", "x", "h", "h", 9, 9, 9, 2, 0, 0, 2, 9]},
  {t: 7.76, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 7.84, kind: "rows", rows: [9, "x", 9, 9, 9, 9, "g", 9, 9, "h", "h", "h", 2, "x"]},
  {t: 7.92, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, "h", 9, "h", "h", "h", 9, 9]},
  {t: 8.0, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 8.08, kind: "noise", mean: 0.24, scale: 0.25, speed: 1.2},
  {t: 8.16, kind: "noise", mean: 0.24, scale: 0.25, speed: 1.2},
  {t: 8.24, kind: "wipe", mean: 0.7, angle: 215, speed: 10},
  {t: 8.32, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
  {t: 8.44, kind: "stripes", mean: 0.86, angle: 50, period: 7, speed: 5},
  {t: 8.52, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 8.6, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 8.68, kind: "wipe", mean: 0.88, angle: 210, speed: 10},
  {t: 8.76, kind: "wipe", mean: 0.88, angle: 210, speed: 10},
  {t: 8.84, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 8.92, kind: "rows", rows: [2, "x", "x", 2, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9]},
  {t: 9.0, kind: "wipe", mean: 0.42, angle: 160, speed: 14},
  {t: 9.08, kind: "wipe", mean: 0.42, angle: 160, speed: 14},
  {t: 9.16, kind: "wipe", mean: 0.42, angle: 160, speed: 14},
  {t: 9.20, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 9.28, kind: "wipe", mean: 0.42, angle: 160, speed: 14},
  {t: 9.32, kind: "rows", rows: ["x", "x", 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, "h", "h"]},
  {t: 9.36, kind: "rows", rows: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}, // strobe blackout
  {t: 9.44, kind: "rows", rows: ["x", "x", 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, "h", "h"]},
  {t: 9.48, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 9.56, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 9.64, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 9.72, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 9.8, kind: "cols", cols: [9, 9, 9, 2, 2, 2, 9, 2, 9, 9, 9, 2, 9, 2, 9, 9, 9, 9, 2, 2, 2, 9, 2, 0]},
  {t: 9.88, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], flash: 1.25},
  {t: 9.96, kind: "rows", rows: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]},
];
