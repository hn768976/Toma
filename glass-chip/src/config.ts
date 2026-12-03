// Everything you might want to tweak: timing, camera path, counts, palettes.
// Lighting / atmosphere / post settings live in look.ts.

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
/** Reference A is 10.000 s (250 frames @25 fps) -> 300 frames @30 fps. */
export const DURATION_IN_FRAMES = 300;
export const LOOP_SECONDS = DURATION_IN_FRAMES / FPS;

/** Look-dev moments (seconds): start, peak camera swing, middle. */
export const LOOKDEV_SECONDS = [0, 3.4, 5.0] as const;

// ---------------------------------------------------------------- camera
// Turntable: camera and studio light are fixed; the chip and board turn 90° per
// loop. The chip is exactly 4-fold symmetric, so frame N equals frame 0.
// Camera values were solved from chip corners hand-picked in 5 reference frames.
export const CAMERA = {
  fovDeg: 15.4,
  target: [-0.03, -0.05, -0.02] as [number, number, number],
  azimuthDeg: 14, // + = camera to the right of the chip's front edge
  elevationDeg: 21.6,
  distance: 6.2,
  turnDegPerLoop: 90, // turntable rotation over one loop
};

// ---------------------------------------------------------------- geometry
export const CHIP = {
  half: 1.0, // substrate half-size (world units)
  radius: 0.13, // corner radius
  bottom: 0.055, // substrate underside height = pin height
  thickness: 0.085,
  pinPitch: 0.072,
  pinWidth: 0.027,
  die: { half: 0.34, height: 0.11, radius: 0.035, legPitch: 0.02 },
};

export const GROUND = { half: 5.0, textureSize: 4096 };

/** Dust: count per quadrant (the field is replicated 4x for the seamless turn). */
export const PARTICLES = { perQuadrant: 34, seed: 7 };

export const SEEDS = { traces: 11, print: 23, die: 31 };

// ---------------------------------------------------------------- palettes
// Version 1 is greyscale like the reference. Version 2 keeps every value but
// remaps luminance through a colour gradient (shadow -> mid -> highlight).
export type Palette = {
  name: string;
  /** 0 = greyscale, 1 = full gradient map */
  mapMix: number;
  shadow: [number, number, number];
  mid: [number, number, number];
  highlight: [number, number, number];
};

export const PALETTES: Record<"v1" | "v2", Palette> = {
  v1: { name: "Greyscale (reference)", mapMix: 0, shadow: [0, 0, 0], mid: [0.5, 0.5, 0.5], highlight: [1, 1, 1] },
  v2: {
    name: "Indigo / cyan / amber",
    mapMix: 1,
    shadow: [0x0b / 255, 0x10 / 255, 0x3a / 255], // #0B103A deep indigo
    mid: [0x1f / 255, 0x9c / 255, 0xb4 / 255], // #1F9CB4 cyan-teal
    highlight: [0xff / 255, 0xe0 / 255, 0xa8 / 255], // #FFE0A8 warm amber-white
  },
};
