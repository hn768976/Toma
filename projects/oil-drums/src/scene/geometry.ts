import * as THREE from "three";
import { BARREL } from "../config";

const { radius: R, height: H } = BARREL;
/** rolling hoops (v = fraction of height), measured on the reference */
const HOOPS_V = [0.365, 0.735];

/** Radius offset along the height: chimes at the ends and two rolling hoops. */
const profile = (y: number) => {
  let d = 0;
  // rolling hoops at 1/3 and 2/3 (soft bulge with a crease either side)
  for (const c of HOOPS_V.map((v) => v * H)) {
    const x = (y - c) / 0.011;
    d += 0.0016 * Math.exp(-x * x) - 0.0006 * Math.exp(-((Math.abs(x) - 2.1) ** 2) * 1.5);
  }
  // chimes (rolled rims) at top and bottom
  const top = (y - (H - 0.012)) / 0.008;
  const bot = (y - 0.012) / 0.008;
  d += 0.009 * Math.exp(-top * top) + 0.009 * Math.exp(-bot * bot);
  return d;
};

/** Barrel side: an open cylinder whose UVs are exactly (angle, height). */
export const makeBarrelBody = (radialSegments = BARREL.radialSegments, heightSegments = BARREL.heightSegments) => {
  const cols = radialSegments + 1;
  const rows = heightSegments + 1;
  const pos = new Float32Array(cols * rows * 3);
  const nor = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const eps = 0.0005;
  for (let j = 0; j < rows; j++) {
    const v = j / heightSegments;
    const y = v * H;
    const r = R + profile(y);
    const dr = (profile(y + eps) - profile(y - eps)) / (2 * eps);
    for (let i = 0; i < cols; i++) {
      const u = i / radialSegments;
      const th = u * Math.PI * 2;
      const s = Math.sin(th);
      const c = Math.cos(th);
      const k = j * cols + i;
      pos[k * 3] = r * s;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = r * c;
      const n = new THREE.Vector3(s, -dr, c).normalize();
      nor[k * 3] = n.x;
      nor[k * 3 + 1] = n.y;
      nor[k * 3 + 2] = n.z;
      uv[k * 2] = u;
      uv[k * 2 + 1] = v;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < heightSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};

/** Top lid: rolled rim and a recessed lid face (a lathe). */
export const makeBarrelLid = () => {
  const pts = [
    [0, H - 0.014],
    [R - 0.03, H - 0.014],
    [R - 0.016, H - 0.008],
    [R - 0.006, H + 0.004],
    [R + 0.004, H + 0.006],
    [R + 0.01, H - 0.002],
    [R + 0.009, H - 0.016],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 96);
  g.computeVertexNormals();
  return g;
};
