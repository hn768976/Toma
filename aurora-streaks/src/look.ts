/**
 * Look settings shared by Version 1 and Version 2 (tuned in the LookDev composition
 * against measurements of the reference; see README / QC report).
 */
export const LOOK = {
  /** overall emission gain on the fitted curtain brightness */
  exposure: 1.6,
  /** highlight roll-off level (luminance 0..1); lower = flatter, brighter mids */
  shoulder: 1.4,
  /** desaturated haze veil around the curtain */
  veil: 0.0,
  /** share of the fine, straight vertical ray comb */
  fineRays: 0.45,
  /** how strongly the fitted per-column ray clusters shape the curtain (0..1) */
  gainAmt: 1.0,
  /** cap on that gain: spreads light instead of clipping single hotspots */
  gainMax: 1.35,
  /** soft light below the curtain's lower edge (so light reaches the frame bottom) */
  underGlow: 0.45,
  /** <1 makes the rays fade faster upward from the bright edge */
  upScale: 0.85,
  /** saturation kept in the darks (1 = as sampled); lower = neutral charcoal */
  shadowSat: 0.6,
  /** 0 = smooth band, 1 = fully streaked rays */
  rayContrast: 0.8,
  /** base ray frequency across the frame width */
  rayScale: 10,
  /** horizontal drift of the ray pattern (frame widths per second) */
  rayDrift: 0.09,
  /** how much individual rays differ in height (0..1) */
  rayHeightVar: 0.5,
  /** share of the curtain light spread as a smooth halo (no rays) */
  halo: 0.3,
  /** film-grain amplitude (0..1 units, before the 0.5 downscale) */
  grain: 0.009,
  /** corner darkening */
  vignette: 0.0,
};
