import { BOIL, DURATION_IN_FRAMES, SEED } from './config';
import { mulberry32 } from './random';
import type { DrawingParams } from './gl/paper';

// Per-drawing sheet jitter, seeded once at module level.
const rand = mulberry32(SEED);
export const DRAWINGS: DrawingParams[] = Array.from({ length: BOIL.drawings }, (_, i) => ({
  index: i,
  offset: [(rand() * 2 - 1) * BOIL.jitterPx, (rand() * 2 - 1) * BOIL.jitterPx],
  rot: (((rand() * 2 - 1) * BOIL.rotateDeg) / 180) * Math.PI,
  expo: BOIL.exposure[i],
}));

// Hold boundaries at round(i * duration / holds): 5- and 6-frame holds, 60 per loop,
// so the frame after the last one starts drawing 0 again (seamless loop).
export const holdIndex = (frame: number) => {
  const f = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  let h = 0;
  while (h + 1 < BOIL.holds && Math.round(((h + 1) * DURATION_IN_FRAMES) / BOIL.holds) <= f) h++;
  return h;
};

export const drawingForFrame = (frame: number) => DRAWINGS[holdIndex(frame) % BOIL.drawings];

// First frame of a given hold (used by the LookDev stills)
export const frameOfHold = (h: number) => Math.round((h * DURATION_IN_FRAMES) / BOIL.holds);
