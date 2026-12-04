// Everything you are likely to want to tweak — timings, counts, colours, camera
// paths — lives here. Look settings (exposure, light, fog, bloom, grain) are in look.ts.

export const FPS = 30;
export const DURATION_IN_FRAMES = 300; // 10.000 s, same as the reference
export const WIDTH = 3840; // 4K composition; render with --scale=0.5 for 1080p
export const HEIGHT = 2160;
export const SEED = 4122570;

// ---------------------------------------------------------------- camera
// A camera key: time (s), azimuth (deg, 0 = camera south of the chip looking
// north, 90 = east looking west), elevation (deg above the board, 90 = top-down),
// distance to target, target x/z on the board, vertical field of view (deg).
export type CamKey = {
  t: number;
  az: number;
  el: number;
  dist: number;
  tx: number;
  tz: number;
  fov: number;
};

// Version 1 — fitted to the reference (least-squares on chip corners and
// landmark chips in 7 reference frames): top-down, slow clockwise turn,
// then a tilt down to a low angle while pushing in.
export const CAMERA_V1: CamKey[] = [
  { t: 0.0, az: 0, el: 89.9, dist: 10.4, tx: 0, tz: 0, fov: 30 },
  { t: 1.0, az: 1.5, el: 89.9, dist: 10.25, tx: 0, tz: 0, fov: 30 },
  { t: 2.0, az: 10, el: 88.0, dist: 9.8, tx: 0, tz: 0.02, fov: 30 },
  { t: 3.0, az: 28.6, el: 84.2, dist: 9.06, tx: 0.01, tz: 0.06, fov: 30 },
  { t: 4.0, az: 46.6, el: 75.0, dist: 9.0, tx: 0.08, tz: 0.05, fov: 30 },
  { t: 5.0, az: 63.6, el: 57.0, dist: 8.9, tx: 0.14, tz: 0.07, fov: 30 },
  { t: 6.0, az: 83.1, el: 44.0, dist: 7.0, tx: 0.24, tz: -0.05, fov: 30 },
  { t: 7.0, az: 96.0, el: 37.4, dist: 5.61, tx: 0.35, tz: -0.14, fov: 30 },
  { t: 8.5, az: 114.0, el: 28.0, dist: 4.8, tx: 0.3, tz: -0.35, fov: 30 },
  { t: 10.0, az: 124.0, el: 23.0, dist: 4.25, tx: 0.15, tz: -0.49, fov: 30 },
];

// Version 2 — different camera MOVEMENT: a steady low-angle orbit around the
// chip (about 150 degrees) with a slow push-in, instead of the top-down tilt reveal.
export const CAMERA_V2: CamKey[] = [
  { t: 0.0, az: -55, el: 38, dist: 8.2, tx: 0, tz: 0, fov: 30 },
  { t: 2.5, az: -18, el: 36, dist: 7.4, tx: 0, tz: 0, fov: 30 },
  { t: 5.0, az: 20, el: 33, dist: 6.6, tx: 0.1, tz: -0.05, fov: 30 },
  { t: 7.5, az: 58, el: 30, dist: 5.8, tx: 0.25, tz: -0.2, fov: 30 },
  { t: 10.0, az: 95, el: 27, dist: 5.1, tx: 0.45, tz: -0.4, fov: 30 },
];

// ---------------------------------------------------------------- traces
// Glowing trace bundles on the board. x = east, z = south (board units; the
// central chip is 2 units wide). Each bundle: lanes drawn parallel to a
// centre-line `path`; `spread` widens the lanes at each path vertex.
export type BundleDef = {
  id: string;
  color: "orange" | "blue";
  lanes: number;
  spacing: number;
  path: [number, number][];
  spread: number[];
  drawStart: number; // s, first lane starts drawing
  drawStagger: number; // s, spread of lane start times
  retractStart: number; // s, first lane starts draining away
  retractStagger: number;
  whiteFraction: number; // share of lanes with a white-hot core
};

export const TRACE_SPEED = 16; // units / s that a trace head (and tail) travels
export const TRACE_WIDTH = 0.014; // units
export const PULSE_SPEED = 3.2; // units / s for travelling bright pulses

export const BUNDLES: BundleDef[] = [
  {
    id: "W",
    color: "orange",
    lanes: 16,
    spacing: 0.075,
    path: [
      [-1.05, -0.22],
      [-2.1, -0.22],
      [-2.8, -0.92],
      [-4.4, -0.92],
      [-5.1, -1.62],
      [-16, -1.62],
    ],
    spread: [1, 1, 1.1, 1.15, 1.5, 1.7],
    drawStart: 1.05,
    drawStagger: 1.4,
    retractStart: 8.2,
    retractStagger: 0.96,
    whiteFraction: 0.5,
  },
  {
    id: "W2",
    color: "orange",
    lanes: 5,
    spacing: 0.08,
    path: [
      [-1.05, 0.5],
      [-1.75, 0.5],
      [-2.55, 1.3],
      [-16, 1.3],
    ],
    spread: [1, 1, 1.2, 1.6],
    drawStart: 1.5,
    drawStagger: 0.8,
    retractStart: 8.4,
    retractStagger: 0.72,
    whiteFraction: 0.5,
  },
  {
    id: "S",
    color: "orange",
    lanes: 12,
    spacing: 0.078,
    path: [
      [-0.22, 1.05],
      [-0.22, 2.0],
      [-0.9, 2.68],
      [-0.9, 4.0],
      [-1.55, 4.65],
      [-1.55, 16],
    ],
    spread: [1, 1, 1.1, 1.2, 1.45, 1.7],
    drawStart: 1.1,
    drawStagger: 1.2,
    retractStart: 8.3,
    retractStagger: 0.9,
    whiteFraction: 0.5,
  },
  {
    id: "N",
    color: "blue",
    lanes: 8,
    spacing: 0.07,
    path: [
      [0.02, -1.05],
      [0.02, -1.45],
      [0.12, -1.6],
      [0.12, -2.15],
    ],
    spread: [1, 1, 1, 1],
    drawStart: 1.7,
    drawStagger: 0.7,
    retractStart: 8.5,
    retractStagger: 0.72,
    whiteFraction: 0.25,
  },
  {
    id: "N2",
    color: "blue",
    lanes: 6,
    spacing: 0.07,
    path: [
      [0.05, -3.12],
      [0.05, -4.0],
      [0.65, -4.6],
      [0.65, -16],
    ],
    spread: [1, 1, 1.2, 1.5],
    drawStart: 2.0,
    drawStagger: 0.6,
    retractStart: 8.8,
    retractStagger: 0.6,
    whiteFraction: 0.2,
  },
  {
    id: "E",
    color: "blue",
    lanes: 9,
    spacing: 0.07,
    path: [
      [1.05, 0.14],
      [1.55, 0.14],
      [1.78, -0.08],
      [2.28, -0.08],
    ],
    spread: [1, 1, 1, 1],
    drawStart: 1.8,
    drawStagger: 0.7,
    retractStart: 8.4,
    retractStagger: 0.78,
    whiteFraction: 0.25,
  },
  {
    id: "E2",
    color: "blue",
    lanes: 7,
    spacing: 0.07,
    path: [
      [3.3, -0.05],
      [4.1, -0.05],
      [4.75, 0.6],
      [6.2, 0.6],
      [6.8, 1.2],
      [16, 1.2],
    ],
    spread: [1, 1, 1.2, 1.3, 1.5, 1.6],
    drawStart: 2.1,
    drawStagger: 0.7,
    retractStart: 8.6,
    retractStagger: 0.66,
    whiteFraction: 0.2,
  },
  {
    id: "SE",
    color: "blue",
    lanes: 6,
    spacing: 0.07,
    path: [
      [0.55, 1.05],
      [0.55, 1.7],
      [1.25, 2.4],
      [2.6, 2.4],
      [3.2, 3.0],
      [3.2, 16],
    ],
    spread: [1, 1, 1.2, 1.3, 1.5, 1.6],
    drawStart: 2.3,
    drawStagger: 0.6,
    retractStart: 8.6,
    retractStagger: 0.6,
    whiteFraction: 0.2,
  },
  {
    id: "NE",
    color: "blue",
    lanes: 3,
    spacing: 0.065,
    path: [
      [3.75, -16],
      [3.75, -3.2],
      [4.25, -2.7],
      [4.25, -1.3],
      [3.85, -0.9],
      [3.85, -0.45],
    ],
    spread: [1, 1, 1, 1, 1, 1],
    drawStart: 1.9,
    drawStagger: 0.5,
    retractStart: 8.0,
    retractStagger: 0.48,
    whiteFraction: 0.3,
  },
];

// ---------------------------------------------------------------- board
export const BOARD_SIZE = 44; // board plane edge (units)
export const BOARD_TILE = 8; // repeat period of the procedural line texture (units)
export const IC_AREA = 17; // ICs are scattered over ±IC_AREA
export const IC_CELL = 0.4; // grid cell for IC placement
export const DOT_COUNT = 24000; // tiny glowing SMD lights
export const DUST_COUNT = 320; // floating dust motes

// Secondary chips (board x, z).
export const CHIP_E = { x: 2.78, z: -0.08 };
export const CHIP_SW = { x: -2.13, z: 2.15 };
export const CHIP_N = { x: 0, z: -2.63 };

export const FAN_SPEED_DEG_PER_S = 266; // counter-clockwise seen from above

// ---------------------------------------------------------------- colours
export const COLORS = {
  board: "#1e1b23",
  boardLine: "#384a66",
  boardLineBright: "#4f7fb8",
  ic: "#121317",
  orange: [1.0, 0.4, 0.08] as [number, number, number],
  orangeCore: [1.0, 0.78, 0.5] as [number, number, number],
  blue: [0.0, 0.5, 1.0] as [number, number, number],
  blueCore: [0.55, 0.88, 1.0] as [number, number, number],
  dotAmber: [1.0, 0.55, 0.2] as [number, number, number],
  dotCyan: [0.25, 0.62, 1.0] as [number, number, number],
  pinGlow: [1.0, 0.5, 0.14] as [number, number, number],
  lidStrip: [0.42, 0.55, 1.0] as [number, number, number],
  screen: [0.62, 0.82, 1.0] as [number, number, number],
};

// LookDev stills: the three key moments (seconds) matched first.
export const LOOKDEV_TIMES = [0.4, 5.0, 9.6];
