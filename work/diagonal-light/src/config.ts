/**
 * Everything you are likely to want to change: palette, timing, strip layout.
 * Look/finish settings (exposure, edges, dither, vignette) live in ./look.ts.
 */

export const VIDEO = {
  width: 3840,
  height: 2160,
  fps: 30,
  /** Reference: 241 frames @ 23.976 fps = 10.0517 s -> round(10.0517 * 30) = 302 frames (10.0667 s, +0.015 s). */
  durationInFrames: 302,
} as const;

/**
 * Colour ramps: 8 stops, from unlit panel (k = 0) to the hottest light (k = 1).
 * V1 was sampled from the reference by binning pixels by luminance.
 */
export const PALETTES = {
  /** V1 — electric ultramarine (sampled). */
  ultramarine: ["#00138b", "#051ea3", "#0a29b8", "#0f34cc", "#113fdb", "#104ae2", "#0e55e7", "#0c60eb"],
  /** V2 — deep violet into soft magenta (same value progression as V1, different hue). */
  magenta: ["#600a8b", "#7b0fa0", "#9514b2", "#b01ac2", "#c720cc", "#cf25c7", "#cf29bb", "#cf2daf"],
} as const;

/** Hot-spot colour the very brightest light blends towards (whiter, slightly cyan in V1). */
export const HOT = {
  ultramarine: "#2f6ff8",
  magenta: "#d070d8",
} as const;

export type PaletteName = keyof typeof PALETTES;

/** Diagonal panel strips (units: fraction of frame height). */
export const STRIPS = {
  /** Angle of the panel edges above horizontal, degrees (measured ~37 deg). */
  angleDeg: 37,
  /** Mean strip width across the diagonal. */
  width: 0.16,
  /** 0..0.9 — how irregular strip widths are. */
  jitter: 0.5,
  /** How strongly each strip holds one light value across its width (0 = smooth light, 1 = flat per strip). */
  quantize: 0.25,
  /** Per-strip shift of the light along the diagonal (makes the staggered ends). */
  slideAmount: 0.05,
  /** Per-strip brightness variation (+/-). */
  gainVariation: 0.08,
  seed: 7,
} as const;

/**
 * Light motion. The light field is a small periodic grid (see src/lightfield.ts) whose
 * values are a Fourier series over the loop, so frame `durationInFrames` == frame 0.
 */
export const LIGHT = {
  /** Number of temporal harmonics used from the light-field data (<= stored harmonics). */
  harmonics: 12,
} as const;
