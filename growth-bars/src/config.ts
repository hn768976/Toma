// growth-bars — content, layout and timing data.
// All positions are in a 1920×1080 design space; the renderer scales them to
// the real canvas size (3840×2160 composition, or 1920×1080 at --scale=0.5).
// Values were measured on the reference (898×506) and multiplied by 1920/898.

export const FPS = 30;
export const DURATION_FRAMES = 600; // 20.000 s
export const COMP_WIDTH = 3840;
export const COMP_HEIGHT = 2160;
export const DESIGN_W = 1920;
export const DESIGN_H = 1080;

const K = 1920 / 898;
const r = (v: number) => v * K;

// ---------------------------------------------------------------- colours
export const palette = {
  outlineCore: "#f4ffff",
  outlineSide: "#bdf2ff",
  outlineGlow: "#3bb8f0",
  outlineUnlit: "#b4c4d6", // outline colour before a bar lights up
  barUnlit: "#0b1d3f", // bar body before it lights up
  arrowBody: "#9fd6f2", // soft blue arrow body (white only toward the head)
  fillTop: "#58ecf6",
  fillMid: "#176a93",
  fillBottom: "#0f2149",
  particle: "#8cc4f5",
  dot: "#ffffff",
  dotGlow: "#3fb8ff",
  dash: "#cfefff",
  arrowCore: "#f2ffff",
  arrowGlow: "#47c9ff",
  mapDot: "#c4e6fb",
  mapCoast: "#9fe6ff",
  grid: "#5aa6d6",
  label: "#7fbde0",
};

// ---------------------------------------------------------------- bars
export const FLOOR_Y = r(436);
export const bars = [
  { x0: r(137), x1: r(195), top: r(405) },
  { x0: r(213), x1: r(272), top: r(380) },
  { x0: r(294), x1: r(354), top: r(361) },
  { x0: r(375), x1: r(435), top: r(330) },
  { x0: r(452), x1: r(513), top: r(279) },
  { x0: r(533), x1: r(595), top: r(242) },
  { x0: r(614), x1: r(676), top: r(176) },
  { x0: r(696), x1: r(757), top: r(125) },
];
// interior colour profile of the tallest bar (r = 0 top … 1 bottom), measured on the reference
export const BAR_GRADIENT: [number, string][] = [
  [0, "#40e2f3"],
  [0.08, "#3cd8ec"],
  [0.15, "#22b8d8"],
  [0.25, "#1696c0"],
  [0.4, "#127aa6"],
  [0.55, "#0e5a88"],
  [0.7, "#0a3662"],
  [0.85, "#0d2452"],
  [1, "#0e2350"],
];
export const BAR_OUTLINE = r(2.0); // outline thickness
export const DASH_START: [number, number] = [r(140), r(428)]; // dashed line enters here
// the dashed connector zig-zags: from each glow point it climbs to the next bar's upper-left
// corner (offset below the top), then drops to that bar's glow point (first bars only; it runs
// straight through the points after DASH_ZIGZAG_BARS). A fainter copy runs above it.
export const DASH_CORNER: [number, number] = [r(4), r(12)];
export const DASH_ZIGZAG_BARS = 4;
export const DASH_GHOST_OFFSET: [number, number] = [-r(10), -r(45)];
export const DASH_GHOST_BARS = 5;
export const BAR_LIGHT_DELAY = 0.1; // s after a bar starts rising until it lights up
export const BAR_LIGHT_TIME = 0.15;
export const DOT_BELOW_TOP = r(19); // star-dot distance under the bar top
export const PARTICLES_PER_KPX = 32; // particles per 1000 px² of bar area

// ---------------------------------------------------------------- timing (seconds)
export const timing = {
  barStarts: [0.4, 0.52, 0.64, 0.76, 0.9, 1.1, 1.26, 1.46], // each bar begins rising (s)
  barRise: 0.72, // rise duration
  barOvershoot: 0.045, // overshoot as a fraction of the bar height
  arrowStart: 1.6,
  arrowEnd: 2.2,
  headFlash: 0.35, // flash length when the head arrives
  mapFadeIn: 0.0, // map is already on screen at frame 0
};

// ---------------------------------------------------------------- arrow path (design px)
export const arrowPts: [number, number][] = [
  [r(55), r(331)],
  [r(150), r(333)],
  [r(250), r(319)],
  [r(330), r(291)],
  [r(400), r(265)],
  [r(460), r(238)],
  [r(520), r(206)],
  [r(580), r(160)],
  [r(622), r(121)],
  [r(652), r(91)],
];
export const ARROW_TIP: [number, number] = [r(669), r(70)];
export const ARROW_WIDTH = r(8.5); // core width at the head end
export const ARROW_HEAD_LEN = r(30);
export const ARROW_HEAD_W = r(30);

// ---------------------------------------------------------------- map
export const map = {
  // box the land is fitted into (design px)
  x0: r(130),
  y0: r(78),
  x1: r(765),
  y1: r(335),
  lonMin: -135,
  lonMax: 182,
  latMin: 27,
  latMax: 80,
  tilt: -7, // degrees; the right side of the map sits higher
  bend: r(26), // ends of the map sit lower than the centre (gentle arc)
  dotSpacing: r(3.0),
  dotRadius: r(1.0),
  // the map plane slowly recedes and returns (measured: ≈ 0.66× at 10 s, full size at 0 s and 20 s),
  // scaling about this anchor (design px)
  breathAnchor: [r(355), r(383)] as [number, number],
  breathMin: 0.72,
  breathPeriod: 20, // s
  persp: 0.22, // right side 30 % taller, left 30 % shorter (map plane seen in perspective)
  xGamma: 1.0, // compresses the western (left) part of the map
}

// ---------------------------------------------------------------- grid + labels
export const grid = {
  xs: [r(118), r(232), r(345), r(430), r(560), r(675), r(805)],
  ys: [r(66), r(152), r(256), r(342)],
};
export const labels = [
  { x: r(365), y: r(73), text: "1043.5821", blink: 0.37 },
  { x: r(90), y: r(237), text: "73.5869725886", blink: 0.0 },
  { x: r(575), y: r(88), text: "26.004 8812", blink: 0.61 },
  { x: r(470), y: r(286), text: "5873181551", blink: 0.83 },
  { x: r(760), y: r(330), text: "0.0098412", blink: 0.21 },
  { x: r(131), y: r(89), text: "0.0047216", blink: 0.12 },
  { x: r(580), y: r(89), text: "3196.07", blink: 0.48 },
  { x: r(776), y: r(145), text: "88.2405113", blink: 0.71 },
];

// ---------------------------------------------------------------- V2 camera move
export const camera = {
  moveStart: 2.4, // s — after the build has finished
  moveEnd: 20.0,
  startZoom: 1.0,
  endZoom: 1.35,
  // design-space point the camera ends up centred on
  endCenter: [r(560), 330] as [number, number],
  // parallax factor per layer (1 = moves with the bars)
  parallax: { grid: 0.35, map: 0.55, labels: 0.6, bars: 1.0, arrow: 1.08 },
  driftX: -r(18), // small lateral drift in addition to the push
};
