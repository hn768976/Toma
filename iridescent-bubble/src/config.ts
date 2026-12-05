/**
 * iridescent-bubble - geometry, timing, camera and colours in one place.
 * The light itself (colour, brightness and where it falls on the bubble, per frame) is the
 * measured light map in ./lightgrid.ts.
 */

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const TIMING = {
  /** 14.000 s, identical to the reference (350 frames @ 25 fps -> 420 @ 30 fps) */
  durationInFrames: 420,
};

export const BUBBLE = {
  /** world radius of the bubble */
  radius: 1,
  /** sphere tessellation */
  segments: 256,
  /** surface wobble: displacement along the normal (fraction of radius) */
  wobbleAmount: 0.012,
  /** spatial frequency of the wobble noise */
  wobbleFreq: 1.05,
  /** how fast the wobble evolves (noise units per second) */
  wobbleSpeed: 0.55,
  /** thin-film thickness range in nanometres (min, max) */
  filmThickness: [300, 820] as [number, number],
  /** how fast the iridescent swirl flows (noise units per second) */
  filmFlow: 0.12,
  /** slow swell of the bubble over the clip: scale at the first and last frame */
  growFrom: 1.015,
  growTo: 1.03,
};

/** Camera framing. V1 matches the reference: centred, bubble radius = 0.264 x frame height. */
export const CAMERA = {
  fovDeg: 30,
  /** distance for a projected radius of ~0.27 frame heights at fov 30 (measured: rim peak 0.256 H, glow edge 0.275 H) */
  distance: 7.05,
};

/**
 * Version 2 camera move (the only difference between V1 and V2): a slow
 * push-in with an orbit around the bubble and a gentle descent, eased in/out.
 */
export const CAMERA_V2 = {
  from: { azimuthDeg: 28, elevationDeg: 14, distance: 8.4 },
  to: { azimuthDeg: -34, elevationDeg: -6, distance: 4.9 },
  /** sideways framing offset at the start / end (fraction of the frame width) */
  frameOffsetFrom: -0.12,
  frameOffsetTo: 0.06,
};

/** fixed "studio" light directions (world space) that the film reflects */
export const ENV_LIGHTS: { dir: [number, number, number]; color: [number, number, number]; size: number }[] = [
  { dir: [-0.55, 0.7, 0.45], color: [1.0, 0.97, 0.92], size: 0.15 },
  { dir: [0.65, -0.55, 0.5], color: [0.75, 0.85, 1.0], size: 0.19 },
  { dir: [0.9, 0.35, -0.2], color: [0.9, 0.8, 1.0], size: 0.23 },
];

/**
 * Crisp white glints on the rim: short, hot streaks along the circumference (view space,
 * angle in degrees, 0 = right, 90 = top) that drift a little and pulse slowly. length = angular
 * half-width in degrees, gain = relative brightness, twinkle = rad/s, phase = rad.
 */
export const GLINTS: { angleDeg: number; length: number; gain: number; twinkle: number; phase: number }[] = [
  { angleDeg: 128, length: 16, gain: 1.0, twinkle: 0.9, phase: 0.0 },
  { angleDeg: 62, length: 12, gain: 0.8, twinkle: 1.3, phase: 2.1 },
  { angleDeg: 8, length: 18, gain: 0.9, twinkle: 0.7, phase: 4.0 },
  { angleDeg: -42, length: 12, gain: 0.7, twinkle: 1.1, phase: 1.2 },
  { angleDeg: 200, length: 16, gain: 0.6, twinkle: 0.8, phase: 5.1 },
];
