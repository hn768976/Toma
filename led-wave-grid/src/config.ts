// ---------------------------------------------------------------------------
// led-wave-grid: every timing, count and wave parameter lives here.
// Units: LED cells (columns / rows), frames at 30 fps.
// The wave parameters were fitted to the reference with a least-squares
// phase model (see README "How the motion was derived").
// ---------------------------------------------------------------------------

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const DURATION_IN_FRAMES = 678; // 22.600 s, same as the reference

export const GRID = {
  cols: 24,
  rows: 14,
} as const;

// Centre of the grid in cell units (cells are indexed 0..cols-1).
export const XC = (GRID.cols - 1) / 2; // 11.5
export const YC = (GRID.rows - 1) / 2; // 6.5

// Every wave family moves exactly one wavelength every 8.5 frames.
export const FRAMES_PER_CYCLE = 8.5;

// Band brightness across one wavelength: full inside |u| < plateau,
// smooth fall to zero at |u| = edge (u = phase distance from crest, -0.5..0.5).
export const BAND_PROFILE = { plateau: 0.12, edge: 0.34 } as const;

// A family's crest position:  u = d(x,y)/lambda - c(f),  c(f) = dir*f/FRAMES_PER_CYCLE + phase
// `ids` = [first, last] band identity that is ever lit (gates intro/outro of each family).
export type Family = {
  lambda: number;
  dir: 1 | -1; // +1: bands travel towards larger d, -1: towards smaller d
  phase: number; // cycles
  ids: [number, number];
};

// Family 1: chevron bands ( ">" ) travelling left -> right. A mirror line
// m(f) sweeps in from the right edge, folds the pattern into a symmetric
// converging ")(" X-pattern, then moves to the left so the whole wall
// travels right -> left ("<").
export const CHEVRON = {
  k: -0.5, // chevron slope (cells of x per cell of y, hyperbolic)
  e: 0.25, // roundness of the chevron tip
  family: { lambda: 6.4, dir: 1, phase: -0.13472, ids: [-43, -2] } as Family,
  phaseLate: -0.02085, // phase after the fold (small re-sync seen in the reference)
  phaseRamp: [106, 130] as [number, number], // frames over which phase -> phaseLate
  // mirror line: x-position in cells (99 = no mirror). The pattern cross-fades
  // between mirror positions over [startFrame, endFrame] (the reference blends
  // smoothly here rather than sweeping the fold across the wall).
  mirror: [
    // [startFrame, endFrame, from, to]
    [122, 130, 99, XC],
    [242, 250, XC, -1.3],
  ] as [number, number, number, number][],
};

// Family 4: horizontal bands converging on the middle row from top and bottom.
export const CONVERGE_V = {
  k: -0.3,
  e: 0.5,
  family: { lambda: 6.7, dir: -1, phase: -0.40555, ids: [41, 52] } as Family,
};

// Family 5: diamond-ish rings expanding from the centre (taller than wide).
export const RINGS = {
  p: 1.25, // superellipse exponent (2 = ellipse, 1 = diamond)
  ay: 0.65, // vertical metric scale (<1 = taller rings)
  family: { lambda: 6.0, dir: 1, phase: 0.28330, ids: [-63, -52] } as Family,
};

// Family 6: wide ellipses expanding from the centre.
export const ELLIPSES = {
  p: 1.5,
  ay: 2.75, // >1 = wider than tall
  family: { lambda: 16.5, dir: 1, phase: 0.00557, ids: [-75, -64] } as Family,
};

// Per-LED brightness variation (static, seeded) and lens texture seeds.
export const LED_VARIATION = { seed: 20261204, gainJitter: 0.15, hotShare: 0.025 } as const;

// Timing beats (seconds) – for documentation / README.
export const BEATS = [
  { t: 0.07, what: "first chevron enters from the left edge" },
  { t: 3.53, what: "phase re-sync starts" },
  { t: 4.07, what: "mirror line sweeps in from the right: converging X pattern" },
  { t: 8.07, what: "mirror line jumps to the left edge: chevrons travel right-to-left" },
  { t: 10.7, what: "last chevron leaves, right side goes dark first" },
  { t: 11.1, what: "bands converge on the middle row from top and bottom" },
  { t: 14.6, what: "rings start expanding from the centre" },
  { t: 18.2, what: "wide ellipses replace the rings" },
  { t: 21.5, what: "emission stops at the centre; wall is dark by 21.75 s" },
];

// ---------------------------------------------------------------------------
// Version 2: camera angle. The same wall seen from an oblique 3D camera.
// ---------------------------------------------------------------------------
export const CAMERA_V2 = {
  // wall is the plane z = 0, centred at the origin, 24 x 14 cell units, y up
  // low on the left, about 30 degrees off the wall's axis; framed so the wall
  // fills the whole picture (visual-match round 1: the old framing left the
  // right third of the frame black)
  position: [-10, -1.5, 14] as [number, number, number],
  target: [-2, 0.2, 0] as [number, number, number],
  fovYDeg: 36,
};
