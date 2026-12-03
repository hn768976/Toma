// Seeded PRNG. Never use Math.random(): every value must be reproducible
// so a frame rendered on its own matches the same frame in a full render.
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

export type Rand = ReturnType<typeof mulberry32>;
export const range = (r: Rand, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: Rand, xs: readonly T[]) => xs[Math.floor(r() * xs.length) % xs.length];
