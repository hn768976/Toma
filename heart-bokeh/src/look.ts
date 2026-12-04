/**
 * heart-bokeh look settings, shared by V1 and V2. Tuned in the LookDev stills
 * against measurements of the reference (scripts/measure-look.py).
 *
 * Pipeline: hearts + haze are summed as HDR light E (half-float target), then
 *   s = 1 - exp(-toneK * exposure * E)      (soft shoulder: overlaps clip)
 *   colour = PALETTE(s)                       (sRGB ramp, black -> red -> yellow)
 *   + film grain (fades out in black) + ±1/255 triangular dither.
 */

/**
 * V1 palette: sRGB colour path sampled from the reference pixels, ordered by
 * brightness. Mid-tones are saturated red, highlights clip through orange to
 * yellow where hearts overlap. Entry 0 is the reference's near-black #030204.
 */
export const PALETTE_RED: [number, number, number][] = [
  [3, 2, 4], [12, 1, 1], [21, 1, 1], [30, 1, 1], [39, 1, 2], [48, 1, 2], [57, 3, 4],
  [67, 3, 5], [76, 3, 5], [85, 4, 6], [94, 4, 6], [103, 5, 6], [112, 7, 7], [121, 7, 8],
  [130, 8, 10], [139, 9, 10], [148, 9, 11], [157, 11, 13], [166, 13, 14], [175, 15, 16],
  [184, 16, 17], [194, 19, 19], [203, 21, 20], [212, 26, 24], [221, 32, 29], [230, 40, 35],
  [239, 54, 45], [246, 72, 58], [250, 92, 70], [252, 114, 80], [253, 138, 85], [253, 162, 87],
  [253, 184, 90], [253, 205, 96],
];

const toLin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
};

/**
 * V2 palette: "champagne gold". The same ramp re-mixed in linear light with a
 * 3x3 matrix, so every brightness step lands where it did in V1, only the hue
 * changes: shadows warm brown, mid-tones amber-gold, highlights cream-white.
 */
/**
 * V2 gold: the same brightness ramp re-coloured in linear light. The red
 * channel of PALETTE_RED drives an amber ramp (green rises with brightness, so
 * mid-tones are amber and bright areas gold). The red palette's green channel,
 * which marks clipped overlaps, pushes them toward cream-white.
 */
export const GOLD = {
  greenBase: 0.22, greenRise: 0.38, overlapGreen: 0.35, blueRise: 0.12, overlapBlue: 0.25,
  /** the gold ramp is brighter in luma, so the same grain would read ~2x stronger: scale it to match V1 */
  grainScale: 0.47,
};
export const PALETTE_GOLD: [number, number, number][] = PALETTE_RED.map(([r, g, b], i) => {
  if (i === 0) return [4, 3, 2];
  const R = toLin(r), G = toLin(g);
  void b;
  return [
    toSrgb(R),
    toSrgb(R * (GOLD.greenBase + GOLD.greenRise * R) + GOLD.overlapGreen * G),
    toSrgb(GOLD.blueRise * R * R * R + GOLD.overlapBlue * G),
  ];
});

/**
 * Per-layout light settings (fitted to the reference frames at 6.2 s and 15.4 s
 * with a numpy copy of the shader, scripts/fit_hearts.py).
 *   toneK      shoulder strength of the tone curve (exposure 1 = reference peak)
 *   squash     heart height scale (1 = classic heart)
 *   bulge      fuller, convex lower sides (0 = straight)
 *   round      corner/tip rounding (0 = sharp)
 *   rim*       extra brightness just inside each bokeh edge (the lens-bokeh double edge)
 *   tipCut     blunt bottom point: height of the cut above the tip (heart units, 0 = sharp V)
 *   halo*      wide soft scatter around each heart (radius x heart width)
 *   vignette   corner darkening before the tone curve
 *   ambient    red haze blobs behind the cluster: [x (frac W), y (frac H), radius (frac H), amount]
 */
export type LayoutLook = {
  toneK: number; squash: number; bulge: number; round: number; rimAmount: number; rimWidth: number;
  haloAmount: number; haloRadius: number; vignette: number; tipCut: number;
  ambient: [number, number, number, number][];
};

export const LAYOUT_LOOK: Record<1 | 2, LayoutLook> = {
  1: { toneK: 1.146, squash: 1.000, bulge: 0.000, round: 0.000, rimAmount: 0.080, rimWidth: 0.500, haloAmount: 0.150, haloRadius: 0.612, vignette: 0.000, tipCut: 0.000, ambient: [[0.566, 0.542, 0.548, 0.572], [0.411, 0.055, 0.101, 0.543]] },
  2: { toneK: 1.091, squash: 1.000, bulge: 0.000, round: 0.000, rimAmount: 0.080, rimWidth: 0.500, haloAmount: 0.150, haloRadius: 0.546, vignette: 0.000, tipCut: 0.000, ambient: [[0.547, 0.957, 0.573, 0.488], [0.477, 0.053, 0.454, 0.261]] },
};

export const LOOK = {
  /** Film grain amplitude in palette units (faded out in black). */
  grain: 0.011,
  /** Final dither amplitude in 8-bit steps (±1/255, triangular). */
  dither: 1.0,
  /** The ambient haze fades as exposure^ambientFade (it lags the hearts on fade-in, as in the reference). */
  ambientFade: 1.8,
  /** Multiplies every heart's fitted edge blur (1 = as fitted; < 1 crisper, > 1 softer). */
  edgeSharpen: 1.0,
  /** Multiplies every heart's lobe asymmetry from config.ts: 0 = perfect, symmetric hearts (used);
   *  1 = the lopsided lens-bokeh shapes fitted to the reference. */
  lobeAsym: 0.0,
  /** Pushes the brightest overlaps toward the top (yellow-white) of the palette, 0 = off. */
  highlightLift: 0.25,
};
