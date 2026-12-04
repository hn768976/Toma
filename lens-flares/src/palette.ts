import { FlareParams } from "./flareModel";

type RGB = [number, number, number];

/** Re-hue an (unbounded, ≥0) RGB triple, keeping HSV saturation and value. */
export const setHue = (c: RGB, hueDeg: number): RGB => {
  const [r, g, b] = c;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  if (mx <= 0) return [0, 0, 0];
  const s = (mx - mn) / mx;
  const v = mx;
  const h = (((hueDeg % 360) + 360) % 360) / 60;
  const i = Math.floor(h);
  const f = h - i;
  const p = v * (1 - s);
  const q = v * (1 - s * f);
  const t = v * (1 - s * (1 - f));
  switch (i) {
    case 0: return [v, t, p];
    case 1: return [q, v, p];
    case 2: return [p, v, t];
    case 3: return [p, q, v];
    case 4: return [t, p, v];
    default: return [v, p, q];
  }
};

/** Apply a new hue to every colour of a flare (shapes untouched). */
export const recolour = (p: FlareParams, hueDeg: number): FlareParams => ({
  ...p,
  w: setHue(p.w, hueDeg),
  g: setHue(p.g, hueDeg),
  c: setHue(p.c, hueDeg),
  d: setHue(p.d, hueDeg),
  f: setHue(p.f, hueDeg),
  s: setHue(p.s, hueDeg),
});
