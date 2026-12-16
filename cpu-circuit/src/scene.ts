// Procedural circuit board with a central chip. Traces are routed on a grid with 45° bends,
// carry frame-driven light pulses (HDR, so bloom picks them up), and end in vias. Raised slabs
// fill the board; the camera follows a keyframed orbit path.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Builder } from "./engine/Stage";
import { hash01, mulberry32, range, Rng } from "./engine/random";
import { BOARD, CAMERA_FOV, CameraKey, DURATION_IN_FRAMES, FPS, Palette, TIMING } from "./config";
import { LOOK } from "./look";

const c = (hex: string) => new THREE.Color(hex);
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

// ---------------- layout (computed once, seeded, shared by V1 and V2) ----------------
type Slab = { x: number; z: number; w: number; d: number; h: number };
type Trace = { pts: [number, number][]; base: number; seed: number; stray: boolean };

const DIRS: [number, number][] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
].map(([x, z]) => {
  const l = Math.hypot(x, z);
  return [x / l, z / l] as [number, number];
});

const makeLayout = () => {
  const rng = mulberry32(BOARD.seed);
  const E = BOARD.extent;
  const G = BOARD.grid;
  const N = Math.round((2 * E) / G);
  const occ = new Uint8Array(N * N);
  const cell = (x: number, z: number) => {
    const i = Math.floor((x + E) / G);
    const j = Math.floor((z + E) / G);
    if (i < 0 || j < 0 || i >= N || j >= N) return -1;
    return j * N + i;
  };
  const markRect = (x0: number, z0: number, x1: number, z1: number, v: number) => {
    for (let x = x0; x <= x1; x += G) for (let z = z0; z <= z1; z += G) {
      const k = cell(x, z);
      if (k >= 0) occ[k] = v;
    }
  };
  // chip keep-out
  markRect(-1.45, -1.45, 1.45, 1.45, 2);

  const traces: Trace[] = [];
  const free = (x: number, z: number) => {
    const k = cell(x, z);
    return k >= 0 && occ[k] === 0;
  };
  // walk a polyline through segments, stop where it hits something
  const walk = (start: [number, number], segs: { dir: [number, number]; len: number }[], ignoreFirst: number) => {
    const pts: [number, number][] = [start];
    let [x, z] = start;
    let travelled = 0;
    for (const s of segs) {
      let l = 0;
      const step = G * 0.5;
      let blocked = false;
      while (l < s.len) {
        const nx = x + s.dir[0] * step;
        const nz = z + s.dir[1] * step;
        if (travelled > ignoreFirst && !free(nx, nz)) {
          blocked = true;
          break;
        }
        x = nx;
        z = nz;
        l += step;
        travelled += step;
      }
      if (l > 0) pts.push([x, z]);
      if (blocked) break;
    }
    return pts;
  };
  const occupy = (pts: [number, number][]) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1];
      const [x1, z1] = pts[i];
      const L = Math.hypot(x1 - x0, z1 - z0);
      for (let s = 0; s <= L; s += G * 0.5) {
        const k = cell(x0 + ((x1 - x0) * s) / L, z0 + ((z1 - z0) * s) / L);
        if (k >= 0 && occ[k] === 0) occ[k] = 3;
      }
    }
  };
  const polyLen = (pts: [number, number][]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const baseFor = (r: Rng) => (r() < LOOK.traceDim ? range(r, 0.08, 0.2) : range(r, 0.45, 1.0));

  // buses leaving the chip: parallel traces with shared 45° bends (offset polylines)
  const sides: { n: [number, number]; t: [number, number]; dirIdx: number }[] = [
    { n: [0, 1], t: [1, 0], dirIdx: 2 },
    { n: [-1, 0], t: [0, 1], dirIdx: 4 },
    { n: [1, 0], t: [0, 1], dirIdx: 0 },
    { n: [0, -1], t: [1, 0], dirIdx: 6 },
  ];
  for (let b = 0; b < BOARD.buses; b++) {
    // weight the front (+z) and left sides like the reference
    const side = sides[rng() < 0.5 ? 0 : rng() < 0.4 ? 1 : rng() < 0.75 ? 2 : 3];
    const k = 3 + Math.floor(rng() * 9);
    const spacing = 0.075;
    const along = range(rng, -0.95, 0.95 - k * spacing);
    const turn = rng() < 0.5 ? 1 : -1;
    const d0 = side.dirIdx;
    const d1 = (d0 + turn + 8) % 8;
    const pattern = [
      { dirIdx: d0, len: range(rng, 0.25, 0.9) },
      { dirIdx: d1, len: range(rng, 0.3, 1.6) },
      { dirIdx: d0, len: range(rng, 0.5, 1.8) },
      { dirIdx: (d0 - turn + 8) % 8, len: range(rng, 0.2, 1.4) },
      { dirIdx: d0, len: range(rng, 0.3, 1.2) },
    ].slice(0, 3 + Math.floor(rng() * 3));
    for (let i = 0; i < k; i++) {
      const off = along + i * spacing;
      const sx = side.n[0] * 1.3 + side.t[0] * off;
      const sz = side.n[1] * 1.3 + side.t[1] * off;
      // offset each segment length a little so parallel bends stay parallel (miter-like)
      const lateral = (i - k / 2) * spacing * Math.tan(Math.PI / 8) * turn;
      const segs = pattern.map((p, si) => ({ dir: DIRS[p.dirIdx], len: Math.max(0.1, p.len + (si % 2 === 0 ? lateral : -lateral) * (si === 0 ? 1 : 0.5)) }));
      const pts = walk([sx, sz], segs, 0.3);
      if (pts.length < 2 || polyLen(pts) < 0.4) continue;
      occupy(pts);
      traces.push({ pts, base: baseFor(rng), seed: rng(), stray: false });
    }
  }
  // long runs reaching out towards the bottom-left and right edges of the frame (own seed, so
  // the rest of the layout keeps its sequence)
  const lr = mulberry32(BOARD.seed + 77);
  for (let b = 0; b < BOARD.longRuns; b++) {
    const toBottomLeft = b % 2 === 0;
    const side = toBottomLeft ? sides[0] : sides[2];
    const main = toBottomLeft ? (lr() < 0.6 ? 2 : 3) : lr() < 0.6 ? 0 : 7;
    const k = 2 + Math.floor(lr() * 4);
    const spacing = 0.075;
    const along = range(lr, -0.95, 0.95 - k * spacing);
    const pattern: { dirIdx: number; len: number }[] = [];
    const nseg = 4 + Math.floor(lr() * 4);
    for (let si = 0; si < nseg; si++) {
      const bend = si % 2 === 1;
      const dirIdx = bend ? (main + (lr() < 0.5 ? 1 : 7)) % 8 : main;
      pattern.push({ dirIdx, len: bend ? range(lr, 0.3, 1.0) : range(lr, 1.0, 3.0) });
    }
    for (let i = 0; i < k; i++) {
      const off = along + i * spacing;
      const sx = side.n[0] * 1.3 + side.t[0] * off;
      const sz = side.n[1] * 1.3 + side.t[1] * off;
      const pts = walk([sx, sz], pattern.map((p) => ({ dir: DIRS[p.dirIdx], len: p.len })), 0.3);
      if (pts.length < 2 || polyLen(pts) < 1.0) continue;
      occupy(pts);
      traces.push({ pts, base: baseFor(lr), seed: lr(), stray: false });
    }
  }
  // extra short traces with pads in the outer bottom-left and right regions
  for (let n = 0, made = 0; n < BOARD.outerTraces * 8 && made < BOARD.outerTraces; n++) {
    const x = range(lr, -E * 0.9, E * 0.9);
    const z = range(lr, -E * 0.9, E * 0.9);
    const inBottomLeft = z > 3 && x < 2;
    const inRight = x > 3 && z < 3;
    if (!(inBottomLeft || inRight) || !free(x, z)) continue;
    let di = Math.floor(lr() * 8);
    const segs: { dir: [number, number]; len: number }[] = [];
    for (let s = 0; s < 2 + Math.floor(lr() * 3); s++) {
      segs.push({ dir: DIRS[di], len: range(lr, 0.3, 1.4) });
      di = (di + (lr() < 0.5 ? 1 : -1) + 8) % 8;
    }
    const pts = walk([x, z], segs, 0);
    if (pts.length < 2 || polyLen(pts) < 0.4) continue;
    occupy(pts);
    traces.push({ pts, base: baseFor(lr) * 0.6, seed: lr(), stray: true });
    made++;
  }
  // slabs
  const slabs: Slab[] = [];
  for (let n = 0; n < BOARD.blocks * 4 && slabs.length < BOARD.blocks; n++) {
    const long = rng() < 0.25;
    let w = range(rng, 0.12, 1.1);
    let d = range(rng, 0.12, 1.1);
    if (long) {
      if (rng() < 0.5) w *= 2.8; else d *= 2.8;
    }
    const x = range(rng, -E, E);
    const z = range(rng, -E, E);
    const dx = Math.max(Math.abs(x) - w / 2, 0);
    const dz = Math.max(Math.abs(z) - d / 2, 0);
    if (Math.hypot(dx, dz) < BOARD.chipKeepOut) continue;
    // keep a few corridors around the chip free for buses
    const r = Math.hypot(x, z);
    if (r < 3.0 && rng() < 0.5) continue;
    // keep the routed buses clear
    let hit = false;
    for (let xx = x - w / 2; xx <= x + w / 2 && !hit; xx += G) for (let zz = z - d / 2; zz <= z + d / 2; zz += G) {
      const kk = cell(xx, zz);
      if (kk >= 0 && occ[kk] === 3) { hit = true; break; }
    }
    if (hit) continue;
    const h = rng() < 0.18 ? range(rng, 0.16, 0.34) : range(rng, 0.04, 0.16);
    slabs.push({ x, z, w, d, h });
    markRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 1);
  }

  // short branches off the bus traces, each ending in a pad
  const trunks = traces.slice();
  for (const t of trunks) {
    const nb = rng() < 0.6 ? 1 + Math.floor(rng() * 2) : 0;
    for (let b = 0; b < nb; b++) {
      const k = 1 + Math.floor(rng() * Math.max(1, t.pts.length - 1));
      const [ax, az] = t.pts[Math.min(k, t.pts.length - 1)];
      const di = Math.floor(rng() * 8);
      const segs = [
        { dir: DIRS[di], len: range(rng, 0.15, 0.6) },
        { dir: DIRS[(di + (rng() < 0.5 ? 1 : 7)) % 8], len: range(rng, 0.1, 0.45) },
      ];
      const pts = walk([ax, az], segs, 0.12);
      if (pts.length < 2 || polyLen(pts) < 0.15) continue;
      occupy(pts);
      traces.push({ pts, base: baseFor(rng), seed: rng(), stray: false });
    }
  }

  // stray traces everywhere on the board
  for (let n = 0, made = 0; n < BOARD.strayTraces * 6 && made < BOARD.strayTraces; n++) {
    const x = range(rng, -E * 0.9, E * 0.9);
    const z = range(rng, -E * 0.9, E * 0.9);
    if (!free(x, z)) continue;
    let di = Math.floor(rng() * 8);
    const segs: { dir: [number, number]; len: number }[] = [];
    const ns = 2 + Math.floor(rng() * 3);
    for (let s = 0; s < ns; s++) {
      segs.push({ dir: DIRS[di], len: range(rng, 0.25, 1.3) });
      di = (di + (rng() < 0.5 ? 1 : -1) + 8) % 8;
    }
    const pts = walk([x, z], segs, 0);
    if (pts.length < 2 || polyLen(pts) < 0.35) continue;
    occupy(pts);
    traces.push({ pts, base: baseFor(rng) * LOOK.strayGain, seed: rng(), stray: true });
    made++;
  }
  return { slabs, traces };
};

const LAYOUT = makeLayout();

// ---------------- materials ----------------
const traceVert = /* glsl */ `
attribute float aDist;
attribute float aLen;
attribute float aBase;
attribute float aSeed;
varying float vDist;
varying float vLen;
varying float vBase;
varying float vSeed;
varying vec2 vAcross;
varying float vRad;
attribute vec2 aAcross;
#include <fog_pars_vertex>
void main() {
  vDist = aDist; vLen = aLen; vBase = aBase; vSeed = aSeed; vAcross = aAcross; vRad = length(position.xz);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const traceFrag = /* glsl */ `
uniform float uTime;
uniform vec3 uTrace;
uniform vec3 uMetal;
uniform vec3 uHot;
uniform vec3 uSpark;
uniform float uBase;
uniform float uPulse;
uniform float uSparkFrac;
uniform vec2 uSpeed;
varying float vDist;
varying float vLen;
varying float vBase;
varying float vSeed;
varying vec2 vAcross;
varying float vRad;
#include <fog_pars_fragment>
float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main() {
  // slow breathing of each trace's brightness
  float breathe = 0.7 + 0.3 * sin(6.2831853 * (uTime / (6.0 + 6.0 * vSeed) + vSeed * 3.1));
  // shared slow surge, brightest around 5-6 s like the reference
  breathe *= 0.8 + 0.3 * sin(6.2831853 * (uTime - 4.0) / 9.0 + 1.0);
  // smooth per-trace shimmer (interpolated value noise, +-8 %): no frame-to-frame flicker
  float ft = uTime * 3.0 + vSeed * 17.0;
  float flick = 0.92 + 0.16 * mix(h11(vSeed * 211.0 + floor(ft)), h11(vSeed * 211.0 + floor(ft) + 1.0), smoothstep(0.0, 1.0, fract(ft)));
  float a = abs(vAcross.x);
  // dark metal set into the board, with a faint blue edge glow
  float edge = smoothstep(0.15, 0.85, a);
  vec3 base = uMetal + uTrace * uBase * vBase * breathe * flick * edge;
  vec3 col = vec3(0.0);
  // pulses running outwards along the trace
  for (int i = 0; i < ${TIMING.pulsesPerTrace}; i++) {
    float s = h11(vSeed * 97.0 + float(i) * 13.7);
    float speed = mix(uSpeed.x, uSpeed.y, s);
    float period = vLen / speed + 1.5 + 4.0 * h11(vSeed * 31.0 + float(i));
    float tt = mod(uTime + period * h11(vSeed * 7.0 + float(i) * 3.3), period);
    float head = tt * speed;
    float d = vDist - head;
    float isSpark = step(h11(vSeed * 51.0 + float(i) * 5.1), uSparkFrac);
    // small, very bright head with a short fading tail
    float tl = mix(0.3, 0.03, isSpark);
    float tail = d < 0.0 ? exp(d / tl) : exp(-d / 0.025);
    vec3 pc = mix(uHot, uSpark, isSpark);
    col += pc * tail * uPulse * (0.6 + 0.4 * s) * (0.35 + 0.65 * vBase);
  }
  // edges are lit hardest near the chip; pulses stay bright everywhere
  float nearChip = mix(1.6, 0.3, smoothstep(1.4, 7.5, vRad));
  float core = 1.0 - smoothstep(0.0, 0.8, a);
  gl_FragColor = vec4(base * nearChip + col * core * mix(1.0, 0.55, smoothstep(2.0, 9.0, vRad)), 1.0);
  #include <fog_fragment>
}`;

const buildTraceMesh = (p: Palette) => {
  const pos: number[] = [];
  const dist: number[] = [];
  const len: number[] = [];
  const base: number[] = [];
  const seed: number[] = [];
  const across: number[] = [];
  const idx: number[] = [];
  const W = 0.006; // half width (thin, etched)
  const y = 0.004;
  for (const tr of LAYOUT.traces) {
    let acc = 0;
    let L = 0;
    for (let i = 1; i < tr.pts.length; i++) L += Math.hypot(tr.pts[i][0] - tr.pts[i - 1][0], tr.pts[i][1] - tr.pts[i - 1][1]);
    for (let i = 1; i < tr.pts.length; i++) {
      const [x0, z0] = tr.pts[i - 1];
      const [x1, z1] = tr.pts[i];
      const sl = Math.hypot(x1 - x0, z1 - z0);
      const tx = (x1 - x0) / sl;
      const tz = (z1 - z0) / sl;
      const nx = -tz * W;
      const nz = tx * W;
      // extend slightly so corners overlap
      const ex = tx * W;
      const ez = tz * W;
      const v = pos.length / 3;
      pos.push(x0 - nx - ex, y, z0 - nz - ez, x0 + nx - ex, y, z0 + nz - ez, x1 + nx + ex, y, z1 + nz + ez, x1 - nx + ex, y, z1 - nz + ez);
      dist.push(acc, acc, acc + sl, acc + sl);
      for (let k = 0; k < 4; k++) {
        len.push(L);
        base.push(tr.base);
        seed.push(tr.seed);
      }
      across.push(-1, 0, 1, 0, 1, 0, -1, 0);
      idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
      acc += sl;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aDist", new THREE.Float32BufferAttribute(dist, 1));
  g.setAttribute("aLen", new THREE.Float32BufferAttribute(len, 1));
  g.setAttribute("aBase", new THREE.Float32BufferAttribute(base, 1));
  g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  g.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 2));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    vertexShader: traceVert,
    fragmentShader: traceFrag,
    fog: true,
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uTrace: { value: c(p.trace) },
        uMetal: { value: c(p.traceMetal) },
        uHot: { value: c(p.traceHot) },
        uSpark: { value: c(p.spark) },
        uBase: { value: LOOK.traceBase },
        uPulse: { value: LOOK.pulseGain },
        uSparkFrac: { value: TIMING.sparkFraction },
        uSpeed: { value: new THREE.Vector2(TIMING.pulseSpeed[0], TIMING.pulseSpeed[1]) },
      },
    ]),
  });
  return new THREE.Mesh(g, mat);
};

const noiseTexture = (seed: number) => {
  const r = mulberry32(seed);
  const size = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(size, size);
  const n1 = Array.from({ length: 64 }, () => r());
  const n2 = Array.from({ length: 1024 }, () => r());
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = n1[(Math.floor(y / 32) % 8) * 8 + (Math.floor(x / 32) % 8)];
    const b = n2[(Math.floor(y / 8) % 32) * 32 + (Math.floor(x / 8) % 32)];
    const v = 0.45 * a + 0.35 * b + 0.2 * r();
    const o = (y * size + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.round(v * 255);
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const roundedRectShape = (w: number, r: number) => {
  const s = new THREE.Shape();
  const h = w / 2;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
};
const ringFrame = (outer: number, inner: number, r: number, depth: number) => {
  const s = roundedRectShape(outer, r);
  const hole = roundedRectShape(inner, r * 0.8);
  s.holes.push(new THREE.Path(hole.getPoints(32).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  return g;
};

const buildEnv = (renderer: THREE.WebGLRenderer, p: Palette) => {
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { a: { value: c(p.background) }, b: { value: c(p.fill) } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
        fragmentShader: "uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(a, b, clamp(vP.y*0.8+0.2,0.0,1.0))*0.8, 1.0);} ",
      }),
    ),
  );
  const panel = (col: string, k: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  panel(p.key, 3.0, 14, 5, [-4, 9, -10]); // big soft panel high behind: gradient on the lid
  panel(p.under, 2.0, 10, 3, [0, -2, 12]); // blue bounce from the front
  panel(p.rim, 2.0, 6, 0.6, [6, 6, 6]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(envScene, 0.03).texture;
  pm.dispose();
  return tex;
};

const camAt = (keys: CameraKey[], tSec: number, easeFirst: boolean) => {
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (tSec >= keys[i].t && tSec <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  const u = Math.min(1, Math.max(0, (tSec - a.t) / Math.max(1e-6, b.t - a.t)));
  const e = keys.length === 2 ? smooth(u) * 0.3 + u * 0.7 : easeFirst && a === keys[0] ? easeOutCubic(u) : u;
  const L = (x: number, y: number) => x + (y - x) * e;
  return { dist: L(a.dist, b.dist), elev: L(a.elev, b.elev), azim: L(a.azim, b.azim), lookY: L(a.lookY, b.lookY) };
};

// ---------------- scene ----------------
export const makeCircuitBuilder = (p: Palette, camKeys: CameraKey[]): Builder => ({ renderer, pxH }) => {
  const scene = new THREE.Scene();
  scene.background = c(p.background);
  scene.fog = new THREE.FogExp2(c(p.fog), LOOK.fogDensity);
  scene.environment = buildEnv(renderer, p);
  scene.environmentIntensity = LOOK.envIntensity;
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 16 / 9, 0.1, 80);

  scene.add(new THREE.HemisphereLight(c(p.fill), c(p.background), 0.03));
  const key = new THREE.DirectionalLight(c(p.key), LOOK.keyIntensity);
  key.position.set(-3, 6, -6);
  scene.add(key);
  const under = new THREE.PointLight(c(p.under), LOOK.underIntensity, 0, 2);
  under.position.set(0.0, 0.25, 9.0);
  scene.add(under);
  const chipLight = new THREE.PointLight(c(p.rim), 0.0, 0, 2);
  chipLight.position.set(1.5, 2.4, 1.6);
  scene.add(chipLight);

  const noise = noiseTexture(0xabc);
  noise.repeat.set(1, 1);
  const noiseBig = noiseTexture(0xabd);
  noiseBig.repeat.set(3, 3);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.extent * 2.6, BOARD.extent * 2.6),
    new THREE.MeshStandardMaterial({ color: c(p.board), roughness: 0.8, metalness: 0.3 }),
  );
  void noiseBig;
  board.rotation.x = -Math.PI / 2;
  scene.add(board);

  // slabs
  const slabMat = new THREE.MeshStandardMaterial({ color: c(p.slab), roughness: 0.32, metalness: 0.65 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const slabs = new THREE.InstancedMesh(box, slabMat, LAYOUT.slabs.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  LAYOUT.slabs.forEach((s, i) => {
    m4.compose(new THREE.Vector3(s.x, s.h / 2, s.z), q, new THREE.Vector3(s.w, s.h, s.d));
    slabs.setMatrixAt(i, m4);
  });
  scene.add(slabs);
  // second layer: smaller blocks stacked on a share of the slabs (finer, stepped greeble)
  const sr = mulberry32(0x57ac);
  const top = LAYOUT.slabs.filter(() => sr() < 0.45);
  const slabs2 = new THREE.InstancedMesh(box, slabMat, top.length);
  top.forEach((s, i) => {
    const w = s.w * range(sr, 0.3, 0.75);
    const d = s.d * range(sr, 0.3, 0.75);
    const h = range(sr, 0.015, 0.06);
    m4.compose(new THREE.Vector3(s.x + range(sr, -1, 1) * (s.w - w) / 2, s.h + h / 2, s.z + range(sr, -1, 1) * (s.d - d) / 2), q, new THREE.Vector3(w, h, d));
    slabs2.setMatrixAt(i, m4);
  });
  scene.add(slabs2);
  // soft additive blue under-glow over the foreground board
  const gcv = document.createElement("canvas");
  gcv.width = gcv.height = 128;
  const gg = gcv.getContext("2d")!;
  const grad = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  gg.fillStyle = grad;
  gg.fillRect(0, 0, 128, 128);
  const glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gcv), color: c(p.under).multiplyScalar(LOOK.underGlow), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), glowMat);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.set(-1.1, 0.35, 3.1); // lower left of the chip, as in the reference
  scene.add(glowPlane);

  // glints: thin emissive bits along slab top edges (they shimmer)
  const gr = mulberry32(0x6117);
  const glintN = BOARD.glints;
  // irregular "energy leak" glints: flat additive patches with a seeded blob/streak texture
  const gcv2 = document.createElement("canvas");
  gcv2.width = 128;
  gcv2.height = 64;
  const g2 = gcv2.getContext("2d")!;
  g2.fillStyle = "black";
  g2.fillRect(0, 0, 128, 64);
  const gb = mulberry32(0x91a7);
  for (let k = 0; k < 14; k++) {
    const x = 20 + gb() * 88;
    const y = 14 + gb() * 36;
    const r = 3 + gb() * 12;
    const grd = g2.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(255,255,255,${0.5 + gb() * 0.5})`);
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g2.fillStyle = grd;
    g2.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g2.strokeStyle = "rgba(255,255,255,0.8)";
  g2.lineWidth = 1.5;
  for (let k = 0; k < 5; k++) {
    g2.beginPath();
    g2.moveTo(10 + gb() * 108, 10 + gb() * 44);
    g2.lineTo(10 + gb() * 108, 10 + gb() * 44);
    g2.stroke();
  }
  const glintGeo = new THREE.PlaneGeometry(1, 1);
  glintGeo.rotateX(-Math.PI / 2);
  const glints = new THREE.InstancedMesh(
    glintGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: new THREE.CanvasTexture(gcv2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    glintN,
  );
  const glintInfo: { k: number; ph: number }[] = [];
  for (let i = 0; i < glintN; i++) {
    const s = LAYOUT.slabs[Math.floor(gr() * LAYOUT.slabs.length)];
    const gw = Math.min(s.w, range(gr, 0.2, 0.8));
    const gd = Math.min(s.d, range(gr, 0.1, 0.4));
    const rq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), gr() < 0.5 ? 0 : Math.PI / 2);
    m4.compose(new THREE.Vector3(s.x + range(gr, -0.3, 0.3) * s.w, s.h + 0.003, s.z + range(gr, -0.3, 0.3) * s.d), rq, new THREE.Vector3(gw, 1, gd));
    glints.setMatrixAt(i, m4);
    glintInfo.push({ k: Math.pow(gr(), 2.2) * 1.4, ph: gr() });
  }
  const glintCol = c(p.trace);
  for (let i = 0; i < glintN; i++) glints.setColorAt(i, glintCol);
  scene.add(glints);

  // sparkle glints: tiny specular flashes on slab corners and trace edges that flicker in and out
  const sr2 = mulberry32(0x5a4c1e);
  const spPos: number[] = [];
  const spSeed: number[] = [];
  // only inside the sharp zone around the chip, so they read as crisp specular points, not bokeh
  // spread across the whole board: block edges and trace corners out to the frame edges
  const nearSlabs = LAYOUT.slabs.filter((s) => Math.hypot(s.x, s.z) < BOARD.extent * 0.9);
  const nearTraces = LAYOUT.traces;
  for (let i = 0; i < BOARD.sparkles; i++) {
    if (sr2() < 0.75) {
      const s = nearSlabs[Math.floor(sr2() * nearSlabs.length)];
      spPos.push(s.x + (sr2() < 0.5 ? -1 : 1) * s.w * 0.5, s.h + 0.004, s.z + (sr2() < 0.5 ? -1 : 1) * s.d * 0.5);
    } else {
      const t = nearTraces[Math.floor(sr2() * nearTraces.length)];
      const k = 1 + Math.floor(sr2() * (t.pts.length - 1));
      const [x0, z0] = t.pts[k - 1];
      const [x1, z1] = t.pts[k];
      const u = sr2();
      spPos.push(x0 + (x1 - x0) * u, 0.008, z0 + (z1 - z0) * u);
    }
    spSeed.push(sr2());
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute("position", new THREE.Float32BufferAttribute(spPos, 3));
  spGeo.setAttribute("aSeed", new THREE.Float32BufferAttribute(spSeed, 1));
  const spMat = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uTime: { value: 0 }, uScale: { value: 1 }, uMaxPx: { value: 14 * (pxH / 1080) }, uMinPx: { value: 6 * (pxH / 1080) }, uPx: { value: 14 * (pxH / 1080) }, uK: { value: pxH / 1080 }, uNear: { value: 0 }, uFar: { value: 1e6 }, uSize: { value: LOOK.sparkleSize }, uColor: { value: c(p.sparkle) }, uGain: { value: LOOK.sparkleGain } },
    ]),
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime; uniform float uScale; uniform float uSize; uniform float uMaxPx; uniform float uMinPx; uniform float uNear; uniform float uFar;
      varying float vI;
      #include <fog_pars_vertex>
      void main() {
        float period = 1.2 + 3.8 * fract(aSeed * 91.7);
        float dur = 0.25 + 0.35 * fract(aSeed * 37.3);
        float x = mod(uTime + period * fract(aSeed * 13.1), period);
        float env = x < dur ? pow(sin(3.14159265 * x / dur), 2.0) : 0.0;
        vI = env * (0.45 + 0.55 * fract(aSeed * 71.3));
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        // size clamped to [uMinPx, uMaxPx]: never sub-sampled (no temporal aliasing as the camera
        // moves) and never a large blob; sprites enlarged to the minimum are dimmed to keep energy
        // fixed sprite size in pixels with a glint shape defined in pixels (see fragment), so the
        // core is never sub-pixel: no brightness aliasing as the camera moves the point across
        // the pixel grid. Distant sparkles are dimmed by their natural projected size.
        float natural = uScale * uSize / -mvPosition.z;
        float ps = uMaxPx;
        vI *= min(1.0, (natural * natural) / (uMinPx * uMinPx));
        // fade out in the depth-of-field near field (in front of the focus band), where one bright
        // point would be dilated into a large disc
        vI *= smoothstep(uNear * 0.8, uNear, -mvPosition.z);
        // and in the far field behind it, where the same point would bloom into a round bokeh orb
        vI *= 1.0 - smoothstep(uFar, uFar * 1.2, -mvPosition.z);
        gl_PointSize = env > 0.0 ? ps : 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uGain; uniform float uPx; uniform float uK;
      varying float vI;
      #include <fog_pars_fragment>
      void main() {
        // shape in pixel units (uPx = sprite size in px; uK = px per 1080p px)
        vec2 qp = (gl_PointCoord - 0.5) * uPx / uK;
        float core = exp(-dot(qp, qp) / (2.0 * 1.0 * 1.0));
        // elongated specular glint: a tight core and a short horizontal streak
        float streak = exp(-qp.y * qp.y / (2.0 * 0.7 * 0.7)) * exp(-abs(qp.x) / 2.2);
        float a = (0.5 * core + streak) * vI;
        if (a < 0.003) discard;
        gl_FragColor = vec4(uColor * uGain * a, 1.0);
        #include <fog_fragment>
      }`,
  });
  spMat.uniforms.uScale.value = pxH / (2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2));
  scene.add(new THREE.Points(spGeo, spMat));

  // traces + vias
  const traces = buildTraceMesh(p);
  scene.add(traces);
  const viaGeo = new THREE.RingGeometry(0.035, 0.065, 20);
  viaGeo.rotateX(-Math.PI / 2);
  const vias = new THREE.InstancedMesh(viaGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), LAYOUT.traces.length);
  const tcol = new THREE.Color();
  LAYOUT.traces.forEach((t, i) => {
    const [x, z] = t.pts[t.pts.length - 1];
    m4.compose(new THREE.Vector3(x, 0.006, z), q, new THREE.Vector3(1, 1, 1));
    vias.setMatrixAt(i, m4);
    vias.setColorAt(i, tcol.copy(c(p.trace)).multiplyScalar(LOOK.traceBase * t.base * 0.3));
  });
  scene.add(vias);

  // chip
  const substrate = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.1, 2.4, 2, 0.03), new THREE.MeshStandardMaterial({ color: c("#0d131a"), roughness: 0.5, metalness: 0.4 }));
  substrate.position.y = 0.05;
  scene.add(substrate);
  const socket = new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.08, 2.25, 2, 0.04), new THREE.MeshStandardMaterial({ color: c("#141b24"), roughness: 0.4, metalness: 0.6 }));
  socket.position.y = 0.14;
  scene.add(socket);
  const lidNoise = noiseTexture(0x11d);
  void lidNoise;
  const lidMat = new THREE.MeshPhysicalMaterial({ color: c(p.lid), metalness: 0.9, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 1.0 });
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.3, 2.0, 6, 0.12), lidMat);
  lid.position.y = 0.33;
  scene.add(lid);
  const rimMat = new THREE.MeshBasicMaterial({ color: c(p.rim).multiplyScalar(LOOK.rimGain) });
  const rimTop = new THREE.Mesh(ringFrame(2.0, 1.975, 0.12, 0.008), rimMat);
  rimTop.position.y = 0.474;
  scene.add(rimTop);
  const rimBase = new THREE.Mesh(ringFrame(2.06, 2.04, 0.1, 0.008), new THREE.MeshBasicMaterial({ color: c(p.rim).multiplyScalar(LOOK.rimGain * 0.5) }));
  rimBase.position.y = 0.19;
  scene.add(rimBase);
  const tabMat = new THREE.MeshStandardMaterial({ color: c("#9aa6b2"), roughness: 0.35, metalness: 0.8 });
  for (const [x, z, w, d] of [[-0.55, 1.08, 0.42, 0.14], [1.08, 0.45, 0.14, 0.42]] as const) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), tabMat);
    t.position.set(x, 0.18, z);
    scene.add(t);
  }
  // pads around the chip
  const padN = 4 * 14;
  const pads = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: c("#10161d"), roughness: 0.5, metalness: 0.6 }), padN);
  let pi = 0;
  for (let s = 0; s < 4; s++) for (let k = 0; k < 14; k++) {
    const a = -0.95 + (k * 1.9) / 13;
    const [x, z] = s === 0 ? [a, 1.3] : s === 1 ? [a, -1.3] : s === 2 ? [1.3, a] : [-1.3, a];
    m4.compose(new THREE.Vector3(x, 0.1, z), q, new THREE.Vector3(s < 2 ? 0.05 : 0.12, 0.02, s < 2 ? 0.12 : 0.05));
    pads.setMatrixAt(pi++, m4);
  }
  scene.add(pads);

  const look = { ...LOOK.post, dof: { ...LOOK.post.dof } };
  const tgt = new THREE.Vector3();
  const traceU = (traces.material as THREE.ShaderMaterial).uniforms;
  const update = (frame: number) => {
    const tSec = frame / FPS;
    const k = camAt(camKeys, tSec, true);
    const el = THREE.MathUtils.degToRad(k.elev);
    const az = THREE.MathUtils.degToRad(k.azim);
    tgt.set(0, k.lookY, 0);
    camera.position.set(Math.cos(el) * Math.sin(az) * k.dist, Math.sin(el) * k.dist + k.lookY, Math.cos(el) * Math.cos(az) * k.dist);
    camera.lookAt(tgt);
    look.dof.focusDistance = camera.position.distanceTo(new THREE.Vector3(0, 0.3, 0));
    traceU.uTime.value = tSec;
    spMat.uniforms.uTime.value = tSec;
    const lr = LOOK.liftRamp;
    const lu = Math.min(1, tSec / lr.seconds);
    const ls = lr.from + (lr.to - lr.from) * lu * lu * (3 - 2 * lu);
    look.lift = [LOOK.post.lift[0] * ls, LOOK.post.lift[1] * ls, LOOK.post.lift[2] * ls];
    spMat.uniforms.uNear.value = look.dof.focusDistance - look.dof.focusRange * 0.5;
    spMat.uniforms.uFar.value = look.dof.focusDistance + look.dof.focusRange * 0.5;
    for (let i = 0; i < glintN; i++) {
      const g = glintInfo[i];
      const tw = 0.55 + 0.45 * Math.sin(6.2831853 * (tSec / (3 + 5 * g.ph) + g.ph * 7));
      // smooth shimmer (interpolated hash), no hard frame-to-frame switching
      const ft = tSec * 2 + g.ph * 50;
      const h0 = hash01(i * 131 + Math.floor(ft));
      const h1 = hash01(i * 131 + Math.floor(ft) + 1);
      const u = ft - Math.floor(ft);
      const flick = 1 + 0.4 * (h0 + (h1 - h0) * u * u * (3 - 2 * u));
      glints.setColorAt(i, tcol.copy(glintCol).multiplyScalar(LOOK.glintGain * g.k * tw * flick));
    }
    glints.instanceColor!.needsUpdate = true;
  };
  void DURATION_IN_FRAMES;
  return { scene, camera, look, update: (f) => update(f) };
};
