// Procedural circuit board with a central chip. Traces are routed on a grid with 45° bends,
// carry frame-driven light pulses (HDR, so bloom picks them up), and end in vias. Raised slabs
// fill the board; the camera follows a keyframed orbit path.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Builder } from "../engine/Stage";
import type { Post } from "../engine/post";
import { mulberry32, range, Rng } from "../engine/random";
import { BOARD, CAMERA_FOV, CameraKey, DURATION_IN_FRAMES, FPS, Palette, TIMING } from "../config";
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
attribute vec2 aAcross; // x: -1/+1 across the trace, y: -1/+1 at the segment start/end
attribute vec2 aNrm; // unit normal of the segment in the board plane (x, z)
attribute vec2 aTan; // unit tangent of the segment in the board plane (x, z)
uniform float uHalfW; // half width of a trace (world units)
uniform float uPxWorld; // world size of one output pixel at distance 1
uniform float uMinPx; // minimum half width in output pixels
varying float vDist;
varying float vLen;
varying float vBase;
varying float vSeed;
varying vec2 vAcross;
varying float vRad;
varying float vGain;
#include <fog_pars_vertex>
void main() {
  vDist = aDist; vLen = aLen; vBase = aBase; vSeed = aSeed; vAcross = aAcross; vRad = length(position.xz);
  // position is the centre line; widen to at least uMinPx pixels, and dim by the same factor so
  // a far trace keeps its total brightness (no beading or crawling at 720p)
  float depth = max(0.1, -(modelViewMatrix * vec4(position, 1.0)).z);
  float w = max(uHalfW, uMinPx * uPxWorld * depth);
  vGain = uHalfW / w;
  vec3 p = position + vec3(aNrm.x, 0.0, aNrm.y) * aAcross.x * w + vec3(aTan.x, 0.0, aTan.y) * aAcross.y * w;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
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
uniform float uTailLen;
uniform float uHeadLen;
uniform vec3 uCyan;
varying float vDist;
varying float vLen;
varying float vBase;
varying float vSeed;
varying vec2 vAcross;
varying float vRad;
varying float vGain;
#include <fog_pars_fragment>
float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main() {
  // each trace breathes slowly on its own seeded rhythm (no shared surge: never a synchronised wave)
  float breathe = 0.75 + 0.25 * sin(6.2831853 * (uTime / (6.0 + 6.0 * vSeed) + vSeed * 3.1));
  float a = abs(vAcross.x);
  // dark metal set into the board, with a faint blue edge
  float edge = smoothstep(0.15, 0.85, a);
  vec3 base = uMetal + uTrace * uBase * vBase * breathe * edge;
  vec3 col = vec3(0.0);
  float guide = 0.0;
  // light pulses following the trace exactly: toward the chip (inward) or away from it (outward),
  // each with its own seeded speed, period and phase, so activity is steady but never in step
  for (int i = 0; i < ${LOOK.pulsesPerTrace}; i++) {
    float fi = float(i);
    float s = h11(vSeed * 97.0 + fi * 13.7);
    float speed = mix(uSpeed.x, uSpeed.y, s);
    float period = vLen / speed + 2.0 + 8.0 * h11(vSeed * 31.0 + fi);
    float tt = mod(uTime + period * h11(vSeed * 7.0 + fi * 3.3), period);
    float inward = step(0.5, h11(vSeed * 61.0 + fi * 7.9));
    float head = mix(tt * speed, vLen - tt * speed, inward);
    // signed distance along the direction of travel (negative = behind the head)
    float along = mix(vDist - head, head - vDist, inward);
    float isSpark = step(h11(vSeed * 51.0 + fi * 5.1), uSparkFrac);
    // a bright round head (2-3x the start of the tail) and an exponentially fading tail
    float headG = exp(-(along * along) / (uHeadLen * uHeadLen));
    float tail = along < 0.0 ? 0.38 * exp(along / uTailLen) : 0.0;
    tail += headG;
    // fade in/out at the trace ends so no pulse pops on or off
    float ends = smoothstep(0.0, 0.08, vDist) * smoothstep(0.0, 0.08, vLen - vDist);
    vec3 pc = mix(uCyan, uHot, clamp(headG, 0.0, 1.0) * 0.8); // cyan pulse, near-white head
    pc = mix(pc, mix(uSpark, uHot, 0.45), isSpark);
    col += pc * tail * ends * uPulse * (0.7 + 0.3 * s);
    // the trace itself glows faintly around a passing pulse, so its path stays readable
    guide += exp(-abs(along) / 0.45) * ends;
  }
  // edges are lit hardest near the chip; pulses stay bright everywhere
  float nearChip = mix(1.2, 0.3, smoothstep(1.4, 7.5, vRad));
  float core = 1.0 - smoothstep(0.0, 0.85, a);
  // far pulses fade out: on the blurred far board their traces are barely visible
  float farFade = mix(1.0, 0.12, smoothstep(5.0, 11.0, vRad));
  vec3 path = uTrace * 0.32 * min(guide, 1.0) * edge * farFade;
  gl_FragColor = vec4((base * nearChip + path + col * core * farFade) * vGain, 1.0);
  #include <fog_fragment>
}`;

// 04 (orbit) only: stronger, longer pulses near the chip; far pulses fade earlier and further
const orbitTraceFrag = (src: string) => {
  const t = LOOK.orbitTweaks;
  const a = "    float tail = along < 0.0 ? 0.38 * exp(along / uTailLen) : 0.0;";
  const b = "    col += pc * tail * ends * uPulse * (0.7 + 0.3 * s);";
  const f = "  float farFade = mix(1.0, 0.12, smoothstep(5.0, 11.0, vRad));";
  for (const x of [a, b, f]) if (!src.includes(x)) throw new Error("orbit trace patch: shader changed");
  const nb = `mix(${t.nearBoost.toFixed(3)}, 1.0, smoothstep(2.4, 4.5, vRad))`;
  return src
    .replace(a, `    float tail = along < 0.0 ? 0.38 * exp(along / (uTailLen * ${nb})) : 0.0;`)
    .replace(b, `    col += pc * tail * ends * uPulse * (0.7 + 0.3 * s) * ${nb};`)
    .replace(f, "  float farFade = mix(1.0, 0.06, smoothstep(4.0, 9.0, vRad));");
};

const buildTraceMesh = (p: Palette, pxH: number, orbit = false) => {
  const pos: number[] = [];
  const dist: number[] = [];
  const len: number[] = [];
  const base: number[] = [];
  const seed: number[] = [];
  const across: number[] = [];
  const nrm: number[] = [];
  const tan: number[] = [];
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
      const v = pos.length / 3;
      pos.push(x0, y, z0, x0, y, z0, x1, y, z1, x1, y, z1);
      dist.push(acc, acc, acc + sl, acc + sl);
      for (let k = 0; k < 4; k++) {
        len.push(L);
        base.push(tr.base);
        seed.push(tr.seed);
        nrm.push(-tz, tx);
        tan.push(tx, tz);
      }
      // across (-1/+1) and along (-1 at the start, +1 at the end: corners overlap by one width)
      across.push(-1, -1, 1, -1, 1, 1, -1, 1);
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
  g.setAttribute("aNrm", new THREE.Float32BufferAttribute(nrm, 2));
  g.setAttribute("aTan", new THREE.Float32BufferAttribute(tan, 2));
  g.computeBoundingSphere();
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    vertexShader: traceVert,
    fragmentShader: orbit ? orbitTraceFrag(traceFrag) : traceFrag,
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
        uBase: { value: orbit ? LOOK.traceBase * LOOK.orbitTweaks.traceBase : LOOK.traceBase },
        uPulse: { value: orbit ? LOOK.pulseGain * LOOK.orbitTweaks.pulseGain : LOOK.pulseGain },
        uSparkFrac: { value: LOOK.warmPulseFraction },
        uSpeed: { value: new THREE.Vector2(TIMING.pulseSpeed[0], TIMING.pulseSpeed[1]) },
        uTailLen: { value: orbit ? LOOK.pulseTail * LOOK.orbitTweaks.pulseTail : LOOK.pulseTail },
        uCyan: { value: c(LOOK.pulseCyan) },
        uHalfW: { value: W },
        uPxWorld: { value: (2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2)) / pxH },
        uMinPx: { value: 1.3 },
        uHeadLen: { value: LOOK.pulseHeadLen },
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

// ---------------- V2 helpers ----------------
// Subtle roughness variation for component bodies: values stay in a narrow range (no near-zero
// texels, which would act as tiny mirrors and sparkle into big bokeh discs in the foreground).
const subtleRoughness = (seed: number) => {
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
    const v = 0.86 + 0.02 * a + 0.02 * b + 0.06 * r();
    const o = (y * size + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.round(v * 255);
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
// Heat-spreader texture for the lid top (canvas, seeded): fine brushed streaks, a faint embossed
// square and small etched generic lettering. Returns a height map (bump) and a roughness map.
const lidTextures = () => {
  const S = 1024;
  const r = mulberry32(0x11d5);
  const mk = () => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    return cv;
  };
  // height
  const hc = mk();
  const h = hc.getContext("2d")!;
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, S, S);
  for (let i = 0; i < 6000; i++) {
    // brushed: fine, even horizontal streaks across the whole lid (start anywhere, run off both
    // edges, so the density is uniform)
    const y = r() * S;
    const len = 300 + r() * 700;
    const x = r() * (S + len) - len;
    const v = 128 + (r() - 0.5) * 16;
    h.strokeStyle = `rgba(${v},${v},${v},0.3)`;
    h.lineWidth = 0.5 + r() * 0.6;
    h.beginPath();
    h.moveTo(x, y);
    h.lineTo(x + len, y + (r() - 0.5) * 1.0);
    h.stroke();
  }
  // faint embossed square (raised inner field with a soft chamfer)
  const inset = S * 0.17;
  for (let k = 0; k < 10; k++) {
    h.strokeStyle = `rgba(${150 - k * 2},${150 - k * 2},${150 - k * 2},0.22)`;
    h.lineWidth = 3;
    h.strokeRect(inset + k * 1.5, inset + k * 1.5, S - 2 * inset - k * 3, S - 2 * inset - k * 3);
  }
  // etched generic lettering (no real brands) and a pin-1 dot
  h.fillStyle = "rgb(96,96,96)";
  h.textAlign = "left";
  h.font = "600 58px monospace";
  h.fillText("XQ-7740 A", inset + 40, inset + 110);
  h.font = "500 40px monospace";
  h.fillText("2604-B3  0.9V", inset + 40, inset + 175);
  h.fillText("LOT 7C19K", inset + 40, inset + 230);
  h.beginPath();
  h.arc(S - inset - 70, S - inset - 70, 22, 0, Math.PI * 2);
  h.fill();
  // roughness: matte field, the etched marks a little rougher, slight blotches
  const rc = mk();
  const g = rc.getContext("2d")!;
  g.drawImage(hc, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(160,160,160,0.0)";
  const hTex = new THREE.CanvasTexture(hc);
  const rTex = new THREE.CanvasTexture(rc);
  for (const t of [hTex, rTex]) {
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  }
  return { hTex, rTex };
};

// Environment used only by the lid: a soft cool card whose reflection slides across the top.
const buildLidEnv = (renderer: THREE.WebGLRenderer, p: Palette) => {
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { a: { value: c(p.background) }, b: { value: c(p.fill) } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
        fragmentShader: "uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(a, b, clamp(vP.y*0.8+0.2,0.0,1.0))*0.5, 1.0);} ",
      }),
    ),
  );
  const card = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshBasicMaterial({ color: c(p.key).multiplyScalar(6.0), side: THREE.DoubleSide }));
  card.position.set(0, 10, -10);
  card.lookAt(0, 0, 0);
  envScene.add(card);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.8), new THREE.MeshBasicMaterial({ color: c(p.rim).multiplyScalar(1.6), side: THREE.DoubleSide }));
  strip.position.set(0, 12, -4);
  strip.lookAt(0, 0, 0);
  envScene.add(strip);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(envScene, 0.05).texture;
  pm.dispose();
  return tex;
};

// Slab material: dark component bodies with crisp bevel highlights and fine surface texture.
// The bevel is shaded, not modelled: near a box edge the normal tilts outward (by world-space
// distance to the edge), so the edges catch the light like a small chamfer at any slab size.
// uNear: depth (camera units) where the focus band starts; components in front of it are darkened
const slabNearU = { value: 8.0 };
const slabFarU = { value: 12.0 };
const slabMaterial = (color: THREE.Color, tex: THREE.Texture) => {
  // roughness 0.32-0.4 with subtle variation (V1: 0.32 flat)
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.65, roughnessMap: tex });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNear = slabNearU;
    sh.uniforms.uFar = slabFarU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nvarying vec3 vScl;\nvarying vec3 vObjN;\nvarying float vDepth;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvDepth = -mvPosition.z;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvLocal = position;\nvObjN = normal;\nvScl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nvarying vec3 vScl;\nvarying vec3 vObjN;\nvarying float vDepth;\nuniform float uNear;\nuniform float uFar;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  // far block tops: rough, so the key light makes no field of glints in the far blur\n  roughnessFactor = mix(roughnessFactor, 0.85, smoothstep(uFar, uFar + 4.0, vDepth));")
      .replace("#include <color_fragment>", "#include <color_fragment>\n  // defocused foreground stays dark (its glints would bloom into big bokeh discs)\n  diffuseColor.rgb *= 1.0 - 0.8 * smoothstep(uNear + 0.5, uNear - 2.0, vDepth);")
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
        {
          vec3 an = abs(vObjN);
          // distances (world units) to the face's edges along its two in-plane axes
          vec3 dEdge = (0.5 - abs(vLocal)) * vScl;
          vec3 sgn = sign(vLocal);
          float bw = 0.024;
          float farK = 1.0 - smoothstep(uFar, uFar + 5.0, vDepth); // no bevel glints in the far blur
          vec3 n = vObjN;
          if (an.y > 0.5) {
            n += farK * ((1.0 - smoothstep(0.0, bw, dEdge.x)) * vec3(sgn.x, 0.0, 0.0) + (1.0 - smoothstep(0.0, bw, dEdge.z)) * vec3(0.0, 0.0, sgn.z));
          } else if (an.x > 0.5) {
            n += (1.0 - smoothstep(0.0, bw, dEdge.y)) * vec3(0.0, sgn.y, 0.0) + (1.0 - smoothstep(0.0, bw, dEdge.z)) * vec3(0.0, 0.0, sgn.z);
          } else {
            n += (1.0 - smoothstep(0.0, bw, dEdge.y)) * vec3(0.0, sgn.y, 0.0) + (1.0 - smoothstep(0.0, bw, dEdge.x)) * vec3(sgn.x, 0.0, 0.0);
          }
          // corners: limit the combined tilt so highlights run along edges instead of pooling at corners
          vec3 tilt = n - vObjN;
          if (length(tilt) > 0.9) n = vObjN + normalize(tilt) * 0.9;
          // instances are axis-aligned and unrotated, so object directions are world directions
          normal = normalize((viewMatrix * vec4(normalize(n), 0.0)).xyz);
        }`,
      );
  };
  return m;
};

const softSprite = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.4)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};

// ---------------- scene ----------------
// orbit: the camera circles the chip (04 variant). Camera-facing details then follow the camera
// instead of being placed for the V1 push-in view.
export const makeCircuitBuilderV2 = (p: Palette, camKeys: CameraKey[], orbit = false): Builder => ({ renderer, pxH }) => {
  const scene = new THREE.Scene();
  scene.background = c(p.background);
  scene.fog = new THREE.FogExp2(c(p.fog), LOOK.fogDensity);
  scene.environment = buildEnv(renderer, p);
  scene.environmentIntensity = LOOK.envIntensity;
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 16 / 9, 0.1, 80);
  scene.add(camera);

  scene.add(new THREE.HemisphereLight(c(p.fill), c(p.background), 0.03));
  const key = new THREE.DirectionalLight(c(p.key), LOOK.keyIntensity);
  key.position.set(-3, 6, -6);
  scene.add(key);
  const under = new THREE.PointLight(c(p.under), LOOK.underIntensity * 0.35, 0, 2);
  under.position.set(0.0, 0.25, 9.0);
  scene.add(under);
  // cool rim from behind the chip: catches the lid bevel and the package edges
  const chipRim = new THREE.DirectionalLight(c(p.rim), 1.1);
  chipRim.position.set(2, 3, -6);
  scene.add(chipRim);

  const noise = noiseTexture(0xabc);
  noise.repeat.set(1, 1);
  const boardTex = noiseTexture(0xabd);
  boardTex.repeat.set(24, 24);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.extent * 2.6, BOARD.extent * 2.6),
    new THREE.MeshStandardMaterial({ color: c(p.board), roughness: 0.8, metalness: 0.3, bumpMap: boardTex, bumpScale: 0.3 }),
  );
  board.rotation.x = -Math.PI / 2;
  scene.add(board);

  // slabs (components) with shaded bevels and fine surface texture
  const slabTex = subtleRoughness(0xabe);
  const slabMat = slabMaterial(c(p.slab), slabTex);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const slabs = new THREE.InstancedMesh(box, slabMat, LAYOUT.slabs.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  LAYOUT.slabs.forEach((s, i) => {
    m4.compose(new THREE.Vector3(s.x, s.h / 2, s.z), q, new THREE.Vector3(s.w, s.h, s.d));
    slabs.setMatrixAt(i, m4);
  });
  scene.add(slabs);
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

  // pin rows on a share of the components (IC-style leads along the two long sides)
  const pr = mulberry32(0x9105);
  const pinM: THREE.Matrix4[] = [];
  for (const s of LAYOUT.slabs) {
    // foreground components (towards the camera, in focus) get pin rows more often
    const fg = s.x * 0.54 + s.z * 0.84;
    const rr = Math.hypot(s.x, s.z);
    const share = orbit ? (rr > 1.8 && rr < 5.5 ? 0.6 : 0.22) : fg > 1.8 && fg < 5.5 && rr < 6 ? 0.8 : 0.22;
    if (s.h > 0.17 || Math.max(s.w, s.d) < 0.3 || Math.max(s.w, s.d) > 1.6 || pr() > share) continue;
    const alongX = s.w >= s.d;
    const L = alongX ? s.w : s.d;
    const n = Math.max(3, Math.floor((L - 0.06) / 0.055));
    for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
      const a = -L / 2 + 0.03 + ((k + 0.5) * (L - 0.06)) / n;
      const off = (alongX ? s.d : s.w) / 2 + 0.018;
      const x = alongX ? s.x + a : s.x + side * off;
      const z = alongX ? s.z + side * off : s.z + a;
      pinM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.012, z), q, alongX ? new THREE.Vector3(0.022, 0.016, 0.04) : new THREE.Vector3(0.04, 0.016, 0.022)));
    }
  }
  const pins = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: c("#3e4650"), roughness: 0.48, metalness: 0.85 }), pinM.length);
  pinM.forEach((m, i) => pins.setMatrixAt(i, m));
  scene.add(pins);

  // tiny solder pads: at trace ends and in small clusters next to components
  const padR = mulberry32(0x50de);
  const padM: THREE.Matrix4[] = [];
  for (const t of LAYOUT.traces) {
    const [x, z] = t.pts[t.pts.length - 1];
    padM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.003, z), q, new THREE.Vector3(0.075, 0.004, 0.075)));
  }
  for (const s of LAYOUT.slabs) {
    if (padR() > 0.18) continue;
    const n = 2 + Math.floor(padR() * 5);
    const vert = padR() < 0.5;
    const x0 = s.x + (padR() < 0.5 ? -1 : 1) * (s.w / 2 + 0.06);
    const z0 = s.z + (padR() < 0.5 ? -1 : 1) * (s.d / 2 + 0.06);
    for (let k = 0; k < n; k++) {
      const x = vert ? x0 : x0 + k * 0.06;
      const z = vert ? z0 + k * 0.06 : z0;
      padM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.003, z), q, new THREE.Vector3(0.035, 0.004, 0.035)));
    }
  }
  const pads2 = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: c("#3c444e"), roughness: 0.5, metalness: 0.9 }), padM.length);
  padM.forEach((m, i) => pads2.setMatrixAt(i, m));
  scene.add(pads2);

  // soft additive blue under-glow over the foreground board (as V1)
  const glowTex = softSprite();
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: c(p.under).multiplyScalar(LOOK.underGlow * (orbit ? LOOK.orbitTweaks.underGlow : 1)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), glowMat);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.set(-1.1, 0.35, 3.1);
  scene.add(glowPlane);

  // traces + vias
  const traces = buildTraceMesh(p, pxH, orbit);
  scene.add(traces);
  const viaGeo = new THREE.RingGeometry(0.035, 0.065, 20);
  viaGeo.rotateX(-Math.PI / 2);
  const vias = new THREE.InstancedMesh(viaGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), LAYOUT.traces.length);
  const tcol = new THREE.Color();
  LAYOUT.traces.forEach((t, i) => {
    const [x, z] = t.pts[t.pts.length - 1];
    m4.compose(new THREE.Vector3(x, 0.007, z), q, new THREE.Vector3(1, 1, 1));
    vias.setMatrixAt(i, m4);
    vias.setColorAt(i, tcol.copy(c(p.trace)).multiplyScalar(LOOK.traceBase * t.base * 0.3));
  });
  scene.add(vias);

  // a few static glowing nodes at trace junctions (bends of lit traces near the chip)
  const nr = mulberry32(0x40de);
  const cand: [number, number][] = [];
  for (const t of LAYOUT.traces) {
    if (t.stray || t.base < 0.45) continue;
    for (let k = 1; k < t.pts.length - 1; k++) {
      const [x, z] = t.pts[k];
      const r = Math.hypot(x, z);
      if (r > 1.8 && r < 7.5) cand.push([x, z]);
    }
  }
  const nodeGeo = new THREE.CircleGeometry(0.028, 16);
  nodeGeo.rotateX(-Math.PI / 2);
  const nodeN = orbit ? LOOK.orbitTweaks.nodes : LOOK.nodes;
  const nodes = new THREE.InstancedMesh(nodeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), nodeN);
  for (let i = 0; i < nodeN; i++) {
    const [x, z] = cand[Math.floor(nr() * cand.length)];
    m4.compose(new THREE.Vector3(x, 0.008, z), q, new THREE.Vector3(1, 1, 1));
    nodes.setMatrixAt(i, m4);
    if (orbit) nodes.setColorAt(i, tcol.copy(c(LOOK.pulseCyan)).multiplyScalar(LOOK.orbitTweaks.nodeGain * (0.6 + 0.4 * nr())));
    else nodes.setColorAt(i, tcol.copy(c(p.traceHot)).lerp(c(p.trace), 0.35).multiplyScalar(LOOK.nodeGain * (0.6 + 0.4 * nr())));
  }
  scene.add(nodes);

  // a sparse handful of soft out-of-focus specks far behind the chip (depth)
  const spR = mulberry32(0x5bec);
  const spGeo = new THREE.BufferGeometry();
  const spPos: number[] = [];
  const spCol: number[] = [];
  for (let i = 0; i < LOOK.specks; i++) {
    const ang = range(spR, -1.1, 0.9);
    const rad = range(spR, 9, 16);
    spPos.push(Math.sin(ang) * rad - 2, range(spR, 0.3, 1.8), -Math.cos(ang) * rad - 1);
    const k = LOOK.speckGain * range(spR, 0.4, 1.0);
    const col = c(spR() < 0.8 ? p.trace : p.traceHot).multiplyScalar(k);
    spCol.push(col.r, col.g, col.b);
  }
  spGeo.setAttribute("position", new THREE.Float32BufferAttribute(spPos, 3));
  spGeo.setAttribute("color", new THREE.Float32BufferAttribute(spCol, 3));
  scene.add(new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 0.22, map: softSprite(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));

  // chip package
  const substrate = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.1, 2.4, 3, 0.03), new THREE.MeshStandardMaterial({ color: c("#0d131a"), roughness: 0.45, metalness: 0.5 }));
  substrate.position.y = 0.05;
  scene.add(substrate);
  const socket = new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.08, 2.25, 3, 0.04), new THREE.MeshStandardMaterial({ color: c("#141b24"), roughness: 0.35, metalness: 0.7 }));
  socket.position.y = 0.14;
  scene.add(socket);
  // lid: dark fine-brushed heat spreader with a faint embossed square and etched lettering;
  // bevelled edges catch the light, and a soft reflection slides across the top over the clip
  const { hTex, rTex } = lidTextures();
  const lidEnv = buildLidEnv(renderer, p);
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: c(orbit ? LOOK.orbitTweaks.lidColor : "#3a4048"),
    metalness: 0.9,
    roughness: 0.36,
    roughnessMap: rTex,
    bumpMap: hTex,
    bumpScale: 1.0,
    envMap: lidEnv,
    envMapIntensity: LOOK.lidReflection * (orbit ? LOOK.orbitTweaks.lidReflection : 1),
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.3, 2.0, 8, 0.1), lidMat);
  lid.position.y = 0.33;
  scene.add(lid);
  // V2: no separate emissive rim ring (it floated outside the rounded lid); the bevel catches the light
  // faint cool edge light around the package (HDR, picked up by the bloom)
  const edgeCol = c(LOOK.edgeLightColor);
  // soft cool glow field around the package (falls off with distance from its edge; no hard line)
  const edgeGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { col: { value: edgeCol.clone().multiplyScalar(LOOK.edgeLightGain * (orbit ? LOOK.orbitTweaks.edgeLight : 1)) } },
      vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
      fragmentShader: `uniform vec3 col; varying vec2 vP;
        float sdRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        void main(){ float d = sdRoundBox(vP, vec2(1.2), 0.04); float g = d < 0.0 ? 0.0 : exp(-d / 0.07) * 0.8 + exp(-d / 0.25) * 0.2; g *= 1.0 - smoothstep(1.25, 1.65, max(abs(vP.x), abs(vP.y))); gl_FragColor = vec4(col * g, 1.0); }`,
    }),
  );
  edgeGlow.rotation.x = -Math.PI / 2;
  edgeGlow.position.y = 0.011;
  scene.add(edgeGlow);
  // cool light from the camera side, low: the lid's front walls and bevel catch the edge light
  const wallLight = new THREE.PointLight(edgeCol, LOOK.wallLight, 0, 2);
  wallLight.position.set(1.4, 0.12, 2.1);
  scene.add(wallLight);
  // soft halo on the board around the package
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: glowTex, color: edgeCol.clone().multiplyScalar(LOOK.edgeHalo * (orbit ? LOOK.orbitTweaks.edgeLight : 1)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.012;
  scene.add(halo);
  const tabMat = new THREE.MeshStandardMaterial({ color: c("#3c444e"), roughness: 0.4, metalness: 0.8 });
  for (const [x, z, w, d] of [[-0.55, 1.08, 0.42, 0.14], [1.08, 0.45, 0.14, 0.42]] as const) {
    if (orbit && LOOK.orbitTweaks.noCornerParts) continue; // 04: no corner parts on the substrate
    if (orbit) {
      // SMD capacitor: dark body with metallic end caps (along the long axis)
      const along = w > d;
      const L = along ? w : d;
      const body = new THREE.Mesh(new THREE.BoxGeometry(along ? L * 0.6 : w, 0.07, along ? d : L * 0.6), new THREE.MeshStandardMaterial({ color: c("#15181c"), roughness: 0.55, metalness: 0.2 }));
      body.position.set(x, 0.175, z);
      scene.add(body);
      for (const e of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(along ? L * 0.2 : w, 0.075, along ? d : L * 0.2), tabMat);
        cap.position.set(x + (along ? e * L * 0.4 : 0), 0.177, z + (along ? 0 : e * L * 0.4));
        scene.add(cap);
      }
      continue;
    }
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), tabMat);
    t.position.set(x, 0.18, z);
    scene.add(t);
  }
  const padN = 4 * 14;
  // 04: the package pins get a tin finish (03: dark pads, unchanged)
  const pads = new THREE.InstancedMesh(box, orbit ? new THREE.MeshStandardMaterial({ color: c("#6a727c"), roughness: 0.32, metalness: 1.0 }) : new THREE.MeshStandardMaterial({ color: c("#10161d"), roughness: 0.5, metalness: 0.6 }), padN);
  let pi = 0;
  for (let s = 0; s < 4; s++) for (let k = 0; k < 14; k++) {
    const a = -0.95 + (k * 1.9) / 13;
    const [x, z] = s === 0 ? [a, 1.3] : s === 1 ? [a, -1.3] : s === 2 ? [1.3, a] : [-1.3, a];
    m4.compose(new THREE.Vector3(x, 0.1, z), q, new THREE.Vector3(s < 2 ? 0.05 : 0.12, 0.02, s < 2 ? 0.12 : 0.05));
    pads.setMatrixAt(pi++, m4);
  }
  scene.add(pads);

  // cool depth haze over the far board: a screen-space vertical gradient (strongest at the top
  // of the frame, where the board is farthest), attached to the camera, drawn last
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { col: { value: c(p.fill).multiplyScalar(LOOK.hazeTop) } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform vec3 col; varying vec2 vUv; void main(){ float t = smoothstep(0.35, 1.0, vUv.y); gl_FragColor = vec4(col * t * t, 1.0); }",
    }),
  );
  haze.frustumCulled = false;
  haze.renderOrder = 999;
  scene.add(haze);

  const look = { ...LOOK.post, dof: { ...LOOK.post.dof } };
  if (orbit) look.bloom = { ...look.bloom, ...LOOK.orbitTweaks.bloom }; // a wider soft halo
  const tgt = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const traceU = (traces.material as THREE.ShaderMaterial).uniforms;
  // The depth-of-field library blurs the whole image into the near field, which washes the
  // defocused foreground out to grey. V2 keeps the far blur as V1 and scales the near circle of
  // confusion down (LOOK.nearBlur), so the foreground stays soft but dark.
  let cocPatched = false;
  const patchCoC = (post: Post) => {
    if (cocPatched || !post.dof) return;
    const m = post.dof.cocMaterial as unknown as THREE.ShaderMaterial;
    const a = "gl_FragColor.rg=magnitude*vec2(step(signedDistance,0.0),step(0.0,signedDistance));";
    if (!m.fragmentShader.includes(a)) throw new Error("depth-of-field CoC shader changed: near-blur patch not applied");
    m.fragmentShader = m.fragmentShader.replace(a, `gl_FragColor.rg=magnitude*vec2(${(orbit ? LOOK.orbitTweaks.nearBlur : LOOK.nearBlur).toFixed(3)}*step(signedDistance,0.0),step(0.0,signedDistance));`);
    m.needsUpdate = true;
    cocPatched = true;
  };
  const update = (frame: number, post: Post) => {
    patchCoC(post);
    const tSec = frame / FPS;
    const k = camAt(camKeys, tSec, true);
    const el = THREE.MathUtils.degToRad(k.elev);
    const az = THREE.MathUtils.degToRad(k.azim);
    tgt.set(0, k.lookY, 0);
    camera.position.set(Math.cos(el) * Math.sin(az) * k.dist, Math.sin(el) * k.dist + k.lookY, Math.cos(el) * Math.cos(az) * k.dist);
    camera.lookAt(tgt);
    if (orbit) {
      // the lights turn with the camera, so the lighting matches the push-in view (03) at every angle
      // raised off the board, so it lights the lid walls without painting a pool on the board
      wallLight.position.set(Math.sin(az) * 3.0, 0.55, Math.cos(az) * 3.0);
      const ra = az - THREE.MathUtils.degToRad(32);
      key.position.set(-3, 6, -6).applyAxisAngle(yAxis, ra);
      under.position.set(0, 0.25, 9).applyAxisAngle(yAxis, ra);
      under.intensity = LOOK.underIntensity * 0.35 * LOOK.orbitTweaks.underLight;
      chipRim.position.set(2, 3, -6).applyAxisAngle(yAxis, ra);
    }
    look.dof.focusDistance = camera.position.distanceTo(new THREE.Vector3(0, 0.3, 0));
    traceU.uTime.value = tSec;
    slabNearU.value = look.dof.focusDistance - look.dof.focusRange * 0.5;
    slabFarU.value = look.dof.focusDistance + look.dof.focusRange * 0.5;
    const lr = LOOK.liftRamp;
    const lu = Math.min(1, tSec / lr.seconds);
    const ls = lr.from + (lr.to - lr.from) * lu * lu * (3 - 2 * lu);
    look.lift = [LOOK.post.lift[0] * ls, LOOK.post.lift[1] * ls, LOOK.post.lift[2] * ls];
    // the lid's soft reflection slides slowly across the top as the camera drifts
    lidMat.envMapRotation.set(0, -0.55 + 1.1 * (tSec / (DURATION_IN_FRAMES / FPS)), 0);
  };
  return { scene, camera, look, update: (f, post) => update(f, post) };
};
