// Builds the frame as a list of screen-space primitives ("splats").
// Everything is projected through a real three.js perspective camera; each
// primitive carries its own circle of confusion from its depth, so the shader
// can draw it sharp or defocused (lines blur into bands, particles into
// hexagonal bokeh). Pure function of (time, variant): deterministic.
import {Euler, Matrix4, PerspectiveCamera, Vector3} from 'three';
import {
  CAMERA,
  CHART,
  COLORS,
  GRID,
  HEIGHT,
  LOOP_SECONDS,
  PARTICLES,
  TIMING,
  V2_MOVE,
  WIDTH,
} from './config';
import {LOOK} from './look';
import {mulberry32} from './random';

export type Variant = 'v1' | 'v2';
export const FLOATS_PER_INSTANCE = 16;

// shape ids (must match the shader)
const SEG = 0;
const SEG_DOTTED = 1;
const RING = 2;
const HEX = 3;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const RGB = Object.fromEntries(
  Object.entries(COLORS).map(([k, v]) => [k, hexToRgb(v)]),
) as Record<keyof typeof COLORS, [number, number, number]>;

// ---------- static data (seeded once at module level) ----------
const makeSeries = (seed: number, amp: number, spike: number, step: number) => {
  const rnd = mulberry32(seed);
  const n = Math.floor((CHART.xEnd - CHART.xStart) / step) + 1;
  const v: number[] = [];
  let prev = 0;
  let dir = 1;
  for (let i = 0; i < n; i++) {
    // stock-chart zigzag: mostly alternating, sometimes a run in one
    // direction, sizes from tiny to large, rare spikes
    if (rnd() < 0.72) dir = -dir;
    const size = rnd() < 0.3 ? 0.08 + rnd() * 0.25 : 0.35 + rnd() * 0.85;
    let step = size * amp * dir;
    if (rnd() < spike) step *= 1.9;
    let val = prev * 0.55 + step;
    val = Math.max(-amp * 0.9, Math.min(amp * 1.45, val));
    v.push(val);
    prev = val;
  }
  return v;
};
const SERIES = {
  blue: makeSeries(CHART.blue.seed, CHART.blue.amp, CHART.blue.spike, CHART.blue.step),
  pink: makeSeries(CHART.pink.seed, CHART.pink.amp, CHART.pink.spike, CHART.pink.step),
};

type Particle = {
  p: [number, number, number];
  ph: [number, number, number];
  tw: number;
  twK: number;
  col: number;
  size: number;
  sharp: boolean;
};
const PARTS: Particle[] = (() => {
  const rnd = mulberry32(PARTICLES.seed);
  const out: Particle[] = [];
  for (let i = 0; i < PARTICLES.count + PARTICLES.sharpCount; i++) {
    const sharp = i >= PARTICLES.count;
    out.push({
      p: [
        PARTICLES.xMin + rnd() * (PARTICLES.xMax - PARTICLES.xMin),
        PARTICLES.yMin + rnd() * (PARTICLES.yMax - PARTICLES.yMin),
        sharp
          ? (rnd() * 2 - 1) * PARTICLES.sharpZ
          : PARTICLES.zMin + rnd() * (PARTICLES.zMax - PARTICLES.zMin),
      ],
      ph: [rnd() * Math.PI * 2, rnd() * Math.PI * 2, rnd() * Math.PI * 2],
      tw: rnd() * Math.PI * 2,
      twK: 1 + Math.floor(rnd() * 3), // whole cycles per loop -> seamless
      col: rnd(),
      size: sharp ? 0.8 + rnd() * 0.7 : 0.6 + rnd() * 0.8,
      sharp,
    });
  }
  return out;
})();

// ---------- camera ----------
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type Cam = {
  view: Matrix4;
  f: number; // focal length in output px
  focus: number;
};

const FOCUS_X = 61.6; // world x on the blue line that V1 is focused on

export const makeCamera = (t: number, variant: Variant, pxScale: number): Cam => {
  const cam = new PerspectiveCamera(CAMERA.vfovDeg, WIDTH / HEIGHT, 0.1, 1000);
  let [x, y, z] = CAMERA.position;
  let yaw = CAMERA.yaw;
  let focusTarget: Vector3 | null = null;
  if (variant === 'v2') {
    const ph = (t / LOOP_SECONDS) * Math.PI * 2;
    // a slow, continuous orbit: the camera swings from one side of the chart
    // to the other and back once per loop (it is never at the V1 pose, so the
    // move reads at any moment), bobbing and pushing in on the way.
    const k = Math.cos(ph); // +1 at the start/end, -1 at the middle
    const fwd = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    x += -V2_MOVE.truckX * k;
    yaw += V2_MOVE.yawSwing * k;
    y += V2_MOVE.rise * Math.sin(ph);
    const push = V2_MOVE.pushIn * (0.5 - 0.5 * Math.sin(ph));
    x += fwd.x * push;
    z += fwd.z * push;
    focusTarget = new Vector3(FOCUS_X - V2_MOVE.truckX * k * V2_MOVE.focusFollow, 0, 0);
  }
  cam.position.set(x, y, z);
  cam.rotation.copy(new Euler(CAMERA.pitch, yaw, CAMERA.roll, 'YXZ'));
  cam.updateMatrixWorld(true);
  const view = cam.matrixWorldInverse.clone();
  const f = ((HEIGHT / 2) / Math.tan((CAMERA.vfovDeg * Math.PI) / 360)) * pxScale;
  let focus = CAMERA.focusDistance;
  if (focusTarget) {
    focus = -focusTarget.applyMatrix4(view).z;
  }
  return {view, f, focus};
};

// ---------- builder ----------
export class SplatBuffer {
  data: Float32Array;
  count = 0;
  constructor(max: number) {
    this.data = new Float32Array(max * FLOATS_PER_INSTANCE);
  }
  push(v: number[]) {
    if (this.count * FLOATS_PER_INSTANCE + 16 > this.data.length) return;
    this.data.set(v, this.count * FLOATS_PER_INSTANCE);
    this.count++;
  }
}

const tmp = new Vector3();

export const buildFrame = (
  t: number,
  variant: Variant,
  pxScale: number,
  buf: SplatBuffer,
) => {
  buf.count = 0;
  const W = WIDTH * pxScale;
  const H = HEIGHT * pxScale;
  const cam = makeCamera(t, variant, pxScale);
  const ap = LOOK.aperture * pxScale;
  const maxCoc = LOOK.maxCoc * pxScale;
  const coc = (d: number) =>
    Math.min(maxCoc, ((ap * Math.abs(d - cam.focus)) / d) * Math.pow(cam.focus / d, LOOK.nearBias));

  // camera-space point -> [sx, sy, depth]
  const toCam = (p: [number, number, number]) => {
    tmp.set(p[0], p[1], p[2]).applyMatrix4(cam.view);
    return [tmp.x, tmp.y, -tmp.z] as [number, number, number];
  };
  const proj = (c: [number, number, number]) =>
    [W / 2 + (cam.f * c[0]) / c[2], H / 2 - (cam.f * c[1]) / c[2], c[2]] as [
      number,
      number,
      number,
    ];
  const NEAR = 0.6;
  const onScreen = (x: number, y: number, m: number) =>
    x > -m && x < W + m && y > -m && y < H + m;

  // 3D segment -> pieces with their own blur. Returns updated dot phase.
  const segment = (
    a: [number, number, number],
    b: [number, number, number],
    halfW: number,
    rgb: [number, number, number],
    gain: number,
    dotted: boolean,
    phase: number,
    pieces: number,
    cocScale = 1,
  ) => {
    let ca = toCam(a);
    let cb = toCam(b);
    if (ca[2] < NEAR && cb[2] < NEAR) return phase;
    if (ca[2] < NEAR || cb[2] < NEAR) {
      const k = (NEAR - ca[2]) / (cb[2] - ca[2]);
      const m: [number, number, number] = [
        ca[0] + (cb[0] - ca[0]) * k,
        ca[1] + (cb[1] - ca[1]) * k,
        NEAR,
      ];
      if (ca[2] < NEAR) ca = m;
      else cb = m;
    }
    for (let i = 0; i < pieces; i++) {
      const u0 = i / pieces;
      const u1 = (i + 1) / pieces;
      const p0 = proj([
        ca[0] + (cb[0] - ca[0]) * u0,
        ca[1] + (cb[1] - ca[1]) * u0,
        ca[2] + (cb[2] - ca[2]) * u0,
      ]);
      const p1 = proj([
        ca[0] + (cb[0] - ca[0]) * u1,
        ca[1] + (cb[1] - ca[1]) * u1,
        ca[2] + (cb[2] - ca[2]) * u1,
      ]);
      const dm = (p0[2] + p1[2]) / 2;
      const c = coc(dm) * cocScale;
      const hw = (halfW * cam.f) / dm;
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const period = (LOOK.gridDotPeriod * cam.f) / dm;
      const margin = hw + c + 4;
      const vis =
        onScreen(p0[0], p0[1], margin) ||
        onScreen(p1[0], p1[1], margin) ||
        onScreen((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, margin + len / 2);
      if (vis) {
        buf.push([
          p0[0], p0[1], p1[0], p1[1],
          hw, c, 0, dotted ? SEG_DOTTED : SEG,
          rgb[0], rgb[1], rgb[2], gain,
          phase, period, dotted ? LOOK.gridBlurKeep : dm > cam.focus ? LOOK.blurKeepFar : 0, 0,
        ]);
      }
      phase += len / Math.max(period, 0.5);
    }
    return phase;
  };

  // ---- grid (drawn first; additive so order does not matter) ----
  for (const pl of GRID.planes) {
    const gain = LOOK.gridGain * pl.gain;
    for (
      let x = pl.x0 - Math.ceil((pl.x0 - GRID.xMin) / pl.colStep) * pl.colStep;
      x <= GRID.xMax;
      x += pl.colStep
    ) {
      segment(
        [x, GRID.yMin, pl.z],
        [x, GRID.yMax, pl.z],
        LOOK.gridHalfWidth,
        RGB.grid,
        gain,
        true,
        0,
        48,
        pl.cocScale,
      );
    }
    if (pl.rows) for (
      let y = pl.y0 - Math.ceil((pl.y0 - GRID.yMin) / pl.rowStep) * pl.rowStep;
      y <= GRID.yMax;
      y += pl.rowStep
    ) {
      segment(
        [GRID.xMin, y, pl.z],
        [GRID.xMax, y, pl.z],
        LOOK.gridHalfWidth,
        RGB.grid,
        gain,
        true,
        0,
        160,
        pl.cocScale,
      );
    }
  }

  // ---- chart lines ----
  const progress = (x: number) => {
    const span = TIMING.sweepToX - TIMING.sweepFromX;
    const u = Math.max(0, Math.min(1, (x - TIMING.sweepFromX) / span));
    const rs = TIMING.riseStart + u * (TIMING.riseEnd - TIMING.riseStart - TIMING.nodeMove);
    const fs = TIMING.fallStart + u * (TIMING.fallEnd - TIMING.fallStart - TIMING.nodeMove);
    return smooth(rs, rs + TIMING.nodeMove, t) * (1 - smooth(fs, fs + TIMING.nodeMove, t));
  };
  const drawSeries = (
    key: 'blue' | 'pink',
    rgb: [number, number, number],
    ringRgb: [number, number, number],
  ) => {
    const cfg = CHART[key];
    const vals = SERIES[key];
    const pts: [number, number, number][] = vals.map((v, i) => {
      const x = CHART.xStart + i * cfg.step + cfg.xPhase;
      return [x, cfg.y + (v + cfg.bias) * progress(x), cfg.z];
    });
    // flat lead-in nodes so the lines always run off the left edge (the V2
    // orbit swings far enough to see past the first data node)
    for (let i = 1; i <= CHART.leadIn; i++) {
      pts.unshift([CHART.xStart + cfg.xPhase - i * cfg.step, cfg.y, cfg.z]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = toCam(pts[i]);
      const b = toCam(pts[i + 1]);
      const dc = Math.abs(coc(Math.max(a[2], NEAR)) - coc(Math.max(b[2], NEAR)));
      const pieces = Math.max(1, Math.min(10, Math.ceil(dc / (3 * pxScale))));
      // the line stops at the ring's edge instead of running through it
      const d = [0, 1, 2].map((j) => pts[i + 1][j] - pts[i][j]);
      const len = Math.hypot(d[0], d[1], d[2]);
      const k = Math.min(0.45, LOOK.ringRadius / len);
      const a0 = [0, 1, 2].map((j) => pts[i][j] + d[j] * k) as [number, number, number];
      const b0 = [0, 1, 2].map((j) => pts[i + 1][j] - d[j] * k) as [number, number, number];
      segment(a0, b0, LOOK.lineHalfWidth, rgb, LOOK.lineGain, false, 0, pieces);
    }
    for (const p of pts) {
      const c = toCam(p);
      if (c[2] < NEAR) continue;
      const s = proj(c);
      const R = (LOOK.ringRadius * cam.f) / c[2];
      const hw = (LOOK.ringHalfWidth * cam.f) / c[2];
      const cc = coc(c[2]);
      if (!onScreen(s[0], s[1], R + cc + hw + 4)) continue;
      // sharp rings take the lighter ring colour, blurred ones the line colour
      const k = Math.min(1, cc / (R * 1.5 + 1));
      const col = [0, 1, 2].map((j) => ringRgb[j] * (1 - k) + rgb[j] * k);
      buf.push([
        s[0], s[1], s[0], s[1],
        hw, cc, R, RING,
        col[0], col[1], col[2], LOOK.nodeGain,
        LOOK.nodeFill, 0, c[2] > cam.focus ? LOOK.blurKeepFar : 0, 0,
      ]);
    }
  };
  drawSeries('blue', RGB.blue, RGB.blueRing);
  drawSeries('pink', RGB.pink, RGB.pinkRing);

  // ---- particles / bokeh ----
  const ph = (t / LOOP_SECONDS) * Math.PI * 2;
  for (const q of PARTS) {
    const p: [number, number, number] = [
      q.p[0] + PARTICLES.drift * Math.sin(ph + q.ph[0]),
      q.p[1] + PARTICLES.drift * 0.7 * Math.sin(ph + q.ph[1]),
      q.p[2] + PARTICLES.drift * Math.cos(ph + q.ph[2]),
    ];
    const c = toCam(p);
    if (c[2] < NEAR) continue;
    const s = proj(c);
    const r0 = (LOOK.particleRadius * q.size * cam.f) / c[2];
    const cc = coc(c[2]);
    if (cc > LOOK.bokehSkip * pxScale) continue; // too close to the lens: skip
    const r = Math.max(r0, Math.min(cc * LOOK.bokehScale, LOOK.maxBokeh * pxScale));
    if (!onScreen(s[0], s[1], r + 4)) continue;
    const tw = 0.72 + 0.28 * Math.sin(ph * q.twK + q.tw);
    const energy = Math.max((r0 / r) ** 2, LOOK.bokehGain * 0.2);
    const k = Math.min(1, cc / (14 * pxScale)); // how "bokeh" it is
    const base = q.sharp || q.col < 0.55 ? RGB.particleBright : RGB.particleMid;
    const col = [0, 1, 2].map((j) => base[j] * (1 - k) + RGB.bokeh[j] * k * 2.2);
    buf.push([
      s[0], s[1], s[0], s[1],
      0, cc, r, HEX,
      col[0], col[1], col[2], LOOK.particleGain * energy * tw * (q.sharp ? LOOK.sparkleGain : 1),
      0, 0, 0, 0,
    ]);
  }
  return cam;
};
