/**
 * glass-orb: look settings (exposure, light response, film, bloom, texture).
 * Shared by V1 and V2. Measured reference values are noted where they set
 * a target (scripts/measure-look.py; see README.md).
 */
export const LOOK = {
  // 1. Exposure & tone mapping (ACES filmic, then sRGB).
  /** Exposure multiplier on the reflected light (not the backdrop). */
  exposure: 1.0,

  // 2. Lights.
  /** Brightness of the fitted rim ring and inner ring (1 = as measured). */
  ringGain: [0.95, 4.5] as [number, number],
  /**
   * Darkness between highlights: this fraction of each frame's brightest
   * value is taken off the ring maps (in sqrt-light), [rim, inner].
   */
  ringFloor: [0.0, 0.2] as [number, number],
  /** Colour balance of the rim light (linear RGB multipliers): pushes it toward gold. */
  rimTint: [1.0, 1.03, 0.86] as number[],
  /** Colour of the inner glints: cool lavender-blue under the warm rim (their brightness comes from the fitted map). */
  innerColour: "#bea5ee",
  /** How much of the inner map's own measured colour the glints keep (0 = all innerColour): brings back the warm inner bands. */
  innerColourMix: 0.2,
  /** Contrast of the ring maps relative to each frame's peak (1 = as measured), [rim, inner]. */
  ringContrast: [1.1, 1.0] as [number, number],
  /**
   * Faint violet glow inside the orb. Colour and pulse are measured
   * (data/ringLights.ts); this scales it.
   */
  veil: 0.5,
  /** Veil colour balance (linear RGB multipliers): greyer lavender than the measured mean. */
  veilTint: [1.2, 1.6, 0.9] as number[],
  /** Extra veil in the band just inside the rim (1 = twice as bright there), and toward the top. */
  veilRim: 1.2,
  veilTop: 0.8,
  /** Soft halo around each light (relative to its core): softens the highlight falloff. */
  halo: 0.14,

  // 3. Bubble surface.
  /** Fresnel reflectance at normal incidence (soap film / thin glass ~0.04). */
  f0: 0.04,
  /** Strength of the reflection from the inner back wall (the interior wisps). */
  backWall: 1.0,
  /** How much the backdrop seen through the bubble is darkened (0 = clear). */
  shellAbsorption: 0.04,
  /** Surface ripple: normal perturbation amount, and its scale (cycles per radius). */
  ripple: 0.12,
  rippleScale: 2.0,
  /** How far the ripple pattern drifts through noise space per loop (loops seamlessly). */
  rippleDrift: 0.9,

  // 4. Thin-film colour (soap-bubble interference).
  /** Mix between plain light colour (0) and full thin-film colour (1). */
  film: 0.0,
  /** Film thickness range in nanometres (first-order colours: gold > magenta > blue). */
  filmThicknessMin: 230,
  filmThicknessMax: 420,
  filmIor: 1.33,

  // 5. Glow & bloom (reference: tight, r50 ~0.03 H).
  /** Bloom strength added to the image (0 = none). */
  bloom: 0.38,
  /** Relative weights of the bloom mip levels, finest first. */
  bloomWeights: [1.0, 1.3, 1.1, 0.6, 0.3],

  // 6. Texture: the reference is perfectly clean (grain 0.00).
  grain: 0,
  /** +-1/255 triangular dither on output against banding. 1 = on. */
  dither: 1,

  // 7. Lens.
  /** Corner darkening multiplier (1 = none). The backdrop grid already carries the falloff. */
  vignette: 1.0,
};
