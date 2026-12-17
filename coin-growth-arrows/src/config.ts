// Everything you are likely to tweak lives here: timing, layout, counts, camera, palettes.
// Look settings (exposure, bloom, fog, grain) are in ./look.ts.

export const FPS = 30;
export const DURATION_IN_FRAMES = 300; // = reference 10.000 s × 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;

// Beats in seconds (measured from the reference, see analysis/ANALYSIS.md).
// The add-on brief's slower timing would be: growStart 1.5, growEnd 4.0, arrowsStart 2.5.
export const TIMING = {
  growStart: 0.55, // all stacks start growing together (first new coins land ~0.6 s)
  growEnd: 2.5, // the tallest (centre) stack lands its last coin; shorter stacks finish earlier
  stackStagger: 0.02, // tiny offset between stacks (by `order`) so they don't tick in lockstep
  coinDrop: 0.12, // fall + settle time of a single coin
  dropHeight: 0.3, // world units a coin falls onto its stack (short: the stacks "grow", nothing hovers)
  arrowsStart: 1.1, // first arrow appears (reference 1.1-1.2 s), riding on top of its growing stack
  arrowRise: 0.9, // fade + scale-in time of one arrow (starts at 35 % size, low on its stack)
  arrowStagger: 0.05,
  pulsePeriod: 2.4, // seconds per gentle arrow pulse
};

// Coin: radius 1 world unit; thickness relative to the radius.
export const COIN = { radius: 0.86, thickness: 0.175, jitter: 0.09, seed: 7 };

// Stacks: x (right), z (toward camera), final coin count, grow order (0 = first).
// The centre-back stack is tallest; heights fall off to the sides and the front.
// Spacing multiplier for the whole layout (stacks and arrows).
export const SPREAD = 0.88;

export const STACKS: { x: number; z: number; count: number; order: number }[] = [
  // back row: a staircase up to the centre peak
  { x: 0.1, z: -2.3, count: 26, order: 0 },
  { x: -2.25, z: -1.6, count: 14, order: 2 },
  { x: 2.3, z: -1.7, count: 15, order: 1 },
  { x: 4.4, z: -1.0, count: 14, order: 3 },
  // middle row
  { x: -0.95, z: 0.15, count: 11, order: 4 },
  { x: 1.35, z: 0.15, count: 8, order: 5 },
  { x: -3.9, z: 0.0, count: 7, order: 6 },
  { x: 5.9, z: 0.5, count: 9, order: 7 },
  // uneven front row with low piles
  { x: -5.3, z: 1.5, count: 5, order: 8 },
  { x: -2.6, z: 2.3, count: 2, order: 9 },
  { x: 0.25, z: 2.35, count: 5, order: 10 },
  { x: 2.85, z: 2.3, count: 1, order: 11 },
  { x: 4.2, z: 2.0, count: 3, order: 12 },
];

// Arrows: base position (x, z), height of the tip when fully risen, size, rise order.
export const ARROWS: { x: number; z: number; tip: number; scale: number; order: number }[] = [
  { x: 0.15, z: -2.6, tip: 7.0, scale: 1.38, order: 0 },
  { x: -2.6, z: -1.9, tip: 4.75, scale: 1.26, order: 1 },
  { x: 3.6, z: -1.9, tip: 5.0, scale: 1.26, order: 2 },
  { x: -5.9, z: 0.9, tip: 3.0, scale: 1.2, order: 3 },
  { x: 6.0, z: 0.0, tip: 3.55, scale: 1.16, order: 4 },
  { x: 0.65, z: 1.3, tip: 2.9, scale: 1.08, order: 5 },
];

// Platform slab, built in its own local space (near corner at maxX/maxZ), then turned
// by `yaw` so that corner points at the camera, and moved so the corner sits at `corner`.
export const SLAB = {
  minX: -90, maxX: 0, minZ: -24, maxZ: 0,
  thickness: 14, // was 3.2: the slab's bottom edge showed at the lower left once the camera orbits
  yaw: -Math.PI / 4,
  corner: [-1.1, 10.5] as [number, number],
};

// Camera keyframes (seconds). Position and look-at target in world units.
// 0–2 s: crane up and pull back from a grazing view; 2–10 s: slow orbit to the right.
export const CAMERA_KEYS: { t: number; pos: [number, number, number]; target: [number, number, number]; fov: number }[] = [
  { t: 0.0, pos: [-7.75, 1.88, 25.4], target: [0.8, 3.79, -0.6], fov: 24 },
  { t: 2.5, pos: [-5.68, 2.39, 25.97], target: [0.59, 3.56, -0.79], fov: 24 },
  { t: 5.0, pos: [-3.69, 2.78, 26.69], target: [0.4, 3.39, -0.91], fov: 24 },
  { t: 7.5, pos: [-1.78, 3.07, 27.53], target: [0.18, 3.26, -0.98], fov: 24 },
  { t: 10.0, pos: [0.05, 3.25, 28.51], target: [-0.09, 3.18, -1.0], fov: 24 },
];

export type Palette = {
  name: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  horizonGlow: string; // soft back light behind the platform
  slabTop: string;
  slabTopSheen: string;
  slabSide: string;
  edgeLine: string;
  coin: string;
  coinRoughness: number;
  envKey: string; // big soft key card in the reflection environment
  envFill: string;
  envTop: string; // overhead softbox
  envSkyTop: string; // reflection-environment surround (seen only in the coins)
  envSkyMid: string;
  envSkyHorizon: string;
  arrowCore: string;
  arrowShaft: string;
  arrowHalo: string;
};

// Version 1: the reference's cool single-hue blue.
export const PALETTE_V1: Palette = {
  name: "blue",
  skyTop: "#000106",
  skyMid: "#0a2558",
  skyHorizon: "#154484",
  horizonGlow: "#1450a0",
  slabTop: "#16469a",
  slabTopSheen: "#3f8ed8",
  slabSide: "#124c9e",
  edgeLine: "#62d2ff",
  coin: "#d3d9e3",
  coinRoughness: 0.34,
  envKey: "#eef5ff",
  envFill: "#9cc8f4",
  envTop: "#e4eefa",
  envSkyTop: "#121c2e",
  envSkyMid: "#5a6a82",
  envSkyHorizon: "#aab8cc",
  arrowCore: "#6ad4ff",
  arrowShaft: "#1f8ef5",
  arrowHalo: "#1f7fff",
};

// Version 2: the one change. Violet and magenta instead of blue (silver coins kept).
export const PALETTE_V2: Palette = {
  name: "violet-magenta",
  skyTop: "#07020f",
  skyMid: "#200a42",
  skyHorizon: "#3e1878",
  horizonGlow: "#8226b8",
  slabTop: "#2a0f5a",
  slabTopSheen: "#9a5ae0",
  slabSide: "#381478",
  edgeLine: "#ff4ad0",
  coin: "#dcdce4",
  coinRoughness: 0.3,
  envKey: "#eee8f6",
  envFill: "#b8a6e4",
  envTop: "#e6def2",
  envSkyTop: "#160c24",
  envSkyMid: "#5a5470",
  envSkyHorizon: "#a8a2bc",
  arrowCore: "#ff1ea0",
  arrowShaft: "#d00a7c",
  arrowHalo: "#ff1690",
};
