// ---------------------------------------------------------------------------
// hud-dashboard — layout, timing, colours and camera paths.
// Look settings (exposure, fog, bloom, DOF, grain) live in src/look.ts.
// ---------------------------------------------------------------------------

export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
// Reference: 20.000 s → 600 frames at 30 fps (exact).
export const DURATION_IN_FRAMES = 600;
export const SEED = 20251204;

// ---------------------------------------------------------------- the wall
// The dashboard is one seamlessly repeating tile of TILE × TILE world units.
export const TILE = 32;
// texture density (px per world unit) at --scale=1 (4K); halves at --scale=0.5
export const DENSITY_4K = 224;
// wall orientation: right side and top recede from the camera (degrees)
export const WALL_YAW = 30;
export const WALL_PITCH = -17;
export const WALL_ROLL = -3;

// ---------------------------------------------------------------- palette
export const COLORS = {
  background: "#09123D",
  panel: "#0F1C52",
  panelEdge: "#22347F",
  grid: "#1A2C7C",
  gridDot: "#3A58C0",
  cyan: "#5EC8F2",
  teal: "#3A8EDC",
  mint: "#56C2E6",
  blue: "#3E78E0",
  deepBlue: "#2B4BB4",
  violet: "#5B5FC8",
  orange: "#FF8A2A",
  white: "#CFE6FF",
  label: "#8FB4E8",
};

// fine dark screen-door mesh over the whole wall (world units)
export const MESH = {step: 0.1, line: 0.022, alpha: 0.2, color: "#020410"};

// weight of line strokes (rings, line charts, area edges, gauges) relative to
// the original design; < 1 = thinner, finer lines
export const STROKE = 0.65;

// share of widgets per type (relative weights)
export const WIDGET_MIX = {
  donut: 4.5,
  arcs: 3,
  bars: 3,
  mountains: 3,
  lines: 3,
  area: 2,
  hbars: 3,
  bell: 1.5,
  pie: 2.5,
  bubbles: 0.7,
  wave: 2,
  ticks: 1.5,
};

// widget life cycle (seconds): on for ONMIN..ONMAX, off for OFFMIN..OFFMAX
export const LIFE = {onMin: 2.5, onMax: 8.0, offMin: 0.2, offMax: 0.8, fadeIn: 0.35, fadeOut: 0.3};

// ---------------------------------------------------------------- cameras
// Positions are in WALL coordinates (u right, v up, w out of the wall),
// so the camera keeps its angle to the wall while it moves.
export type CameraKey = {
  /** point on the wall the camera looks at (u, v) */
  target: [number, number];
  /** camera offset from the target, in wall coordinates (u, v, w) */
  offset: [number, number, number];
  /** vertical field of view (degrees) */
  fov: number;
};

// V1 — matches the reference: a constant-speed truck along the wall
// (image content drifts right and slightly down), no rotation.
export const CAMERA_V1 = {
  start: {target: [6.0, -1.0], offset: [-10.6, -5.0, 16.5], fov: 38} as CameraKey,
  // wall units per second the target travels (−u = content moves right);
  // calibrated so the screen-centre drift matches the reference (≈30 px/s right, ≈7 px/s down at 898 px wide)
  velocity: [-1.076, 0.203] as [number, number],
};

// V2 — the one change: camera MOVEMENT. A slow orbiting push-in that arcs
// from a steep left-hand angle to a flatter right-hand one, so parallax,
// perspective and the focus band visibly change over the shot.
export const CAMERA_V2 = {
  from: {target: [8.0, -1.5], offset: [-15.5, -4.0, 13.5], fov: 38} as CameraKey,
  to: {target: [-6.0, 2.0], offset: [3.0, -8.0, 15.3], fov: 38} as CameraKey,
};
