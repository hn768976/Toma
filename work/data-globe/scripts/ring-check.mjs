// Project a plane-circle (cx, cy, r) for the V1 camera and print where it crosses the frame.
import * as THREE from "three";
import fs from "node:fs";
const CAM = JSON.parse(fs.readFileSync(new URL("./camera-v1.json", import.meta.url)));
const c = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.004, 6);
c.position.set(0, 1 + CAM.height, 0); c.rotation.set(-CAM.pitch, CAM.yaw, CAM.roll, "YXZ");
c.updateProjectionMatrix(); c.updateMatrixWorld(true);
const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), c);
const look = rc.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
const N = look.clone().normalize();
const e1 = new THREE.Vector3(1, 0, 0).sub(N.clone().multiplyScalar(N.x)).normalize();
const e2 = N.clone().cross(e1);
const [cx, cy, r, alt] = process.argv.slice(2).map(Number);
const O = N.clone().multiplyScalar(1 + alt);
const pts = [];
for (let i = 0; i < 360; i++) {
  const g = i / 360 * Math.PI * 2;
  const w = O.clone().addScaledVector(e1, cx + r * Math.cos(g)).addScaledVector(e2, cy + r * Math.sin(g));
  const cs = w.clone().applyMatrix4(c.matrixWorldInverse); if (cs.z > -0.004) continue;
  const s = w.project(c); const x = (s.x + 1) / 2, y = (1 - s.y) / 2;
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) pts.push([+x.toFixed(2), +y.toFixed(2)]);
}
console.log(pts.length, JSON.stringify(pts.filter((_, i) => i % 6 === 0)));
