// Everything you are likely to want to change lives here: colours, counts,
// timings and camera. Lengths are in world units; pixel sizes are at 3840 px.

export const FPS = 30;
export const DURATION_FRAMES = 300; // reference: 10.000 s (250 f @ 25 fps)
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const LOOP_SECONDS = DURATION_FRAMES / FPS;

// Colours (display sRGB, 0..1 scale applied in look.ts intensities)
export const COLORS = {
  blue: '#0866d6', // blue line + nodes
  blueRing: '#1888ee', // in-focus blue ring highlight
  pink: '#f20a62', // pink line + nodes
  pinkRing: '#ff2479',
  grid: '#8590cc', // grey-lavender grid
  particleBright: '#9eefff', // in-focus particle points
  particleMid: '#2f8fd8',
  bokeh: '#134e80', // out-of-focus hexagon bokeh tint
} as const;

// Camera fitted to the reference (scripts/fit-camera-a.py, 1.3 px rms)
export const CAMERA = {
  position: [83.35, -3.66, 19.8] as [number, number, number],
  yaw: 0.8299, // radians, Euler order YXZ (three.js)
  pitch: 0.124,
  roll: 0.1408,
  vfovDeg: 21.44,
  focusDistance: 29.6, // depth (camera space) that is perfectly sharp
};

// Version 2: camera movement - one continuous orbit per 10 s loop. The camera
// is never at the V1 pose: it starts at one end of the arc, swings to the
// other at 5 s and comes back, so frame 300 = frame 0.
export const V2_MOVE = {
  truckX: 9.0, // sideways travel along the chart: +/- this many world units (cos)
  yawSwing: 0.16, // extra yaw in radians at the ends of the arc (cos)
  rise: 1.6, // vertical travel: +/- this many world units (sin, a quarter cycle later)
  pushIn: 4.0, // dolly toward the chart, up to this many units (sin)
  focusFollow: 1.0, // 1 = the focus point slides along the line with the camera
};

// Chart data
export const CHART = {
  xStart: 8, // first node (far left, off screen)
  xEnd: 88, // last node (behind the camera's right edge)
  leadIn: 14, // extra flat nodes before xStart
  // pink sits on the same plane as blue, with sparser nodes (fit: 1.714)
  blue: {y: 0, z: 0, step: 1.0, xPhase: 0.567, seed: 11, amp: 3.5, bias: 0.7, spike: 0.22},
  pink: {y: -1.18, z: 0.15, step: 1.714, xPhase: 0.044, seed: 23, amp: 2.6, bias: -0.6, spike: 0.12},
};

// Timeline (seconds). The wave sweeps from far-left (x = sweepFromX) to
// near-right (x = sweepToX) during rise and again during fall.
export const TIMING = {
  riseStart: 1.35,
  riseEnd: 4.3,
  fallStart: 7.35,
  fallEnd: 9.55,
  sweepFromX: 30,
  sweepToX: 80,
  nodeMove: 0.42, // seconds each node takes to travel
};

// Grid: one plane just behind the chart lines, plus far blurred columns
export const GRID = {
  colStep: 5.95,
  rowStep: 2.75,
  planes: [
    // the chart's own grid (fitted to the reference), kept crisper than the lines
    {z: 0.6, x0: 49.6, y0: 0.15, gain: 1.0, rows: true, cocScale: 0.35, colStep: 5.95, rowStep: 2.75},
    // far, heavily defocused grid: wide soft bars of background depth
    {z: -26, x0: 44.0, y0: 1.2, gain: 0.4, rows: true, cocScale: 1.8, colStep: 11.9, rowStep: 11.0},
    // near, defocused grid in front of the chart: a few soft foreground bars
    {z: 8, x0: 58.0, y0: 2.0, gain: 0.22, rows: true, cocScale: 1.0, colStep: 16.0, rowStep: 9.0},
  ],
  xMin: -10,
  xMax: 110,
  yMin: -18,
  yMax: 18,
};

export const PARTICLES = {
  count: 180,
  seed: 7,
  xMin: 25,
  xMax: 95,
  yMin: -11,
  yMax: 11,
  zMin: -22,
  zMax: 17,
  drift: 0.18, // world units of looping drift
  sharpCount: 80, // extra pinpoint sparkles close to the focus plane
  sharpZ: 3.0,
};
