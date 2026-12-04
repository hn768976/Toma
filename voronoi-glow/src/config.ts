/**
 * Easy-to-change settings: size, timing, palette and the Version 2 camera move.
 * Look settings (ridge, grain, warp...) live in look.ts.
 */
export const FPS = 30;
// Reference: 5.05 s at 60 fps -> round(5.05 * 30) = 152 frames (5.0667 s, +0.017 s)
export const DURATION_IN_FRAMES = 152;
export const WIDTH = 3840;
export const HEIGHT = 2160;

// luminance (0..255) -> colour, sampled from the reference (std within a bin ~3/255)
export const RAMP: [number, string][] = [
  [11, "#11093b"],
  [23, "#171345"],
  [35, "#1b2150"],
  [47, "#1d305b"],
  [59, "#1f3f65"],
  [71, "#214e70"],
  [83, "#215e79"],
  [95, "#206e80"],
  [107, "#217e89"],
  [119, "#228e92"],
  [131, "#239c99"],
  [143, "#26aca1"],
  [155, "#29baa8"],
  [167, "#2ec6ae"],
  [190, "#45dcc2"],
];

export type Camera = {
  /** zoom at the start and end (1 = reference framing) */
  zoom: [number, number];
  /** roll in degrees at the start and end */
  rollDeg: [number, number];
  /** look-at offset (frame-height units) at the start and end */
  centre: [[number, number], [number, number]];
};

// Version 1: locked-off camera, as in the reference.
export const CAMERA_STATIC: Camera = { zoom: [1, 1], rollDeg: [0, 0], centre: [[0, 0], [0, 0]] };

// Version 2: a slow push-in with a roll, drifting toward the upper right, eased.
export const CAMERA_PUSH_ROLL: Camera = {
  zoom: [1.12, 1.55],
  rollDeg: [-7, 11],
  centre: [[-0.05, 0.03], [0.26, -0.04]],
};

export const VARIANTS = {
  v1: { camera: CAMERA_STATIC },
  v2: { camera: CAMERA_PUSH_ROLL },
} as const;
