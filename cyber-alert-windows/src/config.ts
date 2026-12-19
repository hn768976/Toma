// Everything you are likely to tweak lives here: timing, counts, layout, camera paths, colours.
// Look settings (exposure, bloom, depth of field, grain) are in ./look.ts.

export const FPS = 30;
export const DURATION_IN_FRAMES = 360; // = reference 12.000 s × 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const SEED = 1337; // change to reshuffle the fly-through field and the code text

// Colours (sRGB hex)
export const COLORS = {
  bgTop: "#12305a",
  bgBottom: "#163f6c",
  bgDeep: "#0a2240",
  glass: [40, 148, 196] as [number, number, number], // frosted cyan glass body (rgb)
  glassLight: [88, 190, 228] as [number, number, number],
  rim: [140, 236, 255] as [number, number, number],
  titleBar: [160, 168, 186] as [number, number, number],
  addressBar: [112, 117, 130] as [number, number, number],
  dotRed: "#d92d4d",
  dotAmber: "#f2af40",
  dotGreen: "#32d692",
  code: [110, 200, 255] as [number, number, number],
  codeFar: [70, 170, 255] as [number, number, number],
  icon: [245, 252, 255] as [number, number, number],
  alert: "#ff3a5a",
  alertCore: "#ff3a44", // brief #FF3A5A nudged warmer to match the reference strokes (~255,71,62); the hue-preserving curve shows it as-is
};

// Hero window (the one the camera settles on), world units; centred at the origin, facing +z.
export const HERO = { w: 7.0, h: 4.6 };
// Warning triangles on the hero window: [x, y, size] in hero-local units.
export const HERO_ALERTS: [number, number, number][] = [
  // y values include +0.2 so that, after the -0.18 title-bar offset in CyberWorld, the
  // triangles land where they are in the reference (main triangle on the window centre)
  [0, 0.1, 1.55], // main (pulses)
  [-2.43, 1.09, 0.5],
  [-1.55, 0.36, 0.5],
  [-1.85, -0.9, 0.5],
  [2.1, 1.19, 0.5],
  [2.57, -0.01, 0.5],
  [1.79, -1.01, 0.5],
];

export type PanelKind = "alert" | "code" | "plain" | "folder" | "doc" | "ai" | "data" | "codesheet";

// Hand-placed panels around the hero (x, y, z, width, height, kind). z > 0 is nearer the camera.
export const HERO_NEIGHBOURS: { x: number; y: number; z: number; w: number; h: number; kind: PanelKind; yaw?: number }[] = [
  // icon tiles
  { x: -4.93, y: 0.69, z: -0.6, w: 1.8, h: 1.85, kind: "folder" },
  { x: 4.9, y: 2.35, z: -0.9, w: 1.8, h: 1.85, kind: "doc" },
  { x: 4.85, y: -0.3, z: -0.4, w: 1.75, h: 1.85, kind: "ai" },
  { x: -3.05, y: -2.15, z: 0.8, w: 1.45, h: 1.45, kind: "data" }, // a little nearer than the hero: soft but readable, as in the reference
  // near, blurred (frame corners)
  { x: -3.9, y: 2.75, z: 3.0, w: 3.6, h: 1.9, kind: "plain" },
  { x: 4.65, y: -2.35, z: 3.4, w: 4.2, h: 2.2, kind: "plain" },
  { x: -4.6, y: -1.75, z: 3.2, w: 2.6, h: 2.8, kind: "plain" },
  // fly-by alert windows: pass close to the camera in the first second (big defocused red blooms)
  // (placed from the reference: left at 0-0.6 s, top-right ~1.0 s, bottom-left ~1.2 s)
  { x: -3.6, y: -0.9, z: 24.0, w: 3.6, h: 2.4, kind: "alert", yaw: 0.25 },
  { x: 3.7, y: 1.6, z: 17.0, w: 3.4, h: 2.3, kind: "alert", yaw: -0.2 },
  { x: -2.1, y: -2.9, z: 13.0, w: 3.4, h: 2.3, kind: "alert", yaw: 0.15 },
  // mid-depth code columns in the dark gaps (close enough to the focus plane to stay readable as text)
  { x: -7.9, y: 0.9, z: -0.8, w: 3.0, h: 4.6, kind: "codesheet" }, // was x -6.6, w 4.2: sat right behind the folder tile
  { x: 2.6, y: -4.0, z: -1.0, w: 4.6, h: 2.6, kind: "codesheet" }, // was y -3.3: its top showed through the hero's bottom edge
  { x: 7.1, y: -0.6, z: -1.5, w: 3.0, h: 4.4, kind: "codesheet" }, // was x 6.0, w 3.6: sat behind the AI tile
  { x: 7.0, y: 3.6, z: -1.4, w: 3.2, h: 2.4, kind: "codesheet" }, // was x 5.6, y 3.3: sat behind the doc tile
  { x: -2.6, y: 3.3, z: -0.35, w: 5.0, h: 1.6, kind: "codesheet" },
  { x: 1.6, y: 3.4, z: -0.4, w: 4.2, h: 1.5, kind: "codesheet" },
  { x: 2.4, y: -1.75, z: -1.1, w: 2.4, h: 1.2, kind: "codesheet" }, // faint, lower right behind the hero glass only
  { x: -7.6, y: -1.8, z: -0.9, w: 3.0, h: 3.4, kind: "codesheet" },
];

// Procedural fly-through field (seeded).
export const FIELD = {
  // near layer: a few windows between the camera start and the hero that rush past
  count: 10,
  x: [-10, 10] as [number, number],
  y: [-6, 6] as [number, number],
  z: [14, 27] as [number, number], // between the hero neighbours and the Version 1 start (z 35.8)
  width: [4.5, 7.5] as [number, number],
  // wall layer: windows around the hero at about its depth (most of the opening frame)
  wallCount: 9,
  wallX: [-21, 21] as [number, number],
  wallY: [-11.5, 11.5] as [number, number],
  wallZ: [-5, 3] as [number, number],
  wallWidth: [5.0, 7.0] as [number, number],
  // ring layer: between the hero and the final camera, just outside the final framing
  ringCount: 4,
  ringX: [-11, 11] as [number, number],
  ringY: [-6.5, 6.5] as [number, number],
  ringZ: [3.5, 8.5] as [number, number],
  ringWidth: [3.5, 5.5] as [number, number],
  corridor: 1.6, // keep this clear around the Version 1 camera axis
  axis: [0.16, 0.0] as [number, number], // Version 1 camera axis (x, y), see CAMERA_V1
  clearance: 1.0, // min distance from either camera path to any field panel (world units)
  farCount: 4, // panels behind the hero
  // a side field right of the hero (outside the final framing) that the Version 2 arc sweeps through
  sideCount: 60,
  sideX: [10, 40] as [number, number],
  sideWidth: [2.6, 6.0] as [number, number],
  sideZ: [-6, 24] as [number, number],
  farZ: [-22, -7] as [number, number],
};

// Camera paths. Keys in seconds; positions and look-at targets in world units.
export type CamKey = { t: number; pos: [number, number, number]; target: [number, number, number]; roll: number };

// Version 1 (measured from the reference, hero width per frame): a straight dolly along the
// axis through the main triangle. 0-0.3 s barely moving, fastest 0.6-1.4 s, settled ~2.0 s,
// then a slow push-in that keeps decelerating to the end. No lateral move, no roll.
// Keys are joined by a monotone cubic, so speed is smooth through every key.
const AX = 0.16; // camera x: the hero sits 13 px (of 960) left of centre, as in the reference
const dolly = (t: number, z: number): CamKey => ({ t, pos: [AX, 0.0, z], target: [AX, 0.0, 0.0], roll: 0 });
export const CAMERA_V1: CamKey[] = [
  dolly(0.0, 35.8),
  dolly(0.3, 34.75),
  dolly(0.6, 30.7),
  dolly(1.0, 23.9),
  dolly(1.4, 17.2),
  dolly(1.8, 12.8),
  dolly(2.3, 12.2),
  dolly(3.5, 11.65),
  dolly(6.0, 10.9),
  dolly(8.0, 10.6),
  dolly(12.0, 10.5),
];

// Version 2: the one change, the camera movement. A lateral arc in from the right side of
// the field (same speed profile as Version 1), which does NOT rejoin the Version 1 axis:
// after the settle the camera keeps orbiting slowly around the hero window, from about 21
// degrees right of the Version 1 axis to about 9 degrees at the end, so the panels are seen
// from a slowly turning side angle for the whole clip. Same layout, timing and distances.
export const CAMERA_V2: CamKey[] = [
  { t: 0.0, pos: [24.0, 1.2, 22.0], target: [5.0, 0.4, -1.5], roll: -0.04 },
  { t: 0.6, pos: [21.0, 1.0, 20.5], target: [3.8, 0.3, -1.1], roll: -0.035 },
  { t: 1.0, pos: [14.5, 0.7, 18.5], target: [1.4, 0.2, -0.4], roll: -0.02 },
  { t: 1.4, pos: [7.0, 0.35, 15.0], target: [0.6, 0.08, -0.1], roll: -0.006 },
  { t: 1.8, pos: [4.992, 0.25, 11.961], target: [0.16, 0.0, 0.0], roll: 0.0 },
  { t: 2.3, pos: [4.532, 0.3, 11.390], target: [0.16, 0.0, 0.0], roll: 0.0 },
  { t: 3.5, pos: [4.049, 0.32, 10.982], target: [0.16, 0.0, 0.0], roll: 0.0 },
  { t: 6.0, pos: [3.164, 0.34, 10.478], target: [0.16, 0.0, 0.0], roll: 0.0 },
  { t: 8.0, pos: [2.544, 0.35, 10.328], target: [0.16, 0.0, 0.0], roll: 0.0 },
  { t: 12.0, pos: [1.803, 0.36, 10.371], target: [0.16, 0.0, 0.0], roll: 0.0 },
];

export const TIMING = {
  settle: 2.3, // end of the fast move (hand-held drift fades in after this)
  drift: 0.06, // hand-held drift amplitude after the settle (world units)
  mainPulsePeriod: 3.4, // seconds per pulse of the main triangle
  flickerRate: 2.2, // average small-triangle flicker events per second (per triangle ~0.35)
};

export const FOV = 35; // vertical, degrees
