// Fit the V1 camera rig + globe rotation to keyword positions tracked in the reference.
// Each track: the same word seen at several frames (screen x, y as fractions, y down; word start).
// For a parameter set: ray-cast the first sighting to the globe, rotate it to the other frames,
// project, and sum squared screen errors. Simple seeded random-restart coordinate descent.
import * as THREE from "three";

const DUR = 322, ASPECT = 16 / 9, RATIO = 2.5;
// [x, y, column angle, row angle] (deg, y up)
const LATTICE = [[0.5, 0.5, 85, 2], [0.35, 0.35, 84, 7]];
const TRACKS = [
  [[0, 0.508, 0.95], [150, 0.625, 0.425], [300, 0.70, 0.142]],
  [[0, 0.108, 0.66], [150, 0.258, 0.325], [300, 0.375, 0.127]],
  [[0, 0.008, 0.348], [150, 0.15, 0.152]],
  [[0, 0.363, 0.373], [150, 0.475, 0.11]],
  [[150, 0.008, 0.48], [300, 0.15, 0.285]],
  [[150, 0.183, 0.617], [300, 0.308, 0.332]],
  [[150, 0.508, 0.854], [300, 0.608, 0.411]],
];

const quat = (f, p) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-p.rotation * f / DUR, p.drift * f / DUR, 0, "YXZ"));
const cam = (p) => {
  const c = new THREE.PerspectiveCamera(p.fov, ASPECT, 0.004, 6);
  const dir = new THREE.Vector3(0, 1, 0);
  c.position.copy(dir.multiplyScalar(1 + p.height));
  c.rotation.set(-p.pitch, p.yaw, p.roll, "YXZ");
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return c;
};
const sphere = new THREE.Sphere(new THREE.Vector3(), 1);
const cost = (p) => {
  const c = cam(p); const ray = new THREE.Raycaster(); let e = 0;
  for (const tr of TRACKS) {
    const [f0, x0, y0] = tr[0];
    ray.setFromCamera(new THREE.Vector2(x0 * 2 - 1, 1 - y0 * 2), c);
    const hit = ray.ray.intersectSphere(sphere, new THREE.Vector3());
    if (!hit) return 1e9;
    const obj = hit.applyQuaternion(quat(f0, p).invert());
    for (const [f, x, y] of tr.slice(1)) {
      const w = obj.clone().applyQuaternion(quat(f, p)).project(c);
      if (w.z > 1) return 1e9;
      const sx = (w.x + 1) / 2, sy = (1 - w.y) / 2;
      e += ((sx - x) * ASPECT) ** 2 + (sy - y) ** 2;
    }
  }
  // perspective: row pitch near the bottom vs near the top of frame (reference ~2.5x)
  const pitchAt = (x, y) => {
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c);
    const h = ray.ray.intersectSphere(sphere, new THREE.Vector3());
    if (!h) return null;
    const a = h.clone().project(c);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.004);
    const b = h.clone().applyQuaternion(q).project(c);
    return Math.hypot((a.x - b.x) * ASPECT, a.y - b.y);
  };
  // the reference has glyphs in every corner: every corner and edge midpoint should hit the globe
  for (const [x, y] of [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]]) {
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c);
    // soft penalty: how far the corner ray passes outside the globe (sky in frame)
    if (!ray.ray.intersectSphere(sphere, new THREE.Vector3())) e += 50 * (ray.ray.distanceToPoint(sphere.center) - 1);
  }
  const pb = pitchAt(0.5, 0.88), pt = pitchAt(0.5, 0.15);
  if (!pb || !pt) return 1e9;
  e += 0.02 * Math.log(pb / pt / RATIO) ** 2;
  // glyph lattice orientation measured in the reference (scripts/lattice.py): at these points the
  // row-stacking direction is near vertical and text baselines near horizontal
  for (const [x, y, colT, rowT] of LATTICE) {
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c);
    const h = ray.ray.intersectSphere(sphere, new THREE.Vector3());
    if (!h) return 1e9;
    const a0 = h.clone().project(c);
    const a1 = h.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.004)).project(c);
    const b1 = h.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.004)).project(c);
    const col = Math.atan2(a1.y - a0.y, (a1.x - a0.x) * ASPECT) * 180 / Math.PI;
    const row = Math.atan2(b1.y - a0.y, (b1.x - a0.x) * ASPECT) * 180 / Math.PI;
    e += 0.00003 * ((col - colT) ** 2 + (row - rowT) ** 2);
  }
  return e;
};
const keys = { height: [0.02, 0.5], pitch: [0.0, 1.5], yaw: [-0.8, 0.8], roll: [-0.8, 0.8], fov: [12, 50], rotation: [0.02, 1.5], drift: [-0.5, 0.5] };
let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
let best = null, bestE = Infinity;
for (let restart = 0; restart < 60; restart++) {
  let p = Object.fromEntries(Object.entries(keys).map(([k, [a, b]]) => [k, a + rnd() * (b - a)]));
  let e = cost(p), step = 0.25;
  while (step > 1e-4) {
    let improved = false;
    for (const k of Object.keys(keys)) {
      for (const sg of [1, -1]) {
        const q = { ...p, [k]: p[k] + sg * step * (keys[k][1] - keys[k][0]) };
        if (q[k] < keys[k][0] || q[k] > keys[k][1]) continue;
        const eq = cost(q);
        if (eq < e) { p = q; e = eq; improved = true; }
      }
    }
    if (!improved) step /= 2;
  }
  if (e < bestE) { bestE = e; best = p; }
}
console.log("rms error (frame heights):", Math.sqrt(bestE / 10).toFixed(4));
console.log(JSON.stringify(Object.fromEntries(Object.entries(best).map(([k, v]) => [k, +v.toFixed(4)]))));
// (result is kept in scripts/camera-v1.json and copied into src/config.ts CAMERA_V1 / MOTION.
// The shipped values came from an earlier run of this fit; this version converges to a nearby
// solution (height 0.082, pitch 0.626, fov 18.9) with the same error, 0.057 frame heights.)
