// Ring calibration by construction: un-project the reference's bright arc pixels onto a plane
// parallel to the globe's tangent plane at the look-at point, lifted by `alt`; fit a circle per
// frame (Kasa least squares, trimmed for keyword outliers); then fit centre & radius linearly in time.
import * as THREE from "three";
import fs from "node:fs";
const DUR = 322;
const CAM = JSON.parse(fs.readFileSync(new URL("./camera-v1.json", import.meta.url)));
const c = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.004, 6);
c.position.set(0, 1 + CAM.height, 0); c.rotation.set(-CAM.pitch, CAM.yaw, CAM.roll, "YXZ");
c.updateProjectionMatrix(); c.updateMatrixWorld(true);
const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), c);
const look = rc.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
const N = look.clone().normalize();
const e1 = new THREE.Vector3(1, 0, 0).sub(N.clone().multiplyScalar(N.x)).normalize();
const e2 = N.clone().cross(e1);
const FIXR = Number(process.env.FIXR ?? 0);
const WHICH = process.env.WHICH ?? "tr";
const sel = WHICH === "tr" ? ([x, y]) => x > 0.45 && y < 0.5 : ([x, y]) => x < 0.45 && y > 0.3;
const obs = JSON.parse(fs.readFileSync(new URL("./ring-obs.json", import.meta.url)))
  .filter(([f]) => f >= (WHICH === "tr" ? 114 : 234)).map(([f, p]) => [f, p.filter(sel)]);
const fitCircle = (pts) => {
  // x^2+y^2 + D x + E y + F = 0
  let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (const [x, y] of pts) { const r = [x, y, 1], z = -(x * x + y * y); for (let i = 0; i < 3; i++) { b[i] += r[i] * z; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
  const m = new THREE.Matrix3().set(...A.flat()).invert();
  const v = new THREE.Vector3(...b).applyMatrix3(m);
  const cx = -v.x / 2, cy = -v.y / 2; return [cx, cy, Math.sqrt(Math.max(cx * cx + cy * cy - v.z, 0))];
};
const run = (alt) => {
  const P0 = N.clone().multiplyScalar(1 + alt);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(N, P0);
  const res = []; let totalErr = 0, cnt = 0;
  for (const [f, sp] of obs) {
    let pts = [];
    for (const [x, y] of sp) {
      rc.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c);
      const h = rc.ray.intersectPlane(plane, new THREE.Vector3()); if (!h) continue;
      const d = h.sub(P0); pts.push([d.dot(e1), d.dot(e2), x, y]);
    }
    if (pts.length < 8) continue;
    let circ = fitCircle(pts);
    for (let k = 0; k < 3; k++) { // trim outliers
      const r = pts.map(([u, v]) => Math.abs(Math.hypot(u - circ[0], v - circ[1]) - circ[2]));
      const med = [...r].sort((a, b) => a - b)[Math.floor(r.length / 2)];
      pts = pts.filter((_, i) => r[i] <= Math.max(3 * med, 1e-4)); circ = fitCircle(pts);
    }
    if (FIXR) { // fixed radius: geometric fit of the centre only, started on the Kasa side
      const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      // centre on the far side of the arc from the look-at point: the circle encloses a frame corner
      const dx = mx, dy = my, dl = Math.hypot(dx, dy) || 1;
      let cx = mx + dx / dl * FIXR, cy = my + dy / dl * FIXR;
      for (let it = 0; it < 200; it++) {
        let sx = 0, sy = 0;
        for (const [u, v] of pts) { const d = Math.hypot(u - cx, v - cy) || 1e-9; sx += u - FIXR * (u - cx) / d; sy += v - FIXR * (v - cy) / d; }
        cx = sx / pts.length; cy = sy / pts.length;
      }
      circ = [cx, cy, FIXR];
    }
    const r = pts.map(([u, v]) => Math.abs(Math.hypot(u - circ[0], v - circ[1]) - circ[2]));
    totalErr += r.reduce((a, b) => a + b, 0) / r.length; cnt++;
    res.push([f, ...circ]);
  }
  return { res, err: totalErr / cnt };
};
let best = null;
for (const alt of [Number(process.env.ALT ?? 0.006)]) {
  const r = run(alt); console.error(alt, r.err.toFixed(5), r.res.map((x) => x[3].toFixed(3)).join(" "));
  if (!best || r.err < best.err) best = { alt, ...r };
}
// linear fits in time for cx, cy, radius
if (process.env.DUMP) console.error(JSON.stringify(best.res.map(r => r.map(v => +v.toFixed(4)))));
best.res = best.res.filter((r) => r[3] < (FIXR ? FIXR + 0.01 : 0.05));
const T0 = WHICH === "tr" ? 0 : 0.7;
const lin = (k) => { const xs = best.res.map((r) => r[0] / DUR), ys = best.res.map((r) => r[k]); const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; }); const s = sxy / sxx; return [my + s * (T0 - mx), my + s * (1 - mx)]; };
const out = { alt: best.alt, look: look.toArray(), e1: e1.toArray(), e2: e2.toArray(), cx: lin(1), cy: lin(2), r: lin(3) };
console.log(JSON.stringify(out));
