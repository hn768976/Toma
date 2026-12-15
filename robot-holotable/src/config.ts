// Scene data for "robot-holotable": timing, placement, camera moves, palette.
// Look/lighting values (exposure, bloom, fog, grain) live in look.ts.

export const FPS = 30;
export const DURATION_FRAMES = 300; // reference: 10.000 s x 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const SEED = 4063081;

export type Vec3 = [number, number, number];

// Camera keys. V1 = reference move: fast ease-out pull-back (0-1.7 s), then a slow settle.
// V2 = the one change: an orbiting arc around the table instead of the straight pull-back.
export const CAMERA = {
  fov: 30,
  v1: {
    startPos: [0.02, 1.36, 3.95] as Vec3,
    startTarget: [0.03, 1.14, 0] as Vec3,
    startFov: 30,
    endPos: [0.0, 1.3, 5.75] as Vec3,
    endTarget: [0.0, 1.06, 0] as Vec3,
    pullSeconds: 1.75,
    settleDrift: [0, 0.1, -0.5] as Vec3, // extra drift over the rest of the shot
  },
  v2: {
    // orbit: azimuth (deg, 0 = front) and distance/height over the full shot
    azimuthFrom: 38,
    azimuthTo: -30,
    distanceFrom: 4.2,
    distanceTo: 6.0,
    heightFrom: 1.9,
    heightTo: 1.42,
    target: [0.0, 1.05, 0] as Vec3,
  },
};

export const TABLE = {
  topY: 0.92,
  topRadius: 0.92,
  pedestalRadius: 0.44,
  baseRadius: 0.6,
};

export const SCREEN = {
  center: [0.0, 1.47, -0.18] as Vec3,
  width: 1.32,
  height: 0.76,
  tiltDeg: -4,
};

// Four robots around the table. yaw: degrees (0 = facing +z / camera).
export type RobotSpec = {
  id: "frontLeft" | "backLeft" | "backRight" | "frontRight";
  pos: Vec3;
  yaw: number;
  scale: number;
};
export const ROBOTS: RobotSpec[] = [
  { id: "frontLeft", pos: [-1.2, 0, 0.92], yaw: 78, scale: 1 },
  { id: "backLeft", pos: [-0.72, 0, -1.05], yaw: 28, scale: 1 },
  { id: "backRight", pos: [0.98, 0, -0.32], yaw: -62, scale: 1 },
  { id: "frontRight", pos: [1.2, 0, 0.82], yaw: -122, scale: 1 },
];

// Floating icon tiles (glyph, position, size)
export type IconSpec = { glyph: "lock" | "pen" | "gears" | "chart"; pos: Vec3; size: number };
export const ICONS: IconSpec[] = [
  { glyph: "lock", pos: [-1.2, 2.06, 0.82], size: 0.28 },
  { glyph: "pen", pos: [-0.6, 1.82, -0.1], size: 0.2 },
  { glyph: "gears", pos: [0.95, 1.98, -0.25], size: 0.28 },
  { glyph: "chart", pos: [1.2, 2.1, 0.72], size: 0.3 },
];

// Gesture timings (seconds). Each robot animates only from these keys.
export const GESTURES = {
  frontLeft: { reachIn: [0.3, 1.6], reachOut: [3.2, 4.6], reachAgain: [7.4, 8.9] },
  backLeft: { tapIn: [1.2, 2.6], tapOut: [7.6, 9.2] },
  backRight: { raiseIn: [0.8, 2.6], swipe: [3.0, 9.6] },
  frontRight: { gestureIn: [5.4, 7.0], gestureOut: [11, 12] },
};

// Palette (sRGB hex). V1 and V2 share it (V2 changes only the camera move).
export const PALETTE = {
  bgDeep: "#05061a",
  bgNavy: "#0c0f30",
  backLight: "#2433b8",
  floor: "#3a4774",
  floorGrid: "#7b93d6",
  robotShell: "#c9d2e0",
  robotJoint: "#0c0f1a",
  visor: "#05070d",
  pedestal: "#a3b6dd",
  tableTop: "#0b1832",
  holo: "#38d6ff",
  holoDeep: "#1f7fe0",
  ring: "#2ed7f5",
  screenTint: "#2f8fd6",
  accentPink: "#f29cc6",
  accentYellow: "#f2d27a",
  accentCyan: "#58e0ff",
  keyLight: "#c0d6ff",
  frontLight: "#b9c9ff",
  rimLight: "#4f86ff",
  fillLight: "#6fb0ff",
};
