/**
 * Look settings shared by Version 1 and Version 2. Tuned in look development against the
 * reference with scripts/measure-look.py. Colours are LINEAR light RGB (not sRGB hex),
 * sizes are in frame-height units.
 */
type RGB = [number, number, number];
type Size = [number, number]; // [half-width (gaussian sigma), height (gaussian sigma)]

export const LOOK = {
  /** overall exposure multiplier (linear) applied before the sRGB encode */
  exposure: 1.0,
  /** ambient indigo fill of the stage */
  base: [0.00201, 0.0, 0.05146] as RGB,
  /** darkening toward the left/right edges: 1 - amount * |2x-1|^exponent */
  sideDarkening: { amount: 0.87, exponent: 1.8399 },
  /** light strip on the top edge: a tight core plus a wide soft halo */
  topStrip: {
    core: { color: [0.07859, 0.05129, 0.16176] as RGB, size: [0.14641, 0.0253] as Size },
    halo: { color: [0.0816, 0.01068, 0.24978] as RGB, size: [0.24, 0.03937] as Size },
  },
  /** light strip on the bottom edge */
  bottomStrip: {
    core: { color: [0.085, 0.0192, 0.226] as RGB, size: [0.30232, 0.03496] as Size },
    halo: { color: [0.00335, 6e-05, 0.0] as RGB, size: [2.5, 0.79999] as Size },
  },
  /** triangular dither amplitude, 1/255 units (prevents banding in the soft gradients) */
  dither: 1.0,
  /** film grain std-dev, 1/255 units (the reference is a clean digital gradient: 0) */
  grain: 0.0,
};
