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
  particleBright: '#d8fbff', // in-focus particle points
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

// Version 2: camera movement (looping dolly arc along the chart)
export const V2_MOVE = {
  truckX: 9.0, // world units the camera slides along the chart (peak)
  yawSwing: 0.16, // radians of extra yaw at the ends of the arc
  rise: 1.6, // vertical bob (world units)
  pushIn: 4.0, // dolly toward the chart in the middle of the move
  focusFollow: 1.0, // 1 = the focus point slides along the line with the camera
};

// Chart data
export const CHART = {
  xStart: 8, // first node (far left, off screen)
  xEnd: 88, // last node (behind the camera's right edge)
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
    {z: 0.6, x0: 49.6, y0: 0.15, gain: 1.0, rows: true, cocScale: 0.35, colStep: 5.95},
    // far, heavily defocused columns: faint wide bands of background depth
    {z: -26, x0: 44.0, y0: 0, gain: 0.75, rows: false, cocScale: 1.8, colStep: 11.9},
  ],
  xMin: -10,
  xMax: 110,
  yMin: -18,
  yMax: 18,
};

export const PARTICLES = {
  count: 300,
  seed: 7,
  xMin: 25,
  xMax: 95,
  yMin: -11,
  yMax: 11,
  zMin: -14,
  zMax: 15,
  drift: 0.18, // world units of looping drift
  sharpCount: 40, // extra pinpoint sparkles close to the focus plane
  sharpZ: 3.0,
};
