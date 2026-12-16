// Everything you are likely to tweak: timing, counts, palettes, camera path.
// Units are metres (the rack is modelled at real-world size).

export const FPS = 30;
// Reference: 10.04 s @ 25 fps (251 frames) → round(10.04 × 30) = 301 frames = 10.0333 s.
export const DURATION_IN_FRAMES = 301;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const RACK = {
  bays: 22, // drive bays per 2U chassis
  bayPitch: 0.024, // wider bays: caddy front about 1:4 like the reference
  chassisWidth: 0.55,
  unit: 0.04445, // 1U
  // chassis stack, bottom → top (type, height in U)
  stack: [
    { type: "drives", u: 2 },
    { type: "drives", u: 2 },
    { type: "drives", u: 2 },
    { type: "server", u: 1 },
    { type: "server", u: 1 },
    { type: "drives", u: 2 },
  ] as const,
  mainIndex: 2, // the 2U chassis the camera frames
  // fraction of LEDs that flicker with disk activity
  activeLedFraction: 0.35,
};

export type Palette = {
  fog: string;
  envTop: string;
  envBottom: string;
  key: string; // cool key light from the front-left
  keyPoint: string; // upper-left key (point light) giving the left-to-right falloff
  handleRim: string;
  keyIntensity: number;
  warm: string; // grazing warm light from the right
  warmIntensity: number;
  rim: string; // light catching the top edges of rails
  plate: string; // drive caddy raised top block albedo
  body: string; // drive caddy handle body albedo
  tab: string; // small latch tab under the LED
  plateEmissive: string;
  latch: string; // caddy latch edge on the raised top block (orange in V1)
  latchDark: string; // the same edge along the handle body, in shadow
  latchEmissive: number;
  led: string;
  led2: string; // some LEDs are blue-white
  ledIntensity: number;
  handle: string; // rack-ear handles
  chassis: string;
  serverPanel: string; // 1U server front panels
  amber: string; // tiny status lights on the rack post
};

export const PALETTE_V1: Palette = {
  fog: "#01040f",
  envTop: "#2a5ab0",
  envBottom: "#020410",
  key: "#7cc0ff",
  keyPoint: "#c8d8ff",
  handleRim: "#ffd8e8",
  keyIntensity: 2.6,
  warm: "#ffa040",
  warmIntensity: 0.45,
  rim: "#5ab0ff",
  plate: "#8e9ad0",
  body: "#2a3146",
  tab: "#2a8a80",
  plateEmissive: "#0c1640",
  latch: "#a07a2c",
  latchDark: "#5a4228",
  latchEmissive: 0.0,
  led: "#5cff8a",
  led2: "#59ff8c",
  ledIntensity: 9.3,
  handle: "#a494ae",
  chassis: "#0c1430",
  serverPanel: "#1e2a58",
  amber: "#9a9a48",
};

// Version 2: same scene, same camera, a different colour palette
// (crimson/magenta key light, cyan latches and LEDs).
export const PALETTE_V2: Palette = {
  ...PALETTE_V1,
  fog: "#040105",
  envTop: "#5a0a2c",
  envBottom: "#0a0206",
  key: "#ff3a6a",
  keyPoint: "#ffc8d8",
  handleRim: "#c8f0ff",
  warm: "#2ad8ff",
  rim: "#ff6a9a",
  plate: "#b48a98",
  body: "#3c2c36",
  tab: "#30a0b0",
  plateEmissive: "#3a0818",
  latch: "#2aa8c8",
  latchDark: "#0a3040",
  led: "#4af0ff",
  led2: "#4af0ff",
  handle: "#8a8aa0",
  chassis: "#16060e",
  serverPanel: "#3a0c20",
  amber: "#40e0ff",
};

// Camera path (lateral truck along the rack face, slight push and rise).
// t is 0..1 over the clip; positions are eased with CAMERA.ease.
export const CAMERA = {
  // Fitted to landmarks in the reference (bay positions and pitch): a telephoto view, about
  // 0.53 m from the rack, yawed ~62° to its face. The camera trucks parallel to the rack (+x).
  fov: 17,
  // y = 0 is the centre of the main 2U drive chassis
  from: { pos: [0.5542, -0.0025, 0.2113], target: [0.1010, 0.0024, 0.0] },
  to: { pos: [0.8532, -0.0025, 0.2113], target: [0.4000, 0.0024, 0.0] },
};

// Look-dev moments (seconds into the clip): start, middle, peak (brightest frame).
export const LOOKDEV_SECONDS = [0, 5, 7.5];
