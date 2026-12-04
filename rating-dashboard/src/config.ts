/**
 * Everything that is content: colours, layout, counts, timings, camera.
 * Units: 1 "unit" = the spacing between two stars in a rating row.
 * UI coordinates: x to the right, y downwards (like a screen).
 */
export const FPS = 30;
export const DURATION_FRAMES = 390; // 13.000 s, matches the reference exactly
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const COLORS = {
  panel: "#284F5E", // dark teal screen background
  hatch: "rgba(160, 200, 215, 0.22)", // fine diagonal lines in the header band
  headerBand: "rgba(120, 165, 180, 0.13)", // lighter strip behind the title
  screenLines: "rgba(150, 190, 205, 0.045)", // LCD-like fine line texture everywhere
  headerText: "#ECE6F2",
  badgeFill: "#438B9A",
  badgeBorder: "#DDE1EA",
  badgeText: "#F6F0FA",
  starOn: "#FCDF3A",
  starOff: "#B6B1B8",
  countText: "#F5EFF8",
  divider: "#A9BAC4",
  cardWhite: "#FCECF7",
  cardBorder: "#3E94BA",
  avatar: "#1E9AD0",
  reviewLabel: "#2B92C4",
};

export const FONT = "Open Sans";

export const LAYOUT = {
  // texture extents on the plane (units) and its density
  extent: { x0: -7, x1: 27, y0: -13, y1: 12 },
  pxPerUnit: 200,
  header: { text: "Send us your feedback", x: 3.68, baseline: -5.43, size: 1.32, bandTop: -6.75, bandBottom: -4.98 },
  badge: { x0: 0.79, x1: 5.82, y0: -4.21, y1: -1.32, radius: 0.62, border: 0.09, textSize: 1.95, cx: 3.32, cy: -2.74 },
  stars: { x0: 0, dx: 1, y0: 0, dy: 1.4163, rOuter: 0.43, rInner: 0.185 },
  counts: { xRight: 7.02, size: 0.74 },
  leftLine: { x: -1.32, y0: -1.95, y1: 11, w: 0.06 },
  divider: { x: 7.95, y0: -4.75, y1: 11, w: 0.065 },
  rightLine: { x: 19.4, y0: -4.6, y1: 11, w: 0.06 },
  cards: {
    cx: 11.25,
    cy: [-2.7, 0.75, 4.2, 7.65],
    stars: [5, 3, 4, 4],
    avatars: ["man", "woman", "man", "woman"] as const,
    r: 1.36,
    border: 0.06,
    pillX0: 12.0,
    pillX1: 17.3,
    pillDy: 0.05,
    pillH: 1.45,
    labelX: 13.7,
    labelDy: -0.36,
    labelSize: 0.45,
    starX0: 13.4,
    starDx: 0.785,
    starDy: 0.27,
    starR: 0.37,
  },
};

/** Rating rows: counts grow linearly (value = floor(start + rate * seconds)), fitted to the readings visible in the reference at 0 s, 6.5 s and 12.9 s. */
export const COUNTS = [
  { stars: 5, start: 957.9, perSecond: 625.63 },
  { stars: 4, start: 479.2, perSecond: 185.75 },
  { stars: 3, start: 87.3, perSecond: 11.31 },
  { stars: 2, start: 23.3, perSecond: 4.03 },
  { stars: 1, start: 0, perSecond: 0.31 },
];

/** Average-rating badge: "4.x", decimal re-rolled every 9-12 frames. */
export const BADGE = { integer: 4, digits: [4, 5, 6, 7, 8, 9], minHold: 9, maxHold: 12, seed: 4211, firstDigit: 6 };

/**
 * Camera. Recovered from the reference by fitting a homography to the star
 * grid (focal 1741 px at 336 px height -> 11.0 deg vertical FOV).
 * Plane coordinates: x right, y down, z = into the screen surface.
 */
export const CAMERA = {
  vfovDeg: 11.02,
  // camera centre in plane coordinates (units) at frame 0
  position: [-20.835, 17.286, -21.025] as [number, number, number],
  // OpenCV-style rows: right, down, forward (plane coordinates)
  right: [0.5810027, 0.81031967, -0.07627515] as [number, number, number],
  down: [-0.42090601, 0.3793517, 0.82397234] as [number, number, number],
  forward: [0.6966161, -0.44662548, 0.56147278] as [number, number, number],
};

/** V1: slide along the header direction (fitted per frame against the reference: 4.83 units, sine ease). */
export const MOVE_V1 = { shift: [4.95, -0.15] as [number, number], easeStart: -0.12, easeEnd: 12.12 };

/** V2: same start framing, but the camera orbits round the focus point and pushes in. */
export const MOVE_V2 = { orbitDeg: -30, pushIn: 0.17, liftDeg: -9, easeStart: -0.12, easeEnd: 12.12, drift: [2.4, 0.9] as [number, number] };
