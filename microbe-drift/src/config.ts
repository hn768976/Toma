// Scene data for "microbe-drift": counts, sizes, timings, palettes.
// Edit here to change what is in the shot. Look/lighting values live in look.ts.

export const FPS = 30;
export const DURATION_FRAMES = 211; // reference: 7.0333 s x 30 fps = 211 frames
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const SEED = 20261215;

// Camera: a slow forward dolly through the colony (focus of expansion slightly up-right).
export const CAMERA = {
  fovY: 40, // degrees
  // direction of travel as a point in the frame (0..1, y down) the dolly heads toward
  headingUV: [0.54, 0.02] as [number, number],
  travel: 4.3, // world units travelled over the whole shot
  focusStart: 8, // focus distance at frame 0
  focusEnd: 6.2, // focus pulls in slightly so a sharp layer stays in frame
  near: 0.3,
  far: 80,
};

// Random population (in addition to the hand-placed hero cells below).
export const POPULATION = {
  count: 1450,
  zMin: 6.5,
  zMax: 46,
  lateralMargin: 1.35, // multiple of the frustum width
  mix: { coccus: 0.665, rod: 0.15, spiky: 0.07, chain: 0.115 },
  coccusRadius: [0.16, 0.42] as [number, number],
  rodRadius: [0.13, 0.26] as [number, number],
  rodHalfLen: [0.25, 0.85] as [number, number],
  spikyHalfLen: [0.16, 0.24] as [number, number],
  drift: 0.06, // world units / s
  spin: [0.05, 0.45] as [number, number], // rad / s
};

export type CellKind = "coccus" | "rod" | "spiky";

// Hand-placed hero cells, positioned on the reference's frame 0 layout.
// u, v: frame position at frame 0 (0..1, v down); z: distance from camera;
// r: radius; h: cylinder half length (rods); a: on-screen angle (deg, CCW from +x);
// tilt: lean toward camera (deg); spin: rad/s about a random axis; bend: curvature.
export type Hero = {
  kind: CellKind;
  u: number;
  v: number;
  z: number;
  r: number;
  h?: number;
  a?: number;
  tilt?: number;
  spin?: number;
  bend?: number;
  atEnd?: boolean; // u, v, z are given in the LAST frame (cells that arrive late in the shot)
  inPlane?: boolean; // tumble only in the image plane (keeps spiky cells side-on)
  extra?: boolean; // added later: seeded after the population so the population layout is unchanged
};

export const HEROES: Hero[] = [
  { kind: "rod", u: 0.2, v: 0.17, z: 8, r: 0.36, h: 0.85, a: 55, tilt: 15, spin: 0.16 },
  { kind: "coccus", u: 0.245, v: 0.105, z: 7.7, r: 0.3 },
  { kind: "coccus", u: 0.338, v: 0.21, z: 8.6, r: 0.31 },
  { kind: "rod", u: 0.265, v: 0.27, z: 12, r: 0.24, h: 0.5, a: 40, tilt: 30 },
  { kind: "spiky", u: 0.15, v: 0.46, z: 7.0, r: 0.170, h: 0.256, a: 72, spin: 0.2, inPlane: true },
  { kind: "spiky", u: 0.62, v: 0.31, z: 8.2, r: 0.170, h: 0.256, a: -28, spin: 0.3, inPlane: true },
  { kind: "spiky", u: 0.41, v: 0.465, z: 8.6, r: 0.200, h: 0.300, a: 58, spin: 0.3, inPlane: true },
  { kind: "coccus", u: 0.592, v: 0.5, z: 8, r: 0.38 },
  { kind: "rod", u: 0.715, v: 0.535, z: 8, r: 0.3, h: 0.45, a: 12, tilt: 10, bend: 0.22, spin: 0.08 },
  { kind: "coccus", u: 0.8, v: 0.555, z: 7.6, r: 0.42 },
  { kind: "coccus", u: 0.86, v: 0.385, z: 8.1, r: 0.46 },
  { kind: "coccus", u: 0.332, v: 0.66, z: 8.3, r: 0.42 },
  { kind: "coccus", u: 0.45, v: 0.745, z: 7.4, r: 0.6 },
  { kind: "rod", u: 0.2, v: 1.02, z: 2.8, r: 0.15, h: 0.5, a: 4, tilt: 5 },
  { kind: "rod", u: 1.02, v: 0.72, z: 2.6, r: 0.15, h: 0.45, a: 85, tilt: 5 },
  { kind: "coccus", u: 0.962, v: 0.118, z: 9, r: 0.19 },
  { kind: "coccus", u: 0.962, v: 0.205, z: 9, r: 0.17 },
  { kind: "coccus", u: 0.505, v: 0.565, z: 8.2, r: 0.12 },
  { kind: "coccus", u: 0.12, v: 0.83, z: 8.2, r: 0.14 },
  { kind: "coccus", u: 0.875, v: 0.55, z: 8.4, r: 0.14 },
  { kind: "coccus", u: 0.215, v: 0.445, z: 9, r: 0.12 },
  { kind: "spiky", u: 0.08, v: 0.2, z: 11, r: 0.17, h: 0.255, a: 40, spin: 0.2, inPlane: true, extra: true },
  { kind: "spiky", u: 0.5, v: 0.12, z: 9.5, r: 0.15, h: 0.22, a: -15, spin: 0.25, inPlane: true, extra: true },
  { kind: "spiky", u: 0.9, v: 0.72, z: 6.0, r: 0.15, h: 0.22, a: 60, spin: 0.2, inPlane: true, extra: true },
  { kind: "spiky", u: 0.3, v: 0.9, z: 13, r: 0.17, h: 0.255, a: -50, spin: 0.2, inPlane: true, extra: true },
  { kind: "spiky", u: 0.69, v: 0.915, z: 7, r: 0.170, h: 0.256, a: 8, spin: 0.25, inPlane: true },
  // late arrivals, placed near the focus distance in the final frame, loosely spread
  { kind: "rod", u: 0.22, v: 0.2, z: 6.3, r: 0.3, h: 0.7, a: 38, tilt: 10, atEnd: true },
  { kind: "coccus", u: 0.06, v: 0.95, z: 3.2, r: 0.32, atEnd: true },
  { kind: "coccus", u: 0.97, v: 0.55, z: 3.0, r: 0.34, atEnd: true },
  { kind: "rod", u: 0.74, v: 0.76, z: 6.1, r: 0.42, h: 0.95, a: 6, tilt: 8, atEnd: true },
  { kind: "coccus", u: 0.3, v: 0.52, z: 6.5, r: 0.22, atEnd: true },
  { kind: "coccus", u: 0.5, v: 0.62, z: 6.3, r: 0.2, atEnd: true },
  { kind: "coccus", u: 0.6, v: 0.36, z: 6.7, r: 0.24, atEnd: true },
  { kind: "coccus", u: 0.12, v: 0.72, z: 6.4, r: 0.18, atEnd: true },
  { kind: "spiky", u: 0.42, v: 0.42, z: 6.5, r: 0.170, h: 0.256, a: 20, spin: 0.25, atEnd: true, inPlane: true },
  { kind: "spiky", u: 0.86, v: 0.3, z: 6.5, r: 0.170, h: 0.256, a: -35, spin: 0.25, atEnd: true, inPlane: true },
];

// Cell colours (sRGB hex). V1 matches the reference stain; V2 swaps the palette only.
export type Palette = {
  background: string; // lab-white backdrop
  cellInner: string; // dense core (thickest part of the translucent body)
  cellRim: string; // thin, paler edge
  fog: string; // colour distant cells fade into (≈ background)
};

export const PALETTES: Record<"v1" | "v2", Palette> = {
  // sampled from the reference: bg #eae9ec, cores #3f79a9, pale edges #83a5c9, far blobs #dbdfe3
  v1: { background: "#efeef1", cellInner: "#3a729f", cellRim: "#abc7dd", fog: "#d6e0e8" },
  // V2: a safranin / fuchsine stain — magenta-violet cells on a faintly warm white
  v2: { background: "#f2eeee", cellInner: "#a42f6c", cellRim: "#e0a0c2", fog: "#eddae2" },
};
