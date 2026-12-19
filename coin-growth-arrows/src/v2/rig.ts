import {
  BackSide,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  FloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  Matrix3,
  Matrix4,
  Object3D,
  RGBAFormat,
  RepeatWrapping,
  ShaderMaterial,
  Texture,
  Vector3,
} from "three";
import { LOOK2, RigPalette } from "./config";

// ---------- the designed studio rig (Lightformers inside <Environment>) ----------
// Positions are in world directions as seen from the stacks (the camera looks toward -z):
// KEY upper-left in front, two thin RIM strips behind left and right, a wide soft TOP fill
// and a large BLUE BOUNCE card low in front.
export type Former = { name: string; color: string; intensity: number; position: [number, number, number]; scale: [number, number] };

export const lightformers = (p: RigPalette): Former[] => [
  { name: "KEY", color: p.key, intensity: LOOK2.keyIntensity, position: [-7, 6.5, 6], scale: [9, 6] },
  { name: "RIM-L", color: p.rim, intensity: LOOK2.rimIntensity, position: [-8, 2.5, -7], scale: [0.7, 12] },
  { name: "RIM-R", color: p.rim, intensity: LOOK2.rimIntensity, position: [8, 2.5, -7], scale: [0.7, 12] },
  { name: "TOP", color: p.top, intensity: LOOK2.topIntensity, position: [0, 11, -1], scale: [18, 16] },
  { name: "BOUNCE", color: p.bounce, intensity: LOOK2.bounceIntensity, position: [0, -5, 9], scale: [26, 11] },
  // FACE: a low, wide softbox behind the stacks. Seen from this low camera the coin top faces
  // mirror directions just above the horizon behind the stacks, so this is what makes them
  // read as bright silver (review #4; the spec's TOP fill sits too high to reach them).
  { name: "FACE", color: p.top, intensity: LOOK2.faceIntensity, position: [0, 1.6, -10], scale: [16, 2.6] },
  // STRIPS: a few narrow bright horizontal strips at different heights around the stacks.
  // Against an otherwise dark environment they give the polished coin edges crisp bright /
  // dark bands, which shift from coin to coin with each coin's own tilt (review r2 #2).
  { name: "STRIP-B", color: p.key, intensity: LOOK2.stripIntensity, position: [0, 0.35, -10], scale: [22, 0.45] },
  { name: "STRIP-FL", color: p.key, intensity: LOOK2.stripIntensity, position: [-6, 1.8, 8], scale: [12, 0.4] },
  { name: "STRIP-FR", color: p.rim, intensity: LOOK2.stripIntensity * 0.8, position: [6.5, -0.9, 8], scale: [12, 0.35] },
  // SIDE FILLS (review r3): soft neutral cards to the left and right. The coin edges between
  // their centre and silhouette reflect sideways (±x); without these they mirror the dark sky
  // and show near-black bars. Left brighter than right, as in the reference.
  { name: "FILL-L", color: p.top, intensity: LOOK2.sideFill, position: [-10, 1.5, 4.5], scale: [17, 7] },
  { name: "FILL-R", color: p.top, intensity: LOOK2.sideFill * 0.6, position: [10, 1.5, 4.5], scale: [17, 7] },
  // RIM STRIP: one thin overhead strip slightly behind: a crisp bright line on each coin's top lip
  { name: "STRIP-TOP", color: p.key, intensity: LOOK2.stripIntensity * LOOK2.topStrip, position: [0, 9, -4], scale: [20, 0.6] },
];

// HDRI rotation as a matrix (direction → HDRI lookup direction)
export const hdriRotation = (angle = LOOK2.environmentRotationY) => new Matrix3().setFromMatrix4(new Matrix4().makeRotationY(angle));

// The HDRI drawn as a sphere inside the environment portal (instead of `files`), so the
// HDRI alone can be rotated under a rig that stays put — and so the path tracer can
// rebuild the exact same environment on the CPU (makeEnvEquirect below).
export const hdriSphereMaterial = (map: Texture, sky: Texture) =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uMap: { value: map },
      uSky: { value: sky },
      uRot: { value: hdriRotation() },
      uHdriK: { value: LOOK2.hdriGain },
      uSkyK: { value: LOOK2.skyInEnv },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap, uSky;
      uniform mat3 uRot;
      uniform float uHdriK, uSkyK;
      varying vec3 vDir;
      vec2 equirect(vec3 d) {
        return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
      }
      void main() {
        vec3 w = normalize(vDir);
        vec3 c = texture2D(uMap, equirect(normalize(uRot * w))).rgb * uHdriK;
        c += texture2D(uSky, equirect(w)).rgb * uSkyK; // the studio backdrop is part of the world
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

// ---------- CPU copy of the environment for the path tracer ----------
const sampleEquirect = (data: ArrayLike<number>, w: number, h: number, d: Vector3, out: Color) => {
  const u = Math.atan2(d.z, d.x) / (2 * Math.PI) + 0.5;
  const v = Math.asin(Math.max(-1, Math.min(1, d.y))) / Math.PI + 0.5;
  const x = u * w - 0.5;
  const y = Math.max(0, Math.min(h - 1, v * h - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const y1 = Math.min(h - 1, y0 + 1);
  const px = (xx: number, yy: number, c: number) => data[(yy * w + (((xx % w) + w) % w)) * 4 + c];
  const ch = (c: number) =>
    (px(x0, y0, c) * (1 - fx) + px(x0 + 1, y0, c) * fx) * (1 - fy) + (px(x0, y1, c) * (1 - fx) + px(x0 + 1, y1, c) * fx) * fy;
  return out.setRGB(ch(0), ch(1), ch(2));
};

// HDRI (rotated as in the raster) + every Lightformer, seen from the origin exactly like
// drei's cube camera sees them, × environmentIntensity. Returns a float equirect texture.
export const makeEnvEquirect = (hdri: DataTexture, sky: DataTexture, p: RigPalette, width = 1024, height = 512) => {
  const src = hdri.image as { data: ArrayLike<number>; width: number; height: number };
  const skySrc = sky.image as { data: Uint16Array; width: number; height: number };
  const skyF = new Float32Array(skySrc.data.length);
  for (let i = 0; i < skyF.length; i++) skyF[i] = DataUtils.fromHalfFloat(skySrc.data[i]);
  const sc = new Color();
  const rot = hdriRotation();
  const formers = lightformers(p).map((f) => {
    const o = new Object3D();
    o.position.set(...f.position);
    o.lookAt(0, 0, 0); // drei Lightformer default target
    o.updateMatrixWorld(true);
    const nrm = new Vector3(0, 0, 1).applyQuaternion(o.quaternion);
    const ax = new Vector3(1, 0, 0).applyQuaternion(o.quaternion);
    const ay = new Vector3(0, 1, 0).applyQuaternion(o.quaternion);
    const col = new Color(f.color).multiplyScalar(f.intensity);
    return { pos: o.position.clone(), nrm, ax, ay, col, hw: f.scale[0] / 2, hh: f.scale[1] / 2, dist: o.position.length() };
  });
  // nearest Lightformer wins (they are opaque cards), sorted by distance
  formers.sort((a, b) => a.dist - b.dist);
  const out = new Float32Array(width * height * 4);
  const d = new Vector3(), rd = new Vector3(), hit = new Vector3();
  const c = new Color();
  const k = LOOK2.environmentIntensity;
  for (let j = 0; j < height; j++) {
    const theta = ((j + 0.5) / height - 0.5) * Math.PI;
    for (let i = 0; i < width; i++) {
      const phi = ((i + 0.5) / width - 0.5) * 2 * Math.PI;
      d.set(Math.cos(theta) * Math.cos(phi), Math.sin(theta), Math.cos(theta) * Math.sin(phi));
      let found = false;
      for (const f of formers) {
        const den = d.dot(f.nrm);
        if (Math.abs(den) < 1e-6) continue;
        const t = f.pos.dot(f.nrm) / den;
        if (t <= 0) continue;
        hit.copy(d).multiplyScalar(t).sub(f.pos);
        if (Math.abs(hit.dot(f.ax)) <= f.hw && Math.abs(hit.dot(f.ay)) <= f.hh) {
          c.copy(f.col);
          found = true;
          break;
        }
      }
      if (!found) {
        sampleEquirect(src.data, src.width, src.height, rd.copy(d).applyMatrix3(rot).normalize(), c).multiplyScalar(LOOK2.hdriGain);
        sampleEquirect(skyF, skySrc.width, skySrc.height, d, sc);
        c.r += sc.r * LOOK2.skyInEnv;
        c.g += sc.g * LOOK2.skyInEnv;
        c.b += sc.b * LOOK2.skyInEnv;
      }
      const o = (j * width + i) * 4;
      out[o] = c.r * k;
      out[o + 1] = c.g * k;
      out[o + 2] = c.b * k;
      out[o + 3] = 1;
    }
  }
  const tex = new DataTexture(out, width, height, RGBAFormat, FloatType);
  tex.mapping = EquirectangularReflectionMapping;
  tex.colorSpace = LinearSRGBColorSpace;
  tex.magFilter = tex.minFilter = LinearFilter;
  tex.wrapS = RepeatWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
};
