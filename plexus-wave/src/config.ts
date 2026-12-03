// Shape, count, timing and colour settings. Change these to restyle the piece.
// Look settings (exposure, bloom, fog, depth of field, grain) live in look.ts.

export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
// Reference: 13.013 s at 29.97 fps -> round(13.013 * 30) = 390 frames (13.000 s).
export const DURATION_IN_FRAMES = 390;

export const SEED = 20261203;

// Terrain repeats every PERIOD world units in depth (z). The dot and node lattices
// cover DEPTH = PERIOD * PERIODS_IN_VIEW, so the V2 fly-over can scroll exactly one
// PERIOD per loop and land on an identical frame.
export const TERRAIN = {
  period: 16,
  periodsInView: 3,
  zFar: -38, // far edge of the lattice (hidden in fog)
  xMin: -14,
  xMax: 14,
  // Wave layers: amplitude, x frequency, z cycles per period, loop cycles, phase.
  // Phases are randomised from SEED; edit amplitudes/frequencies here.
  waves: [
    { amp: 0.45, kx: 0.22, mz: 1, cycles: 0 }, // static large-scale shape
    { amp: 0.26, kx: -0.47, mz: 2, cycles: 1 },
    { amp: 0.2, kx: 0.83, mz: 3, cycles: 1 },
    { amp: 0.17, kx: 1.31, mz: -5, cycles: -2 },
    { amp: 0.14, kx: -2.2, mz: 8, cycles: 2 },
    { amp: 0.08, kx: 3.4, mz: 13, cycles: -3 },
    { amp: 0.035, kx: 6.3, mz: 3, cycles: 3 }, // fine ripple: makes the dot rows wiggle
  ],
  warp: 0.55, // domain-warp strength: makes ridges organic instead of sinusoidal
  slopeX: 0.1, // terrain rises gently toward +x (right of frame)
};

export const DOTS = {
  dx: 0.012, // spacing across (x)
  dz: 0.04, // spacing in depth (z)
  radius: 1.6, // in-focus radius, px at 4K
  energy: 1.0,
  // slope shading: dot rows catch light on ripple faces (light from upper back-left)
  shade: 1.0,
  lightDir: [-0.25, 0.7, 0.65] as [number, number, number],
};

export const PLEXUS = {
  spacingX: 0.3,
  spacingZ: 0.4, // must divide TERRAIN.period
  jitter: 0.42, // fraction of spacing
  lift: 0.14, // plexus floats this far above the dotted surface
  liftRandom: 0.25,
  follow: 0.9, // how strongly the plexus follows the terrain height
  drift: 0.09, // small looping orbit of each node
  edgeKeep: 0.78, // fraction of triangulation edges drawn
  nodeRadius: 12, // in-focus radius, px at 4K
  lineWidth: 0.9, // in-focus half width, px at 4K
  magentaShare: 0.45,
};

// Camera (world units). V1 is static; V2 flies forward one terrain PERIOD per loop.
export const CAMERA = {
  fov: 30,
  position: [0, 1.6, 5.5] as [number, number, number],
  target: [1.2, -0.85, -4] as [number, number, number],
  roll: -17, // degrees, negative tilts the horizon up to the right
  near: 0.1,
  far: 200,
};

export const FLYOVER = {
  periodsPerLoop: 1, // V2: terrain scrolls this many PERIODs toward camera per loop
};

// Colours are display sRGB hex. Converted to linear in the renderer.
export const PALETTE_V1 = {
  bgTopLeft: '#3a0050',
  bgTopRight: '#2a1070',
  bgBottomLeft: '#140c78',
  bgBottomRight: '#081470',
  dotLow: '#4636e6',
  dotHigh: '#a68aff',
  dotFar: '#7a3ee0',
  line: '#c8d0ff',
  nodeA: '#22b4ff', // cyan
  nodeB: '#ff2fc0', // magenta
  bgGlow: '#2a1aa8',
  sparkle: '#ffc6f2',
  bloomTint: '#9a6cff',
};

export type Palette = typeof PALETTE_V1;
