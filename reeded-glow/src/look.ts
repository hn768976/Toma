/**
 * reeded-glow: look settings (light, glass, texture). Shared by V1 and V2.
 *
 * All values are in display (sRGB, 0-255) units, measured from the reference
 * with scripts/measure-look.py and the flute regression in the README.
 */
export const LOOK = {
  /** Overall exposure multiplier on the light field (1 = as measured). */
  exposure: 1.0,
  /** Black lift added to the light field, 0-255 (0 = as measured). */
  blackLift: 0,

  /**
   * Glass edge brightening. Toward each flute edge the light moves up the
   * palette toward the crest, by the measured table in data/measured.ts.
   * 1 = as measured, 0 = flat glass, 2 = twice as strong.
   */
  edgeShiftAmount: 1,

  /** Thin pale seam between flutes (additive): a crisp line plus a faint soft halo. */
  seam: {
    add: [50, 34, 31] as [number, number, number],
    /** Gaussian sigma as a fraction of the flute width (0.4 px at 768 wide). */
    sigma: 0.0068,
    /** The line's offset from the true flute boundary, in flute widths (+ = left). */
    offset: 0,
    /** Soft halo around the line: colour (added) and gaussian sigma (flute widths). */
    haloAdd: [4, 3, 3] as [number, number, number],
    haloSigma: 0.045,
    /**
     * Fade over the bright crest: from luma `fadeFrom` to `fadeTo` (0-255) the seam loses up to
     * `fade` of its strength (reference: +33 in the band body, +13 at 195, +5 at 225).
     */
    fadeFrom: 135,
    fadeTo: 235,
    fade: 0.9,
    /** Fade toward the outermost seams (reference: about 12 percent fainter at the edges). */
    edgeFade: 0.1,
    /** Optional darker groove just after the seam (1 = none). */
    shadow: 1.0,
    /** Its distance from the seam and its width, as fractions of the flute width. */
    shadowOffset: 0.02,
    shadowSigma: 0.007,
  },

  /**
   * Drawn-glass streaks: faint vertical lines inside every flute, fixed to
   * the glass (they do not move). Multiplier amplitude (0 = clean glass).
   */
  streaks: 0,
  /** Streak density: streaks per flute width. */
  streakDensity: 26,

  /** Horizontal supersamples per pixel (anti-aliases the flute edges). */
  supersamples: 4,

  /**
   * Fine grain (0-255 units, per output pixel; only pure black is left
   * untouched). The reference has no film grain, but its encode leaves a fine
   * noise texture (measured grain 0.43-0.57); 1.4 matches it.
   * 0 = perfectly clean. Raise to ~3-4 for a visibly filmic look.
   */
  grain: 1.4,

  /** ±1/255 triangular dither on output, against banding. 1 = on. */
  dither: 1,
};
