import * as THREE from "three";

export type Polyline = {
  pts: THREE.Vector2[];
  len: number[]; // cumulative arc length per sample
  total: number;
};

/** Centripetal Catmull-Rom through the control points, densely resampled at equal arc length. */
export const buildPolyline = (ctrl: [number, number][], samples = 1400): Polyline => {
  const curve = new THREE.CatmullRomCurve3(
    ctrl.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  const spaced = curve.getSpacedPoints(samples - 1);
  const pts = spaced.map((p) => new THREE.Vector2(p.x, p.y));
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, len, total: len[len.length - 1] };
};

/** Point and unit tangent at arc length s (clamped). */
export const sampleAt = (pl: Polyline, s: number) => {
  const { pts, len, total } = pl;
  const c = Math.min(Math.max(s, 0), total);
  let lo = 0;
  let hi = len.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (len[mid] <= c) lo = mid;
    else hi = mid;
  }
  const segLen = Math.max(len[hi] - len[lo], 1e-9);
  const f = (c - len[lo]) / segLen;
  const p = pts[lo].clone().lerp(pts[hi], f);
  // tangent averaged over a short window for smooth arrow orientation
  const w = 0.12;
  const a = sampleRaw(pl, Math.max(c - w, 0));
  const b = sampleRaw(pl, Math.min(c + w * 0.25, total));
  const t = b.sub(a);
  if (t.lengthSq() < 1e-12) t.set(1, 0);
  return { p, t: t.normalize() };
};

const sampleRaw = (pl: Polyline, s: number) => {
  const { pts, len } = pl;
  let lo = 0;
  let hi = len.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (len[mid] <= s) lo = mid;
    else hi = mid;
  }
  const f = (s - len[lo]) / Math.max(len[hi] - len[lo], 1e-9);
  return pts[lo].clone().lerp(pts[hi], f);
};

/**
 * Flat ribbon in the plane z, half-width hw, with attributes
 *  aS    = arc length at the vertex
 *  aSide = signed distance across the ribbon (world)
 */
export const buildRibbon = (pl: Polyline, hw: number, z: number) => {
  const n = pl.pts.length;
  const pos = new Float32Array(n * 2 * 3);
  const aS = new Float32Array(n * 2);
  const aSide = new Float32Array(n * 2);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pl.pts[Math.max(i - 1, 0)];
    const next = pl.pts[Math.min(i + 1, n - 1)];
    const t = next.clone().sub(prev).normalize();
    const nrm = new THREE.Vector2(-t.y, t.x);
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const v = pl.pts[i].clone().addScaledVector(nrm, side * hw);
      const j = i * 2 + k;
      pos[j * 3] = v.x;
      pos[j * 3 + 1] = v.y;
      pos[j * 3 + 2] = z;
      aS[j] = pl.len[i];
      aSide[j] = side * hw;
    }
    if (i < n - 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aS", new THREE.BufferAttribute(aS, 1));
  g.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  g.setIndex(idx);
  return g;
};
