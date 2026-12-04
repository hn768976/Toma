/**
 * neon-tubes — all easy-to-change numbers: timing, tube layout, colours, camera.
 * Frame numbers are 0-based composition frames at 30 fps.
 */
export const VIDEO = {
  width: 3840,
  height: 2160,
  fps: 30,
  // Reference: 10.043 s at 29.97 fps -> round(10.043 * 30) = 301 frames. Starts and ends dark (loops).
  durationInFrames: 301,
} as const;

/** Room & camera (metres). Floor is y = 0, back wall is z = 0, camera looks down -z. */
export const ROOM = {
  cameraHeight: 1.05,
  cameraDistance: 6.0,
  fovDeg: 40, // vertical
  tubeZ: 0.06, // tubes stand this far in front of the wall
  tubeHeight: 2.6,
  tubeRadius: 0.011,
} as const;

export type TubeGroup = "blue" | "magenta" | "cyan";

/** Tubes, placed by their screen x (0..1) in the V1 framing — sampled from the reference. */
export const TUBES: { screenX: number; group: TubeGroup }[] = [
  { screenX: 0.104, group: "blue" },
  { screenX: 0.181, group: "magenta" },
  { screenX: 0.272, group: "cyan" },
  { screenX: 0.716, group: "cyan" },
  { screenX: 0.805, group: "magenta" },
  { screenX: 0.898, group: "blue" },
];

/** Colours (sRGB hex). core = the white-hot centre line, glow = the coloured tube body / halo. */
/** coreGain = brightness of the white-hot centre line relative to the body; washShift = metres the wash is offset outward (+) or inward (-); wash = strength of the coloured column of light the tube throws on the wall behind it. */
export const GROUP_COLOURS: Record<TubeGroup, { core: string; glow: string; intensity: number; coreGain: number; wash: number; washShift: number }> = {
  blue: { core: "#48dcff", glow: "#1c50ff", intensity: 1.0, coreGain: 1.0, wash: 1.7, washShift: 0.06 },
  magenta: { core: "#ffb4f6", glow: "#c81ef8", intensity: 0.62, coreGain: 1.2, wash: 2.0, washShift: -0.04 },
  cyan: { core: "#88fff8", glow: "#10b8f0", intensity: 0.5, coreGain: 2.2, wash: 0.25, washShift: 0.03 },
};

/** Light-up: each pair lights from the top down (frame it starts, frames it takes). */
export const GROW: Record<TubeGroup, { start: number; frames: number }> = {
  blue: { start: 0.2, frames: 19.6 },
  magenta: { start: 9.3, frames: 20.0 },
  cyan: { start: 17.8, frames: 18.0 },
};

/**
 * Flicker: frames on which a group is OFF. Measured frame-by-frame from the reference
 * (three bursts; the last one ends with every tube dark so the loop restarts cleanly).
 */
const burst = (at: number): [number, TubeGroup[]][] => [
  [at + 0, ["blue"]],
  [at + 2, ["blue"]],
  [at + 3, ["cyan"]],
  [at + 5, ["magenta", "cyan"]],
  [at + 7, ["magenta"]],
];
export const FLICKER_OFF: [number, TubeGroup[]][] = [
  ...burst(61),
  ...burst(174),
  [287, ["blue"]],
  [289, ["blue"]],
  [290, ["cyan"]],
  [292, ["magenta", "cyan"]],
  [294, ["blue", "magenta"]],
  [295, ["blue"]],
  [296, ["blue"]],
  [297, ["blue", "cyan"]],
  [298, ["blue", "cyan"]],
  [299, ["blue", "magenta", "cyan"]],
  [300, ["blue", "magenta", "cyan"]],
];

/** Mains hum: small brightness ripple, a whole number of cycles per loop so it loops. */
export const HUM = { cyclesPerLoop: 30, amount: 0.025 } as const;

/** V2 camera move: a slow orbit + dolly that returns to the V1 pose at the loop point. */
export const CAMERA_MOVE = {
  orbitX: 1.1, // metres of sideways travel at the extreme
  dollyIn: 0.8, // metres closer at the middle of the loop
  riseY: 0.25, // metres higher at the middle of the loop
  lookAtY: 1.1,
} as const;
