/**
 * Data globe — everything you are likely to want to change.
 * Look/finish settings (exposure, bloom, depth of field, haze, grain) live in ./look.ts.
 */

export const VIDEO = {
  width: 3840,
  height: 2160,
  fps: 30,
  /** Reference: 322 frames @ 30 fps = 10.7333 s (exact). */
  durationInFrames: 322,
} as const;

/** Colours (sRGB hex; converted to linear for rendering). Sampled from the reference. */
export const PALETTE = {
  background: "#030a33",
  glyph: "#2670f0",
  keyword: "#45dcc8",
  grid: "#2a50d0",
  surface: "#01021a",
  haze: "#1f6aff",
  ring: "#b8f0ff",
  ringHalo: "#3aa8ff",
} as const;

/** Glyph grid on the sphere (sphere radius = 1). Angles in radians. */
export const GRID = {
  /** Cell size along the text baseline (latitude direction). */
  cellW: 0.0019,
  /** Cell size between text rows (rotation direction). */
  cellH: 0.0044,
  /** Glyph box inside a cell (fraction of the cell). */
  glyphW: 0.48,
  glyphH: 0.6,
  /** Data texture size (cells). Outside it glyphs come from a hash; no keywords. */
  cols: 384,
  rows: 512,
  /** Fraction of empty cells. */
  blankRate: 0.16,
  /** Fraction of cells whose character keeps changing, and how often (changes per second). */
  flickerRate: 0.35,
  flickerSpeed: 1.6,
  /** Grid-line strength relative to glyphs. */
  gridLine: 0.15,
  seed: 1337,
} as const;

/**
 * Keywords: ">WORD<" placed so that, at the given frame, the word starts at the given
 * screen position (x, y as fractions of the frame, y down). Layout measured from the reference;
 * words are our own.
 */
export const KEYWORDS: { word: string; frame: number; x: number; y: number }[] = [
  { word: "Mobile", frame: 0, x: 0.15, y: 0.125 },
  { word: "Stream", frame: 0, x: 0.375, y: 0.07 },
  { word: "Digital Life", frame: 0, x: 0.01, y: 0.345 },
  { word: "Platforms", frame: 0, x: 0.36, y: 0.37 },
  { word: "Strategy", frame: 150, x: 0.258, y: 0.325 },
  { word: "Insights", frame: 150, x: 0.625, y: 0.425 },
  { word: "Wireless", frame: 150, x: 0.01, y: 0.48 },
  { word: "AI MODEL", frame: 150, x: 0.183, y: 0.615 },
  { word: "Firewall", frame: 150, x: 0.508, y: 0.855 },
  { word: "Automation", frame: 300, x: 0.1, y: 0.505 },
  { word: "Servers", frame: 300, x: 0.408, y: 0.72 },
  { word: "Blockchain", frame: 300, x: 0.075, y: 0.92 },
];

/** Camera (world units; sphere radius 1). V1 = the reference's close, oblique view. */
export type CameraRig = {
  /** Height of the camera above the surface. */
  height: number;
  /** Camera position: angle back from the top of the sphere (rad) and sideways offset. */
  back: number;
  side: number;
  /** Look direction: pitch down from the horizontal (rad), yaw (rad), roll (rad). */
  pitch: number;
  yaw: number;
  roll: number;
  /** Vertical field of view (deg). */
  fov: number;
};

export const CAMERA_V1: CameraRig = {
  // fitted to keyword tracks + perspective + row/column angles measured in the reference, with the
  // whole frame on the globe (scripts/calibrate-camera.mjs; result in scripts/camera-v1.json)
  height: 0.0652,
  back: 0.0,
  side: 0.0,
  pitch: 0.5992,
  yaw: 0.208,
  roll: -0.2598,
  fov: 19.2696,
};

/**
 * V2 — different camera angle: pulled up and back, looking across the globe so its curved
 * horizon and the dark space above it are in frame.
 */
export const CAMERA_V2: CameraRig = {
  // same position and lens as V1; only the angle changes: tilted up (pitch 0.60 -> 0.44 rad) and
  // levelled (roll -0.26 -> -0.12 rad) so the globe's curved horizon and dark space come into frame
  height: 0.0652,
  back: 0.0,
  side: 0.0,
  pitch: 0.44,
  yaw: 0.208,
  roll: -0.12,
  fov: 19.2696,
};

/** Motion. The globe turns at a constant rate; the surface flows away from the camera. */
export const MOTION = {
  /** Total globe rotation over the clip (rad). */
  rotation: 0.0615,
  /** Slow sideways drift of the text (rad of longitude-axis yaw over the clip). */
  drift: -0.0893,
} as const;

/**
 * Bright orbit lines. Each is a circle (radius r) in a plane just above the globe's tangent plane
 * at the V1 camera's look-at point; its centre (cx, cy in that plane, globe radius = 1) is keyframed.
 * Keyframes come from circle fits to the reference's arcs (scripts/fit-ring-plane.mjs). A line is
 * hidden before its first keyframe.
 */
export const RINGS = {
  /** Show the two orbit lines (white arcs). Off: removed from both versions on request. */
  enabled: false as boolean,
  altitude: 0.006,
  /** Tube radius (world units) and HDR brightness (bloom makes the glow). */
  thickness: 0.00008,
  intensity: 5.0,
  /** Soft halo tube: radius (times the line thickness) and brightness. */
  haloScale: 30,
  haloIntensity: 0.5,
  lines: [
    {
      radius: 0.08,
      frames: [96, 108, 114, 120, 138, 200, 260, 300, 321],
      cx: [0.126, 0.116, 0.1074, 0.0981, 0.0923, 0.1, 0.099, 0.099, 0.099],
      cy: [-0.019, 0.0006, 0.0121, 0.0368, 0.0488, 0.046, 0.064, 0.072, 0.076],
    },
    {
      radius: 0.25,
      frames: [222, 234, 260, 300, 321],
      cx: [-0.224, -0.1994, -0.226, -0.235, -0.24],
      cy: [-0.236, -0.2058, -0.166, -0.148, -0.139],
    },
  ],
} as const;
