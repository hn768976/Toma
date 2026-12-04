import { noise4D } from "@remotion/noise";
import { COLS, DURATION_FRAMES, FIELD, GRID, LED_COUNT } from "./config";

export type FieldParams = typeof FIELD;

function remap(v: number, knots: [number, number][]): number {
  if (v <= 0) return 0;
  for (let i = 1; i < knots.length; i++) {
    const [x0, y0] = knots[i - 1];
    const [x1, y1] = knots[i];
    if (v <= x1) return y0 + ((v - x0) / (x1 - x0)) * (y1 - y0);
  }
  return knots[knots.length - 1][1];
}

/**
 * Per-LED level 0..1 for a frame. Pure function of the frame number:
 * seeded simplex noise, with time on a circle so the last frame flows into
 * frame 0 (frame DURATION_FRAMES is identical to frame 0).
 * Index = (row - rowMin) * COLS + (col - colMin).
 */
export function levelsAt(frame: number, p: FieldParams = FIELD): Float32Array {
  const a = (2 * Math.PI * frame) / DURATION_FRAMES;
  const z = Math.cos(a) * p.timeRadius;
  const w = Math.sin(a) * p.timeRadius;
  const ca = Math.cos((p.bandAngleDeg * Math.PI) / 180);
  const sa = Math.sin((p.bandAngleDeg * Math.PI) / 180);
  const out = new Float32Array(LED_COUNT);
  for (let r = GRID.rowMin; r <= GRID.rowMax; r++) {
    for (let c = GRID.colMin; c <= GRID.colMax; c++) {
      // Rotate the grid into the band direction and stretch: patches become
      // diagonal bands (long along bandAngle, narrow across it).
      const gx = c * p.spatialScaleX;
      const gy = r * p.spatialScaleY;
      const x = (gx * ca + gy * sa) / p.bandStretch;
      const y = (-gx * sa + gy * ca) * p.bandStretch;
      let n = noise4D(p.seed, x, y, z, w);
      n += p.octave2 * noise4D(p.seed + "-fine", 2 * x + 17.3, 2 * y - 9.1, 2 * z, 2 * w);
      n /= 1 + p.octave2;
      const v = Math.min(1, Math.max(0, (n - p.threshold) / p.range));
      out[(r - GRID.rowMin) * COLS + (c - GRID.colMin)] = remap(Math.pow(v, p.gamma), p.levelCurve);
    }
  }
  return out;
}
