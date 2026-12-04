import { mulberry32 } from "./lib/random";

/**
 * hud-tunnel - everything that defines WHAT is on screen and WHEN.
 * (How it is lit / graded lives in look.ts.)
 *
 * Units: world units; the ring structure lies in planes perpendicular to +Z.
 */

export const FPS = 30;
/** Reference A is 10.04 s -> round(10.04 * 30) = 301 frames. */
export const DURATION_IN_FRAMES = 301;
export const WIDTH = 3840;
export const HEIGHT = 2160;

/**
 * The reference is a 5 s seamless loop shown twice. We reproduce that: every
 * motion repeats CYCLES times over the composition, so the frame after the last
 * (frame 301) equals frame 0 and frame 150.5 equals frame 0 as well.
 */
export const CYCLES = 2;
export const CYCLE_FRAMES = DURATION_IN_FRAMES / CYCLES; // 150.5
/** ring layers turn one pattern sector over the whole video (one loop = 301 frames); measured
 * against the reference this gives its rotation speed (dust and smoke keep the 5 s cycle) */
export const ROTATION_FRAMES = DURATION_IN_FRAMES;

/** Loop phase in [0,1) for a frame. */
export const phaseOf = (frame: number) => (frame / CYCLE_FRAMES) % 1;

/** LookDev moments (seconds) - start, the most different phase, a later beat. */
export const LOOKDEV_SECONDS = [0, 2.0, 3.6] as const;

export type LayerKind =
  | "blocks" // thick annular segments with gaps
  | "ticks" // barcode of short radial bars
  | "line" // thin circle, optionally broken into arcs
  | "radials" // long radial lines
  | "brackets" // outlined annular sectors (big "frame" shapes)
  | "dots" // tiny sparkly squares (dense data dust)
  | "notchRing" // the floating double-line rings with notches
  | "circuit" // maze-like circuit traces
  | "dotgrid"; // dot-matrix patches

export type Layer = {
  kind: LayerKind;
  r0: number; // inner radius
  r1: number; // outer radius
  z: number; // height of the layer plane
  /** N-fold symmetry of the pattern; the layer rotates by `turn` sectors per cycle. */
  fold: number;
  turn: number; // signed integer
  seed: number;
  /** base brightness (linear, before lighting) and random spread */
  level: number;
  spread: number;
  /** element density (meaning depends on kind) */
  density: number;
  /** draw a dark backing annulus under this layer */
  backing?: boolean;
};

/** floating notched rings above the cone tip (hand placed) */
/** radius band of the bright slab ring; the generated rings leave it free */
export const SLAB_BAND = [2.25, 2.6] as const;

export const FLOATING: Layer[] = [
  { kind: "notchRing", r0: 1.02, r1: 1.13, z: 1.0, fold: 6, turn: 1, seed: 11, level: 1.4, spread: 0.1, density: 1 },
  { kind: "notchRing", r0: 0.88, r1: 0.98, z: 0.45, fold: 4, turn: -1, seed: 12, level: 1.2, spread: 0.1, density: 1 },
  { kind: "notchRing", r0: 0.7, r1: 0.79, z: -0.15, fold: 5, turn: 1, seed: 13, level: 1.3, spread: 0.1, density: 1 },
  // the core under the floating rings: bright concentric tiers of line work and tick "glyphs",
  // stepping down into a cone (the tunnel), with two tiers of light blocks
  { kind: "line", r0: 0.286, r1: 0.302, z: -1.11, fold: 8, turn: -1, seed: 20, level: 1.40, spread: 0.2, density: 3 },
  { kind: "ticks", r0: 0.39, r1: 0.546, z: -1.07, fold: 8, turn: 1, seed: 21, level: 1.54, spread: 0.3, density: 8 },
  { kind: "line", r0: 0.611, r1: 0.624, z: -0.99, fold: 8, turn: 1, seed: 22, level: 1.54, spread: 0.2, density: 2 },
  { kind: "blocks", r0: 0.689, r1: 0.91, z: -0.96, fold: 8, turn: -1, seed: 23, level: 1.2, spread: 0.3, density: 9 },
  { kind: "line", r0: 0.975, r1: 0.991, z: -0.86, fold: 8, turn: -1, seed: 24, level: 1.40, spread: 0.2, density: 4 },
  { kind: "circuit", r0: 1.04, r1: 1.3, z: -0.83, fold: 8, turn: 1, seed: 25, level: 1.40, spread: 0.3, density: 9 },
  { kind: "line", r0: 1.37, r1: 1.38, z: -0.72, fold: 8, turn: 1, seed: 26, level: 1.54, spread: 0.2, density: 2 },
  { kind: "blocks", r0: 1.43, r1: 1.66, z: -0.69, fold: 10, turn: -1, seed: 27, level: 1.2, spread: 0.3, density: 10 },
  { kind: "line", r0: 1.73, r1: 1.74, z: -0.58, fold: 10, turn: 1, seed: 28, level: 1.40, spread: 0.2, density: 3 },
  { kind: "ticks", r0: 1.82, r1: 2.11, z: -0.55, fold: 10, turn: 1, seed: 29, level: 1.40, spread: 0.3, density: 12 },
  // light tiles on the rim of the cone, so no dark gap opens between the core and the slab band
  { kind: "blocks", r0: 1.76, r1: 2.12, z: -0.5, fold: 12, turn: 1, seed: 32, level: 0.7, spread: 0.3, density: 2 },
  // fine tick work under and around the slab band, so the band reads as a lit tier, not a gap
  { kind: "ticks", r0: 2.13, r1: 2.66, z: -0.22, fold: 14, turn: -1, seed: 31, level: 1.1, spread: 0.3, density: 12 },
  // the broad band of flat light-grey slabs half way out (the brightest solid shapes in the reference)
  { kind: "blocks", r0: SLAB_BAND[0], r1: SLAB_BAND[1], z: -0.2, fold: 14, turn: 1, seed: 30, level: 1.0, spread: 0.2, density: 3 },
];

/**
 * The ring stack is generated from a seed: layers are packed from RING_START to
 * RING_END with a weighted mix of kinds. Change RING_SEED for a new arrangement,
 * the weights for a different mix, `DETAIL` (>1 = finer, busier) for density.
 */
export const RING_SEED = 2024;
export const RING_START = 2.16;
export const RING_END = 7.8;
export const DETAIL = 3.2;
export const KIND_WEIGHTS: Array<[LayerKind, number]> = [
  ["circuit", 0.22],
  ["line", 0.32],
  ["blocks", 0.06],
  ["ticks", 0.26],
  ["dotgrid", 0.02],
  ["brackets", 0.04],
  ["dots", 0.0],
];

/** pattern repeats per world unit of radius (sets the rotation speed, see generateLayers) */
export const FOLDS_PER_UNIT = 10;

const generateLayers = (): Layer[] => {
  const rng = mulberry32(RING_SEED);
  const out: Layer[] = [];
  let r = RING_START;
  let seed = 100;
  const total = KIND_WEIGHTS.reduce((a, [, w]) => a + w, 0);
  while (r < RING_END) {
    if (r > SLAB_BAND[0] - 0.1 && r < SLAB_BAND[1] + 0.08) r = SLAB_BAND[1] + 0.08;
    let t = rng() * total;
    let kind: LayerKind = "line";
    for (const [k, w] of KIND_WEIGHTS) {
      if ((t -= w) <= 0) {
        kind = k;
        break;
      }
    }
    if (kind === "dots" && r > 2.6) kind = "line";
    if (kind === "brackets" && r < 4) kind = "blocks";
    const grow = (1 + r * 0.07) / DETAIL;
    const width =
      kind === "line"
        ? 0.008 + rng() * 0.012
        : kind === "ticks"
          ? (0.12 + rng() * 0.3) * grow
          : kind === "blocks"
            ? (0.07 + rng() * 0.16) * grow
            : kind === "brackets"
              ? (0.5 + rng() * 0.7) * grow
              : kind === "circuit"
                ? (0.25 + rng() * 0.45) * grow
                : kind === "dotgrid"
                  ? (0.1 + rng() * 0.12) * grow
                  : (0.2 + rng() * 0.3) * grow;
    // fold grows with radius so every ring's rim moves at about the same (slow) speed:
    // one sector per cycle = 2*pi*r/fold ~ 1 world unit per 5 s, like the reference
    const fold = Math.max(8, Math.round(r * FOLDS_PER_UNIT * (0.85 + rng() * 0.3)));
    const turn = rng() < 0.5 ? -1 : 1;
    const level =
      kind === "line" ? 0.75 + rng() * 0.45 : kind === "blocks" ? 0.3 + rng() * 0.4 : 0.6 + rng() * 0.45;
    const density =
      kind === "line"
        ? 1 + Math.floor(rng() * 4)
        : kind === "ticks"
          ? 20 + Math.floor(rng() * 20)
          : kind === "blocks"
            ? 3 + Math.floor(rng() * 5)
            : kind === "brackets"
              ? 2 + Math.floor(rng() * 3)
              : kind === "circuit"
                ? Math.round(12 + r * 5)
                : kind === "dotgrid"
                  ? 1
                  : Math.round(300 * r);
    // densities above were designed per sector for ~5.5 sectors; keep the count per ring
    const perSector = kind === "dots" || kind === "dotgrid" ? density : Math.max(1, Math.round((density * 5.5) / fold));
    out.push({ kind, r0: r, r1: r + width, z: 0, fold, turn, seed: seed++, level, spread: 0.4, density: perSector, backing: false });
    // long spokes that cross several rings
    if (rng() < 0.35 && r > 1.5) {
      out.push({ kind: "radials", r0: r, r1: r + 1.5 + rng() * 3, z: 0.01, fold: Math.max(8, Math.round(r * 6)), turn: rng() < 0.5 ? -1 : 1, seed: seed++, level: 0.55 + rng() * 0.3, spread: 0.3, density: 1 });
    }
    r += width + (0.025 + rng() * 0.09) * (1 + r * 0.06) / DETAIL;
  }
  return out;
};

export const LAYERS: Layer[] = [...FLOATING, ...generateLayers()];

/** Floating dust motes. */
export const DUST = {
  count: 140,
  seed: 77,
  /** box (world units) the motes live in, centred on the structure */
  min: [-2, 0, -2] as const,
  max: [16, 16, 7] as const,
  /** motes closer to the camera than this are re-drawn (keeps them behind the focus plane, like the reference) */
  minCameraDistance: 7.5,
  /** orbit radius of each mote's loop drift */
  drift: 0.18,
  size: [0.014, 0.03] as const,
};

/** Fine sparkle "particle haze" hugging the disc surface (the structure dissolving into specks). */
export const SPARKLE = {
  count: 80,
  seed: 78,
  /** radius range on the disc and height above the disc surface */
  r: [1.6, 10.5] as const,
  lift: [0.02, 0.5] as const,
  size: [0.003, 0.007] as const,
};

/** A few big out-of-focus motes right in front of the lens. */
export const BOKEH = { count: 4, seed: 79, distance: [1.6, 3.4] as const, size: [0.006, 0.012] as const };

/** Smoke wisps (noise sprites) drifting near the core. */
export const WISPS = [
  { pos: [2.2, 1.4, 1.0], size: 5.0, seed: 1, opacity: 0.4 },
  { pos: [0.6, 0.9, 1.5], size: 3.4, seed: 2, opacity: 0.25 },
  { pos: [3.6, -0.2, 0.4], size: 6.0, seed: 3, opacity: 0.22 },
  { pos: [1.2, 3.0, 1.8], size: 5.5, seed: 4, opacity: 0.3 },
  { pos: [4.5, 2.5, 0.8], size: 7.0, seed: 5, opacity: 0.25 },
] as const;

/** Static camera (the reference camera does not move). */
export const CAMERA = {
  fov: 40, // vertical, degrees
  position: [-4.35, -6.38, 3.92] as [number, number, number],
  target: [0.3, 0.2, -0.6] as [number, number, number],
  /** roll around the view axis, degrees (+ = counter-clockwise) */
  roll: 40,
  /** world point that should land at `screenAt` (uv, y down) - done with lens shift */
  anchor: [0, 0, 0.8] as [number, number, number],
  screenAt: [0.6, 0.24] as [number, number],
  near: 0.5,
  far: 120,
};

/** cone profile: a layer at radius r is lifted by slope * r^power (negative = outer rings step down, a stepped cone pointing at the light) */
export const FUNNEL = { slope: -0.16, power: 1.25 };
export const funnelZ = (r: number) => FUNNEL.slope * Math.pow(r, FUNNEL.power);

/** dark floor under the ring stack */
/** dark floor under the outer rings; off, so the disc reads as see-through line work */
export const FLOOR = { enabled: false, r0: 2.14, r1: 8.0, z: -0.32 };
