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
export const COLS = [2.2, 2.2, 2.2, 2.35, 2.9, 3.4, 3.0, 2.35, 2.9, 3.4] as const;
/**
 * the table starts left of x = 0 by this much: the camera fit counts columns from the
 * third one. The extra columns at both ends are only seen by the wider V2 camera.
 */
export const TABLE_X0 = -2 * (2.2 + 0.07);
export const COL_GAP = 0.07;
/** extra gap before the ticker column */
export const TICKER_GAP = 0.12;

export type CellKind = "id" | "price4" | "pct" | "price3" | "ticker";
export const COL_KINDS: CellKind[] = ["id", "id", "id", "price4", "pct", "price3", "ticker", "price4", "pct", "price3"];
/** the ticker column repeats the price3 value (the column left of it) of the row below */
export const TICKER_COL = COL_KINDS.indexOf("ticker");

/** text size as a fraction of the row height, per column */
export const TEXT_SIZE = [0.27, 0.27, 0.27, 0.32, 0.38, 0.44, 0.46, 0.32, 0.38, 0.44] as const;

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
      return "";
  }
};

type Schedule = { times: number[]; values: string[] };

/**
 * Every data cell gets a list of change times in [0, 300) and a value for each.
 * The value at frame f is the value of the last change at or before f; before
 * the first change the cell shows the value of its LAST change. So frame 300
 * (= frame 0 of the next loop) shows exactly what frame 0 shows: a seamless loop.
 */
const buildSchedules = (): Schedule[][] => {
  const rng = mulberry32(DATA_SEED);
  const out: Schedule[][] = [];
  for (let row = 0; row < ROWS; row++) {
    const rowS: Schedule[] = [];
    for (let c = 0; c < COL_KINDS.length; c++) {
      const times: number[] = [];
      const values: string[] = [];
      let t = Math.floor(rng() * CHANGE_INTERVAL[1]);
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
  const f = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  let idx = s.times.length - 1; // wrap: before the first change -> last value
  for (let i = 0; i < s.times.length; i++) {
    if (s.times[i] <= f) idx = i;
    else break;
  }
  return s.values[idx];
};

export type CellState = { text: string; arrow: 0 | 1 | -1 };

/**
 * All cell texts for a frame. The ticker column (4) repeats the price3 value of
 * the row below it, with an up/down arrow from comparing it to this row's price.
 */
export const tableStateAt = (frame: number): CellState[][] => {
  const rows: CellState[][] = [];
  for (let row = 0; row < ROWS; row++) {
    const cells: CellState[] = [];
    for (let c = 0; c < COL_KINDS.length; c++) cells.push({ text: valueAt(SCHEDULES[row][c], frame), arrow: 0 });
    const below = valueAt(SCHEDULES[(row + 1) % ROWS][TICKER_COL - 1], frame);
    const mine = cells[TICKER_COL - 1].text;
    cells[TICKER_COL] = { text: below, arrow: parseFloat(below) >= parseFloat(mine) ? 1 : -1 };
    rows.push(cells);
  }
  return rows;
};

/** a key that changes only when some cell changes (lets us skip texture redraws) */
export const stateKeyAt = (frame: number) => {
  const f = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  let key = 0;
  for (const rowS of SCHEDULES)
    for (const s of rowS) {
      let idx = s.times.length - 1;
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
};

export const CAMERAS: Record<"v1" | "v2", CameraSetup> = {
  // v1 was solved from grid landmarks of the reference (scripts/fit-camera-B.py,
  // pinhole fit rms 3.9 px); k adds the slight barrel bend of the reference rows
  v1: { fov: 11.86, k: -0.012, position: [15.45, -20.654, 23.192], target: [7.71, 1.969, 0], roll: 14.68, focus: 34.5 },
  v2: { fov: 24, k: -0.012, position: [-2.5, -7.0, 9.5], target: [4.2, 6.0, 0], roll: -18, focus: 16.5 },
};

/**
 * Slow vertical camera drift measured from the reference (image shift in units of
 * frame height), as a 4-harmonic Fourier series over the 10 s loop - so it loops.
 * Coefficients: a0, then (cos k, sin k) for k = 1..4.
 */
export const DRIFT_FOURIER = [-0.01109, 0.01377, -0.0008, -0.00243, 6e-5, -0.00041, -0.00319, 0.00077, 0.00028];

export const driftAt = (frame: number) => {
  const t = frame / DURATION_IN_FRAMES;
  let v = DRIFT_FOURIER[0];
  for (let k = 1; k <= 4; k++) {
    v += DRIFT_FOURIER[2 * k - 1] * Math.cos(2 * Math.PI * k * t) + DRIFT_FOURIER[2 * k] * Math.sin(2 * Math.PI * k * t);
  }
  return v - (DRIFT_FOURIER[0] + DRIFT_FOURIER[1] + DRIFT_FOURIER[3] + DRIFT_FOURIER[5] + DRIFT_FOURIER[7]); // 0 at frame 0
};

/** floating dust (bokeh specks) */
export const DUST = { count: 150, seed: 99, drift: 0.25, size: [0.014, 0.035] as const };
