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
  tilesY: 5,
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
  distance: 17,
  elevationDeg: 38,
  azimuthDeg: -28,
  rollDeg: -12,
  vfovDeg: 34,
};

/** Depth of field (world units). */
export const DOF = { focusOffset: 0.0, focusRange: 4.2, bokehScale: 7.5 };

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
    accent: "#ffae3a",
    accentBright: "#ffd98a",
    text: "#6fb6dd",
    alert: "#e8603a",
  },
  v2: {
    background: "#0a0306",
    haze: "#0b0308",
    board: "#0a0307",
    grid: "#6e2a4a",
    gridDot: "#c0567f",
    panel: "#5a1838",
    primary: "#b83a6e",
    primaryBright: "#f07aa8",
    accent: "#3ff0c0",
    accentBright: "#b8fff0",
    text: "#e58fb5",
    alert: "#7af5ff",
  },
};

/** Look-dev moments (frames). */
export const LOOKDEV_FRAMES = [15, 300, 585];
