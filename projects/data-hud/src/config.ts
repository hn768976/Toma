// Scene data: sizes, counts, timing and colours.  Change values here.

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
/** Reference duration 20.000 s -> 600 frames at 30 fps (not a loop). */
export const DURATION_FRAMES = 600;

/** The HUD board: a plane in world XY, built from square tiles of grid cells. */
export const BOARD = {
  cell: 1, // world units per grid cell
  cellsPerTile: 8,
  pxPerCell: 192, // canvas resolution (192 px per cell is crisp at 4K)
  tilesX: 6,
  tilesY: 4,
  origin: [-16, -20] as [number, number], // world position of the board's lower-left corner
  seed: 20261204,
};

/**
 * Camera: looks at a target point on the board.  `elevation` is the angle
 * between the view direction and the board, `azimuth` the heading around the
 * board normal, `roll` the screen tilt.  The target trucks at a constant
 * velocity (board units / second), as in the reference.
 */
export const CAMERA = {
  target: [0.6, -2.2] as [number, number],
  velocity: [0.807, -0.2] as [number, number],
  distance: 24, // long lens (20° vfov): flatter perspective than a wide lens
  elevationDeg: 38,
  azimuthDeg: -28,
  rollDeg: -12,
  vfovDeg: 20,
};

/** Depth of field (world units). */
/**
 * Far edge of the board: a line parallel to the camera's travel, so the empty dark
 * wedge in the top-left keeps its size for the whole shot (as in the reference).
 * Points with y > farEdge.y0 + slope * (x - target.x) are covered by background.
 */
export const FAR_EDGE = { y0: 2.4, slope: -0.2 / 0.807 };

export const DOF = { focusOffset: 0.0, focusRange: 3.6, bokehScale: 7.5 };

export type Variant = "v1" | "v2";

export type Palette = {
  background: string; // void beyond the board
  haze: string; // depth haze colour
  board: string; // board base colour
  grid: string;
  gridDot: string;
  panel: string; // translucent panel fill
  primary: string; // main chart colour
  primaryBright: string;
  accent: string; // marker colour
  accentBright: string;
  text: string;
  alert: string; // small warm dots
};

/** V1 matches the reference (navy / cyan-blue / amber).  V2 changes ONLY the palette. */
export const PALETTES: Record<Variant, Palette> = {
  v1: {
    background: "#04020a",
    haze: "#05060f",
    board: "#03040e",
    grid: "#2a86c0",
    gridDot: "#3aa7b4",
    panel: "#123f86",
    primary: "#1572c8",
    primaryBright: "#4cc2ff",
    accent: "#ff9630",
    accentBright: "#ffc070",
    text: "#6fb6dd",
    alert: "#e8603a",
  },
  v2: {
    background: "#0a0306",
    haze: "#0b0308",
    board: "#0a0307",
    grid: "#93406a",
    gridDot: "#e06a98",
    panel: "#5e1c40",
    primary: "#c8407a",
    primaryBright: "#ff8ebd",
    accent: "#3ff0c0",
    accentBright: "#b8fff0",
    text: "#f6a6c9",
    alert: "#7af5ff",
  },
};

/** Look-dev moments (frames). */
export const LOOKDEV_FRAMES = [15, 300, 585];
