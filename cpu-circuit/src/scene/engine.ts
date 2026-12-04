import * as THREE from "three";
import { CamKey } from "../config";
import { cameraAt, interp } from "../camera";
import { LOOK } from "../look";
import { buildScene } from "./build";
import { buildPost } from "./post";

export type Engine = ReturnType<typeof createEngine>;

// One renderer + scene + composer per browser tab. render(t) is a pure
// function of t (and frame, for the grain pattern): nothing reads a clock.
export const createEngine = (canvas: HTMLCanvasElement, width: number, height: number, dpr: number) => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // done by ToneMappingEffect
  renderer.toneMappingExposure = LOOK.exposure;

  const { scene, update, stats } = buildScene(renderer);
  const camera = new THREE.PerspectiveCamera(30, width / height, 0.05, 120);
  const post = buildPost(renderer, scene, camera);
  post.composer.setSize(width, height, false);

  const render = (t: number, frame: number, keys: CamKey[]) => {
    const c = cameraAt(keys, t);
    camera.position.set(...c.pos);
    camera.up.set(...c.up);
    camera.fov = c.fov;
    camera.lookAt(...c.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    update(t);
    // focus on the chip lid
    const focus = camera.position.distanceTo(new THREE.Vector3(c.target[0] * 0.5, 0.25, c.target[2] * 0.5));
    post.dof.cocMaterial.worldFocusDistance = focus;
    post.dof.cocMaterial.worldFocusRange = LOOK.dof.focusRange;
    post.dof.bokehScale = interp(LOOK.dof.scaleKeys, t);
    post.grain.uniforms.get("uFrame")!.value = frame;
    post.composer.render(0);
  };
  return { render, renderer, stats };
};
