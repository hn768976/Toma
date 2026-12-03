/**
 * reeded-glow: everything you might want to change lives here.
 *
 * Colours, counts and timings. Look settings (sheen, seams, dither,
 * exposure) are in `look.ts`.
 *
 * Every number below was measured from the reference with the analysis
 * scripts (see README.md); change them freely.
 */

// --- Format -----------------------------------------------------------------
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
/** 10.000 s at 30 fps (reference: 10.000 s). */
export const DURATION_IN_FRAMES = 300;

// --- Layout -----------------------------------------------------------------
/** Number of vertical glass flutes across the frame. */
export const FLUTE_COUNT = 13;

// --- Light field (the glowing bands seen through the glass) -----------------
export const FIELD = {
  /**
   * Bands per frame height. 0.725 means one band every 1.379 frame heights.
   * Higher = more, thinner bands.
   */
  bandsPerHeight: 0.725,
  /** Phase offset (in band cycles) of the whole field at frame 0. */
  phaseOffset: -0.1399,
  /**
   * Band cycles that scroll past during one loop. Negative = downward.
   * Must be a whole number for a seamless loop.
   */
  cyclesPerLoop: -4,
  /**
   * The "arch": a bend in the bands that travels sideways across the
   * flutes. `travelFlutesPerLoop` must be a multiple of FLUTE_COUNT
   * for a seamless loop (positive = moves right-to-left).
   */
  archTravelFlutesPerLoop: 13,
  /** Flute position of the arch's reference point at frame 0. */
  archStart: 2.06,
  /** Arch shape: Fourier harmonics 1-3 (cos, sin), in band cycles. */
  archCos: [0.06983, 0.03829, -0.01435] as [number, number, number],
  archSin: [-0.20709, 0.02941, 0.00977] as [number, number, number],
  /** Small whole-field sway: [cos1, sin1, cos2, sin2] over the loop. */
  sway: [-0.00727, 0.00048, 0.00338, -0.00008] as [number, number, number, number],
  /** Outer-flute terms: [x^2, x^4, x^2*cos(loop), x^2*sin(loop)]. */
  edgeTerms: [0.00408, -0.00296, -0.02302, 0.00041] as [number, number, number, number],
  /** Where the crest sits inside a band cycle (palette index 0). */
  crestOffset: 0.0015,
  /** Extra width of the cream crest plateau, in band cycles (0 = as fitted). */
  crestWiden: 0,
  /** Narrows the bright crest (reference band, rows above 75 percent of peak: 10.5 percent narrower than the raw ramp). */
  crestNarrow: 0,
  /**
   * Refraction: how far across the field each flute "looks", in flutes.
   * 0 = each flute shows one flat column; the reference is almost flat.
   */
  lensSpread: 0.05,
  /**
   * Measured per-flute phase correction (data/measured.ts) on top of the
   * analytic model above: 1 = full (matches the reference to ~2 px), 0 = off.
   */
  phaseCorrectionAmount: 1,
};

// --- Palettes ---------------------------------------------------------------
/**
 * Band colour from the crest (index 0) to the trough (index 32), sRGB.
 * The band is symmetric, so this ramp is mirrored on the other side of
 * the crest. Sampled from the reference (V1).
 */
export const PALETTE_AMBER: string[] = [
  "#f2cfb2", "#f3ccad", "#f2c6a2", "#f1bc95", "#efb085", "#eda577", "#ec9968",
  "#e98e5b", "#e7824d", "#e3733d", "#dd632c", "#d5511b", "#c94210", "#b9370c",
  "#a92e09", "#992707", "#8b2106", "#7d1b05", "#6f1604", "#611203", "#540d02",
  "#480902", "#3e0601", "#360401", "#2f0301", "#2b0201", "#270100", "#250100",
  "#230100", "#220100", "#210100", "#210000", "#210000",
];

/**
 * V2 "glacial" palette: identical luminance at every stop to PALETTE_AMBER
 * (so exposure and contrast are unchanged), hue moved to ice-aqua at the
 * crest through teal to deep ink-blue in the trough.
 */
export const PALETTE_GLACIAL: string[] = [
  "#a5dfe6", "#a1dde7", "#97d9e6", "#89d2e2", "#7ac9de", "#6cc1da", "#5eb8d6",
  "#52b0d2", "#46a7cf", "#379cc9", "#2991c2", "#1a83ba", "#1177b0", "#0d6aa2",
  "#0b5f95", "#095489", "#084b7d", "#074271", "#063a65", "#04315a", "#03294e",
  "#032242", "#021c39", "#021831", "#02142a", "#021126", "#010f22", "#010e21",
  "#010d1f", "#010c1f", "#010b1e", "#010b1d", "#010a1e",
];

export type Variant = "v1" | "v2";

export const VARIANTS: Record<Variant, { palette: string[]; seamTint: [number, number, number] }> = {
  /** V1: matches the reference. */
  v1: {
    palette: PALETTE_AMBER,
    /** Seam colour multiplier per R,G,B (1 = as measured). */
    seamTint: [1, 1, 1],
  },
  /**
   * V2: the one change is the palette. The glass edge glow works in
   * palette space, so it follows automatically; the faint warm seam
   * line is cooled to match.
   */
  v2: {
    palette: PALETTE_GLACIAL,
    seamTint: [0.76, 1.0, 1.31],
  },
};

// --- Look-dev ---------------------------------------------------------------
/** The three key moments used for look development (frame numbers). */
export const LOOKDEV_FRAMES = [0, 150, 225];
