/**
 * motor-assembly — every colour, count and timing in one place.
 * Colours are sRGB hex (sampled from the reference where noted).
 */

export const FPS = 30;
export const DURATION_IN_FRAMES = 360; // reference: 12.000 s @ 30 fps
export const WIDTH = 3840;
export const HEIGHT = 2160;

export interface Palette {
  name: string;
  background: string; // far floor / fog colour
  part: string; // the bright plastic parts (V1: blue)
  partStripe: string; // fine light streaks on the plastic parts
  metalDark: string; // flange, housing, bars
  shaft: string;
  boss: string; // grey bearing boss
  chromeTint: string;
  holo: string; // holographic shells
  holoBright: string;
  slotGlow: string; // light inside the housing slots
  floor: string; // lit floor
  floorFar: string; // floor far from the light pool
  floorHatch: string; // hatched floor tiles
  floorLine: string; // tile seams
  hudWhite: string;
  hudCyan: string;
  hudNumber: string;
  envTop: string; // environment used for reflections
  envBottom: string;
  envStrip: string;
  keyLight: string;
  fillSky: string;
  fillGround: string;
  rimLight: string;
}

/** V1 — matches the reference (hex values sampled from its frames). */
export const PALETTE_V1: Palette = {
  name: "reference blue",
  background: "#0a1c26",
  part: "#0a8cff", // lit appearance ≈ #3992ef, shade ≈ #316fbb in the reference
  partStripe: "#8fd8ff",
  metalDark: "#3d7f88", // flange #133c4a, housing #10313e
  shaft: "#123a48",
  boss: "#3f7590",
  chromeTint: "#d6ecf7",
  holo: "#00b8d8", // shells #1c6c82 .. #3b96a1 on screen
  holoBright: "#38e6ff",
  slotGlow: "#2a73c4",
  floor: "#1e4a60", // sampled
  floorFar: "#0f2532",
  floorHatch: "#0c1a26", // sampled
  floorLine: "#2a5a72",
  hudWhite: "#d9eef6",
  hudCyan: "#43e0f0",
  hudNumber: "#2bd0dc",
  envTop: "#3c7894",
  envBottom: "#081a24",
  envStrip: "#e8f6ff",
  keyLight: "#a8d2ff",
  fillSky: "#47b2d8",
  fillGround: "#16302f",
  rimLight: "#59d9ff",
};

/**
 * V2 — the one change: palette. Same scene, camera and timing; the blue/cyan
 * palette becomes a warm "industrial amber" one (orange parts, copper-brown
 * metal and floor, amber holograms and HUD). Every V1 colour was hue-mapped
 * (cyan -> amber, blue -> orange, teal -> warm brown) keeping its lightness and
 * saturation (h' = 38 - (h - 188) * 0.6 degrees), so brightness and contrast
 * match V1. Two entries were mapped from earlier V1 values and kept after the
 * V2 review: part (#ff7412, mapping of the current V1 gives #ff740a) and
 * metalDark (#84612a, a little darker than the mapped #886d3d).
 */
export const PALETTE_V2: Palette = {
  name: "industrial amber",
  background: "#26180a",
  part: "#ff7412",
  partStripe: "#ffc78f",
  metalDark: "#84612a",
  shaft: "#483012",
  boss: "#90693f",
  chromeTint: "#f7e7d6",
  holo: "#d88700",
  holoBright: "#ffb738",
  slotGlow: "#c4672a",
  floor: "#60401e",
  floorFar: "#32200f",
  floorHatch: "#26170c",
  floorLine: "#724f2a",
  hudWhite: "#f6e9d9",
  hudCyan: "#f0b543",
  hudNumber: "#dca22b",
  envTop: "#946a3c",
  envBottom: "#241608",
  envStrip: "#fff3e8",
  keyLight: "#ffcba8",
  fillSky: "#d89847",
  fillGround: "#302916",
  rimLight: "#ffb959",
};

export const COUNTS = {
  flangeHoles: 6,
  flangePins: 4,
  holoColumns: 170, // streak columns around a holographic shell
  holoSegments: 14, // streak segments along a shell
  gearTeeth: 22,
  rotorBars: 6,
  rotorBolts: 8,
  collarLugs: 4,
  housingBolts: 8,
  housingSlots: 10,
  innerSlabs: 6,
  dashLines: 4,
  rulerTicks: 9,
};

/** Timing in seconds. */
export const TIMING = {
  // camera: speed ramps from startSpeed (fraction of peak) to peak at accelEnd,
  // then falls linearly to a stop at stop (measured from the reference by
  // phase-correlating consecutive frames).
  camStartSpeed: 0.55,
  camAccelEnd: 3.4,
  camStop: 11.4,
  wireSpin: 0.28, // rad/s: the chrome loop turning around the axis
  gearSpin: 0.35, // rad/s
  holoScroll: 0.06, // shell streaks sliding along the axis (units/s)
  numberStep: 0.5, // seconds between HUD number updates
  numberStart: 34.98,
  numberDelta: -0.07,
  blueprintOut: [1.2, 2.6] as [number, number], // outline drawing fades
  dashesIn: [0.9, 1.6] as [number, number],
};

/** Scene layout (world units, assembly axis = +X). */
export const LAYOUT = {
  floorY: -1.9,
  bossShift: -0.15, // boss + chrome rings along the axis
  housingShift: -0.3, // housing drum along the axis
  /**
   * Camera keys, solved from the reference: 3D feature points (axis centres,
   * rim tops/bottoms) were matched to reference pixels at frames 0, 180, 357
   * and the camera fitted (see QC report). `at` is a frame; the camera moves
   * between keys along the measured speed profile (TIMING.cam*).
   */
  wireStart: 2.1, // initial roll of the chrome wire loop (radians)
  camKeys: [
    { at: 0, target: [1.05, -0.25, 0.0], offset: [-6.58, 5.01, 7.06], fov: 17.3 },
    { at: 180, target: [5.57, -0.25, 0.0], offset: [-6.14, 5.56, 7.07], fov: 16.5 },
    { at: 357, target: [7.6, -0.2, 0.0], offset: [-5.4, 6.6, 7.6], fov: 17.5 },
  ] as { at: number; target: [number, number, number]; offset: [number, number, number]; fov: number }[],
};
