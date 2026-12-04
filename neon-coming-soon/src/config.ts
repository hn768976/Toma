/**
 * Everything you are likely to want to change lives here: text, palettes,
 * counts and timings. Times are in SECONDS (converted with fps at runtime),
 * positions are fractions of the frame (0..1).
 */

export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  // Reference: 11.544867 s @ 29.97 fps -> round(11.544867 * 30) = 346 frames (11.5333 s)
  durationInFrames: 346,
};

export const TEXT = {
  words: ["COMING", "SOON"],
  fontFamily: "Bebas Neue Local",
  fontFile: "fonts/BebasNeue-Regular.woff2",
  /** Text block width as a fraction of frame width, at t = 3 s. */
  widthAt3s: 0.64,
  /** Cap-height as a fraction of frame height (reference: ~0.172). */
  capHeight: 0.18,
  /** Extra space between letters, in units of cap-height. */
  tracking: 0.055,
  /** Gap between the two words, in units of cap-height. */
  wordGap: 0.16,
  centerX: 0.5,
  centerY: 0.5,
  /** Outline stroke width (units of cap-height). */
  strokeWidth: 0.03,
  /** Bright inner core line width (units of cap-height). */
  coreWidth: 0.009,
};

export const TIMING = {
  /** Slow push-in: scale = 1 + zoomPerSecond * (t - 3). */
  zoomPerSecond: 0.0094,
  revealStart: 1.12,
  revealEnd: 3.0,
  /** Flares and background haze switch on. */
  flareOn: [2.45, 2.85] as const,
  flareOff: [8.75, 9.55] as const,
  /** Outro: letters fade (and blur) from both ends towards the centre. */
  outroStart: 9.3,
  outroEnd: 10.5,
};

export type Palette = {
  name: string;
  /** Emission colours (linear, before exposure). */
  stroke: [number, number, number];
  core: [number, number, number];
  fill: [number, number, number];
  /** Tint of the tight bloom and of the wide halo. */
  glowNear: [number, number, number];
  glowFar: [number, number, number];
  /** Anamorphic flare streak colour. */
  flare: [number, number, number];
  haze: [number, number, number];
  dust: [number, number, number];
};

/** Version 1: cyan neon, sampled from the reference (#adffff core, #76dff9 tube, #3d87a7 glass, blue streak). */
export const PALETTE_V1: Palette = {
  name: "cyan",
  stroke: [0.1, 0.78, 1.0],
  core: [0.42, 1.0, 1.0],
  fill: [0.04, 0.24, 0.36],
  glowNear: [0.07, 0.6, 1.0],
  glowFar: [0.05, 0.38, 0.8],
  flare: [0.08, 0.42, 1.0],
  haze: [0.1, 0.18, 0.38],
  dust: [0.4, 0.75, 1.0],
};

/** Version 2: warm amber/red neon. Same tube, same light, different gas. */
export const PALETTE_V2: Palette = {
  name: "amber",
  stroke: [1.0, 0.5, 0.14],
  core: [1.0, 0.86, 0.62],
  fill: [0.62, 0.2, 0.06],
  glowNear: [1.0, 0.36, 0.08],
  glowFar: [0.9, 0.12, 0.05],
  flare: [1.0, 0.22, 0.06],
  haze: [0.34, 0.1, 0.05],
  dust: [1.0, 0.6, 0.3],
};

export const DUST = {
  /** Faint dust motes in the glow drift slowly (fractions of the frame per second).
   *  Their density is fixed in the shader (about 7% of cells); brightness is LOOK.dustStrength. */
  drift: 0.004,
};

/** LookDev moments (seconds): start / middle / peak. */
export const LOOKDEV_MOMENTS = [2.0, 6.0, 8.0];
