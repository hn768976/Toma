// Everything that defines the design lives here: grid, motion, timing, palettes.
// Units are "reference pixels": the frame is treated as 898 x 506 regardless of
// the render resolution, so values measured on the reference apply directly.

export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  durationInFrames: 300, // reference: 10.000 s @ 30 fps (exact)
};

export const REF = { width: 898, height: 506 };

// LED matrix, measured from the reference by FFT (42 columns, 43 dot rows).
export const GRID = {
  columnPitch: 898 / 42, // 21.38 px
  columnOffset: 19.0, // x of the first full column centre
  rowPitch: 506 / 43, // 11.77 px
  rowOffset: 6.0,
};

// The brightness field driving the LEDs: seeded simplex noise, with time sampled
// on a circle so frame 300 == frame 0 (seamless loop).
export const FIELD = {
  seed: "led-dot-wave",
  octaves: 3,
  scale: 1 / 400, // spatial frequency of the base octave (1 / ref px)
  // the bright masses run as broad diagonal bands (lower left -> upper right):
  // noise is sampled in a frame rotated by bandAngleDeg and stretched along it
  bandAngleDeg: -35,
  bandStretch: 1.4,
  lacunarity: 2.0,
  gain: 0.45, // amplitude falloff per octave
  timeRadius: 2.0, // radius of the time circle in noise units (speed of morphing)
  octaveTimeBoost: 1.35, // finer octaves morph a little faster
  contrast: 2.6, // field = 0.5 + bias + contrast * noise
  bias: -0.1,
  // Brightness over the loop: extra bias = sum over k of a_k cos(k t) + b_k sin(k t),
  // t = 2 pi * frame / durationInFrames. Periodic, so the loop still closes exactly.
  // Fitted by scripts/fit-timeline.mjs so that the lit share follows the
  // reference clip's brightness curve (the end-of-loop wash-out, the dark dips).
  // Set to [] for a field with no global brightness drift.
  brightnessCurve: [
    [-0.0017, -0.0773],
    [0.0199, 0.0229],
    [-0.0308, 0.0325],
    [0.0496, 0.0067],
    [0.0082, 0.0148],
    [0.0134, 0.0173],
    [0.0626, -0.0359],
    [-0.0381, -0.0376],
    [-0.0273, 0.0127],
    [-0.0286, -0.0213],
    [-0.0154, 0.0404],
    [0.0086, 0.0184],
    [-0.0222, -0.0265],
    [-0.0243, 0.0426],
    [0.02, -0.0034],
    [-0.0027, -0.0064],
  ] as [number, number][],
  cellSize: 4, // field texture resolution (ref px per texel)
  margin: 24,
};

export type Palette = {
  name: string;
  // background glow ramp, field 0..1 -> colour
  ramp: { pos: number; color: string }[];
  core: string; // LED core colour
  halo: string; // tight halo around each LED
  fringe: string; // colour of dim, barely lit LEDs (they whiten as they brighten)
};

export const PALETTES: Record<"blue" | "amber", Palette> = {
  // V1: sampled from the reference
  blue: {
    name: "blue",
    ramp: [
      { pos: 0.0, color: "#00061a" },
      { pos: 0.3, color: "#063a86" },
      { pos: 0.5, color: "#0a5ccc" },
      { pos: 0.68, color: "#3d8cec" },
      { pos: 0.84, color: "#d0e4ff" },
      { pos: 1.0, color: "#f2f9ff" },
    ],
    core: "#f5fdff",
    halo: "#2f6fe0",
    fringe: "#5f93f0",
  },
  // V2: warm amber/sodium palette built from V1: each colour has V1's saturation and
  // luminance with its hue turned to amber (28 deg), so darks, mids and highs match
  amber: {
    name: "amber",
    ramp: [
      { pos: 0.0, color: "#0c0600" },
      { pos: 0.3, color: "#633004" },
      { pos: 0.5, color: "#9a4c08" },
      { pos: 0.68, color: "#c77833" },
      { pos: 0.84, color: "#f6dec9" },
      { pos: 1.0, color: "#fef7f1" },
    ],
    core: "#fffaf5",
    halo: "#a96224",
    fringe: "#c6864e",
  },
};

// Look-dev moments (frames) used for still matching.
export const LOOKDEV_MOMENTS = [0, 150, 290];
