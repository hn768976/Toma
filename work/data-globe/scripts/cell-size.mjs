// Cell size (rad) giving the reference's on-screen pitch at frame centre for the V1 camera.
import * as THREE from "three";
const [height, pitch, yaw, roll, fov] = process.argv.slice(2).map(Number);
const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.004, 6);
c.position.set(0, 1 + height, 0); c.rotation.set(-pitch, yaw, roll, "YXZ");
c.updateProjectionMatrix(); c.updateMatrixWorld(true);
const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, 0), c);
const h = ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
const a = h.clone().project(c);
const d = 0.001;
const rowB = h.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), d)).project(c);
const colB = h.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -d)).project(c);
const px = (p) => Math.hypot((p.x - a.x) * 16 / 9, p.y - a.y) / 2; // in frame heights
const rowPitch = 0.06, colPitch = 0.036; // measured in the reference (frame heights)
console.log({ cellH: (rowPitch / px(rowB)) * d, cellW: (colPitch / px(colB)) * d });
