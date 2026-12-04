// Deterministic randomness. Never use Math.random() in this project.

/** mulberry32 PRNG: returns a generator of floats in [0, 1). */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Stateless hash of integers -> [0, 1). Pure function of its inputs. */
export const hash = (...n: number[]): number => {
  let h = 0x811c9dc5;
  for (const v of n) {
    h = Math.imul(h ^ (Math.floor(v) | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
};

/** Smooth 1D value noise from hash(), periodic if `period` is given. */
export const noise1 = (x: number, seed: number, period = 0): number => {
  const i = Math.floor(x);
  const f = x - i;
  const a = period ? ((i % period) + period) % period : i;
  const b = period ? (((i + 1) % period) + period) % period : i + 1;
  const u = f * f * (3 - 2 * f);
  return hash(a, seed) * (1 - u) + hash(b, seed) * u;
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
