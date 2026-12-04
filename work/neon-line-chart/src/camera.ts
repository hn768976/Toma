/**
 * Camera poses. The base pose was solved from the reference grid (analysis/fit_camera.py);
 * the V1 move from tracked label patches (analysis/fit_move.py).
 * V1 and V2 differ ONLY in the camera movement.
 */
import * as THREE from "three";

export const BASE = {
  pos: new THREE.Vector3(-1.9112, -0.8593, 13.5565),
  yaw: -0.55409,
  pitch: 0.29424,
  roll: -0.00938,
  vfov: 35.329, // degrees
};

/** V1: small dolly that eases out, holds, and eases back (loop-safe). */
const V1_DELTA = { pos: new THREE.Vector3(0.8408, -0.3226, 0.5993), yaw: 0.02627, pitch: 0.01593, roll: -0.00600 };

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * c * (c * (c * 6 - 15) + 10); // smootherstep: zero velocity at both ends
};

/** Slow creep so the camera never fully stops during the hold (as in the reference). Zero at both ends. */
const V1_CREEP = 0.12;

export const v1Weight = (t: number) => {
  const x = Math.min(Math.max((t - 0.6) / 9.0, 0), 1);
  // keeps moving through the hold (fastest at mid-loop), zero velocity at both ends
  const creep = V1_CREEP * Math.sin(2 * Math.PI * x) * Math.sin(Math.PI * x) ** 2;
  return (t < 5 ? smooth((t - 0.6) / 2.9) : smooth((9.6 - t) / 3.2)) + creep;
};

const baseQuat = () =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(BASE.pitch, BASE.yaw, BASE.roll, "YXZ"));

/** Point the base camera looks at on the board (z = 0). */
export const baseTarget = () => {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(baseQuat());
  const k = -BASE.pos.z / fwd.z;
  return BASE.pos.clone().addScaledVector(fwd, k);
};

/** V2: out-and-back orbit around the chart — from the low-left view to a low-right view with a push-in. */
export const V2_ORBIT = {
  azimuthDeg: 55, // swing around the board normal (towards the right-hand side)
  elevationDeg: 10, // tilt more face-on at the peak
  pushIn: 1.14, // distance multiplier at the peak (pulls back a little so the whole chart stays in frame)
  pivot: [9.5, 3.6] as [number, number], // orbit centre on the board (world x, y)
};

export const applyCamera = (
  cam: THREE.PerspectiveCamera,
  variant: "v1" | "v2",
  t: number,
  duration: number,
) => {
  cam.fov = BASE.vfov;
  if (variant === "v1") {
    const w = v1Weight(t);
    cam.position.copy(BASE.pos).addScaledVector(V1_DELTA.pos, w);
    cam.quaternion.setFromEuler(
      new THREE.Euler(BASE.pitch + w * V1_DELTA.pitch, BASE.yaw + w * V1_DELTA.yaw, BASE.roll + w * V1_DELTA.roll, "YXZ"),
    );
  } else {
    // cosine profile: 0 → 1 → 0 over the whole loop, zero velocity at the loop point
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / duration);
    // orbit around the middle of the chart, so the whole chart stays in frame
    const pivot = new THREE.Vector3(V2_ORBIT.pivot[0], V2_ORBIT.pivot[1], 0);
    const off = BASE.pos.clone().sub(pivot);
    const r0 = off.length();
    const az0 = Math.atan2(off.y, off.x);
    const pol0 = Math.acos(off.z / r0);
    const az = az0 + THREE.MathUtils.degToRad(V2_ORBIT.azimuthDeg) * w;
    const pol = pol0 - THREE.MathUtils.degToRad(V2_ORBIT.elevationDeg) * w;
    const r = r0 * (1 + (V2_ORBIT.pushIn - 1) * w);
    cam.position.set(
      pivot.x + r * Math.sin(pol) * Math.cos(az),
      pivot.y + r * Math.sin(pol) * Math.sin(az),
      pivot.z + r * Math.cos(pol),
    );
    // aim blends from the V1 rest aim (frame 0 equals V1 exactly) to the pivot
    const target = baseTarget().lerp(pivot, w);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(baseQuat());
    const m = new THREE.Matrix4().lookAt(cam.position, target, up);
    cam.quaternion.setFromRotationMatrix(m);
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};
