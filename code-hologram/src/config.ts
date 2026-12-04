/**
 * code-hologram — every colour, count and timing in one place.
 * Colours are sRGB hex (sampled from the reference where noted).
 */

export const FPS = 30;
export const DURATION_IN_FRAMES = 240; // reference: 8.000 s @ 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const COLORS = {
  bgEdge: "#071a22", // corners
  bgCentre: "#0a2430", // haze behind the cluster (sampled #0e2d3b at top centre)
  bgLow: "#07181f", // bottom (sampled #0a212b)
  frame: "#c8eef8", // panel borders (sampled #1d3a46 when blurred / dim)
  fill: "#3d8fb0", // faint glass fill
  text: "#6ccbe8", // code text (sampled #4d97ac)
  textBright: "#c8f2ff", // bright lines
  grid: "#5aa8c8", // thin construction lines
  dashBlue: "#3d86c0", // distant dashes (sampled #4182af)
  dashViolet: "#6a80d0", // purple dashes
  dashDeep: "#2a6696", // sampled #2b6696
  ember: "#b0562c", // faint orange lines
};

export const COUNTS = {
  bigPanels: 2, // the two hero panels in focus
  panels: 46, // other panels in the volume
  floatingStrings: 170, // loose code lines without a frame
  gridLines: 150,
  dottedLines: 160,
  wireBoxes: 14,
  dashes: 3400, // distant blue / violet dashes
  emberLines: 10,
  dofSlices: 9,
};

export const TIMING = {
  scrollEvery: 0.45, // seconds between line scrolls in a panel (varies per panel)
  typeSpeed: 14, // characters per second for "typing" lines
};

/** Depth of field (thin-lens style, in view-depth units). */
export const DOF = {
  slices: COUNTS.dofSlices,
  nearDepth: 3.0, // nearest slice centre (view depth)
  farDepth: 48.0, // farthest slice centre
  cocScale: 155, // blur radius in px at 1080p = cocScale * |1/focus - 1/depth|
  maxCoc: 26, // px at 1080p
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
  lookTo: [2.9, 1.6, 0.0],
  fov: 34,
  focusFrom: 12.4,
  focusTo: 11.4,
  ease: "linear",
};

/**
 * V2 — the one change: camera movement. Instead of the lateral truck, the camera
 * starts from the same pose and pushes straight in towards the left hero panel
 * (eased dolly-in), with the focus pulled along so the hero panel stays sharp.
 */
export const CAMERA_V2: CameraPath = {
  from: [-2.6, -1.6, 12.2], // same start pose as V1
  to: [-1.11, -0.54, 7.01], // 5.5 units straight along the view axis
  lookFrom: [0.9, 0.9, 0.0],
  lookTo: [0.9, 0.9, 0.0], // no pan: a pure push-in
  fov: 34,
  focusFrom: 12.4,
  focusTo: 6.9, // focus pulled with the move so the hero panel stays sharp
  ease: "inOut",
};

/**
 * Where things sit. The two hero panels are placed by where the reference shows
 * them at frame 0 (normalised screen position, view depth) as seen from the V1
 * start camera, so V1 frames up like the reference.
 */
export const LAYOUT = {
  refCamera: { pos: [-2.6, -1.6, 12.2] as Vec3, look: [0.9, 0.9, 0.0] as Vec3, fov: 34 },
  heroes: [
    {
      ndc: [-0.092, 0.13] as [number, number],
      depth: 12.0,
      size: [3.3, 3.4] as [number, number],
      subs: [
        { off: [0.75, 1.15, -0.4] as Vec3, size: [1.8, 1.3] as [number, number] },
        { off: [-1.9, -0.8, -2.5] as Vec3, size: [2.7, 3.0] as [number, number] },
        { off: [-0.2, -1.6, 0.9] as Vec3, size: [1.2, 0.9] as [number, number] },
      ],
    },
    {
      ndc: [0.71, 0.3] as [number, number],
      depth: 11.6,
      size: [3.6, 4.1] as [number, number],
      subs: [
        { off: [0.8, 0.2, -1.0] as Vec3, size: [1.75, 3.8] as [number, number] },
        { off: [1.2, -0.8, -2.0] as Vec3, size: [1.5, 3.0] as [number, number] },
        { off: [0.9, 2.3, -1.4] as Vec3, size: [1.6, 1.2] as [number, number] },
      ],
    },
  ],
  nearPanels: [
    { pos: [-4.6, -3.4, 7.2] as Vec3, size: [3.0, 2.2] as [number, number] },
    { pos: [-6.5, -1.0, 6.0] as Vec3, size: [2.4, 3.0] as [number, number] },
  ],
};
