import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COMP, LIGHTS, SEAM_GLOWS, SEED, SPHERE, TILE_GLOW } from "./config";
import { dirFromAzEl } from "./camera-path";
import { LOOK } from "./look";
import { mulberry32 } from "./random";

const DEG = Math.PI / 180;

export type BuiltScene = {
  scene: THREE.Scene;
  lights: THREE.SpotLight[];
  glowFrame: { value: number }; // set to the loop frame before each render
  updateSeams: (frame: number) => void;
  dispose: () => void;
};

// Cube-sphere tiling: each of the 6 cube faces is split into N x N cells using an
// equal-angle mapping, so tiles stay nearly square over the whole sphere.
const FACES: { n: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3 }[] = [
  { n: new THREE.Vector3(1, 0, 0), u: new THREE.Vector3(0, 0, -1), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(-1, 0, 0), u: new THREE.Vector3(0, 0, 1), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(0, 1, 0), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, -1) },
  { n: new THREE.Vector3(0, -1, 0), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, 1) },
  { n: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(-1, 0, 0), v: new THREE.Vector3(0, 1, 0) },
];

const buildEnvironment = (renderer: THREE.WebGLRenderer) => {
  // A black room with a few thin emissive strips: gives the metal tiles sparse,
  // sharp edge glints without lifting the black void.
  const env = new THREE.Scene();
  env.background = new THREE.Color(0, 0, 0);
  for (const s of LOOK.envStrips) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(s.color).multiplyScalar(s.strength),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
    const p = dirFromAzEl(s.az, s.el).multiplyScalar(5);
    m.position.copy(p);
    m.lookAt(0, 0, 0);
    env.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.02);
  pmrem.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt;
};

export const buildScene = (renderer: THREE.WebGLRenderer): BuiltScene => {
  const rand = mulberry32(SEED);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  scene.fog = new THREE.FogExp2(0x000000, LOOK.fogDensity);

  const envRT = buildEnvironment(renderer);
  scene.environment = envRT.texture;

  const N = SPHERE.tilesPerFaceEdge;
  const R = SPHERE.radius;
  const cell = (R * Math.PI) / 2 / N;
  const size = cell * SPHERE.tileFill;
  const depth = cell * SPHERE.tileDepth;
  const geo = new RoundedBoxGeometry(size, size, depth, 4, cell * SPHERE.bevel);
  // satin base + sharp clear coat: broad soft pools on the faces, crisp glints
  // where the bevels catch the environment's light strips
  const mat = new THREE.MeshPhysicalMaterial({
    color: LOOK.tileColor,
    metalness: LOOK.metalness,
    roughness: LOOK.roughness,
    clearcoat: LOOK.clearcoat,
    clearcoatRoughness: LOOK.clearcoatRoughness,
    specularIntensity: LOOK.specular,
    envMapIntensity: LOOK.envIntensity * LOOK.exposure,
  });
  // The environment is for glints only: drop its diffuse irradiance and the rough
  // base reflection, keep the sharp clear-coat reflection. Unlit tiles stay black.
  const edgeBand = cell * SPHERE.bevel * LOOK.glintBand; // width of the glinting edge band
  const lim = `vec3(${(size / 2 - edgeBand).toFixed(5)}, ${(size / 2 - edgeBand).toFixed(5)}, ${(depth / 2 - edgeBand).toFixed(5)})`;
  const g = LOOK.glint;
  const gc = new THREE.Color(g.color);
  const gb = new THREE.Color(g.blueColor);
  const glowFrame = { value: 0 };
  const glowCol = new THREE.Color(TILE_GLOW.color).multiplyScalar(TILE_GLOW.gain * LOOK.exposure);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlowFrame = glowFrame;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vObjP;
varying vec3 vObjN;
varying vec3 vObjV;
varying float vInst;
varying vec3 vWorldP;
attribute vec3 aGlow; // per tile: peak level, beat frame, width
uniform float uGlowFrame;
varying float vGlow;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
\tvObjP = position;
\tvObjN = normal;
\tvInst = float(gl_InstanceID);
\t{ float L = ${COMP.durationInFrames.toFixed(1)}; float d = mod(abs(uGlowFrame - aGlow.y), L); d = min(d, L - d);
\t  vGlow = aGlow.x * exp(-0.5 * (d / max(aGlow.z, 1.0)) * (d / max(aGlow.z, 1.0))); }
\tvWorldP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
\t// camera position in the tile's own space -> per-vertex view vector
\tvObjV = (inverse(modelMatrix * instanceMatrix) * vec4(cameraPosition, 1.0)).xyz - position;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vObjP;
varying vec3 vObjN;
varying vec3 vObjV;
varying float vInst;
varying vec3 vWorldP;
varying float vGlow;
// 1 on a bevelled edge (two axes near the limit), 0 on faces and corners
float edgeMask(out vec3 e) {
  e = step(${lim}, abs(vObjP));
  float s = e.x + e.y + e.z;
  return step(1.5, s) * step(s, 2.5);
}
float glintHash(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }`,
      )
      // clear coat only along the edges: no dot per tile, no corner specks
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
\t{ vec3 e; material.clearcoat *= edgeMask(e); }
#endif`,
      )
      // single tiles glowing on their own beat
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
\ttotalEmissiveRadiance += vec3(${glowCol.r.toFixed(4)}, ${glowCol.g.toFixed(4)}, ${glowCol.b.toFixed(4)}) * vGlow;`,
      )
      // the environment is for edge reflections only: no diffuse lift, no rough base reflection
      .replace(
        "#include <lights_fragment_maps>",
        "#include <lights_fragment_maps>\n\tiblIrradiance = vec3(0.0);\n\tradiance = vec3(0.0);",
      )
      .replace(
        "#include <opaque_fragment>",
        `{ vec3 e; float m = edgeMask(e);
  vec3 sg = step(0.0, vObjP);
  float edgeId = dot(e * (1.0 + sg), vec3(1.0, 3.0, 9.0));
  // edges along the tile's local Y run vertically on the side walls: favour them
  float wy = vWorldP.y;
  float band = 0.5 + 0.5 * sin(wy * ${g.bandFreq.toFixed(3)} + 1.7 * sin(wy * 0.77));
  // glints bunch into clusters around the sphere (cubed, so most of the wall has
  // almost none and a few patches have many), rather than an even rain over the void
  float gp = 0.5 + 0.5 * sin(vWorldP.x * 0.55 + wy * 0.3 + 1.3) * sin(vWorldP.z * 0.6 - wy * 0.35 + 0.4);
  float glintPatch = ${LOOK.glintCluster.toFixed(3)} * gp * gp * gp;
  float density = ${g.density.toFixed(4)} * mix(${g.otherEdges.toFixed(3)}, 1.0, e.x * e.z) * 4.0 * band * band * band * glintPatch;
  float on = step(glintHash(vInst + ${g.seed.toFixed(4)}, edgeId), density);
  // compare normal and view only across the edge, so a glint runs the edge's full length
  vec3 ax = vec3(1.0) - e;
  vec3 V = normalize(vObjV); vec3 Vp = V - ax * dot(V, ax);
  vec3 N = normalize(vObjN); vec3 Np = N - ax * dot(N, ax);
  float k = pow(max(dot(normalize(Np), normalize(Vp + 1e-5)), 0.0), ${g.power.toFixed(1)}) * dot(Vp, Vp);
  vec3 gcol = glintHash(vInst + 0.37, edgeId + 5.0) < ${g.blueShare.toFixed(3)}
    ? vec3(${gb.r.toFixed(4)}, ${gb.g.toFixed(4)}, ${gb.b.toFixed(4)})
    : vec3(${gc.r.toFixed(4)}, ${gc.g.toFixed(4)}, ${gc.b.toFixed(4)});
  // each glint has its own brightness, so they don't read as a regular pattern
  float lvl = 0.35 + 0.65 * glintHash(vInst + 0.11, edgeId + 2.0);
  outgoingLight += gcol * (${(g.gain * LOOK.exposure).toFixed(4)} * m * on * k * lvl); }
#include <opaque_fragment>`,
      );
  };
  const count = 6 * N * N;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const basis = new THREE.Matrix4();
  const tilt = new THREE.Quaternion();
  const col = new THREE.Color();
  let idx = 0;
  for (const f of FACES) {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * (Math.PI / 2) - Math.PI / 4;
        const b = ((j + 0.5) / N) * (Math.PI / 2) - Math.PI / 4;
        const p = f.n
          .clone()
          .add(f.u.clone().multiplyScalar(Math.tan(a)))
          .add(f.v.clone().multiplyScalar(Math.tan(b)))
          .normalize();
        // tile's +Z faces the centre; its X/Y follow the face's u/v grid
        const zAxis = p.clone().negate();
        const xAxis = f.u.clone().sub(zAxis.clone().multiplyScalar(f.u.dot(zAxis))).normalize();
        const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
        basis.makeBasis(xAxis, yAxis, zAxis);
        q.setFromRotationMatrix(basis);
        tilt.setFromEuler(
          new THREE.Euler(
            (rand() - 0.5) * 2 * SPHERE.tiltJitterDeg * DEG,
            (rand() - 0.5) * 2 * SPHERE.tiltJitterDeg * DEG,
            0,
          ),
        );
        q.multiply(tilt);
        let push = rand() * SPHERE.insetJitter * cell; // away from centre
        if (rand() < SPHERE.protrudeChance) {
          push = -(SPHERE.protrudeMin + rand() * (SPHERE.protrudeMax - SPHERE.protrudeMin)) * cell;
        }
        const pos = p.clone().multiplyScalar(R + depth / 2 + push);
        m.compose(pos, q, new THREE.Vector3(1, 1, 1));
        mesh.setMatrixAt(idx, m);
        const g = SPHERE.tileAlbedoMin + SPHERE.tileAlbedoRange * Math.pow(rand(), SPHERE.tileAlbedoPower);
        col.setRGB(g, g, g);
        mesh.setColorAt(idx, col);
        idx++;
      }
    }
  }
  // per-tile glow beats (own random stream, so the tile layout above is unchanged)
  const grand = mulberry32(TILE_GLOW.seed);
  const glow = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) {
    if (grand() < TILE_GLOW.chance) {
      const beat = TILE_GLOW.beats[Math.floor(grand() * TILE_GLOW.beats.length)];
      glow[3 * t] = TILE_GLOW.levelMin + (1 - TILE_GLOW.levelMin) * grand();
      glow[3 * t + 1] = beat.at + (grand() * 2 - 1) * TILE_GLOW.stagger;
      glow[3 * t + 2] = beat.width;
    }
  }
  geo.setAttribute("aGlow", new THREE.InstancedBufferAttribute(glow, 3));
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  // Seam glow: a shell just behind the tiles, seen only through the gaps
  const nSeam = Math.max(1, SEAM_GLOWS.length);
  const seamAmp = { value: new Array<number>(nSeam).fill(0) };
  const shellR = R + depth + 0.3 * cell;
  const shellGeo = new THREE.SphereGeometry(shellR, 128, 64);
  const seamDefs = SEAM_GLOWS.map((s) => {
    const d = dirFromAzEl(s.az, s.el);
    const c = new THREE.Color(s.color).multiplyScalar(s.gain * LOOK.exposure);
    return `  c += vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)}) * uSeamAmp[${SEAM_GLOWS.indexOf(s)}] * seamPatch(d, vec3(${d.x.toFixed(5)}, ${d.y.toFixed(5)}, ${d.z.toFixed(5)}), ${((s.radius * Math.PI) / 180).toFixed(5)});`;
  });
  const shellMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSeamAmp: seamAmp },
    vertexShader: /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform float uSeamAmp[${nSeam}];
varying vec3 vDir;
float seamPatch(vec3 d, vec3 c, float r) {
  float a = acos(clamp(dot(d, c), -1.0, 1.0));
  return exp(-0.5 * (a / r) * (a / r));
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = vec3(0.0);
${seamDefs.join("\n")}
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  scene.add(new THREE.Mesh(shellGeo, shellMat));

  // Soft-edged spotlights: an evenly lit pool of tiles with a soft rim, black
  // outside it, plus a narrow whiter core. Intensities are normalised by the
  // distance to the wall, so `intensity` / `core` are the pool's brightness.
  const lights: THREE.SpotLight[] = [];
  for (const l of LIGHTS) {
    const toWall = SPHERE.radius * (1 - l.dist);
    const k = LOOK.exposure * LOOK.lightScale * toWall * toWall;
    const broad = new THREE.SpotLight(l.color, l.intensity * k, 0, l.cone * DEG, LOOK.penumbra, 2);
    const core = new THREE.SpotLight(l.coreColor, l.core * k, 0, LOOK.coreCone * DEG, LOOK.penumbra, 2);
    broad.userData.base = broad.intensity;
    core.userData.base = core.intensity;
    lights.push(broad, core);
  }
  scene.add(new THREE.AmbientLight(LOOK.ambient.color, LOOK.ambient.intensity * LOOK.exposure));
  for (const sl of lights) {
    scene.add(sl);
    scene.add(sl.target);
  }

  return {
    scene,
    lights,
    glowFrame,
    updateSeams: (frame: number) => {
      SEAM_GLOWS.forEach((s, i) => {
        seamAmp.value[i] = pulse(frame, s.at, s.width);
      });
    },
    dispose: () => {
      geo.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      mat.dispose();
      envRT.dispose();
    },
  };
};

/** Light positions for a frame: each pool (broad light + core) drifts on a small closed loop. */
/** Periodic Gaussian envelope: 1 at `at`, wraps around the loop so it closes seamlessly. */
const pulse = (frame: number, at: number, width: number) => {
  if (width <= 0) return 1;
  const L = COMP.durationInFrames;
  let d = Math.abs(frame - at) % L;
  d = Math.min(d, L - d);
  return Math.exp(-0.5 * (d / width) ** 2);
};

export const updateLights = (lights: THREE.SpotLight[], frame: number) => {
  const ph = frame / COMP.durationInFrames;
  LIGHTS.forEach((l, i) => {
    const a = 2 * Math.PI * (ph + l.phase);
    const az = l.az + l.wobbleAz * Math.sin(a);
    const el = l.el + l.wobbleEl * Math.sin(2 * a + 1.3);
    const d = dirFromAzEl(az, el);
    const env = pulse(frame, l.pulseAt, l.pulseWidth);
    for (const sl of [lights[2 * i], lights[2 * i + 1]]) {
      sl.intensity = sl.userData.base * env;
      sl.position.copy(d.clone().multiplyScalar(l.dist * SPHERE.radius));
      sl.target.position.copy(d.clone().multiplyScalar(SPHERE.radius));
      sl.target.updateMatrixWorld();
    }
  });
};
