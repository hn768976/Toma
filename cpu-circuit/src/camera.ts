import { CamKey } from "./config";

// Monotone cubic (Fritsch–Carlson) interpolation through keyframes, so the
// camera path is smooth but never overshoots between keys.
const monotone = (xs: number[], ys: number[], x: number): number => {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[i] = tau * a * d[i];
      m[i + 1] = tau * b * d[i];
    }
  }
  let i = 0;
  while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const t = (x - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] +
    (t3 - 2 * t2 + t) * h * m[i] +
    (-2 * t3 + 3 * t2) * ys[i + 1] +
    (t3 - t2) * h * m[i + 1]
  );
};

export const interp = (keys: [number, number][], x: number) =>
  monotone(
    keys.map((k) => k[0]),
    keys.map((k) => k[1]),
    x,
  );

export type CamState = {
  pos: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  fov: number;
};

export const cameraAt = (keys: CamKey[], t: number): CamState => {
  const xs = keys.map((k) => k.t);
  const get = (f: (k: CamKey) => number) => monotone(xs, keys.map(f), t);
  const az = (get((k) => k.az) * Math.PI) / 180;
  const el = (get((k) => k.el) * Math.PI) / 180;
  const dist = get((k) => k.dist);
  const tx = get((k) => k.tx);
  const tz = get((k) => k.tz);
  const fov = get((k) => k.fov);
  const off = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  // "up" blends from the horizontal away-direction (stable when top-down) to world up
  const up: [number, number, number] = [
    -Math.sin(az) * Math.sin(el),
    Math.cos(el),
    -Math.cos(az) * Math.sin(el),
  ];
  return {
    pos: [tx + dist * off[0], dist * off[1], tz + dist * off[2]],
    target: [tx, 0, tz],
    up,
    fov,
  };
};
