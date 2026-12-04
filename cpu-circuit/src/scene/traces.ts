import * as THREE from "three";
import { BUNDLES, BundleDef, COLORS, PULSE_SPEED, SEED, TRACE_SPEED, TRACE_WIDTH } from "../config";
import { LOOK } from "../look";
import { mulberry32 } from "../random";

type V2 = [number, number];

const norm = (x: number, z: number): V2 => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};

// Offset a polyline sideways by `offsets[i]` at each vertex, with mitred joins.
export const offsetPolyline = (pts: V2[], offsets: number[]): V2[] => {
  const out: V2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const dPrev = i > 0 ? norm(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) : null;
    const dNext =
      i < pts.length - 1 ? norm(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) : null;
    const nP = dPrev ? ([-dPrev[1], dPrev[0]] as V2) : null;
    const nN = dNext ? ([-dNext[1], dNext[0]] as V2) : null;
    let m: V2;
    let len = 1;
    if (nP && nN) {
      m = norm(nP[0] + nN[0], nP[1] + nN[1]);
      len = 1 / Math.max(0.3, m[0] * nN[0] + m[1] * nN[1]);
    } else m = (nP || nN)!;
    out.push([pts[i][0] + m[0] * offsets[i] * len, pts[i][1] + m[1] * offsets[i] * len]);
  }
  return out;
};

export type Lane = {
  bundle: BundleDef;
  pts: V2[];
  start: number;
  retract: number;
  seed: number;
  white: number;
  color: 0 | 1;
};

export const buildLanes = (): Lane[] => {
  const rand = mulberry32(SEED + 101);
  const lanes: Lane[] = [];
  for (const b of BUNDLES) {
    // lane order for staggering: start roughly from the middle outward
    const order = Array.from({ length: b.lanes }, (_, i) => i).sort(
      (x, y) => Math.abs(x - (b.lanes - 1) / 2) - Math.abs(y - (b.lanes - 1) / 2) + (rand() - 0.5) * 3,
    );
    for (let li = 0; li < b.lanes; li++) {
      const off = (li - (b.lanes - 1) / 2) * b.spacing;
      const offsets = b.spread.map((s) => off * s);
      const pts = offsetPolyline(b.path, offsets);
      const rank = order.indexOf(li) / Math.max(1, b.lanes - 1);
      lanes.push({
        bundle: b,
        pts,
        start: b.drawStart + rank * b.drawStagger + rand() * 0.15,
        retract: b.retractStart + rand() * b.retractStagger,
        seed: rand(),
        white: rand() < b.whiteFraction ? 0.85 : 0.18 + rand() * 0.2,
        color: b.color === "orange" ? 0 : 1,
      });
    }
  }
  return lanes;
};

const vert = /* glsl */ `
attribute float aU;
attribute float aSide;
attribute vec4 aLane; // start, retract, seed, white
attribute float aColor;
varying float vU;
varying float vSide;
varying vec4 vLane;
varying float vColor;
#include <fog_pars_vertex>
void main() {
  vU = aU; vSide = aSide; vLane = aLane; vColor = aColor;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const frag = /* glsl */ `
uniform float uTime;
uniform float uSpeed;
uniform float uPulseSpeed;
uniform float uIntensity;
uniform vec3 uOrange; uniform vec3 uOrangeCore;
uniform vec3 uBlue; uniform vec3 uBlueCore;
varying float vU;
varying float vSide;
varying vec4 vLane;
varying float vColor;
#include <fog_pars_fragment>
void main() {
  float head = (uTime - vLane.x) * uSpeed;
  float tail = (uTime - vLane.y) * uSpeed;
  float vis = smoothstep(0.0, 0.05, head - vU) * smoothstep(0.0, 0.25, vU - tail);
  if (vis <= 0.0) discard;
  float a = abs(vSide);
  float core = 1.0 - smoothstep(0.08, 0.17, a);
  float halo = exp(-a * a * 6.0) * 0.1;
  float hotHead = exp(-max(head - vU, 0.0) * 4.0) * 1.6;
  float seed = vLane.z;
  float p = fract((vU - uTime * uPulseSpeed * (0.7 + 0.6 * seed)) / (2.2 + 2.0 * seed) + seed);
  float pulse = smoothstep(0.0, 0.03, p) * (1.0 - smoothstep(0.03, 0.22, p));
  vec3 base = vColor < 0.5 ? uOrange : uBlue;
  vec3 hot = vColor < 0.5 ? uOrangeCore : uBlueCore;
  vec3 hotW = mix(hot, vec3(1.0), smoothstep(0.6, 0.85, vLane.w));
  vec3 c = mix(base, hotW, vLane.w * vLane.w * core * 0.95);
  vec3 col = c * (core + halo) + hot * (pulse * 1.4 + hotHead) * core;
  gl_FragColor = vec4(col * uIntensity * (vColor < 0.5 ? 1.0 : 1.35) * vis, 1.0);
  #ifdef USE_FOG
    // additive blending: fade toward black, not toward the fog colour
    float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor.rgb *= 1.0 - fogFactor;
  #endif
}
`;

export const buildTraces = (lanes: Lane[]) => {
  const pos: number[] = [];
  const u: number[] = [];
  const side: number[] = [];
  const lane: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const half = TRACE_WIDTH * 3.2; // geometry half-width (core + halo)
  const y = 0.006;
  for (const L of lanes) {
    // ribbon along L.pts, vertices at every corner (mitred)
    const left = offsetPolyline(L.pts, L.pts.map(() => half));
    const right = offsetPolyline(L.pts, L.pts.map(() => -half));
    let acc = 0;
    const base = pos.length / 3;
    for (let i = 0; i < L.pts.length; i++) {
      if (i > 0) acc += Math.hypot(L.pts[i][0] - L.pts[i - 1][0], L.pts[i][1] - L.pts[i - 1][1]);
      for (const [p, s] of [
        [left[i], 1],
        [right[i], -1],
      ] as [V2, number][]) {
        pos.push(p[0], y, p[1]);
        u.push(acc);
        side.push(s);
        lane.push(L.start, L.retract, L.seed, L.white);
        col.push(L.color);
      }
      if (i > 0) {
        const a0 = base + (i - 1) * 2;
        idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(u, 1));
  g.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute("aLane", new THREE.Float32BufferAttribute(lane, 4));
  g.setAttribute("aColor", new THREE.Float32BufferAttribute(col, 1));
  g.setIndex(idx);
  const v3 = (c: [number, number, number]) => new THREE.Vector3(...c);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: { value: 0 },
      uSpeed: { value: TRACE_SPEED },
      uPulseSpeed: { value: PULSE_SPEED },
      uIntensity: { value: LOOK.traceIntensity },
      uOrange: { value: v3(COLORS.orange) },
      uOrangeCore: { value: v3(COLORS.orangeCore) },
      uBlue: { value: v3(COLORS.blue) },
      uBlueCore: { value: v3(COLORS.blueCore) },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return { mesh, mat };
};

// distance from a point to the bundle corridors (for keeping ICs out of them)
export const corridorDistance = (x: number, z: number) => {
  let best = Infinity;
  for (const b of BUNDLES) {
    const halfW = ((b.lanes - 1) / 2) * b.spacing * Math.max(...b.spread) + 0.06;
    for (let i = 0; i < b.path.length - 1; i++) {
      const [ax, az] = b.path[i];
      const [bx, bz] = b.path[i + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - (ax + t * dx), z - (az + t * dz)) - halfW;
      if (d < best) best = d;
    }
  }
  return best;
};
