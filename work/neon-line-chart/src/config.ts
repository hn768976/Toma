/**
 * neon-line-chart — content, timing and counts.
 * Everything a designer is likely to tweak lives here (colours of the look are in look.ts).
 *
 * World units: 1 unit = 1 step on the X axis; the Y axis value is multiplied by Y_SCALE
 * (so the value 60 sits at world y = 6). The chart lies in the plane z = 0.
 */
import linePaths from "./data/line-paths.json";

export const FPS = 30;
export const DURATION_FRAMES = 300; // 10.000 s — matches the reference exactly
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const Y_SCALE = 0.1;

export const CHART = {
  xMax: 20, // X axis 0..20
  yMax: 160, // grid continues past the top of frame (as in the reference)
  xCell: 0.5, // grid cell = half an X step …
  yCell: 5, // … by 5 value units (square cells in world space)
  border: 0.12, // light-grey frame thickness (world)
};

/** Axis labels and where they sit on the board (chart coordinates, measured from the reference). */
export const LABELS = {
  x: Array.from({ length: 21 }, (_, k) => ({
    text: String(k),
    x: k === 0 ? -0.38 : k + 0.18,
    y: k === 0 ? -5.35 : -5.15,
  })),
  y: [10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => ({
    text: String(v),
    x: -0.46,
    y: v * 1.035,
  })),
  xHeight: 0.23, // glyph cap height (world)
  yHeight: 0.28,
};

export type LineId = "red" | "green";

export type LineDef = {
  id: LineId;
  /** control points (world x, world y) traced from the reference; last one is the arrow tip */
  points: [number, number][];
  /** seconds: head starts / reaches the arrow; tail starts / reaches the arrow */
  drawStart: number;
  drawEnd: number;
  eraseStart: number;
  eraseEnd: number;
};

const pts = (id: LineId) =>
  [...linePaths[id].points, linePaths[id].tip] as [number, number][];

export const LINES: LineDef[] = [
  // Head/tail move at constant speed along the path (measured from the reference).
  { id: "red", points: pts("red"), drawStart: 0.69, drawEnd: 3.14, eraseStart: 7.05, eraseEnd: 9.5 },
  { id: "green", points: pts("green"), drawStart: 0.78, drawEnd: 3.09, eraseStart: 7.05, eraseEnd: 9.48 },
];

/** Neon lines float this far above the board (world). */
export const LINE_FLOAT = linePaths.floatHeight;

export const ARROW = {
  length: 0.8, // tip to wing (world)
  halfWidth: 0.42,
  notch: 0.14, // how far the back is cut in
};

export const DUST = {
  count: 28,
  seed: 7,
  // spread (world) around the chart, and height range above the board
  minX: 4,
  maxX: 24,
  minY: -1,
  maxY: 16,
  minZ: 0.4,
  maxZ: 3.5,
  drift: 0.05, // world units of looping drift
};
