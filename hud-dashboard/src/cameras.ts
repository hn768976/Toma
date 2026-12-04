import {Easing} from "remotion";
import {CAMERA_V1, CAMERA_V2, DURATION_IN_FRAMES, FPS} from "./config";
import {CameraState, lerpKey} from "./scene";

/** V1: constant-speed truck along the wall (as in the reference) */
export function cameraV1(frame: number): CameraState {
  const t = frame / FPS;
  const s = CAMERA_V1.start;
  return {
    target: [s.target[0] + CAMERA_V1.velocity[0] * t, s.target[1] + CAMERA_V1.velocity[1] * t],
    offset: s.offset,
    fov: s.fov,
  };
}

/** V2: orbiting push-in — eased arc from a steep left angle to a flatter right one */
export function cameraV2(frame: number): CameraState {
  const k = Easing.inOut(Easing.sin)(frame / (DURATION_IN_FRAMES - 1));
  return lerpKey(CAMERA_V2.from, CAMERA_V2.to, k);
}
