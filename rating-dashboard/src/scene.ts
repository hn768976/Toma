import * as THREE from "three";
import { CAMERA, COLORS, FPS, LAYOUT, MOVE_V1, MOVE_V2 } from "./config";
import { LOOK, SURFACE } from "./look";
import { PostPipeline } from "./engine/post";
import type { SceneFactory } from "./engine/Stage";
import { clamp } from "./engine/rng";
import { createUi } from "./ui";

export type Variant = "v1" | "v2";

const E = LAYOUT.extent;

const vert = /* glsl */ `
out vec3 vPlane; out float vZ;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPlane = vec3(wp.x, -wp.y, -wp.z);          // world -> plane coords (y down)
  vec4 mv = viewMatrix * wp;
  vZ = -mv.z;                                  // view depth
  gl_Position = projectionMatrix * mv;
}`;

const frag = /* glsl */ `
precision highp float;
in vec3 vPlane; in float vZ; out vec4 outColor;
uniform sampler2D tBase; uniform sampler2D tDyn;
uniform vec4 uExt; uniform vec4 uDyn;
uniform float uAmbient, uKeyR, uKeyGain, uHazeStart, uHazeDen, uHazeMax;
uniform vec2 uKeyPos; uniform vec3 uKeyColor, uHaze;
uniform vec2 uRes; uniform vec4 uScreenHaze; uniform vec3 uPanel;
void main(){
  vec2 uv = vec2((vPlane.x - uExt.x) / uExt.z, 1.0 - (vPlane.y - uExt.y) / uExt.w);
  vec2 d = (uv - uDyn.xy) / uDyn.zw;
  vec4 cb = texture(tBase, uv);                 // premultiplied UI layer, sampled unconditionally (valid derivatives)
  vec4 cd = texture(tDyn, clamp(d, 0.0, 1.0));
  float inDyn = step(0.0, d.x) * step(d.x, 1.0) * step(0.0, d.y) * step(d.y, 1.0);
  vec4 ui = mix(cb, cd, inDyn);
  // background panel: base colour + soft key-light pool (plane space)
  vec2 kp = vPlane.xy - uKeyPos;
  vec3 light = vec3(uAmbient) + uKeyColor * uKeyGain * exp(-dot(kp, kp) / (uKeyR * uKeyR));
  vec3 bg = uPanel * light;
  float h = uHazeMax * (1.0 - exp(-max(vZ - uHazeStart, 0.0) * uHazeDen));
  // screen-anchored veil toward the top-right (measured on the reference): f = a*x + b*yTop + c
  vec2 suv = gl_FragCoord.xy / uRes;
  float hs = clamp(uScreenHaze.x * suv.x + uScreenHaze.y * (1.0 - suv.y) + uScreenHaze.z, 0.0, uScreenHaze.w);
  float hp = max(hs, 0.0) / max(uScreenHaze.w, 1e-3);
  h = hs < 0.0 ? hs : max(h, hp * hp * (3.0 - 2.0 * hp) * uScreenHaze.w);
  bg = mix(bg, uHaze, h);          // the veil lives on the background layer only, under the UI
  vec3 c = bg * (1.0 - ui.a) + ui.rgb;
  outColor = vec4(c, vZ);
}`;

const ease = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a));
  return (1 - Math.cos(Math.PI * u)) / 2;
};

const v3 = (a: [number, number, number]) => new THREE.Vector3(a[0], -a[1], -a[2]); // plane -> world

export const cameraPose = (variant: Variant, frame: number) => {
  const t = frame / FPS;
  const pos = v3(CAMERA.position);
  const right = v3(CAMERA.right);
  const up = v3(CAMERA.down).negate();
  const fwd = v3(CAMERA.forward);
  // focus point: where the optical axis meets the plane (world z = 0)
  const s = -pos.z / fwd.z;
  const target = pos.clone().addScaledVector(fwd, s);
  if (variant === "v1") {
    const e = ease(t, MOVE_V1.easeStart, MOVE_V1.easeEnd);
    const off = new THREE.Vector3(MOVE_V1.shift[0] * e, -MOVE_V1.shift[1] * e, 0);
    return { pos: pos.add(off), right, up, fwd, focus: s };
  }
  const e = ease(t, MOVE_V2.easeStart, MOVE_V2.easeEnd);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(MOVE_V2.orbitDeg * e));
  const lift = new THREE.Quaternion().setFromAxisAngle(right.clone().applyQuaternion(q), THREE.MathUtils.degToRad(MOVE_V2.liftDeg * e));
  const rot = lift.multiply(q);
  const rel = pos.clone().sub(target).applyQuaternion(rot).multiplyScalar(1 - MOVE_V2.pushIn * e);
  const tgt = target.clone().add(new THREE.Vector3(MOVE_V2.drift[0] * e, -MOVE_V2.drift[1] * e, 0));
  return {
    pos: tgt.clone().add(rel),
    right: right.applyQuaternion(rot),
    up: up.applyQuaternion(rot),
    fwd: fwd.applyQuaternion(rot),
    focus: rel.length(),
  };
};

export const makeFactory = (variant: Variant, frameMap?: (f: number) => number): SceneFactory => ({ renderer, width, height }) => {
  const post = new PostPipeline(renderer, width, height);
  const ui = createUi();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const mk = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = aniso;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.premultiplyAlpha = true;
    return t;
  };
  const tBase = mk(ui.base);
  const tDyn = mk(ui.dyn);

  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      tBase: { value: tBase },
      tDyn: { value: tDyn },
      uExt: { value: new THREE.Vector4(E.x0, E.y0, E.x1 - E.x0, E.y1 - E.y0) },
      uDyn: { value: new THREE.Vector4(...ui.dynRectUv) },
      uAmbient: { value: SURFACE.ambient },
      uKeyPos: { value: new THREE.Vector2(...SURFACE.keyPos) },
      uKeyR: { value: SURFACE.keyRadius },
      uKeyGain: { value: SURFACE.keyGain },
      uKeyColor: { value: new THREE.Vector3(...SURFACE.keyColor) },
      uHaze: { value: new THREE.Vector3(...SURFACE.hazeColor) },
      uHazeStart: { value: SURFACE.hazeStart },
      uHazeDen: { value: SURFACE.hazeDensity },
      uHazeMax: { value: SURFACE.hazeMax },
      uRes: { value: new THREE.Vector2(width, height) },
      uPanel: { value: new THREE.Color(COLORS.panel) }, // THREE.Color converts sRGB hex -> linear
      uScreenHaze: { value: new THREE.Vector4(...SURFACE.screenHaze) },
    },
  });
  const scene = new THREE.Scene();
  // a plane far larger than the texture: outside it the clamped edge (plain panel colour) continues
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), material);
  scene.add(plane);
  const camera = new THREE.PerspectiveCamera(CAMERA.vfovDeg, width / height, 1, 500);
  renderer.setClearColor(new THREE.Color(COLORS.panel), 1);

  return {
    render: (f) => {
      const frame = frameMap ? frameMap(f) : f;
      ui.update(frame);
      tDyn.needsUpdate = true;
      const p = cameraPose(variant, frame);
      camera.position.copy(p.pos);
      camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(p.right, p.up, p.fwd.clone().negate()));
      camera.updateMatrixWorld(true);
      post.render(scene, camera, { ...LOOK, focusDistance: p.focus }, frame);
    },
    dispose: () => {
      post.dispose();
      tBase.dispose();
      tDyn.dispose();
      material.dispose();
    },
  };
};
