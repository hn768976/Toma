/**
 * code-hologram — every colour, count and timing in one place.
 * Colours are sRGB hex (sampled from the reference where noted).
 */

export const FPS = 30;
export const DURATION_IN_FRAMES = 240; // reference: 8.000 s @ 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const COLORS = {
  bgEdge: "#05141b", // corners
  bgCentre: "#0c2a36", // haze behind the cluster (sampled #0e2d3b at top centre)
  bgLow: "#07181f", // bottom (sampled #0a212b)
  frame: "#9fdcef", // panel borders (sampled #1d3a46 when blurred / dim)
  fill: "#3d8fb0", // faint glass fill
  text: "#8ed8ee", // code text (sampled #4d97ac)
  textBright: "#e8fbff", // bright lines
  grid: "#5aa8c8", // thin construction lines
  dashBlue: "#3d86c0", // distant dashes (sampled #4182af)
  dashViolet: "#5a62d8", // purple dashes
  dashDeep: "#2a6696", // sampled #2b6696
  ember: "#b0562c", // faint orange lines
};

export const COUNTS = {
  bigPanels: 2, // the two hero panels in focus
  panels: 46, // other panels in the volume
  floatingStrings: 70, // loose code lines without a frame
  gridLines: 150,
  dottedLines: 60,
  wireBoxes: 7,
  dashes: 2600, // distant blue / violet dashes
  emberLines: 8,
  dofSlices: 9,
};

export const TIMING = {
  scrollEvery: 0.45, // seconds between line scrolls in a panel (varies per panel)
  typeSpeed: 14, // characters per second for "typing" lines
};

/** Depth of field (thin-lens style, in view-depth units). */
export const DOF = {
  focusDepth: 12.0, // camera-space distance to the hero panels
  cocScale: 230, // blur radius in px at 1080p = cocScale * |1/focus - 1/depth|
  maxCoc: 22, // px at 1080p
};

export type Vec3 = [number, number, number];

export interface CameraPath {
  /** camera position at start/end */
  from: Vec3;
  to: Vec3;
  /** look-at target at start/end */
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  /** focus distance at start/end (depth of field follows the move) */
  focusFrom: number;
  focusTo: number;
  ease: "linear" | "inOut";
}

/**
 * V1: slow constant-speed truck right while rising slightly (measured from the
 * reference: content drifts left ~0.7 px/frame at 898 px wide, cluster sinks
 * ~10% of frame height over 8 s, perspective swings from 3/4 to frontal).
 */
export const CAMERA_V1: CameraPath = {
  from: [-2.6, -1.6, 12.2],
  to: [0.8, -0.2, 11.6],
  lookFrom: [0.9, 0.9, 0.0],
  lookTo: [1.5, 1.55, 0.0],
  fov: 34,
  focusFrom: 12.4,
  focusTo: 11.4,
  ease: "linear",
};

/**
 * V2 — the one change: camera movement. Instead of the lateral truck, the camera
 * pushes straight forward into the panel field (a dolly-in that passes between
 * the hero panels), with the focus pulled along so the hero panels stay sharp.
 */
export const CAMERA_V2: CameraPath = {
  from: [0.4, 0.5, 16.5],
  to: [0.9, 1.0, 5.2],
  lookFrom: [0.6, 0.9, 0.0],
  lookTo: [0.9, 1.1, -6.0],
  fov: 34,
  focusFrom: 16.5,
  focusTo: 5.6,
  ease: "inOut",
};
