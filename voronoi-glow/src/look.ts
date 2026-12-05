/**
 * Look settings shared by Version 1 and Version 2 (tuned in the LookDev composition
 * against measurements of the reference). The cell model's shape (distance scale,
 * ridge width...) comes from the fit in src/data/cell-track.json; these values
 * adjust on top of it.
 */
export const LOOK = {
  /** overall brightness gain (raised from 1.04 when the border line and band were switched off) */
  exposure: 1.15,
  /** multiplier on the fitted thin border line's brightness (the crisp core of each border).
   *  0 = off: no line or streak is drawn along the borders, only the soft glow */
  ridgeGain: 0,
  /** multiplier on the fitted thin line's width */
  ridgeWidthMul: 3,
  /** smoky low-contrast variation inside the dark cells */
  mottle: 0.05,
  /** brightness variation along the borders (0..1) */
  ridgeVar: 0.4,
  /** smooth-min radius: rounds the bright crest along cell borders */
  smoothK: 0.07,
  /** narrower glow band along cell borders (0 = off; it reads as a streak) */
  ridgeSharp: 0,
  ridgeSharpWidth: 0.14,
  /** low-frequency bend that curves the cell borders into arcs (frame heights) */
  bend: 0.07,
  /** organic domain warp of the field (frame-height units) */
  warp: 0.055,
  /** film-grain amplitude (0..1 units, before the 0.5 downscale) */
  grain: 0.012,
  /** tiny pale-cyan dust specks drifting in the field (brightness, radius in frame heights) */
  specks: 0.45,
  speckSize: 0.0016,
  /** corner darkening */
  vignette: 0.15,
};
