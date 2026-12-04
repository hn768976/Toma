// ---------------------------------------------------------------------------
// hud-planet: every position, timing, count and colour lives here.
// Positions are in DESIGN UNITS: the reference frame is 898 x 506 units, and
// one unit = 3840 / 898 px at 4K (the renderer scales everything for you).
// Times are in seconds (frame / 30).
// ---------------------------------------------------------------------------

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
// reference: 15.04 s at 25 fps (376 frames) -> round(15.04 * 30) = 451 frames (15.033 s)
export const DURATION_IN_FRAMES = 451;
export const DESIGN = { w: 898, h: 506 } as const;

export type Vec2 = [number, number];
/** [start, end] of an element's build-on, in seconds */
export type Span = [number, number];

// ---------------------------------------------------------------------------
// Layout + timeline. Each element draws itself on between span[0] and span[1].
// ---------------------------------------------------------------------------
export const PLANET = {
  centre: [292, 185] as Vec2,
  radius: 106,
  rimRadius: 107,
  darkIn: [1.25, 1.5] as Span, // dark planet fades in
  lightUp: [1.62, 1.8] as Span, // ink splash bursts out, planet lights up
  splashCentre: [279, 182] as Vec2, // splash on the planet (design units)
  splashRadius: 66,
  coreCentre: [272, 183] as Vec2,
  coreRadius: 29,
  spinDegPerSec: 1.6, // slow rotation of the surface texture
  rings: {
    rim: [1.6, 1.85] as Span,
    redThin: { r: 119, span: [1.45, 1.8] as Span },
    redDash: { r: 130, span: [1.5, 1.85] as Span, dashes: 44, degPerSec: 2.2 },
    dots: { r: 140, span: [1.3, 1.6] as Span, count: 90, from: 95, to: 265 },
    bigArc: { r: 152, from: 156, to: 321.6, span: [1.2, 1.5] as Span },
  },
};

export const DIAMOND = {
  centre: [566.5, 272.5] as Vec2,
  ring: { r: 66.5, span: [0.25, 0.45] as Span },
  redRing: { r: 75, from: 115, to: 395, span: [0.6, 0.9] as Span },
  halfDiag: 42,
  outline: [0.62, 0.88] as Span,
  cubeR: 25,
  cube: [0.7, 0.95] as Span,
  splash: [0.3, 1.8] as Span, // ink growth (starts as scattered shards)
  fill: [2.0, 7.0] as Span, // ink then spreads inward over the diamond
  dots: { at: [[468, 290], [476, 296], [466, 298]] as Vec2[], span: [0.3, 0.45] as Span },
  smallRing: { at: [473, 292] as Vec2, r: 5, span: [0.55, 0.7] as Span },
};

export const FLARE = {
  centre: [566.5, 271] as Vec2,
  span: [0.03, 0.42] as Span,
  peak: 0.12,
};

export const BOTTOM_CIRCLE = {
  centre: [407, 333] as Vec2,
  ring: { r: 43, span: [0.7, 0.95] as Span },
  redRing: { r: 52, span: [0.85, 1.1] as Span },
  triangle: { r: 24, span: [0.9, 1.2] as Span, fill: [10.0, 13.0] as Span },
};

export const GEAR = {
  centre: [485, 122] as Vec2,
  ring: { r: 52, span: [1.3, 1.5] as Span },
  innerRings: { span: [1.9, 2.3] as Span },
  disc: { r: 45, teeth: 72, span: [3.4, 3.8] as Span, degPerSec: 4 },
  redArc: { r: 63, from: 200, to: 330, span: [1.5, 1.8] as Span },
};

export const EMBLEM = {
  centre: [125, 110] as Vec2,
  r: 40,
  outer: [1.85, 2.2] as Span,
  inner: [2.7, 3.1] as Span,
  degPerSec: 6,
};

export const RIGHT_TRIANGLE = { centre: [720, 352] as Vec2, size: 64, span: [1.0, 1.3] as Span, fill: [4.5, 6.5] as Span };
export const MOLECULE = { centre: [272, 438] as Vec2, r: 15, span: [1.0, 1.35] as Span, inner: [5.0, 6.5] as Span };
export const ICONS = { at: [[370, 412], [410, 412], [447, 412]] as Vec2[], size: 24, span: [1.3, 1.6] as Span, morph: [9.5, 10.2] as Span };

export const PANEL_TR = {
  box: [633, 75, 768, 165] as [number, number, number, number],
  span: [1.7, 2.0] as Span,
  text: [1.9, 2.5] as Span,
  bars: [2.3, 2.9] as Span,
};
export const PANEL_BOTTOM = {
  box: [528, 363, 635, 440] as [number, number, number, number],
  span: [1.35, 1.6] as Span,
  text: [1.75, 2.4] as Span,
};

// Curves: cubic Bezier [p0, c1, c2, p1] in design units.
export type Curve = { pts: [Vec2, Vec2, Vec2, Vec2]; color: "line" | "accent"; span: Span };
export const CURVES: Curve[] = [
  { pts: [[152, 247], [175, 300], [270, 345], [352, 328]], color: "line", span: [1.4, 1.8] },
  { pts: [[635, 302], [660, 300], [672, 345], [700, 345]], color: "line", span: [0.9, 1.2] },
  { pts: [[548, 124], [585, 124], [600, 104], [634, 104]], color: "line", span: [1.6, 2.0] },
  { pts: [[536, 100], [578, 140], [548, 172], [556, 207]], color: "line", span: [1.5, 1.9] },
  { pts: [[285, 395], [300, 360], [330, 345], [355, 340]], color: "line", span: [1.2, 1.5] },
  { pts: [[441, 345], [455, 360], [500, 365], [528, 372]], color: "line", span: [1.4, 1.8] },
];

// Glyph text blocks. size = glyph height (design units); n = glyph count;
// lines > 1 makes a paragraph. blink: retypes every `blink` seconds during the hold.
export type TextBlock = {
  at: Vec2;
  size: number;
  n: number;
  lines?: number;
  lineGap?: number;
  color: "line" | "accent" | "dim";
  span: Span;
  seed: number;
  blink?: number;
  big?: boolean;
};
export const TEXTS: TextBlock[] = [
  // over the planet
  { at: [283, 168], size: 7, n: 13, color: "accent", span: [1.8, 2.3], seed: 1 },
  { at: [283, 186], size: 11, n: 3, color: "accent", span: [2.0, 2.3], seed: 29, big: true },
  { at: [325, 186], size: 3.0, n: 30, lines: 2, lineGap: 4, color: "accent", span: [1.9, 2.4], seed: 2 },
  // under the gear
  { at: [432, 192], size: 13, n: 3, color: "line", span: [3.45, 3.75], seed: 3, big: true },
  { at: [434, 210], size: 5, n: 10, lines: 2, lineGap: 8, color: "line", span: [3.5, 3.85], seed: 4 },
  { at: [432, 233], size: 7, n: 6, color: "accent", span: [3.8, 4.1], seed: 5, blink: 4.3 },
  { at: [470, 229], size: 2.75, n: 8, lines: 6, lineGap: 5.5, color: "accent", span: [3.9, 4.3], seed: 6 },
  // right of the triangle
  { at: [713, 306], size: 5, n: 10, color: "line", span: [1.2, 1.6], seed: 7 },
  { at: [713, 318], size: 3.0, n: 26, lines: 2, lineGap: 4, color: "accent", span: [1.3, 1.7], seed: 8 },
  { at: [714, 389], size: 5, n: 5, color: "accent", span: [1.4, 1.7], seed: 9 },
  { at: [714, 400], size: 4, n: 9, lines: 4, lineGap: 8, color: "line", span: [1.5, 2.1], seed: 10, blink: 5.1 },
  // top-right panel
  { at: [645, 88], size: 3.2, n: 16, color: "accent", span: [1.9, 2.3], seed: 11 },
  { at: [645, 96], size: 3.0, n: 30, color: "dim", span: [1.95, 2.35], seed: 12 },
  { at: [645, 106], size: 3.25, n: 11, lines: 7, lineGap: 7.2, color: "dim", span: [2.0, 2.6], seed: 13, blink: 3.7 },
  { at: [719, 126], size: 3.4, n: 7, color: "line", span: [2.2, 2.5], seed: 14 },
  // right text block
  { at: [713, 198], size: 6, n: 15, color: "line", span: [3.4, 3.7], seed: 15 },
  { at: [713, 217], size: 9, n: 3, color: "line", span: [3.45, 3.7], seed: 16, big: true },
  { at: [736, 212], size: 3.25, n: 26, lines: 3, lineGap: 4.4, color: "line", span: [3.5, 3.8], seed: 17 },
  // bottom panel
  { at: [541, 369], size: 5, n: 10, color: "line", span: [1.75, 2.1], seed: 18 },
  { at: [541, 384], size: 3.0, n: 20, lines: 2, lineGap: 5, color: "line", span: [1.85, 2.2], seed: 19 },
  { at: [541, 405], size: 7, n: 10, color: "line", span: [1.95, 2.3], seed: 20, blink: 4.7 },
  { at: [541, 428], size: 7, n: 9, color: "line", span: [2.05, 2.4], seed: 21 },
  { at: [541, 457], size: 7, n: 4, color: "accent", span: [1.6, 1.9], seed: 22 },
  { at: [572, 451], size: 2.75, n: 4, lines: 5, lineGap: 5, color: "dim", span: [1.8, 2.2], seed: 23 },
  // bottom left
  { at: [212, 370], size: 5, n: 11, color: "accent", span: [1.6, 2.0], seed: 24 },
  { at: [212, 380], size: 3.0, n: 18, color: "line", span: [1.7, 2.1], seed: 25 },
  { at: [236, 389], size: 2.75, n: 10, lines: 7, lineGap: 5.5, color: "dim", span: [1.9, 2.5], seed: 28 },
  { at: [214, 389], size: 2.75, n: 9, lines: 7, lineGap: 5.5, color: "dim", span: [1.8, 2.4], seed: 26 },
  { at: [292, 388], size: 5, n: 10, color: "accent", span: [1.3, 1.7], seed: 27 },
];

// Soft coloured glow pools behind dials (additive, linear light). They fade in
// with their element; colour keys refer to the palette.
export const GLOW_POOLS: { at: Vec2; r: number; amount: number; color: "accent" | "line" | "ink"; span: Span }[] = [
  { at: [590, 276], r: 110, amount: 0.07, color: "accent", span: [0.6, 1.2] },
  { at: [485, 122], r: 50, amount: 0.035, color: "accent", span: [1.5, 2.2] },
  { at: [720, 360], r: 34, amount: 0.03, color: "accent", span: [4.5, 6.5] },
  { at: [272, 438], r: 22, amount: 0.025, color: "accent", span: [5.0, 6.5] },
  { at: [565, 400], r: 55, amount: 0.03, color: "ink", span: [1.4, 2.2] },
  // late glow-ups during the hold (the reference keeps evolving)
  { at: [407, 336], r: 30, amount: 0.05, color: "accent", span: [10.0, 13.0] },
  { at: [472, 293], r: 12, amount: 0.06, color: "accent", span: [11.0, 14.0] },
  { at: [722, 356], r: 50, amount: 0.04, color: "accent", span: [10.0, 14.0] },
  { at: [485, 110], r: 45, amount: 0.03, color: "accent", span: [6.0, 9.0] },
];

// Background nebula: anisotropic Gaussian colour blobs (fitted to the
// reference's empty first frame by least squares; see README). Each blob is
// [x, y, sigmaX, sigmaY, r, g, b] with linear-light colours, added together.
export const NEBULA_BLOBS: number[][] = [
  [565.05, 256.77, 43.12, 28.95, 0.1333, 0.0851, 0.1484],
  [302.96, 254.05, 25.95, 28.03, 0.023, 0.0113, 0.0226],
  [648.2, 272.6, 46.52, 34.26, 0.1264, 0.0192, 0.0193],
  [526.75, 133.31, 71.35, 42.01, 0.0093, 0.0121, 0.0439],
  [570.7, 203.1, 26.8, 23.65, 0.0538, 0.0191, 0.0509],
  [188.81, 262.94, 62.04, 74.35, 0.0114, 0.0093, 0.026],
  [321.52, 316.54, 53.58, 51.63, 0.0215, 0.0214, 0.0521],
  [504.73, 293.48, 84.17, 65.59, 0.0344, 0.0292, 0.091],
  [306.9, 135.42, 97.81, 54.43, 0.0071, 0.014, 0.0255],
  [715.87, 254.99, 48.76, 76.59, 0.0173, 0.0149, 0.0328],
  // added by hand after look check 1: teal-green cloud top-left, faint red edge far left
  [255, 122, 62, 34, 0.0035, 0.016, 0.014],
  [92, 250, 22, 48, 0.010, 0.0025, 0.005],
];

// ---------------------------------------------------------------------------
// Palettes. V1 = reference colours. V2 = the one intentional change: palette.
// ---------------------------------------------------------------------------
export type Palette = {
  line: string; // main HUD line colour
  lineDim: string;
  accent: string; // secondary (red in V1)
  bar: string; // header bars / stripes
  gearFill: string;
  planetDeep: string;
  planetBase: string;
  planetLight: string;
  planetSplash: string;
  planetCore: string;
  diamondSplash: string;
  flareCore: string;
  flareHalo: string;
  // 3x3 matrix applied to the nebula blob colours (row-major, linear light)
  nebulaMatrix: number[];
};

export const PALETTE_V1: Palette = {
  line: "#64def4",
  lineDim: "#8cb4c2",
  accent: "#e0606a",
  bar: "#4fe0c4",
  gearFill: "#1d4a55",
  planetDeep: "#020a18",
  planetBase: "#2a86f4",
  planetLight: "#4ab2fa",
  planetSplash: "#5cb4f6",
  planetCore: "#0a1260",
  diamondSplash: "#5cb8f4",
  flareCore: "#ffffff",
  flareHalo: "#d0a0dc",
  nebulaMatrix: [0.74, 0, 0, 0, 1.12, 0, 0, 0, 1.0], // less red, more green: keeps the shadow hue on the reference (look-dev)
};

// V2: amber HUD, mint accents, emerald planet, deep-green nebula with an amber glow.
export const PALETTE_V2: Palette = {
  line: "#ffb43c",
  lineDim: "#c88a35",
  accent: "#59f2c0",
  bar: "#ffd27a",
  gearFill: "#4a3512",
  planetDeep: "#0b0628",
  planetBase: "#4a2fb0",
  planetLight: "#8466ea",
  planetSplash: "#c0aefc",
  planetCore: "#26109c",
  diamondSplash: "#6fe3b8",
  flareCore: "#fffaf0",
  flareHalo: "#d6a44c",
  // navy -> deep teal-green, magenta/red -> amber
  nebulaMatrix: [0.95, 0.1, -0.15, 0.45, 0.35, 0.5, -0.05, 0.1, 0.55],
};
