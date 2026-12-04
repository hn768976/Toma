/** Seeded PRNG (mulberry32). Never use Math.random() in this project. */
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

/** Module-level seeded stream (seeded once, deterministic). */
export const rng = mulberry32(0x5eed1234);
/** Static per-run seed for shader hashes, drawn once from the seeded stream. */
export const SHADER_SEED = Math.floor(rng() * 1000) / 10;
