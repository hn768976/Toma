/**
 * Look settings shared by Version 1 and Version 2 (exposure, light, glow,
 * atmosphere, texture, lens). Tuned in the LookDev composition against
 * measure-look.py numbers of the reference.
 */
export const LOOK = {
  /** Background light: a flat-topped super-ellipse "screen glow" on black. */
  background: {
    centre: [0.0515, 0.1788, 0.2577] as [number, number, number],
    floor: [0.0025, 0.0045, 0.0085] as [number, number, number],
    /** Centre offset and radii in frame-height units, exponent of the falloff. */
    cx: 0.0025,
    cy: -0.0001,
    sx: 0.91,
    sy: 0.512,
    power: 4.9,
  },
  /** Static horizontal streak texture of the "monitor" surface. */
  texture: {
    /** Relative amplitude of the brushed horizontal streaks. */
    streakAmount: 0.08,
    /** Streak row height in reference px, horizontal correlation in frame widths. */
    streakRow: 1.0,
    streakLength: 0.6,
    /** Fine scanlines: period in reference px and relative amplitude. */
    scanPeriod: 2.0,
    scanAmount: 0.035,
    /** Scanline modulation applied over the chart strokes as well (interlaced video look). */
    scanOverStrokes: 0.012,
    /** Softening of the streak row edges (0 = hard rows, 1 = fully blended). */
    rowBlend: 0.12,
  },
  /** Glow (bloom) of the white chart elements: weights per blur radius. */
  glow: {
    tint: [0.74, 0.92, 1.0] as [number, number, number],
    /** Blur sigmas in reference px and their weights (tight core + wide halo). */
    sigmas: [1.6, 4.5, 11, 23] as number[],
    weights: [0.2, 0.28, 0.58, 0.3] as number[],
    /** Horizontal stretch of the glow (the reference halo is wider than tall). */
    aspect: 1.35,
  },
  /** Glow of the green line. */
  lineGlow: {
    tint: [0.2, 1.0, 0.25] as [number, number, number],
    sigmas: [1.8, 6] as number[],
    weights: [0.22, 0.14] as number[],
  },
  /** Optical softness of the crisp layers (gaussian sigma in reference px). */
  softness: 0.24,
  /** Exposure multiplier applied before the soft clip. */
  exposure: 1.0,
  /** Grain: static (texture) and animated (per-frame) amounts, in 1/255 units. */
  grainStatic: 0.0,
  grainAnimated: 0.15,
  /** Coarse animated grain (like the reference's compression noise): amount in 1/255, cell size in reference px. */
  grainCoarse: 7.0,
  grainCell: 0.8,
  /** ±1/255 dither in the final pass (skipped on pure black). */
  dither: 1.0,
  /** Lens vignette multiplier (1 = none; the background already holds the falloff). */
  vignette: 0.0,
} as const;
