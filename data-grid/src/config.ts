// Colours, counts and timings. V1 and V2 share everything except `cameras`.

export const FPS = 30;
/** Reference B has 390 frames (13.013 s @ 29.97); 390 frames @ 30 = 13.000 s, within one frame. */
export const DURATION_IN_FRAMES = 390;
export const WIDTH = 3840;
export const HEIGHT = 2160;

/** Display-space (sRGB) colours sampled from the reference. */
export const palette = {
  /** background at the centre of the soft glow */
  bgCenter: "#DEEBFC",
  /** background at the frame edges / corners */
  bgEdge: "#A6BBE0",
  /** colour of the light emitted by grid lines, dots and dust (linear multiplier) */
  line: "#DCE9FF",
  dot: "#EAF2FF",
  dust: "#E8F0FF",
};

export const grid = {
  /** world units per grid cell */
  cell: 1,
  /** rotation of the grid around the vertical axis, degrees (0 = lines run straight away from camera) */
  yawDeg: 45,
  /**
   * Whole cells the grid travels during the loop (u, v in grid axes).
   * Whole numbers make the last frame flow into the first.
   */
  loopCells: [0, 3] as [number, number],
};

export const dust = {
  /** fine specks lying on / just above the grid plane */
  fineCount: 9000,
  /** larger motes that become bokeh discs when out of focus */
  moteCount: 9000,
  /** square tile (in cells) the particles are spread over and wrapped in */
  tileCells: 28,
  seed: 7341,
};

export type CameraPreset = {
  /** camera height above the plane (cells) */
  height: number;
  /** downward tilt, degrees */
  pitchDeg: number;
  /** extra rotation of the view around the vertical axis, degrees */
  yawDeg: number;
  /** vertical field of view, degrees */
  fovDeg: number;
  /** distance (along the view axis) that is in sharp focus, cells */
  focusDistance: number;
};

export const cameras: Record<"v1" | "v2", CameraPreset> = {
  // Matches the reference: low grazing view, sharp band just below frame centre.
  v1: { height: 1.85, pitchDeg: 15.0, yawDeg: 0, fovDeg: 30, focusDistance: 6.3 },
  // Version 2: camera ANGLE only: high (6.2 cells), steep (42° down), turned 12°; focus on the
  // ground point at frame centre. Fog / near fade scale with the focus distance.
  v2: { height: 6.2, pitchDeg: 42, yawDeg: 12, fovDeg: 30, focusDistance: 9.2 },
};

/** LookDev moments (frames): start, middle, end. */
export const lookDevFrames = [0, 195, 387] as const;
