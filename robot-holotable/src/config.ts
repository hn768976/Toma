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
    startPos: [0.08, 1.16, 3.05] as Vec3,
    startTarget: [0.04, 1.1, 0] as Vec3,
    startFov: 30,
    endPos: [0.06, 1.18, 5.25] as Vec3,
    endTarget: [0.06, 1.08, 0] as Vec3,
    pullSeconds: 1.75,
    settleDrift: [0, -0.04, -0.25] as Vec3, // extra drift over the rest of the shot
  },
  v2: {
    // orbit: azimuth (deg, 0 = front) and distance/height over the full shot
    azimuthFrom: 38,
    azimuthTo: -30,
    distanceFrom: 3.6,
    distanceTo: 4.9,
    heightFrom: 1.7,
    heightTo: 1.15,
    target: [0.0, 1.05, 0] as Vec3,
  },
};

export const TABLE = {
  topY: 0.92,
  topRadius: 0.92,
  pedestalRadius: 0.5,
  baseRadius: 0.6,
};

export const SCREEN = {
  center: [0.0, 1.6, -0.18] as Vec3,
  width: 1.38,
  height: 0.8,
  tiltDeg: -4,
  yawDeg: 7, // slight turn so the glass reads in perspective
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
  { id: "frontRight", pos: [1.02, 0, 1.5], yaw: -148, scale: 1 },
];

// Floating icon tiles (glyph, position, size)
export type IconSpec = { glyph: "lock" | "pen" | "gears" | "chart"; pos: Vec3; size: number };
export const ICONS: IconSpec[] = [
  { glyph: "lock", pos: [-1.2, 1.9, 0.92], size: 0.25 },
  { glyph: "pen", pos: [-0.72, 1.98, -1.0], size: 0.22 },
  { glyph: "gears", pos: [1.0, 2.0, -0.32], size: 0.27 },
  { glyph: "chart", pos: [1.02, 1.82, 1.5], size: 0.26 },
];

// Gesture timings (seconds). Each robot animates only from these keys.
export const GESTURES = {
  frontLeft: { reachIn: [0.3, 1.6], reachOut: [3.2, 4.6], reachAgain: [7.4, 8.9] },
  backLeft: { tapIn: [1.2, 2.6], tapOut: [7.6, 9.2] },
  backRight: { raiseIn: [0.5, 2.0], swipe: [2.4, 9.6] },
  frontRight: { gestureIn: [5.4, 7.0], gestureOut: [11, 12] },
};

// Palette (sRGB hex). V1 and V2 share it (V2 changes only the camera move).
export const PALETTE = {
  bgDeep: "#0b0e2b",
  bgNavy: "#070c28",
  backLight: "#2433b8",
  floor: "#34497c",
  floorGrid: "#7b93d6",
  robotShell: "#aebfdc",
  robotJoint: "#1a2236",
  visor: "#060a14",
  pedestal: "#8ea4cf",
  tableTop: "#0b1832",
  holo: "#00c6ff",
  iconCore: "#8cc6ff", // icon outline/symbol tint (white-blue core under bloom)
  iconHalo: "#1f6bff", // colour of the circular radial halo sprite
  hazeLight: "#2a4fd0",
  holoDeep: "#1f7fe0",
  ring: "#00b2ff",
  screenTint: "#2f8fd6",
  accentPink: "#f29cc6",
  accentYellow: "#f2d27a",
  accentCyan: "#58e0ff",
  keyLight: "#c0d6ff",
  frontLight: "#b9c9ff",
  rimLight: "#3f9aff",
  fillLight: "#6fb0ff",
};
