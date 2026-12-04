// Camera-to-globe distance at a few screen points for the V1 camera (to set depth of field).
import * as THREE from "three";
import fs from "node:fs";
const CAM = JSON.parse(fs.readFileSync(new URL("./camera-v1.json", import.meta.url)));
const c = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.004, 6);
c.position.set(0, 1 + CAM.height, 0); c.rotation.set(-CAM.pitch, CAM.yaw, CAM.roll, "YXZ");
c.updateProjectionMatrix(); c.updateMatrixWorld(true);
const rc = new THREE.Raycaster();
for (const [x, y] of [[0.5, 0.95], [0.5, 0.8], [0.5, 0.5], [0.3, 0.45], [0.8, 0.3], [0.5, 0.2], [0.1, 0.1], [0.9, 0.05]]) {
  rc.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), c);
  const h = rc.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
  console.log(x, y, h ? h.distanceTo(c.position).toFixed(4) : "sky");
}
