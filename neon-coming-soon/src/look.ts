/**
 * Look settings shared by V1 and V2: exposure, glow/bloom, flares, haze,
 * grain and lens. Tuned in the LookDev composition against the reference
 * with scripts/measure-look.py.
 */
export const LOOK = {
  /** Linear exposure multiplier applied before tone mapping. */
  exposure: 0.66,
  /** Tone-map shoulder: out = 1 - exp(-x * k). Per channel, so cyan cores clip to near-white. */
  toneK: 1.35,
  /** Saturation after tone mapping (1 = unchanged). Matched on H.264-encoded output. */
  saturation: 0.74,

  // ---- emission ----------------------------------------------------------
  strokeGain: 0.72,
  coreGain: 0.95,
  fillGain: 0.52,
  /** Uneven light along the word (0 = flat, 1 = strong). */
  lightVariation: 1.0,
  /** Amount of uneven, refracted light inside the glass fill (0..1). */
  fillStreaks: 0.85,

  // ---- bloom: 7-level mip pyramid (1/2 .. 1/128 res). ----------------------
  /** Weight of each mip level in the glow sum (tight core -> wide halo). */
  bloomWeights: [0.5, 0.42, 0.36, 0.3, 0.22, 0.12, 0.08],
  /** Cloudy, uneven glow around the word (wide mip x slow noise). */
  smoke: 1.0,
  /** Mix of the half-res emission into the sharp one (overall softness). */
  soften: 0.12,
  /** Overall bloom strength. */
  bloomStrength: 0.8,

  // ---- flares -------------------------------------------------------------
  flareStrength: 1.0,
  /** Streak thickness (px at 4K) and horizontal falloff (fraction of width). */
  flareThickness: 13.0,
  flareLengthNear: 0.03,
  flareLengthFar: 0.055,
  flareHotspot: 3.4,

  // ---- atmosphere -----------------------------------------------------------
  /** Wide elliptical blue haze around the title, proportional to the text brightness. */
  hazeStrength: 0.05,
  hazeSigmaX: 0.3,
  hazeSigmaY: 0.17,
  /** Very wide, faint haze filling the frame (sigma 0.7 x 0.6 of the frame). */
  hazeWide: 0.0055,
  dustStrength: 0.02,

  // ---- texture / output ------------------------------------------------------
  /** Film grain amplitude (0..1 of full scale), faded out in pure black. */
  grain: 0.012,
  /** ±1/255 triangular dither in the final pass (not on pure black). */
  dither: 1.0 / 255.0,
};
