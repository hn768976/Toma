/**
 * fluted-glass - all colours, counts and timings in one place.
 *
 * Units: horizontal positions and widths are in FRAME WIDTHS (0 = left edge,
 * 1 = right edge), so the design is resolution independent. Pixel figures in
 * comments refer to a 1920-wide frame.
 *
 * The light pattern and flute geometry were measured from the reference
 * (see QC-report.md, "fluted-glass analysis"): a rigid light pattern moving to
 * the right behind a sheet of reeded glass, each flute showing an inverted,
 * magnified (M = -8) slice of it.
 */

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const TIMING = {
  /** total length: 10.000 s, identical to the reference */
  durationInFrames: 300,
  /** the light pattern travels exactly one pattern period per loop -> seamless */
  loopFrames: 150,
};

export const FLUTES = {
  /** distance between flute edges: 30.95 px of 768 -> 24.8 flutes per frame width */
  pitch: 0.0403015,
  /** x position of the first flute edge */
  offset: 0.0141426,
  /** lens magnification inside each flute (negative = image is inverted) */
  magnification: -8,
};

export const LIGHT = {
  /** spatial period of the moving light pattern, in frame widths */
  period: 2.85,
  /**
   * static horizontal light falloff: L = c0 + c2*xs^2 + c4*xs^4 + c1*xs,
   * xs = x - 0.5 (luminance, 0..255 sRGB scale)
   */
  staticProfile: { c0: 118.59, c1: -0.0031, c2: -213.68, c4: 156.85 },
  /** contrast of the moving pattern grows toward the frame edges: 1 + k*(2xs)^2 */
  edgeContrast: 0.45,
  /** Fourier harmonics of the moving pattern [cos, sin], h = 1..6 */
  harmonics: [
    [3.0, -10.818],
    [-1.724, -1.002],
    [9.872, -9.736],
    [-5.406, -9.631],
    [2.467, -0.594],
    [0.11, -4.871],
  ] as [number, number][],
  /**
   * the light sweeps diagonally: a row at height y (0 top .. 1 bottom) sees the
   * pattern this many frames later per frame-height, relative to the middle row
   */
  lagFramesPerHeight: 15.27,
  /** vertical light falloff multiplier, polynomial in ys = y - 0.5 (highest power first) */
  verticalPoly: [0.4411, -0.0639, -0.5476, 0.0104, 1.048],
};

/**
 * Palette = luminance (0..255) -> colour ramp, plus the colour of the bright
 * flute edges. V1 ramp and edge colour come from the reference's own grade (sampled per luminance
 * bin; the three darkest stops nudged toward umber after the look check).
 */
export type Palette = {
  name: string;
  /** [luminance, r, g, b] stops (sRGB 0..255), ascending luminance */
  ramp: [number, number, number, number][];
  /** colour the bright flute edges blend toward (sRGB 0..255) */
  edgeColor: [number, number, number];
};

export const PALETTE_V1: Palette = {
  name: "amber (reference)",
  ramp: [
    [45, 128.0, 31.0, 5.0],
    [55, 140.0, 39.0, 6.0],
    [65, 153.0, 47.5, 6.0],
    [75, 168.9, 53.9, 6.0],
    [85, 187.9, 63.6, 5.2],
    [95, 196.8, 73.7, 4.6],
    [105, 204.8, 84.5, 5.5],
    [115, 219.4, 94.7, 6.6],
    [125, 229.4, 104.3, 6.3],
    [135, 239.6, 116.7, 6.5],
    [145, 247.6, 128.6, 5.7],
    [155, 250.4, 137.8, 5.7],
    [165, 254.3, 149.5, 6.8],
  ],
  edgeColor: [255, 228, 92],
};

/** Version 2: same luminance structure, cobalt -> cyan grade (complement of amber) */
export const PALETTE_V2: Palette = {
  name: "cobalt / cyan",
  ramp: [
    [45, 14, 44, 132],
    [65, 20, 64, 170],
    [85, 28, 86, 205],
    [105, 40, 108, 232],
    [125, 58, 130, 248],
    [145, 86, 152, 255],
    [165, 120, 174, 255],
  ],
  edgeColor: [150, 236, 255],
};
