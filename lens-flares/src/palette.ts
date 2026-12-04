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

/** HSV hue (degrees) of an RGB triple; 0 for greys. */
export const hueOf = (c: RGB): number => {
  const [r, g, b] = c;
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  if (d <= 1e-9) return 0;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

/**
 * Rotate every colour of a flare so its wash lands on hueDeg. Each component
 * keeps its hue offset from the wash (so e.g. a cyan streak on a violet wash
 * still contrasts), its saturation and its value. Shapes are untouched.
 */
export const recolour = (p: FlareParams, hueDeg: number): FlareParams => {
  const shift = hueDeg - hueOf(p.w);
  const rot = (c: RGB): RGB => setHue(c, hueOf(c) + shift);
  return { ...p, w: rot(p.w), g: rot(p.g), c: rot(p.c), d: rot(p.d), f: rot(p.f), s: rot(p.s) };
};
