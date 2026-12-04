// Design data for the cube-tile sphere: geometry, lights, camera paths, timing.
// Angles are in degrees. Azimuth 0 = looking down -Z, +90 = towards +X.
// Elevation + = up. Distances are fractions of the sphere radius unless noted.

export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  durationInFrames: 240, // reference: 8.000 s @ 30 fps (exact), seamless loop
};

export const SEED = 1729;

export const SPHERE = {
  radius: 10, // world units
  tilesPerFaceEdge: 24, // cube-sphere tiling: 6 x 24 x 24 = 3456 tiles
  tileFill: 0.86, // tile width as a fraction of its cell (rest = black gap)
  tileDepth: 0.6, // tile depth as a fraction of its cell
  bevel: 0.05, // bevel radius as a fraction of the cell
  insetJitter: 0.12, // random push-back of tiles (fraction of cell)
  protrudeChance: 0.03, // share of tiles that stick out towards the centre
  protrudeMin: 0.25,
  protrudeMax: 0.8,
  tiltJitterDeg: 2.5,
  tileAlbedoMin: 0.35, // per-tile reflectance = min + range * random^power: mildly uneven,
  tileAlbedoRange: 1.1, // so a lit wall has some tile-to-tile variation without a checkerboard
  tileAlbedoPower: 1.8,
};

// Single tiles that glow on their own (an emissive pulse per tile), scattered over
// the whole sphere: a few light up with each beat, staggered so they flicker on one
// after another. Gives the reference's "whole tiles lit" look, e.g. the lone blue
// tiles in the dark middle of the clip.
export const TILE_GLOW = {
  seed: 4242, // separate stream: changing it doesn't move the tiles
  chance: 0.03, // share of tiles that glow on some beat
  color: "#1f78ff",
  gain: 1.1, // emissive strength at the top of a tile's pulse (x LOOK.exposure)
  levelMin: 0.35, // each glowing tile peaks somewhere between levelMin and 1
  beats: [
    { at: 104, width: 9 },
    { at: 118, width: 9 },
    { at: 132, width: 9 },
  ],
  stagger: 10, // +- frames of random offset per tile around its beat
};

export type LightDef = {
  name: string;
  color: string;
  intensity: number; // brightness on the wall right under the light (distance-normalised), x LOOK.exposure
  az: number;
  el: number;
  dist: number; // spotlight's distance from centre (fraction of radius), on the same az/el as its pool
  cone: number; // pool half-angle (deg): spotlight cone, soft-edged by LOOK.penumbra
  core: number; // brightness of the pool's narrow hot core (0 = none); cone in LOOK.coreCone
  coreColor: string;
  pulseAt: number; // frame where the pool is at full brightness ...
  pulseWidth: number; // ... and its Gaussian width in frames (periodic over the loop; 0 = always on)
  wobbleAz: number; // small looping drift (deg), one cycle per clip
  wobbleEl: number;
  phase: number; // 0..1
};

const BLUE = "#2a8cff"; // electric azure blue for the broad pool; its core is whiter (LOOK.core)
const STEEL = "#dde3ee"; // neutral steel white
const BLUE_CORE = "#5cc8ff"; // the blue pools burn to cyan-white in the centre
const STEEL_CORE = "#f2f4f8";

// Each pool blooms and fades on its beat (pulseAt / pulseWidth), so the
// brightness timeline follows the reference.
// Light pools sit off the camera's line of sight so each frame is lit from the side
// (pools in the corners, not a centred spotlight). Beats follow the reference:
// blue at 0 s / 8 s, white 0.7-2.3 s, blue 3-3.7 s, dark ~4 s, big white wall 5.3-6.3 s, dark 6.7-7.3 s.
export const LIGHTS: LightDef[] = [
  { name: "blue-start-a", color: BLUE, intensity: 28, az: -10, el: 18, dist: 0.72, cone: 60, core: 70, coreColor: BLUE_CORE, pulseAt: 0, pulseWidth: 8, wobbleAz: 6, wobbleEl: 4, phase: 0.1 },
  { name: "blue-start-b", color: BLUE, intensity: 20, az: 20, el: -8, dist: 0.72, cone: 60, core: 45, coreColor: BLUE_CORE, pulseAt: 2, pulseWidth: 8, wobbleAz: 5, wobbleEl: 3, phase: 0.6 },
  { name: "white-1", color: STEEL, intensity: 17, az: 30, el: -10, dist: 0.72, cone: 60, core: 12, coreColor: STEEL_CORE, pulseAt: 20, pulseWidth: 5, wobbleAz: 8, wobbleEl: 5, phase: 0.3 },
  { name: "blue-fill", color: BLUE, intensity: 34, az: 72, el: 2, dist: 0.72, cone: 60, core: 15, coreColor: BLUE_CORE, pulseAt: 48, pulseWidth: 16, wobbleAz: 6, wobbleEl: 4, phase: 0.55 },
  { name: "white-2", color: STEEL, intensity: 30, az: 118, el: -10, dist: 0.72, cone: 60, core: 80, coreColor: STEEL_CORE, pulseAt: 68, pulseWidth: 5, wobbleAz: 10, wobbleEl: 6, phase: 0.8 },
  { name: "blue-mid", color: BLUE, intensity: 40, az: 150, el: -4, dist: 0.72, cone: 60, core: 27, coreColor: BLUE_CORE, pulseAt: 90, pulseWidth: 9, wobbleAz: 6, wobbleEl: 4, phase: 0.45 },
  { name: "blue-mid-2", color: BLUE, intensity: 4, az: 178, el: 8, dist: 0.72, cone: 40, core: 0, coreColor: BLUE_CORE, pulseAt: 0, pulseWidth: 0, wobbleAz: 7, wobbleEl: 5, phase: 0.2 },
  { name: "white-wall-a", color: STEEL, intensity: 36, az: 284, el: 14, dist: 0.72, cone: 72, core: 340, coreColor: STEEL_CORE, pulseAt: 176, pulseWidth: 14, wobbleAz: 8, wobbleEl: 5, phase: 0.7 },
  { name: "white-wall-b", color: STEEL, intensity: 28, az: 250, el: -22, dist: 0.72, cone: 72, core: 340, coreColor: STEEL_CORE, pulseAt: 182, pulseWidth: 14, wobbleAz: 8, wobbleEl: 5, phase: 0.15 },
];

export type CamKey = {
  t: number; // seconds
  yaw: number; // look azimuth
  pitch: number;
  roll: number;
  dist: number; // camera offset from centre (fraction of radius) ...
  azOff: number; // ... in direction (yaw + azOff)
  y: number; // extra height (fraction of radius)
};

// V1: roaming, tumbling flight (one full turn per loop, pitch and roll swinging).
export const CAMERA_V1: CamKey[] = [
  { t: 0.0, yaw: 0, pitch: 10, roll: 8, dist: 0.3, azOff: 0, y: 0.0 },
  { t: 1.0, yaw: 40, pitch: -8, roll: -12, dist: 0.32, azOff: 20, y: -0.05 },
  { t: 2.0, yaw: 92, pitch: -14, roll: 15, dist: 0.35, azOff: -15, y: -0.08 },
  { t: 3.0, yaw: 146, pitch: 6, roll: -6, dist: 0.3, azOff: 10, y: 0.0 },
  { t: 4.0, yaw: 192, pitch: 12, roll: 10, dist: 0.32, azOff: -20, y: 0.06 },
  { t: 5.0, yaw: 214, pitch: -6, roll: -15, dist: 0.4, azOff: 15, y: 0.0 },
  { t: 6.0, yaw: 262, pitch: -10, roll: 8, dist: 0.38, azOff: 0, y: -0.06 },
  { t: 7.0, yaw: 322, pitch: 15, roll: -10, dist: 0.3, azOff: -10, y: 0.05 },
];
// Over one loop the yaw advances by exactly one full turn.
export const YAW_TURNS_PER_LOOP = 1;

// V2: a steady, level orbit. Same route around the sphere (one turn per loop,
// passing the same light pools), but constant speed, no pitch, no roll.
export const CAMERA_V2 = {
  orbitRadius: 0.55, // camera circles the centre at this distance
  yawOffset: 0, // look azimuth at t=0
  leadDeg: 90, // camera sits a quarter turn round from where it looks: oblique views along the curved wall
  pitch: 0,
  roll: 0,
};

export const LENS = {
  fovVertical: 58, // degrees (16:9 -> ~89 deg horizontal): strong curvature of the tile sphere
  near: 0.05,
  far: 60,
};

// Look-dev moments (frames) used for still matching: start, middle, peak.
export const LOOKDEV_MOMENTS = [0, 120, 180];

// Light glowing through the seams between the tiles: a shell just behind the tile
// wall carries a few soft patches of light that pulse on their own beats, so the
// black gaps light up as a glowing grid (ladders and crosses) while the tile faces
// stay dark. Directions as for LIGHTS (az, el), radius = patch size in degrees.
export const SEAM_GLOWS = [
  { color: STEEL_CORE, gain: 1.1, az: 50, el: -15, radius: 6.5, at: 40, width: 6 },
  { color: STEEL_CORE, gain: 1.2, az: 125, el: 0, radius: 6, at: 80, width: 7 },
  { color: BLUE_CORE, gain: 1.2, az: -62, el: 2, radius: 6.5, at: 200, width: 7 },
  { color: STEEL_CORE, gain: 1.1, az: -45, el: -14, radius: 5.5, at: 206, width: 6 },
];
