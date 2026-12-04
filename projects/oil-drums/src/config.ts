// Scene data: sizes, counts, timing and colours.  Change values here.
// Units are metres; the camera looks down -Z, Y is up.

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
/** Reference duration 17.000 s -> 510 frames at 30 fps. */
export const DURATION_FRAMES = 510;

export const BARREL = {
  radius: 0.29,
  height: 0.92,
  /** centre-to-centre spacing along a row */
  pitch: 0.59,
  radialSegments: 96,
  heightSegments: 184,
};

/** The camera trucks this many barrel pitches during one loop (seamless). */
export const LOOP_PITCHES = 5;

/**
 * Tiers of barrels. `z` is the axis plane, `y` the base height,
 * `xOffset` a horizontal phase (in pitches) and `yaw` the label angle of the
 * five barrels that repeat along the row (degrees, 0 = label faces camera,
 * positive = label turned to the right).
 */
export const TIERS = [
  { y: 0, z: 0, xOffset: 0.44, yaw: [52, 58, 0, 63, 72] },
  { y: 0.925, z: -0.38, xOffset: 0.2, yaw: [62, 74, -68, 55, 80] },
  // third row: stacked directly under the bottom row; only its upper bodies show at the bottom edge
  { y: -0.925, z: 0, xOffset: 0.44, yaw: [40, -60, 70, 10, 85] },
];

/** Label layout on the barrel side (v = 0 bottom, 1 top). */
export const LABEL = {
  text: "OIL",
  ovalV: 0.56,
  ovalWidth: 0.44, // metres of arc
  ovalHeight: 0.26,
  strokeFrac: 0.055, // stroke width as a fraction of oval height
  textHeight: 0.13,
  letterSpacing: 0.72, // centre-to-centre, as a fraction of text height
  diamondV: 0.25,
  diamondSize: 0.12, // corner-to-corner
};

export const COLORS = {
  background: "#000000",
  paint: "#15140e",
  label: "#e9e7e2",
  diamond: "#e06e1e",
  diamondEdge: "#b8500e",
  flame: "#0d0b0a",
  floor: "#020202",
};

export type Variant = "v1" | "v2";

/**
 * Camera per version. V2 changes only the camera ANGLE: yaw it to look
 * obliquely along the rows, slightly lower and tilted up.
 */
export const CAMERA: Record<
  Variant,
  { position: [number, number, number]; yawDeg: number; pitchDeg: number; hfovDeg: number; extent: [number, number] }
> = {
  v1: { position: [0, 0.69, 4.95], yawDeg: 0, pitchDeg: 0, hfovDeg: 36, extent: [-10, 16] },
  v2: { position: [0.6, 0.62, 3.1], yawDeg: 34, pitchDeg: 3, hfovDeg: 40, extent: [-60, 22] },
};

/** Look-dev moments (frames of the reference used to match the look). */
export const LOOKDEV_FRAMES = [15, 255, 495];
