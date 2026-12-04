export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** fade in over [a,b], hold, fade out over [c,d] */
export const window4 = (t: number, a: number, b: number, c: number, d: number) =>
  smoothstep(a, b, t) * (1 - smoothstep(c, d, t));
