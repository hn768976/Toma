import * as THREE from "three";
import { CAMERA_V1, CAMERA_V2, CamKey, COMP, SPHERE, YAW_TURNS_PER_LOOP } from "./config";

const DEG = Math.PI / 180;
const LOOP_SECONDS = COMP.durationInFrames / COMP.fps;

/** Direction for azimuth/elevation (deg). az 0 = -Z, az 90 = +X. */
export const dirFromAzEl = (az: number, el: number) =>
  new THREE.Vector3(
    Math.sin(az * DEG) * Math.cos(el * DEG),
    Math.sin(el * DEG),
    -Math.cos(az * DEG) * Math.cos(el * DEG),
  );

// Periodic Catmull-Rom through keyframes (closed loop over LOOP_SECONDS).
const periodicSpline = (keys: { t: number; v: number }[], t: number) => {
  const n = keys.length;
  const tt = ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  let i = n - 1;
  for (let k = 0; k < n; k++) {
    const t0 = keys[k].t;
    const t1 = k + 1 < n ? keys[k + 1].t : LOOP_SECONDS + keys[0].t;
    if (tt >= t0 && tt < t1) {
      i = k;
      break;
    }
  }
  const get = (k: number) => keys[((k % n) + n) % n].v;
  const t0 = keys[i].t;
  const t1 = i + 1 < n ? keys[i + 1].t : LOOP_SECONDS + keys[0].t;
  const u = (tt - t0) / (t1 - t0);
  const p0 = get(i - 1),
    p1 = get(i),
    p2 = get(i + 1),
    p3 = get(i + 2);
  const u2 = u * u,
    u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
};

export type CameraState = { position: THREE.Vector3; quaternion: THREE.Quaternion };

const orient = (position: THREE.Vector3, yaw: number, pitch: number, roll: number): CameraState => {
  const cam = new THREE.PerspectiveCamera();
  cam.position.copy(position);
  cam.up.set(0, 1, 0);
  cam.lookAt(position.clone().add(dirFromAzEl(yaw, pitch)));
  cam.rotateZ(roll * DEG);
  return { position, quaternion: cam.quaternion.clone() };
};

const channel = (keys: CamKey[], f: (k: CamKey) => number) => keys.map((k) => ({ t: k.t, v: f(k) }));

/** V1: roaming flight. Yaw = linear full turn + periodic residual, so it loops. */
export const cameraV1 = (frame: number): CameraState => {
  const t = frame / COMP.fps;
  const lin = (tt: number) => (360 * YAW_TURNS_PER_LOOP * tt) / LOOP_SECONDS;
  const yawRes = periodicSpline(channel(CAMERA_V1, (k) => k.yaw - lin(k.t)), t);
  const yaw = lin(t) + yawRes;
  const pitch = periodicSpline(channel(CAMERA_V1, (k) => k.pitch), t);
  const roll = periodicSpline(channel(CAMERA_V1, (k) => k.roll), t);
  const dist = periodicSpline(channel(CAMERA_V1, (k) => k.dist), t);
  const azOff = periodicSpline(channel(CAMERA_V1, (k) => k.azOff), t);
  const y = periodicSpline(channel(CAMERA_V1, (k) => k.y), t);
  const pos = dirFromAzEl(yaw + azOff, 0).multiplyScalar(dist * SPHERE.radius);
  pos.y += y * SPHERE.radius;
  return orient(pos, yaw, pitch, roll);
};

/** V2: steady, level orbit at constant angular speed (one turn per loop). */
export const cameraV2 = (frame: number): CameraState => {
  const t = frame / COMP.fps;
  const yaw = CAMERA_V2.yawOffset + (360 * YAW_TURNS_PER_LOOP * t) / LOOP_SECONDS;
  const pos = dirFromAzEl(yaw + CAMERA_V2.leadDeg, 0).multiplyScalar(CAMERA_V2.orbitRadius * SPHERE.radius);
  return orient(pos, yaw, CAMERA_V2.pitch, CAMERA_V2.roll);
};
