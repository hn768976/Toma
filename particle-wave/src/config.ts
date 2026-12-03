// Everything about WHAT is on screen and WHEN: counts, layout, motion, timing, cameras.
// The look (light, colour, fog, bloom, grain) lives in ./look.ts.

export const FPS = 30;
// Reference: 13.013 s at 29.97 fps (390 frames). At 30 fps: round(13.013 * 30) = 390 frames = 13.000 s.
export const DURATION_IN_FRAMES = 390;
export const WIDTH = 3840;
export const HEIGHT = 2160;

// Seed for the module-level mulberry32 generator (per-point random attributes).
export const SEED = 0x5eed_2285;

// The dotted surface: rows run along X (screen-horizontal lines of dots), stacked along Z (depth).
export const GRID = {
  xMin: -9,
  xMax: 9,
  zNear: 2.0, // closest row (towards the camera, +Z)
  zFar: -17, // farthest row
  dotSpacing: 0.03, // spacing of dots along a row (world units)
  rowSpacing: 0.16, // spacing between rows (world units)
  jitter: 0.12, // random offset along the row, as a fraction of dotSpacing
};

// Brighter, larger "glitter" dots scattered over the surface.
export const SPARKLE = {
  fraction: 0.08,
  sizeMul: 1.0,
  brightnessMul: 6.0,
  twinkleCycles: 47, // whole twinkle cycles per loop (must be an integer to loop)
};

// Floating out-of-focus dust above the surface (becomes bokeh through the depth of field).
export const DUST = {
  count: 1600,
  xRange: 8,
  yMin: 0.4,
  yMax: 4.5,
  zNear: 5.0,
  zFar: -16,
  driftCycles: 1, // whole drift cycles per loop
  driftAmp: 0.35,
};

// Surface height = sum of these terms; the time term of every wave advances by a WHOLE number of
// cycles per loop, so frame DURATION_IN_FRAMES equals frame 0.
// k: wave vector (rad / world unit) in (x, z); cycles: whole cycles per loop (sign = direction);
// amp: world units; swell: 0..1 how much the amplitude breathes once per loop (cos of loop phase).
export type Wave = {
  k: [number, number];
  cycles: number;
  amp: number;
  phase: number;
  swell: number;
};

export const WAVES: Wave[] = [
  // the big diagonal swell (rises at the start/end of the loop, flattens mid-loop)
  { k: [0.42, 0.34], cycles: 1, amp: 0.38, phase: 0.13, swell: 0.85 },
  // cross swell: S-curves along the rows
  { k: [-0.85, 0.3], cycles: -1, amp: 0.12, phase: 2.2, swell: 0.0 },
  // medium ripples
  { k: [1.3, -0.5], cycles: 6, amp: 0.07, phase: 4.0, swell: 0.0 },
  { k: [-1.8, -1.2], cycles: -10, amp: 0.03, phase: 1.1, swell: 0.0 },
];

// A steep ridge far away whose back face, seen edge-on, stacks the rows into the bright blurred
// streak at the top of frame. It is tallest at the loop start/end and subsides mid-loop.
export const FAR_RIDGE = {
  z: -8.8, // centre line depth at x = 0
  slant: -1.1, // dz/dx: the ridge runs further away towards the right (rises on screen)
  curve: 0.4, // bend of the ridge line
  width: 0.45, // cross-section width (world units)
  x0: 1.8, // centre of the visible stretch
  xSpread: 3.0, // length of the visible stretch
  amp: 0.7,
  breathePower: 4.0, // amplitude = amp * (0.5 + 0.5 cos(loop phase)) ^ breathePower
};

// 4D simplex noise sampled on a time circle (loops by construction).
export const NOISE = {
  amp: 0.12,
  scale: 0.32,
  circleRadius: 0.55,
};

export type CameraPreset = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number; // vertical, degrees
  focusDistance: number; // world units from the camera, along the view axis
  // Lens: multiplies the depth-of-field blur so each camera keeps the same shallow-focus look
  // (a camera looking down sees less depth range, so it needs a wider aperture to blur as much).
  dofScale: number;
  // Exposure compensation for this camera: seen from higher up, less of the surface catches the
  // back light, so the camera opens up to keep the same overall brightness as V1.
  exposureScale: number;
};

// Version 1: low grazing view across the surface, like the reference.
export const CAMERA_V1: CameraPreset = {
  position: [0, 5.2, 9.0],
  target: [-0.3, 0.0, -4.0],
  fov: 18,
  focusDistance: 14.0,
  dofScale: 1.0,
  exposureScale: 1.0,
};

// Version 2: the one change — a high three-quarter view: the camera swings ~35 degrees to the right
// and rises to look down ~30 degrees (V1: ~22), so the rows run diagonally and the waves read as terrain.
export const CAMERA_V2: CameraPreset = {
  position: [7.0, 7.6, 5.2],
  target: [-0.6, 0.5, -5.0],
  fov: 18,
  focusDistance: 14.6,
  dofScale: 3.5,
  exposureScale: 1.2,
};

// LookDev: the three key moments (reference frame index, 0-based): start (= brightest crest), middle, calmest point.
export const LOOKDEV_MOMENTS = [0, 195, 300];
