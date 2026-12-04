/**
 * Seeded layout (module level, never Math.random) and the per-frame light positions.
 * All motion is periodic over the composition: lightsAt(0) === lightsAt(duration).
 */
import { BLOBS, FLUTES, HOTSPOTS } from "../config";
import { LOOK } from "../look";
import { mulberry32 } from "../random";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---------- flutes: edges in frame-width units, plus a random view offset and gain each ---------- */
export type FluteLayout = { edges: number[]; offset: number[]; gain: number[]; yOffset: number[] };

export const FLUTE_LAYOUT: FluteLayout = (() => {
  const rnd = mulberry32(FLUTES.seed);
  const edges: number[] = [];
  // start slightly left of the frame so the first seam is not at x = 0
  let x = -rnd() * FLUTES.period;
  edges.push(x);
  while (x < 1) {
    x += FLUTES.period * (1 + FLUTES.jitter * (rnd() * 2 - 1));
    edges.push(x);
    if (rnd() < FLUTES.sliverChance && x < 1) {
      x += FLUTES.period * lerp(FLUTES.sliverWidth[0], FLUTES.sliverWidth[1], rnd());
      edges.push(x);
    }
  }
  if (edges.length > FLUTES.maxCount) throw new Error("Too many flutes for the shader array");
  const n = edges.length - 1;
  const offset = Array.from({ length: n }, () => (rnd() * 2 - 1) * LOOK.glass.offsetJitter);
  // the left-most flute looks straight back, so the light at the frame's left edge shows in it
  offset[0] = 0;
  const gain = Array.from({ length: n }, () => 1 + (rnd() * 2 - 1) * LOOK.glass.gainJitter);
  const yOffset = Array.from({ length: n }, () => (rnd() * 2 - 1) * LOOK.glass.yJitter);
  return { edges, offset, gain, yOffset };
})();

/* ---------- light blobs ---------- */
type Blob = {
  x0: number;
  y0: number;
  sx: number;
  sy: number;
  i: number;
  laps: number;
  bob: number;
  bobTurns: number;
  bobPhase: number;
  pulse: number;
  pulseTurns: number;
  pulsePhase: number;
  angle: number;
};

const BLOB_DATA: Blob[] = (() => {
  const rnd = mulberry32(BLOBS.seed);
  return Array.from({ length: BLOBS.count }, () => ({
    x0: rnd(),
    y0: lerp(0.02, 0.98, rnd()),
    sx: lerp(BLOBS.sizeX[0], BLOBS.sizeX[1], rnd()),
    sy: lerp(BLOBS.sizeY[0], BLOBS.sizeY[1], rnd()),
    i: lerp(BLOBS.intensity[0], BLOBS.intensity[1], rnd()),
    laps: BLOBS.laps[Math.floor(rnd() * BLOBS.laps.length)],
    bob: lerp(BLOBS.bobY[0], BLOBS.bobY[1], rnd()),
    bobTurns: 1 + Math.floor(rnd() * 2),
    bobPhase: rnd() * Math.PI * 2,
    pulse: lerp(BLOBS.pulse[0], BLOBS.pulse[1], rnd()),
    pulseTurns: 1 + Math.floor(rnd() * 3),
    pulsePhase: rnd() * Math.PI * 2,
    angle: (rnd() * 2 - 1) * BLOBS.tilt,
  }));
})();

export const LIGHT_COUNT = BLOB_DATA.length + HOTSPOTS.length;

/** Periodic bump around `center` seconds (smooth across the loop point). */
const flare = (t: number, center: number, width: number, duration: number) => {
  const c = Math.cos((2 * Math.PI * (t - center)) / duration);
  const k = (duration / (2 * Math.PI * width)) ** 2; // ≈ gaussian of sigma `width` near the peak
  return Math.exp((c - 1) * k);
};

/** vec4 (x, y, sx, sy) and vec4 (power, cos, sin, 0) for every light at time t (seconds). */
export const lightsAt = (t: number, duration: number) => {
  const shape = new Float32Array(LIGHT_COUNT * 4);
  const extra = new Float32Array(LIGHT_COUNT * 4); // power, cos, sin, 0
  const ph = (2 * Math.PI * t) / duration;
  BLOB_DATA.forEach((b, k) => {
    const u = (((b.x0 + (b.laps * t) / duration) % 1) + 1) % 1;
    const x = BLOBS.wrapFrom + u * BLOBS.wrapSpan;
    const y = b.y0 + b.bob * Math.sin(ph * b.bobTurns + b.bobPhase);
    const breathe = 1 - b.pulse * (0.5 + 0.5 * Math.cos(ph * b.pulseTurns + b.pulsePhase));
    shape.set([x, y, b.sx, b.sy], k * 4);
    extra.set([b.i * breathe, Math.cos(b.angle), Math.sin(b.angle), 0], k * 4);
  });
  HOTSPOTS.forEach((h, j) => {
    const k = BLOB_DATA.length + j;
    const f = flare(t, h.time, h.width, duration);
    // slides through its position while it flares (sin of the same periodic phase → loops)
    const s = Math.sin((2 * Math.PI * (t - h.time)) / duration);
    shape.set([h.x + h.driftX * s * 3, h.y, h.sizeX, h.sizeY], k * 4);
    extra.set([h.intensity * f, 1, 0, 0], k * 4);
  });
  return { shape, extra };
};
