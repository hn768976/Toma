import data from "./data/blob-motion.json";
import { LOOP_FRAMES } from "./config";

// Soft elliptical light blobs whose position, size, angle and brightness
// follow periodic Fourier curves (fitted to the reference's motion by
// scripts/analysis/fit_global.py). Period = LOOP_FRAMES, so frame
// LOOP_FRAMES is identical to frame 0.

export const BLOB_COUNT = data.K;

export type Blob = { cx: number; cy: number; sx: number; sy: number; theta: number; amp: number };

const evalParam = (coefs: number[], drift: number, phase: number) => {
  let v = coefs[0];
  for (let h = 1; h <= data.harmonics; h++) {
    v += coefs[2 * h - 1] * Math.cos(2 * Math.PI * h * phase) + coefs[2 * h] * Math.sin(2 * Math.PI * h * phase);
  }
  return v + drift * phase;
};

export const fieldAt = (frame: number) => {
  // Wrap into [0, 1): whole-cycle motion only, so the loop is seamless.
  const phase = (((frame % LOOP_FRAMES) + LOOP_FRAMES) % LOOP_FRAMES) / LOOP_FRAMES;
  const p = data.coefs.map((c, i) => evalParam(c, data.drift[i], phase));
  const blobs: Blob[] = [];
  for (let k = 0; k < data.K; k++) {
    const o = 1 + 6 * k;
    blobs.push({
      cx: p[o],
      cy: p[o + 1],
      sx: Math.exp(p[o + 2]),
      sy: Math.exp(p[o + 3]),
      theta: p[o + 4],
      amp: Math.abs(p[o + 5]),
    });
  }
  return { base: p[0], blobs };
};
