/**
 * Everything you are likely to want to change: fold geometry, palette, timings,
 * camera. Times are in SECONDS, colours are sRGB hex (converted to linear in the shader).
 */

export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  // Reference: 15.015 s @ 23.976 fps -> round(15.015 * 30) = 450 frames (15.000 s, 0.015 s shorter)
  durationInFrames: 450,
};

/**
 * Fold field: phi(u, v) = sum c[k] * u^i * v^j, with (u, v) = pixel / frame height
 * (u in 0..1.7778, v in 0..1, v pointing DOWN). Each integer value of phi is one fold
 * crest. Fitted (least squares) to the crest lines traced from the reference: the folds
 * are arcs around the top-left that bend into right-leaning diagonals.
 */
export const FOLD_FIELD = {
  terms: [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 1], [1, 2], [1, 3], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [4, 0],
  ] as [number, number][],
  coeffs: [
    -1.09238, 9.80959, 18.81632, -37.22737, 16.87542, 2.75759, -10.4556, 7.2789, 3.1725, 3.19541, -1.37648, -6.1963,
    1.58998, 3.13743, -1.20691,
  ],
};

export const FOLDS = {
  /** Fold depth (height-field amplitude, in frame heights). */
  depth: 0.022,
  /** Phase offset of the whole fold pattern (in folds). */
  phaseOffset: 0.135,
  /** Fraction of each fold taken by the (lit) rising side: steep at the top-left, broad at the bottom-right. */
  riseFraction: 0.18,
  riseFractionBottomRight: 0.6,
  /** Sharp ridge on each crest (the thin bright edge line). */
  crestSharpness: 0.02,
  crestAmount: 0.0,
  /** Slow undulation on top of the flow: phase offset in folds and speed (cycles per second). */
  waveAmount: 0.08,
  waveSpeed: 0.1,
  /** The folds flow towards the top-left at a steady rate (folds per second).
   *  Measured on the reference: 0.60 folds/s, i.e. the fold pattern repeats every 10 s. */
  drift: 0.6,
  seed: 7,
};

export type Palette = {
  name: string;
  base: string; // deepest trough colour
  body: string; // lit fabric
  sheen: string; // highlights
  cool: string; // secondary (blue) light from the top-left
  sweep: string; // the travelling light
};

/** Version 1: sampled from the reference (#120038 troughs, #773fc9 body, #e6cdf0 highlights, blue at the top). */
export const PALETTE_V1: Palette = {
  name: "violet",
  base: "#120038",
  body: "#5c16d8",
  sheen: "#b07ef0",
  cool: "#2828ff",
  sweep: "#de86f2",
};

export const SWEEP = {
  /** Envelope of the travelling light (s): fade in, full, fade out. */
  start: 4.1,
  full: [6.2, 7.3] as const,
  end: 8.7,
  /** Path (u along the bottom of the frame, right to left), as fractions of frame width. */
  pathX: [1.08, 0.7, 0.3, -0.12] as const,
  pathT: [4.1, 6.0, 7.4, 8.7] as const,
  pathY: 0.86,
  height: 0.12,
};

export type CameraKey = {
  /** Look-at point on the fabric (fractions of frame width / height). */
  targetX: number;
  targetY: number;
  /** Distance multiplier (1 = the reference framing). */
  distance: number;
  /** Tilt away from straight-down (degrees, + looks towards the top of the frame). */
  pitch: number;
  /** Roll (degrees). */
  roll: number;
  /** Yaw (degrees). */
  yaw: number;
};

/** V1: locked-off, straight down — the reference framing. */
export const CAMERA_V1: CameraKey[] = [{ targetX: 0.5, targetY: 0.5, distance: 1, pitch: 0, roll: 0, yaw: 0 }];

/** V2: a slow push-in that tilts and banks across the folds (start -> end, eased). */
export const CAMERA_V2: CameraKey[] = [
  { targetX: 0.44, targetY: 0.56, distance: 1.12, pitch: 0, roll: 4, yaw: 0 },
  { targetX: 0.6, targetY: 0.5, distance: 0.66, pitch: 30, roll: -8, yaw: -10 },
];

export const CAMERA_FOV_DEG = 30;

/** LookDev moments (s): start / middle / peak of the light sweep. */
export const LOOKDEV_MOMENTS = [1.0, 10.0, 7.0];
