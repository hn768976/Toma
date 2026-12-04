// Deterministic light-show sequencer.  The whole brightness table is computed
// once at module load from the cue list (pure function of the frame number),
// so any frame rendered on its own is identical to the same frame in a full
// render.
import {noise3D} from "@remotion/noise";
import {
  ATTACK_FRAMES,
  COLS,
  CUES,
  CUE_LEAD,
  Cue,
  DRIVE,
  DECAY_FRAMES,
  DURATION_IN_FRAMES,
  FPS,
  GLINT_RATE,
  RESIDUAL,
  ROWS,
  SEED,
  SHIMMER,
} from "./config";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// integer hash → [0,1)
export function hash3(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + SEED * 97) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const N = COLS * ROWS;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// per-cue random tables (seeded once at module level)
const cueRand: Float32Array[] = CUES.map((_, i) => {
  const r = mulberry32(SEED + i * 1013);
  const arr = new Float32Array(N + ROWS);
  for (let k = 0; k < arr.length; k++) arr[k] = r();
  return arr;
});

function cueIndexAt(t: number): number {
  let idx = 0;
  for (let i = 0; i < CUES.length; i++) if (CUES[i].t - (i ? CUE_LEAD : 0) <= t + 1e-6) idx = i;
  return idx;
}

function quantile(values: Float32Array, q: number): number {
  const s = Float32Array.from(values).sort();
  const i = Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)));
  return s[i];
}

function rowLevel(cue: Extract<Cue, {kind: "rows"}>, ci: number, c: number, r: number) {
  const code = cue.rows[r];
  const rnd = cueRand[ci];
  const cell = rnd[r * COLS + c];
  const rowRnd = rnd[N + r];
  if (typeof code === "number") return code / 9;
  switch (code) {
    case "x":
      return cell < 0.45 ? 0.55 + 0.4 * cell : 0;
    case "h":
      return cell < 0.25 ? 0.12 : 0.95;
    case "g":
      return 0.05 + 0.9 * (c / (COLS - 1));
    case "G":
      return 0.95 - 0.9 * (c / (COLS - 1));
    case "L":
      return c < 6 + Math.floor(rowRnd * 10) ? 0.95 : 0.05;
    case "R":
      return c >= COLS - (6 + Math.floor(rowRnd * 10)) ? 0.95 : 0.05;
    case "c":
      return Math.abs(c - 11.5) < 3 + rowRnd * 3 ? 0.9 : 0.08;
    default:
      return 0;
  }
}

const field = new Float32Array(N);

/** target brightness of every bulb at time t (before smoothing) */
function targets(t: number, out: Float32Array) {
  const ci = cueIndexAt(t);
  const cue = CUES[ci];
  const tl = Math.max(0, t - (cue.t - (ci ? CUE_LEAD : 0))); // local time in the cue
  const flash = cue.flash ?? 1;
  if (cue.kind === "rows") {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) out[r * COLS + c] = rowLevel(cue, ci, c, r);
  } else if (cue.kind === "cols") {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) out[r * COLS + c] = cue.cols[c] / 9;
  } else if (cue.kind === "fill") {
    const rnd = cueRand[ci];
    for (let k = 0; k < N; k++) out[k] = rnd[k] < cue.mean ? 0.97 : 0.15;
  } else {
    // thresholded scalar fields
    let soft = 0.05;
    let th: number;
    if (cue.kind === "noise") {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          field[r * COLS + c] = noise3D(
            `led-${ci}`,
            c * cue.scale,
            r * cue.scale * 1.05,
            (cue.t + tl) * cue.speed,
          );
      th = quantile(field, 1 - cue.mean);
      soft = 0.06;
    } else {
      const a = (cue.angle * Math.PI) / 180;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const proj = (c: number, r: number) => (c - (COLS - 1) / 2) * dx + (r - (ROWS - 1) / 2) * dy;
      if (cue.kind === "stripes") {
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++) {
            const p = (proj(c, r) - cue.speed * tl) / cue.period;
            field[r * COLS + c] = p - Math.floor(p);
          }
        th = 1 - cue.mean;
        soft = 0.08;
      } else {
        // wipe: boundary placed so `mean` is lit at the cue start, then it travels
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++)
            field[r * COLS + c] = proj(c, r) + 0.9 * noise3D(`wipe-${ci}`, c * 0.3, r * 0.3, 0);
        th = quantile(field, 1 - cue.mean) + cue.speed * tl * 0.35;
        soft = 0.7;
      }
    }
    for (let k = 0; k < N; k++) out[k] = clamp01((field[k] - th) / (2 * soft) + 0.5) * 0.96;
  }
  for (let k = 0; k < N; k++) out[k] *= flash * DRIVE;
}

// ---------------------------------------------------------------- the table
export const CHANNELS = 4; // R brightness, G ambient (neighbour mean), B glint, A residual
export const TABLE = new Float32Array(DURATION_IN_FRAMES * N * CHANNELS);

(() => {
  const tgt = new Float32Array(N);
  const b = new Float32Array(N);
  const kA = 1 - Math.exp(-1 / ATTACK_FRAMES);
  const kD = 1 - Math.exp(-1 / DECAY_FRAMES);
  for (let f = 0; f < DURATION_IN_FRAMES; f++) {
    const t = f / FPS;
    targets(t, tgt);
    const shimmerStep = Math.floor(f / 2);
    for (let k = 0; k < N; k++) {
      const c = k % COLS;
      const r = Math.floor(k / COLS);
      let v = tgt[k] * (1 - SHIMMER * hash3(c, r, shimmerStep));
      const residual = RESIDUAL * (0.25 + 0.75 * hash3(c + 50, r + 50, Math.floor(f / 3)));
      v = Math.max(v, residual);
      if (f === 0) b[k] = v;
      else b[k] += (v - b[k]) * (v > b[k] ? kA : kD);
    }
    for (let k = 0; k < N; k++) {
      const c = k % COLS;
      const r = Math.floor(k / COLS);
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const cc = c + dx;
          const rr = r + dy;
          if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue;
          sum += Math.min(1, b[rr * COLS + cc]);
          n++;
        }
      // glints: short-lived star flares on bright bulbs
      const win = Math.floor(f / 6);
      const ph = (f % 6) / 6;
      const g =
        b[k] > 0.75 && hash3(c + 101, r + 7, win) < GLINT_RATE ? Math.sin(Math.PI * ph) * b[k] : 0;
      const o = (f * N + k) * CHANNELS;
      TABLE[o] = b[k];
      TABLE[o + 1] = sum / n;
      TABLE[o + 2] = g;
      TABLE[o + 3] = hash3(c + 300, r + 300, 0);
    }
  }
})();

export function frameSlice(frame: number): Float32Array {
  const f = Math.min(DURATION_IN_FRAMES - 1, Math.max(0, Math.round(frame)));
  return TABLE.subarray(f * N * CHANNELS, (f + 1) * N * CHANNELS);
}

/** static per-bulb parameters: streak angle, line count, phase, gain */
export const BULB_PARAMS = (() => {
  const rnd = mulberry32(SEED * 3 + 17);
  const arr = new Float32Array(N * 4);
  for (let k = 0; k < N; k++) {
    const u = rnd();
    // mostly shallow diagonals (15–40° from horizontal), some tilted the other way
    const angle = u < 0.8 ? 15 + rnd() * 25 : -(10 + rnd() * 30);
    arr[k * 4] = (angle * Math.PI) / 180;
    arr[k * 4 + 1] = 6.5 + rnd() * 2.5; // streak lines across the disc
    arr[k * 4 + 2] = rnd(); // phase
    arr[k * 4 + 3] = 0.7 + rnd() * 0.6; // gain
  }
  return arr;
})();

/** build a data slice from an explicit brightness grid (used by LookDev) */
export function sliceFromBrightness(bv: number[]): Float32Array {
  const out = new Float32Array(N * CHANNELS);
  for (let k = 0; k < N; k++) {
    const c = k % COLS;
    const r = Math.floor(k / COLS);
    let sum = 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const cc = c + dx;
        const rr = r + dy;
        if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue;
        sum += Math.min(1, bv[rr * COLS + cc]);
        n++;
      }
    out[k * CHANNELS] = bv[k];
    out[k * CHANNELS + 1] = sum / n;
    out[k * CHANNELS + 2] = 0;
    out[k * CHANNELS + 3] = hash3(c + 300, r + 300, 0);
  }
  return out;
}
