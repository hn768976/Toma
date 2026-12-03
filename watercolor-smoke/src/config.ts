// What is on screen and when: timing, noise structure and motion. The look lives in ./look.ts.

export const FPS = 30;
// Reference: 15.000 s at 30 fps = 450 frames exactly.
export const DURATION_IN_FRAMES = 450;
export const WIDTH = 3840;
export const HEIGHT = 2160;

// Pigment field: fractal noise, domain-warped twice, sampled on a time circle so it loops.
export const FIELD = {
  // size of the largest cloud masses, in screen heights (smaller = bigger clouds)
  scale: 1.05,
  octaves: 5,
  lacunarity: 2.03,
  gain: 0.48,
  warp1: 0.55, // first domain-warp strength
  warp2: 0.3, // second domain-warp strength
  // radius of the time circle in noise units: larger = faster morphing (one full lap per loop)
  timeRadius: 0.45,
  // the pigment field is evaluated at this fraction of the output resolution (it is smooth)
  fieldResolution: 0.5,
};

// LookDev: key moments (reference frame index, 0-based): start, middle, peak (darkest pigment).
export const LOOKDEV_MOMENTS = [0, 225, 342];
