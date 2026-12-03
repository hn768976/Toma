// Keyframe tracks of colour masses (see scripts/track-reference.py).
// Each key: [mass, cx, cy, sxx, syy, sxy, r, g, b]  (sRGB 0..1 colour)

export type Key = number[];

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

/** Sample a track at a fractional key index (clamped), Catmull-Rom per field. */
export const sampleTrack = (keys: Key[], k: number): Key => {
  const n = keys.length;
  const kc = Math.min(Math.max(k, 0), n - 1);
  const i = Math.min(Math.floor(kc), n - 2);
  const t = kc - i;
  const g = (j: number) => keys[Math.min(Math.max(j, 0), n - 1)];
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return b.map((_, f) => catmull(a[f], b[f], c[f], d[f], t));
};

export type Ellipse = {
  mass: number;
  cx: number;
  cy: number;
  angle: number; // radians, major axis direction (image coords, y down)
  s1: number; // std-dev along major axis (frame-width units)
  s2: number; // std-dev along minor axis
  color: [number, number, number]; // sRGB 0..1
};

export const toEllipse = (k: Key): Ellipse => {
  const [mass, cx, cy, sxx, syy, sxy, r, g, b] = k;
  const a = Math.max(sxx, 1e-6);
  const c = Math.max(syy, 1e-6);
  const half = (a + c) / 2;
  const disc = Math.sqrt(((a - c) / 2) ** 2 + sxy * sxy);
  const l1 = half + disc;
  const l2 = Math.max(half - disc, 1e-6);
  const angle = 0.5 * Math.atan2(2 * sxy, a - c);
  const cl = (v: number) => Math.min(Math.max(v, 0), 1);
  return {
    mass: Math.max(mass, 0),
    cx,
    cy,
    angle,
    s1: Math.sqrt(l1),
    s2: Math.sqrt(l2),
    color: [cl(r), cl(g), cl(b)],
  };
};

export const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export type Component = {
  amp: number; // peak value
  cx: number;
  cy: number;
  // inverse covariance (after scaling by `sizeScale`)
  ia: number;
  ib: number;
  ic: number;
};

/** Mixture components of one family from a sampled track row (K x 6 values, then r,g,b). */
export const componentsFromRow = (row: number[], k: number, sizeScale: number): Component[] => {
  const out: Component[] = [];
  for (let j = 0; j < k; j++) {
    const [amp, cx, cy, sxx, syy, sxy] = row.slice(j * 6, j * 6 + 6);
    const s2 = sizeScale * sizeScale;
    const a = Math.max(sxx, 1e-5) * s2;
    const c = Math.max(syy, 1e-5) * s2;
    let b = sxy * s2;
    // keep the covariance positive-definite after interpolation
    const lim = Math.sqrt(a * c) * 0.98;
    b = Math.max(-lim, Math.min(lim, b));
    const det = a * c - b * b;
    out.push({ amp: Math.max(amp, 0), cx, cy, ia: c / det, ib: -b / det, ic: a / det });
  }
  return out;
};

export const rowColor = (row: number[]): [number, number, number] => {
  const n = row.length;
  const cl = (v: number) => Math.min(Math.max(v, 0), 1);
  return [cl(row[n - 3]), cl(row[n - 2]), cl(row[n - 1])];
};
