// Everything you are likely to tweak: timing, counts, palette, camera path.
// World units: the chip lid is 2.0 units wide.

export const FPS = 30;
// Reference: 20.00 s @ 30 fps → round(20 × 30) = 600 frames, exact.
export const DURATION_IN_FRAMES = 600;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const BOARD = {
  seed: 0xc0ffee,
  extent: 14, // board half-size
  grid: 0.1, // routing grid
  blocks: 5200, // raised slabs/components scattered over the board
  chipKeepOut: 2.1, // no slabs within this radius of the chip centre
  buses: 150, // groups of parallel traces leaving the chip
  strayTraces: 450, // short traces elsewhere on the board
  glints: 160, // tiny emissive bits on far slabs (the blue glints)
};

export const TIMING = {
  pushInEnd: 7.0, // seconds: the dolly-in eases out by here (V1)
  pulseSpeed: [1.2, 3.2] as const, // units / second along a trace
  pulsesPerTrace: 3,
  sparkFraction: 0.24, // fraction of pulses that are warm (orange/red) sparks
};

export type Palette = {
  background: string;
  fog: string;
  board: string;
  slab: string;
  trace: string; // emissive trace colour (HDR multiplied in look.ts)
  traceHot: string; // pulse head colour
  spark: string; // warm sparks
  lid: string;
  rim: string;
  key: string;
  fill: string;
  under: string; // the blue glow coming up from the foreground
};

export const PALETTE: Palette = {
  background: "#070c13",
  fog: "#05080e",
  board: "#0a1017",
  slab: "#0f161f",
  trace: "#2aa8ff",
  traceHot: "#e6f6ff",
  spark: "#ff7a3a",
  lid: "#262c33",
  rim: "#d8ecff",
  key: "#a8ccff",
  fill: "#1a3a6a",
  under: "#2f7bff",
};

// Camera (orbit around the chip): distance, elevation and azimuth in degrees.
export type CameraKey = { t: number; dist: number; elev: number; azim: number; lookY: number };

// V1: push in from far with an ease-out, then an almost-still hold with a slow creep.
export const CAMERA_V1: CameraKey[] = [
  { t: 0, dist: 16.5, elev: 36, azim: 30, lookY: 0.3 },
  { t: 7, dist: 11.6, elev: 33, azim: 32, lookY: -0.15 },
  { t: 20, dist: 11.2, elev: 32.5, azim: 33, lookY: -0.15 },
];

// V2 (camera movement): a continuous 90° orbit around the chip at the hold distance,
// rising slightly, instead of the push-in.
export const CAMERA_V2: CameraKey[] = [
  { t: 0, dist: 11.2, elev: 30, azim: -40, lookY: 0.0 },
  { t: 20, dist: 10.4, elev: 36, azim: 50, lookY: 0.0 },
];

export const CAMERA_FOV = 30;

// Look-dev moments (seconds): start, middle, peak (brightest moment).
export const LOOKDEV_SECONDS = [0, 10, 5];
