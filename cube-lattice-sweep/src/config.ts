/**
 * WHAT is on screen: geometry, light train, timing, cameras.
 * (HOW it looks — exposure, bloom, grain, material gains — is in look.ts.)
 * World units: 1 = one cube pitch. The wall's front faces sit in the z = 0 plane,
 * the camera looks down −z. A cube is centred on the origin.
 */
export const FPS = 30;
/** Reference: 120 frames at 29.97 fps (4.004 s). At 30 fps that is 120 frames = 4.000 s. */
export const DURATION_FRAMES = 120;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const LATTICE = {
  cubeSize: 0.86, // front face edge length; the remaining 0.14 is the gap with the trusses
  cubeDepth: 0.6,
  cubeRadius: 0.025, // bevel radius
  backLayerZ: -1.55, // z of the front faces of the second layer of cubes
  railOffset: 0.038, // rails sit this far either side of a gap's centre line
  railThickness: 0.03,
  rungSpacing: 1 / 5,
  rungThickness: 0.022,
  trussZ: -0.03, // trusses are set back slightly from the front faces
  beamDepth: 2.2, // z-beams at gap crossings run from z=0 to −beamDepth
  /** The central window block spans columns −windowHalf..windowHalf; the side blocks
   *  beyond it recede into depth and come back once per loop (as in the reference). */
  windowHalf: 3,
  /** How far the side blocks recede at mid-loop (cube pitches). */
  sideRecess: 0.8,
};

/** Light train: point lights behind the front layer, moving +x, alternating colours. */
export const LIGHTS = {
  /** x of light #0 (colour A) at frame 0. */
  x0: 0.0,
  y: 0.0,
  /** Lights sit this far behind the front faces (also the falloff radius). */
  depth: 0.894,
  /** Distance between consecutive lights (A, B, A, …). */
  spacing: 16.69,
  /** Frames for the train to move by two lights, i.e. the colour cycle. 120 / 60 = 2 cycles per loop. */
  cycleFrames: 60,
  /** Falloff exponent: intensity ∝ (depth² / distance²)^beta. */
  beta: 1.2266,
};

export type Palette = {
  name: string;
  /** Linear colour × intensity of the two alternating lights. */
  lightA: [number, number, number];
  lightB: [number, number, number];
};
/** V1: teal / red, fitted to the reference panel colours. */
export const PALETTE: Palette = {
  name: "teal-red",
  lightA: [0.42 * 76.8, 0.955 * 76.8, 1.0 * 76.8],
  lightB: [1.0 * 96, 0.032 * 96, 0.008 * 96],
};

export type CameraSetup = {
  position: [number, number, number];
  target: [number, number, number];
  fovDeg: number; // vertical field of view
  grid: { colMin: number; colMax: number; rowMin: number; rowMax: number };
};
/** V1: straight-on, long lens; the wall fills the frame like the reference. */
export const CAMERA_V1: CameraSetup = {
  position: [0, 0, 20.35],
  target: [0, 0, 0],
  fovDeg: 20,
  grid: { colMin: -9, colMax: 9, rowMin: -6, rowMax: 6 },
};
/** V2: same wall and lights seen from a low three-quarter angle (set in look-dev). */
export const CAMERA_V2: CameraSetup = {
  position: [-7.5, -1.6, 14.5],
  target: [1.0, 0.0, 0],
  fovDeg: 32,
  grid: { colMin: -16, colMax: 90, rowMin: -10, rowMax: 10 },
};
