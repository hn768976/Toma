/**
 * Light-pool model for the stage background.
 *
 * Each light pool is an anisotropic Gaussian in linear light: centre (cx, cy) in 0..1 frame
 * coordinates (y down), size (sx, sy) in frame-height units, rotation th, colour (r, g, b).
 * Keyframes are stored every `step` frames and interpolated with a *periodic* Catmull-Rom
 * spline, so frame `frames` equals frame 0 and the clip loops seamlessly.
 * Size/rotation are interpolated as a covariance matrix (no angle wrap-around problems).
 */
export type LightKey = readonly number[]; // [cx, cy, sx, sy, th, r, g, b] * K

export type LightData = {
  K: number;
  step: number;
  frames: number;
  global: readonly number[];
  keys: readonly LightKey[];
};

// one pool as fed to the shader: cx, cy, pa, pb, pc (precision matrix), r, g, b
export const POOL_STRIDE = 8;

function keyToCov(k: LightKey, i: number): number[] {
  const o = i * 8;
  const [cx, cy, sx, sy, th, r, g, b] = k.slice(o, o + 8);
  const c = Math.cos(th);
  const s = Math.sin(th);
  // covariance = R^T diag(sx^2, sy^2) R  for u = c dx + s dy, v = -s dx + c dy
  const sx2 = sx * sx;
  const sy2 = sy * sy;
  const xx = c * c * sx2 + s * s * sy2;
  const xy = c * s * (sx2 - sy2);
  const yy = s * s * sx2 + c * c * sy2;
  return [cx, cy, xx, xy, yy, r, g, b];
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Pools for a (possibly fractional) frame, as a flat Float array for the shader. */
export function poolsAt(data: LightData, frame: number): number[] {
  const n = data.keys.length;
  // keys are evenly spread over the loop of `data.frames` composition frames
  const pos = ((((frame * n) / data.frames) % n) + n) % n;
  const i1 = Math.floor(pos);
  const t = pos - i1;
  const idx = [i1 - 1, i1, i1 + 1, i1 + 2].map((i) => ((i % n) + n) % n);
  const out: number[] = [];
  for (let p = 0; p < data.K; p++) {
    const c = idx.map((i) => keyToCov(data.keys[i], p));
    const v = c[0].map((_, j) => catmull(c[0][j], c[1][j], c[2][j], c[3][j], t));
    let [cx, cy, xx, xy, yy, r, g, b] = v;
    xx = Math.max(xx, 1e-4);
    yy = Math.max(yy, 1e-4);
    let det = xx * yy - xy * xy;
    if (det < 1e-8) {
      // keep it positive definite if the spline overshoots
      xy = Math.sign(xy) * Math.sqrt(Math.max(xx * yy - 1e-8, 0));
      det = xx * yy - xy * xy;
    }
    // precision matrix = inverse covariance
    out.push(cx, cy, yy / det, -xy / det, xx / det, Math.max(r, 0), Math.max(g, 0), Math.max(b, 0));
  }
  return out;
}

// ---- colour helpers (sRGB <-> linear, 3x3 palette matrices)
export const hexToSrgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
};
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const hexToLinear = (hex: string) => hexToSrgb(hex).map(toLin) as [number, number, number];

type M3 = number[][];
const inv3 = (m: M3): M3 => {
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
};
const mul3 = (x: M3, y: M3): M3 => x.map((row) => [0, 1, 2].map((j) => row[0] * y[0][j] + row[1] * y[1][j] + row[2] * y[2][j]));

/**
 * Linear-light palette matrix that maps the three `from` key colours onto the three `to` key
 * colours (M = To * From^-1). Every light in the scene is a linear mix of those keys, so the
 * whole design is recoloured consistently. `scale` multiplies each `to` colour (linear), so the new
 * palette can be brightness-matched to the old one (see PALETTE_V2.keyScale in config.ts).
 * Returned column-major for GLSL mat3.
 */
export function paletteMatrix(from: readonly string[], to: readonly string[], scale: readonly number[] = [1, 1, 1]): number[] {
  const fromLin = from.map(hexToLinear);
  const toLin = to.map((hex, i) => {
    return hexToLinear(hex).map((v) => v * scale[i]);
  });
  const cols = (c: number[][]): M3 => [0, 1, 2].map((r) => [c[0][r], c[1][r], c[2][r]]);
  const m = mul3(cols(toLin), inv3(cols(fromLin)));
  return [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];
}

export const IDENTITY3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
