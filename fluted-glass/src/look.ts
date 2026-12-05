/**
 * fluted-glass - look settings shared by V1 and V2 (exposure, edge light,
 * chromatic aberration, grain, dither). Tuned in the LookDev composition
 * against the reference with scripts/measure-look.py.
 */
export const LOOK = {
  /** global exposure multiplier on the light pattern (1 = measured) */
  exposure: 1.04,
  /** gain on the moving light pattern (its contrast) at the frame centre */
  patternContrast: 1.07,
  /** extra darkening in the corners only: L *= 1 - k*(2xs)^2*(2ys)^2 */
  cornerFalloff: 0.15,
  /** additive black-level shift on the luminance (0..255) */
  blackLift: 0,
  /** flute edge (highlight line) width as gaussian sigma, in frame widths, per channel R,G,B */
  edgeSigma: [2.1 / 768, 1.38 / 768, 1.0 / 768] as [number, number, number],
  /** edge line sits slightly right of the lens seam (frame widths) */
  edgeShift: 0.3 / 768,
  /** opacity of the flute edge highlight at its core */
  edgeGain: 0.9,
  /** random per-line variation of edge width / brightness / tint (0 = identical lines) */
  lineVariation: 1.0,
  /** darkening of the thin ring around each edge highlight (0..1) */
  edgeRing: 0.06,
  /** extra ring darkening at the frame edges (mostly in green -> vivid red fringes) */
  edgeRingEdge: 0.35,
  /** amplitude (luminance units) of faint static streaks inside the glass */
  streaks: 3.5,
  /**
   * lateral chromatic aberration: channel sampled at 0.5 + (x-0.5)*(1+k).
   * Positive k pulls that channel toward the centre (red fringe on the inner side).
   */
  caRed: 0.0175,
  caBlue: -0.002,
  /** how much of its own red the displaced line core keeps (gold core + red fringe) */
  coreRedKeep: 0.45,
  /** soft glow ramp on the left side of each edge line: amplitude (luminance units) and width (frame widths) */
  lineGlow: 14,
  lineGlowWidth: 7 / 768,
  /** extra exposure in the middle of the frame: L *= 1 + k*(1 - (2x-1)^2) */
  centerLift: 0.03,
  /** fraction of the edge colour's R,G,B lost at the left/right frame edges (scaled by (2x-1)^2) */
  coreFade: [0.0, 0.0, 0.45] as [number, number, number],
  /** film grain std-dev (0..1 units), applied in the final pass */
  grain: 0.002,
  /** +-1/255 triangular dither against banding */
  dither: 1.0 / 255,
  /** horizontal supersamples per pixel (anti-aliases the lens seams) */
  supersample: 4,
};
