/**
 * ticker-table - WHAT is on screen and WHEN (layout, data, timing, camera).
 * The look (light, grade, lens) lives in look.ts.
 */
import { mulberry32 } from "./lib/random";

export const FPS = 30;
/** Reference B is 10.00 s -> 300 frames. It loops: frame 300 == frame 0. */
export const DURATION_IN_FRAMES = 300;
export const WIDTH = 3840;
export const HEIGHT = 2160;

/** LookDev moments (seconds): start, the camera-drift extreme, a late beat. */
export const LOOKDEV_SECONDS = [0, 4.4, 7.6] as const;

// ---------------------------------------------------------------- table layout
/** table units: 1 = one row pitch */
export const ROWS = 34;
export const ROW_GAP = 0.05;
/** column widths (table units), left to right */
export const COLS = [3.95, 3.95, 3.95, 4.15, 4.15, 4.3, 3.85, 4.15, 4.15, 4.3] as const;
/**
 * the table starts left of x = 0 by this much: the camera fit counts columns from the
 * third one. The extra columns at both ends are only seen by the wider V2 camera.
 */
export const TABLE_X0 = -12.44;
export const COL_GAP = 0.07;
/** extra gap before the ticker column */
export const TICKER_GAP = 0.05;

export type CellKind = "id" | "price4" | "pct" | "price3" | "ticker";
export const COL_KINDS: CellKind[] = ["id", "id", "id", "price4", "pct", "price3", "ticker", "price4", "pct", "price3"];
/** the ticker column: its own values, with an up/down arrow against the price3 value left of it */
export const TICKER_COL = COL_KINDS.indexOf("ticker");

/** text size as a fraction of the row height, per column */
export const TEXT_SIZE = [0.34, 0.34, 0.34, 0.38, 0.38, 0.44, 0.42, 0.38, 0.38, 0.44] as const;

// ---------------------------------------------------------------- data timing
/** each data cell changes its value at random intervals in this range (frames) */
export const CHANGE_INTERVAL = [3, 18] as const;
export const DATA_SEED = 4242;

const pad = (n: number, w: number) => String(n).padStart(w, "0");

/** deterministic random value text for a cell kind */
export const formatValue = (kind: CellKind, r: () => number): string => {
  switch (kind) {
    case "id":
      return `${Math.floor(r() * 999)}.${pad(Math.floor(r() * 1000), 3)}`;
    case "price4":
      return `$  ${pad(Math.floor(r() * 10000), r() < 0.3 ? 4 : 1)}.${pad(Math.floor(r() * 10000), 4)}`;
    case "pct":
      return `${pad(Math.floor(r() * 100), 2)}.${Math.floor(r() * 10)}  %`;
    case "price3":
      return `${pad(Math.floor(r() * (r() < 0.5 ? 100 : 1000)), r() < 0.25 ? 3 : 2)}.${pad(Math.floor(r() * 1000), 3)}`;
    case "ticker":
      return `${pad(Math.floor(r() * (r() < 0.5 ? 100 : 1000)), r() < 0.25 ? 3 : 2)}.${pad(Math.floor(r() * 1000), 3)}`;
  }
};

type Schedule = { times: number[]; values: string[] };

/**
 * Every data cell gets an initial value at frame 0, then changes at random
 * intervals. The reference does not loop (its last frame shows different numbers
 * from its first), so the values do not wrap: the last frame shows new numbers too.
 */
const buildSchedules = (): Schedule[][] => {
  const rng = mulberry32(DATA_SEED);
  const out: Schedule[][] = [];
  for (let row = 0; row < ROWS; row++) {
    const rowS: Schedule[] = [];
    for (let c = 0; c < COL_KINDS.length; c++) {
      const times: number[] = [];
      const values: string[] = [];
      times.push(0);
      values.push(formatValue(COL_KINDS[c], rng));
      let t = 1 + Math.floor(rng() * CHANGE_INTERVAL[1]);
      while (t < DURATION_IN_FRAMES) {
        times.push(t);
        values.push(formatValue(COL_KINDS[c], rng));
        t += CHANGE_INTERVAL[0] + Math.floor(rng() * (CHANGE_INTERVAL[1] - CHANGE_INTERVAL[0]));
      }
      rowS.push({ times, values });
    }
    out.push(rowS);
  }
  return out;
};

const SCHEDULES = buildSchedules();

const valueAt = (s: Schedule, frame: number) => {
  const f = Math.max(0, frame);
  let idx = 0;
  for (let i = 0; i < s.times.length; i++) {
    if (s.times[i] <= f) idx = i;
    else break;
  }
  return s.values[idx];
};

export type CellState = { text: string; arrow: 0 | 1 | -1 };

/**
 * All cell texts for a frame. The ticker column has its own values; its up/down arrow
 * compares that value with this row's price3 value (the column left of it).
 */
export const tableStateAt = (frame: number): CellState[][] => {
  const rows: CellState[][] = [];
  for (let row = 0; row < ROWS; row++) {
    const cells: CellState[] = [];
    for (let c = 0; c < COL_KINDS.length; c++) cells.push({ text: valueAt(SCHEDULES[row][c], frame), arrow: 0 });
    const own = cells[TICKER_COL].text;
    const mine = cells[TICKER_COL - 1].text;
    cells[TICKER_COL] = { text: own, arrow: parseFloat(own) >= parseFloat(mine) ? 1 : -1 };
    rows.push(cells);
  }
  return rows;
};

/** a key that changes only when some cell changes (lets us skip texture redraws) */
export const stateKeyAt = (frame: number) => {
  const f = Math.max(0, frame);
  let key = 0;
  for (const rowS of SCHEDULES)
    for (const s of rowS) {
      let idx = 0;
      for (let i = 0; i < s.times.length; i++) {
        if (s.times[i] <= f) idx = i;
        else break;
      }
      key = (Math.imul(key, 31) + idx + 1) | 0;
    }
  return key;
};

// ---------------------------------------------------------------- camera
/**
 * Camera framing. The table lies in the XY plane (rows go +Y = away, columns +X).
 * `variant` v1 matches the reference; v2 is the alternative camera angle.
 */
export type CameraSetup = {
  fov: number;
  /** radial lens distortion of the output (k < 0 = barrel) */
  k: number;
  position: [number, number, number];
  target: [number, number, number];
  roll: number;
  /** distance (world units) the lens is focused at; the depth of field itself is in look.ts */
  focus: number;
  /** optional depth of field range for this camera (default LOOK.dof.focusRange) */
  range?: number;
};

export const CAMERAS: Record<"v1" | "v2", CameraSetup> = {
  // v1 is solved from the reference (scripts/fit-camera-B.py): 5 row edges detected
  // across the whole frame (rms 1.2 px) plus the price-column edge landmarks; the
  // column widths above were measured from the same fit. The reference rows are
  // straight, so there is no lens distortion.
  v1: { fov: 30.49, k: 0, position: [14.986, -1.373, 14.082], target: [8.135, 3.972, 0], roll: 14.3, focus: 16.8 },
  // v2: a narrower sharp band, so the near rows at the bottom right blur as the reference's do
  v2: { fov: 30, k: 0, position: [15.0, 1.0, 19.0], target: [10.5, 6.5, 0], roll: 24, focus: 20.5, range: 2.8 },
};

/**
 * Slow camera drift measured from the reference by phase correlation (image shift
 * in units of frame height, vertical and horizontal), each a 4-harmonic Fourier
 * series over the 10 s clip. Coefficients: a0, then (cos k, sin k) for k = 1..4.
 * The reference's drift returns to its start at the end of the clip, and so does this.
 */
export const DRIFT_FOURIER = [-0.01109, 0.01377, -0.0008, -0.00243, 6e-5, -0.00041, -0.00319, 0.00077, 0.00028];
export const DRIFT_X_FOURIER = [0.01416, -0.01071, -0.00089, -0.00318, 0.00016, 0.00034, -0.00183, -0.00076, 0.00089];

const fourierAt = (c: number[], frame: number) => {
  const t = frame / DURATION_IN_FRAMES;
  let v = c[0];
  for (let k = 1; k <= 4; k++) {
    v += c[2 * k - 1] * Math.cos(2 * Math.PI * k * t) + c[2 * k] * Math.sin(2 * Math.PI * k * t);
  }
  return v - (c[0] + c[1] + c[3] + c[5] + c[7]); // 0 at frame 0
};

/** vertical drift (frame heights) */
export const driftAt = (frame: number) => fourierAt(DRIFT_FOURIER, frame);
/** horizontal drift (frame heights) */
export const driftXAt = (frame: number) => fourierAt(DRIFT_X_FOURIER, frame);

/** floating dust (bokeh specks) */
/** dust motes; the first `blobs` of them float close to the lens, so they read as large, faint bokeh */
export const DUST = { count: 30, blobs: 2, seed: 99, drift: 0.25, size: [0.05, 0.12] as const };
