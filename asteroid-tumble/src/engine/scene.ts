// Asteroid scene: one procedural rock tumbling about a fixed tilted axis, hard key
// light from the right, a faint fill, pure black space. A pure function of time t.
import * as THREE from "three";
import { CAMERA, CAMERA_MOVE_V2, DURATION_IN_FRAMES, GREYSCALE, LOOP_SECONDS, SPIN } from "../config";
import { LOOK } from "../look";
import { createComposer } from "./post";
import { buildRockGeometry } from "./rock";

const deg = Math.PI / 180;

// object-space procedural bump (fine pits and grit below vertex resolution)
const BUMP_GLSL = /* glsl */ `
varying vec3 vObjPos;
uniform float uBumpScale;
uniform float uBumpFreq;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i + vec3(0,0,0)), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * n3(p); p *= 2.13; a *= 0.5; }
  return s / 0.875;
}
// 3-fold symmetric about the spin axis (object +Y), like the mesh, so a 120° turn
// per loop shows exactly the same surface: average the three rotated copies, then
// restore the contrast the averaging removes (1/sqrt(3)).
float bumpH(vec3 p){
  const float c = -0.5, sn = 0.8660254;
  vec3 p1 = vec3(c * p.x + sn * p.z, p.y, -sn * p.x + c * p.z);
  vec3 p2 = vec3(c * p1.x + sn * p1.z, p1.y, -sn * p1.x + c * p1.z);
  float s = (fbm3(p) + fbm3(p1) + fbm3(p2)) / 3.0;
  s = 0.5 + (s - 0.5) * 1.7320508;
  // pitted look: sharpen the low end into small pits
  return s - 0.6 * smoothstep(0.42, 0.28, s);
}
vec3 perturbN(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy){
  vec3 vSigmaX = dFdx(surf_pos), vSigmaY = dFdy(surf_pos), vN = surf_norm;
  vec3 R1 = cross(vSigmaY, vN), R2 = cross(vN, vSigmaX);
  float fDet = dot(vSigmaX, R1);
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}
`;

export class AsteroidEngine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  rock: THREE.Mesh;
  key: THREE.DirectionalLight;
  post: ReturnType<typeof createComposer>;
  private baseQ = new THREE.Quaternion();
  private axis: THREE.Vector3;
  private pxW: number;
  private pxH: number;

  constructor(canvas: HTMLCanvasElement, pxWidth: number, pxHeight: number, private variant: "v1" | "v2") {
    this.pxW = pxWidth;
    this.pxH = pxHeight;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(pxWidth, pxHeight, false);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // grade pass encodes sRGB itself
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;
    this.scene.background = new THREE.Color(0, 0, 0); // pure black, never lifted

    this.camera = new THREE.PerspectiveCamera(CAMERA.fovDeg, pxWidth / pxHeight, 0.5, 50);

    // ---- rock
    const geo = buildRockGeometry();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBumpScale = { value: LOOK.surface.bumpScale };
      shader.uniforms.uBumpFreq = { value: LOOK.surface.bumpFreq };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vObjPos;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjPos = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${BUMP_GLSL}`)
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          {
            float hb = bumpH(vObjPos * uBumpFreq) * uBumpScale;
            normal = perturbN(-vViewPosition, normal, vec2(dFdx(hb), dFdy(hb)));
          }`,
        );
    };
    this.rock = new THREE.Mesh(geo, mat);
    this.rock.castShadow = true;
    this.rock.receiveShadow = true;
    this.scene.add(this.rock);

    // local +Y is the spin axis; align it with the measured world axis
    this.axis = new THREE.Vector3(...SPIN.axis).normalize();
    this.baseQ.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.axis);

    // ---- lights
    const kd = new THREE.Vector3(...LOOK.key.dir).normalize();
    this.key = new THREE.DirectionalLight(new THREE.Color(...LOOK.key.colour), LOOK.key.intensity);
    this.key.position.copy(kd.clone().multiplyScalar(10));
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(LOOK.shadow.mapSize, LOOK.shadow.mapSize);
    this.key.shadow.bias = LOOK.shadow.bias;
    this.key.shadow.normalBias = LOOK.shadow.normalBias;
    this.key.shadow.radius = LOOK.shadow.radius;
    const sc = this.key.shadow.camera as THREE.OrthographicCamera;
    sc.left = -2.2; sc.right = 2.2; sc.top = 2.2; sc.bottom = -2.2; sc.near = 5; sc.far = 15;
    this.scene.add(this.key);
    const fd = new THREE.Vector3(...LOOK.fill.dir).normalize();
    const fill = new THREE.DirectionalLight(new THREE.Color(1, 1, 1), LOOK.fill.intensity);
    fill.position.copy(fd.multiplyScalar(10));
    this.scene.add(fill);
    const bounce = new THREE.DirectionalLight(0xffffff, LOOK.bounce.intensity);
    bounce.position.copy(kd.clone().multiplyScalar(10));
    this.scene.add(bounce);
    this.scene.add(new THREE.AmbientLight(new THREE.Color(1, 1, 1), LOOK.ambient));

    this.post = createComposer(renderer, this.scene, this.camera, pxWidth, pxHeight, { ...LOOK, dof: undefined }, GREYSCALE);
  }

  setTime(t: number, frame: number) {
    // spin: exactly SPIN.degPerLoop per loop (the rock is 3-fold symmetric about the axis)
    const ang = (SPIN.phaseDeg + (SPIN.degPerLoop * t) / LOOP_SECONDS) * deg;
    this.rock.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(this.axis, ang).multiply(this.baseQ));
    this.rock.updateMatrixWorld(true);

    // camera: fixed for V1; V2 dollies wide -> close -> wide with whole-cycle sines (loop-safe)
    let az = 0, el = 0, dist = CAMERA.distance, shift = 0;
    if (this.variant === "v2") {
      const w = (2 * Math.PI * t) / LOOP_SECONDS;
      // one whole cycle per loop: wide at the start/end, close-up at mid-loop
      const m = CAMERA_MOVE_V2;
      const close = 0.5 * (1 - Math.cos(w)); // 0 at start/end, 1 at mid-loop
      az = m.orbitDeg * Math.cos(w) * deg;
      el = m.liftDeg * Math.sin(w) * deg;
      dist = CAMERA.distance * (m.distWide + (m.distClose - m.distWide) * close);
      shift = m.shiftX * close;
    }
    this.camera.position.set(dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), dist * Math.cos(el) * Math.cos(az));
    this.camera.lookAt(0, 0, 0);
    // place the rock's centre at CAMERA.centre in the frame (lens shift, no rotation)
    const cx = CAMERA.centre[0] + shift;
    const cy = CAMERA.centre[1];
    this.camera.setViewOffset(this.pxW, this.pxH, -(cx - 0.5) * this.pxW, -(cy - 0.5) * this.pxH, this.pxW, this.pxH);
    this.camera.updateMatrixWorld(true);
    this.post.grade.uniforms.get("uFrame")!.value = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  }

  render(t: number, frame: number) {
    this.setTime(t, frame);
    this.post.composer.render(0);
    this.renderer.getContext().finish();
  }

  dispose() {
    this.post.composer.dispose();
    this.renderer.dispose();
  }
}
