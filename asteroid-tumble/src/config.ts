// Everything you might want to tweak: timing, motion, shape, palettes.
// Light / atmosphere / post settings live in look.ts.

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
/** Reference B is 10.040 s (251 frames @25 fps) -> round(10.04 x 30) = 301 frames (10.033 s, 0.007 s short). */
export const DURATION_IN_FRAMES = 301;
export const LOOP_SECONDS = DURATION_IN_FRAMES / FPS;

/** Look-dev moments (seconds): start, peak lit area, middle. */
export const LOOKDEV_SECONDS = [0, 2.5, 5.0] as const;

// ---------------------------------------------------------------- motion
// The rock spins about one tilted axis. Spin rate measured from the reference with
// optical flow: ~11.5°/s about (-0.23, 0.88, 0.43) (x right, y up, z to camera).
// The rock is 3-fold symmetric about that axis, so a 120° turn per loop is seamless.
export const SPIN = {
  axis: [-0.23, 0.88, 0.43] as [number, number, number],
  degPerLoop: 120,
  phaseDeg: 18, // starting angle
};

export const CAMERA = {
  fovDeg: 24,
  distance: 6.6,
  /** where the rock's centre sits in frame (fraction of width / height) */
  centre: [0.48, 0.5] as [number, number],
};

// Version 2 changes only the camera movement: a slow loop-safe orbit and push-in.
export const CAMERA_MOVE_V2 = {
  orbitDeg: 45, // swing left/right around the rock (one cycle per loop)
  orbitBiasDeg: 28, // centre of the swing, turned towards the lit side so the rock never goes fully dark
  liftDeg: 12, // gentle rise and fall
  pushIn: 0.12, // distance change (fraction), twice per loop
};

// ---------------------------------------------------------------- shape
export const ROCK = {
  seed: 1977,
  segments: 720, // mesh resolution (longitude segments, rounded to a multiple of 3)
  scale: [1.15, 1.1, 1.15] as [number, number, number], // potato proportions
  lumps: 0.28, // large-scale shape noise
  bigCraters: 5, // per symmetric third
  midCraters: 40,
  smallCraters: 900,
  roughness: 0.034, // fine vertex noise
};

// ---------------------------------------------------------------- grade
// Both versions are greyscale like the reference (Version 2 changes the camera only).
export type Palette = {
  name: string;
  mapMix: number;
  shadow: [number, number, number];
  mid: [number, number, number];
  highlight: [number, number, number];
};
export const GREYSCALE: Palette = { name: "Greyscale", mapMix: 0, shadow: [0, 0, 0], mid: [0.5, 0.5, 0.5], highlight: [1, 1, 1] };
