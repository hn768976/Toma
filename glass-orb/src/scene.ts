/**
 * Pure functions of the frame number: camera, lights, backdrop and the
 * spectral weights for the thin film. No clocks; the dust specks use a
 * seeded PRNG, so every frame is reproducible.
 */
import {
  type SpeckConfig,
  BACKGROUND_GRID,
  CAMERA_FOV_DEG,
  CAMERA_MOVE_V2,
  DURATION_IN_FRAMES,
  HEIGHT,
  LIGHTS,
  ORB,
  WIDTH,
  type Variant,
} from "./config";
import { AMBIENT_COLOUR, AMBIENT_PULSE, INNER_LIGHT, INNER_PROFILE, RIM_LIGHT, RIM_PROFILE, type RingCoefficients } from "./data/ringLights";
import { FILM_SAMPLES, MAX_LIGHTS, MAX_SPECKS } from "./shaders/orb";

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const deg = Math.PI / 180;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

export const tanHalfFov = Math.tan((CAMERA_FOV_DEG * deg) / 2);
export const ASPECT = WIDTH / HEIGHT;

/** Camera distance that makes a unit sphere fill `screenRadius` of the frame height. */
export const distanceForScreenRadius = (screenRadius: number) =>
  1 / Math.sin(Math.atan(2 * screenRadius * tanHalfFov));

/** Loop phase in [0, 1). */
export const loopPhase = (frame: number) =>
  (((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES) / DURATION_IN_FRAMES;

const D1 = distanceForScreenRadius(ORB.screenRadius);
const pathAt = (k: readonly number[], t: number) =>
  k[0] + k[1] * Math.cos(TAU * t) + k[2] * Math.sin(TAU * t) + k[3] * Math.cos(2 * TAU * t) + k[4] * Math.sin(2 * TAU * t);
/** World position of the orb: follows ORB.path as seen by the V1 camera (orb in the z = 0 plane). */
const orbAt = (t: number): V3 => [
  (2 * pathAt(ORB.path.x, t) - 1) * ASPECT * tanHalfFov * D1,
  (1 - 2 * pathAt(ORB.path.y, t)) * tanHalfFov * D1,
  0,
];

export type Camera = { pos: V3; fwd: V3; right: V3; up: V3; orb: V3 };

export const cameraAt = (frame: number, variant: Variant): Camera => {
  const t = loopPhase(frame);
  const orb = orbAt(t);
  if (variant === "v1") {
    // Locked-off camera on the z axis, looking straight down -z.
    return { pos: [0, 0, D1], fwd: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0], orb };
  }
  // V2: orbit + push-in/pull-out around the orb. Wide at t=0, closest at t=0.5.
  const m = CAMERA_MOVE_V2;
  const ease = 0.5 - 0.5 * Math.cos(TAU * t); // 0 -> 1 -> 0
  const r = m.screenRadiusWide + (m.screenRadiusClose - m.screenRadiusWide) * ease;
  const dist = distanceForScreenRadius(r);
  const yaw = m.yawDeg * deg * Math.sin(TAU * t);
  const pitch = m.pitchDeg * deg * Math.sin(TAU * t + Math.PI / 2) * -1;
  const pos: V3 = [
    orb[0] + dist * Math.sin(yaw) * Math.cos(pitch),
    orb[1] + dist * Math.sin(pitch),
    orb[2] + dist * Math.cos(yaw) * Math.cos(pitch),
  ];
  const fwd = norm(sub(orb, pos));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  return { pos, fwd, right, up, orb };
};

/** Project a world point with the camera; returns pixel coords (origin bottom-left) in a w x h target. */
export const project = (cam: Camera, p: V3, w: number, h: number) => {
  const d = sub(p, cam.pos);
  const z = d[0] * cam.fwd[0] + d[1] * cam.fwd[1] + d[2] * cam.fwd[2];
  const x = (d[0] * cam.right[0] + d[1] * cam.right[1] + d[2] * cam.right[2]) / z / (ASPECT * tanHalfFov);
  const y = (d[0] * cam.up[0] + d[1] * cam.up[1] + d[2] * cam.up[2]) / z / tanHalfFov;
  const dist = Math.hypot(d[0], d[1], d[2]);
  const rad = Math.tan(Math.asin(1 / dist)) / tanHalfFov; // in NDC (y)
  return { x: (x * 0.5 + 0.5) * w, y: (y * 0.5 + 0.5) * h, r: rad * 0.5 * h };
};

// ---- Colour helpers ----------------------------------------------------------
const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const hexToLinear = (hex: string): V3 => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as V3;
};
const aces = (x: number) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
/** Inverse of the ACES fit (bisection), so the backdrop comes out exactly as sampled. */
const acesInverse = (y: number) => {
  let lo = 0;
  let hi = 16;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (aces(mid) < y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

export const backgroundUniform = (): Float32Array => {
  const out = new Float32Array(40 * 3);
  BACKGROUND_GRID.forEach((row, y) =>
    row.forEach((hex, x) => {
      const lin = hexToLinear(hex).map(acesInverse);
      out.set(lin, (y * 8 + x) * 3);
    }),
  );
  return out;
};

// ---- Lights --------------------------------------------------------------------
export const lightsAt = (frame: number) => {
  const t = loopPhase(frame);
  const dirs = new Float32Array(MAX_LIGHTS * 4);
  const cols = new Float32Array(MAX_LIGHTS * 4);
  const masks = new Float32Array(MAX_LIGHTS * 2);
  LIGHTS.slice(0, MAX_LIGHTS).forEach((L, i) => {
    const az =
      (L.azimuth + L.turns * 360 * t + L.swing * Math.sin(TAU * (L.swingCycles * t + L.swingPhase))) * deg;
    const el = L.elevation * deg;
    const inten = L.intensity * Math.max(0, 1 + L.pulse * Math.cos(TAU * (L.pulseCycles * t + L.pulsePhase)));
    const c = hexToLinear(L.color);
    if (L.arc) {
      // Arc: x = elevation, y = azimuth, z = arc length; w = thickness.
      dirs.set([el, az, L.arc, L.size], i * 4);
    } else {
      dirs.set([Math.sin(el) * Math.cos(az), Math.sin(el) * Math.sin(az), -Math.cos(el), L.size], i * 4);
    }
    cols.set([c[0] * inten, c[1] * inten, c[2] * inten, L.arc ? 2 : 0], i * 4);
    masks.set([L.surface === "back" ? 0 : 1, L.surface === "front" ? 0 : 1], i * 2);
  });
  return { dirs, cols, masks, count: Math.min(LIGHTS.length, MAX_LIGHTS) };
};

// ---- Ring lights (fitted choreography) -----------------------------------------
export const RING_SAMPLES = 360;
/**
 * One choreography row. The map is stored as q = sqrt(light); `floor` (a
 * fraction of this frame's brightest q on the ring) is taken off the
 * brightness, keeping the colour, so the gaps between highlights go dark;
 * `contrast` > 1 then deepens the gaps relative to the peak without zeroing them.
 */
const ringRow = (
  rc: RingCoefficients,
  t: number,
  gain: number,
  floor: number,
  contrast: number,
  tint: readonly number[],
  out: Float32Array,
  row: number,
  colour?: V3,
  colourMix = 0,
) => {
  const { N, M } = rc;
  const qs: Float64Array[] = [];
  for (let ch = 0; ch < 3; ch++) {
    // A_m(t) = sum_n C[n][m] e^{i 2pi n t}
    const aRe = new Float64Array(M + 1);
    const aIm = new Float64Array(M + 1);
    for (let i = 0; i <= 2 * N; i++) {
      const n = i - N;
      const cs = Math.cos(TAU * n * t);
      const sn = Math.sin(TAU * n * t);
      for (let m = 0; m <= M; m++) {
        const re = rc.re[ch][i][m];
        const im = rc.im[ch][i][m];
        aRe[m] += re * cs - im * sn;
        aIm[m] += re * sn + im * cs;
      }
    }
    const qch = new Float64Array(RING_SAMPLES);
    for (let k = 0; k < RING_SAMPLES; k++) {
      const phi = (TAU * (k + 0.5)) / RING_SAMPLES;
      let q = 0;
      for (let m = 0; m <= M; m++) {
        const w = m === 0 ? 1 : 2;
        q += w * (aRe[m] * Math.cos(m * phi) - aIm[m] * Math.sin(m * phi));
      }
      qch[k] = q;
    }
    qs.push(qch);
  }
  const lumAt = (k: number) => 0.2126 * qs[0][k] + 0.7152 * qs[1][k] + 0.0722 * qs[2][k];
  let qmax = 0;
  for (let k = 0; k < RING_SAMPLES; k++) qmax = Math.max(qmax, lumAt(k));
  const f = floor * qmax;
  for (let k = 0; k < RING_SAMPLES; k++) {
    // Take the floor off the brightness only, keeping the colour.
    const l = lumAt(k);
    const lc = l > f ? qmax * ((l - f) / (qmax - f)) ** contrast : 0;
    const scale = l > 0 ? lc / l : 0;
    for (let ch = 0; ch < 3; ch++) {
      // With a fixed colour the map sets brightness; colourMix keeps that much of the map's own colour.
      const own = Math.max(0, qs[ch][k]);
      const q = (colour ? l * colour[ch] * (1 - colourMix) + own * colourMix : own) * scale;
      out[(row * RING_SAMPLES + k) * 4 + ch] = q * q * gain * tint[ch];
    }
    out[(row * RING_SAMPLES + k) * 4 + 3] = 1;
  }
};

/** Rows of the ring texture: two choreography maps (by azimuth), two radial profiles. */
export const RING_ROWS = 4;
/** The radial profile rows cover rho in [PROFILE_RHO0, 1]. */
export const PROFILE_RHO0 = 0.7;

const interpKnots = (k: [number, number][], x: number) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (x <= k[i][0]) {
      const f = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return k[i - 1][1] + f * (k[i][1] - k[i - 1][1]);
    }
  }
  return k[k.length - 1][1];
};

/**
 * Profile row: the shader looks it up by rho = cos(a/2), where a is the
 * reflected ray's angle from the axis behind the orb (where a light at a
 * shows up on the front surface). Dividing by the Fresnel reflectance there
 * makes the rendered shape come out as measured.
 */
const profileRow = (knots: [number, number][], f0: number, out: Float32Array, row: number) => {
  for (let k = 0; k < RING_SAMPLES; k++) {
    const rho = PROFILE_RHO0 + ((1 - PROFILE_RHO0) * (k + 0.5)) / RING_SAMPLES;
    const cosI = Math.sqrt(Math.max(0, 1 - rho * rho));
    const F = f0 + (1 - f0) * (1 - cosI) ** 5;
    const v = interpKnots(knots, rho) / F;
    out.set([v, v, v, 1], (row * RING_SAMPLES + k) * 4);
  }
};

/** 360 x 4 RGBA texture: rim map, inner map (by azimuth), rim profile, inner profile. Linear light. */
export const ringsAt = (
  frame: number,
  f0: number,
  gains: [number, number],
  floors: [number, number],
  contrast: [number, number],
  rimTint: readonly number[],
  innerColour: string,
  innerColourMix = 0,
) => {
  const ic = hexToLinear(innerColour);
  const il = 0.2126 * ic[0] + 0.7152 * ic[1] + 0.0722 * ic[2];
  // sqrt so that q^2 carries the colour at unit luminance.
  const icq: V3 = [Math.sqrt(ic[0] / il), Math.sqrt(ic[1] / il), Math.sqrt(ic[2] / il)];
  const t = loopPhase(frame);
  const out = new Float32Array(RING_SAMPLES * RING_ROWS * 4);
  ringRow(RIM_LIGHT, t, gains[0], floors[0], contrast[0], rimTint, out, 0);
  ringRow(INNER_LIGHT, t, gains[1], floors[1], contrast[1], [1, 1, 1], out, 1, icq, innerColourMix);
  profileRow(RIM_PROFILE, f0, out, 2);
  profileRow(INNER_PROFILE, f0, out, 3);
  return out;
};

/** The violet veil inside the orb for this frame, linear RGB. */
export const veilAt = (frame: number, gain: number, tint: readonly number[] = [1, 1, 1]): V3 => {
  const t = loopPhase(frame);
  let p = AMBIENT_PULSE[0];
  for (let k = 1; 2 * k < AMBIENT_PULSE.length; k++) {
    p += AMBIENT_PULSE[2 * k - 1] * Math.cos(TAU * k * t) + AMBIENT_PULSE[2 * k] * Math.sin(TAU * k * t);
  }
  const s = Math.max(0, p) * gain;
  return [AMBIENT_COLOUR[0] * s * tint[0], AMBIENT_COLOUR[1] * s * tint[1], AMBIENT_COLOUR[2] * s * tint[2]];
};

// ---- Thin-film spectral weights ------------------------------------------------
/** CIE 1931 colour-matching approximation (Wyman, Sloan & Shirley 2013). */
const g = (l: number, mu: number, s1: number, s2: number) => {
  const s = l < mu ? s1 : s2;
  return Math.exp(-0.5 * ((l - mu) / s) ** 2);
};
export const filmWeights = () => {
  const lambdas = new Float32Array(FILM_SAMPLES);
  const w = new Float32Array(FILM_SAMPLES * 3);
  const sums = [0, 0, 0];
  const rgbs: V3[] = [];
  for (let k = 0; k < FILM_SAMPLES; k++) {
    const l = 400 + (300 * (k + 0.5)) / FILM_SAMPLES;
    lambdas[k] = l;
    const X = 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2);
    const Y = 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8);
    const rgb: V3 = [
      3.2406 * X - 1.5372 * Y - 0.4986 * Z,
      -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
      0.0557 * X - 0.204 * Y + 1.057 * Z,
    ];
    rgbs.push(rgb);
    rgb.forEach((v, c) => (sums[c] += v));
  }
  // White-balance so a flat spectrum gives exactly (1,1,1).
  rgbs.forEach((rgb, k) => w.set([rgb[0] / sums[0], rgb[1] / sums[1], rgb[2] / sums[2]], k * 3));
  return { lambdas, w };
};

// ---- Dust specks ------------------------------------------------------------------
/** Seeded PRNG (mulberry32): the only source of "randomness", fully reproducible. */
const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/**
 * Faint dust specks drifting slowly up and to the left. Each speck lives for
 * one of its cycles (a whole number per loop), fades in and out, and gets a
 * new seeded position each cycle; the cycle index wraps with the loop, so the
 * last frame leads straight back into the first.
 * Returns MAX_SPECKS x vec4: x, y (fractions of width/height, y down), radius
 * (fraction of height), brightness (0..1).
 */
export const specksAt = (frame: number, cfg: SpeckConfig) => {
  const out = new Float32Array(MAX_SPECKS * 4);
  const t = loopPhase(frame);
  const n = Math.min(cfg.count, MAX_SPECKS);
  for (let i = 0; i < n; i++) {
    const offset = mulberry32(cfg.seed + 977 * i)();
    const u = t * cfg.cyclesPerLoop + offset;
    const cycle = Math.floor(u) % cfg.cyclesPerLoop;
    const life = u - Math.floor(u);
    const r = mulberry32(cfg.seed + 7919 * (i + 1) + 104729 * cycle);
    const x0 = 0.05 + 0.9 * r();
    const y0 = 0.08 + 0.84 * r();
    const size = cfg.size[0] + (cfg.size[1] - cfg.size[0]) * r();
    const bright = cfg.brightness[0] + (cfg.brightness[1] - cfg.brightness[0]) * r();
    const env = Math.sin(Math.PI * life) ** 2;
    out.set([x0 - cfg.drift[0] * life, y0 - cfg.drift[1] * life, size, bright * env], i * 4);
  }
  return out;
};
