/**
 * neon-arc: geometry, counts and timing. Edit freely.
 * Units: "H units" = fractions of the frame HEIGHT, origin top-left, y down
 * (the frame is 1.7778 H units wide).
 */
export const FPS = 30;
/**
 * Reference: 10.083 s (two 5.0 s cycles + 2 frames). 302 frames = 2 cycles of
 * 151 frames (10.067 s, -0.017 s vs the reference), so the video loops seamlessly.
 */
export const CYCLE_FRAMES = 151;
export const CYCLES = 2;
export const DURATION_IN_FRAMES = CYCLE_FRAMES * CYCLES;
export const WIDTH = 3840;
export const HEIGHT = 2160;

/** The ring: centre just below the frame. [cx, cy, radius] in H units. */
export const CIRCLE: [number, number, number] = [0.8458, 1.0931, 0.6403];

/**
 * The wave: y(x) sampled every WAVE_DX from x = WAVE_X0 (Catmull-Rom in the shader).
 * Between x ~ 0.53 and 1.22 it runs along the top of the ring.
 */
export const WAVE_X0 = -0.9;
export const WAVE_DX = 0.05;
export const WAVE_Y = [
  0.32, 0.3213, 0.3227, 0.3243, 0.3259, 0.3279, 0.3301, 0.3329, 0.3367, 0.3423, 0.3501, 0.3608,
  0.3744, 0.3897, 0.4052, 0.4198, 0.4358, 0.4621, 0.5069, 0.5591, 0.5949, 0.6116, 0.6184, 0.6161,
  0.6053, 0.5904, 0.572, 0.5511, 0.5354, 0.5221, 0.5035, 0.4846, 0.4707, 0.4611, 0.4555, 0.4538,
  0.4561, 0.4624, 0.4728, 0.4874, 0.5068, 0.5313, 0.558, 0.5826, 0.6067, 0.6327, 0.658, 0.6805,
  0.6995, 0.7111, 0.7103, 0.6979, 0.6798, 0.6603, 0.6435, 0.632, 0.6234, 0.6151, 0.6072, 0.6004,
  0.5951, 0.5911, 0.5884, 0.5865, 0.5851, 0.5839, 0.583, 0.5821, 0.5814, 0.5807, 0.58,
];

/**
 * Sweep timing within one cycle (u = 0..1). Angles are degrees around the ring
 * centre, 0 = right, 90 = top, 180 = left. Everything at an angle greater than
 * the "eraser" front is still visible; everything below the "re-draw" front is
 * visible again. Quadratics fitted to the reference (rms error ~2 deg):
 *   eraser(u)  = a*u^2 + b*u + c
 */
export const ERASER = { a: 130.43, b: 312.6, c: -3.47 };
export const REDRAW = { a: -185.4, b: 571.8, c: -161.42 };
/** Half-width of the soft taper at each front, degrees. */
export const FRONT_SOFTNESS = 20;

/** Look-dev moments (seconds): full shape, mid-erase, re-drawing. */
export const LOOKDEV_MOMENTS = [0.0, 1.5, 2.5];
