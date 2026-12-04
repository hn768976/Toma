/**
 * fluted-glass — content, timing, counts and colours.
 * Everything a designer is likely to tweak lives here (the optical "look" is in look.ts).
 *
 * Coordinates: x and y are fractions of the frame (0..1, y = 0 at the top).
 */
export const FPS = 30;
export const DURATION_FRAMES = 300; // 10.010 s reference → round(10.010 × 30) = 300 frames
export const WIDTH = 3840;
export const HEIGHT = 2160;

/** The ribbed glass: vertical flutes of slightly irregular width, with a few narrow slivers. */
export const FLUTES = {
  seed: 23,
  period: 0.035, // average flute width (fraction of frame width) → ~28.5 flutes (measured)
  jitter: 0.22, // ± fraction of the period
  sliverChance: 0.07, // chance that a flute is followed by a narrow sliver
  sliverWidth: [0.18, 0.4] as [number, number], // sliver width as a fraction of the period
  maxCount: 64, // shader array size (do not lower below the generated count)
};

/**
 * Soft light blobs behind the glass. Every motion is a whole number of cycles over the
 * composition, so frame 300 equals frame 0 (seamless loop).
 */
export const BLOBS = {
  seed: 9,
  count: 40,
  sizeX: [0.06, 0.18] as [number, number], // gaussian radius across (fraction of width)
  sizeY: [0.035, 0.08] as [number, number], // gaussian radius up/down (fraction of height)
  intensity: [0.065, 0.19] as [number, number],
  laps: [-1, 1, 1, 2, -1, 1], // horizontal drift: whole laps of the wrap domain per loop
  wrapFrom: -0.45, // the drift wraps around this horizontal span (off-screen at both ends)
  wrapSpan: 1.9,
  bobY: [0.02, 0.09] as [number, number], // vertical bob amplitude
  pulse: [0.35, 0.85] as [number, number], // how much each blob breathes in brightness
  tilt: 0.3, // ± radians: lights are long tilted ribbons crossing many flutes
};

/**
 * Hot spots: brighter lights that flare at set times (the reference's timing beats).
 * time in seconds, position as fraction of frame, drift = how far it slides during the flare.
 */
export const HOTSPOTS = [
  // 1 s: lavender hot spot lower-left of centre, light in the upper right, a band on the right, a left-edge spot
  { time: 1.0, x: 0.33, y: 0.66, sizeX: 0.05, sizeY: 0.13, intensity: 0.79, width: 0.7, driftX: 0.04 },
  { time: 1.0, x: 0.77, y: 0.13, sizeX: 0.08, sizeY: 0.12, intensity: 0.44, width: 0.8, driftX: 0.03 },
  { time: 1.0, x: 0.8, y: 0.52, sizeX: 0.16, sizeY: 0.045, intensity: 0.32, width: 0.8, driftX: 0.03 },
  { time: 1.0, x: 0.0, y: 0.19, sizeX: 0.04, sizeY: 0.09, intensity: 0.72, width: 0.7, driftX: 0.0 },
  { time: 2.0, x: 0.46, y: 0.08, sizeX: 0.06, sizeY: 0.07, intensity: 0.72, width: 0.8, driftX: 0.06 },
  { time: 3.3, x: 0.84, y: 0.1, sizeX: 0.05, sizeY: 0.07, intensity: 0.65, width: 0.6, driftX: 0.04 },
  // 5 s: white-lavender top left, a second lavender band centre, two hot spots on the left edge
  { time: 4.9, x: 0.19, y: 0.1, sizeX: 0.06, sizeY: 0.09, intensity: 0.86, width: 0.8, driftX: 0.05 },
  { time: 5.0, x: 0.56, y: 0.31, sizeX: 0.1, sizeY: 0.05, intensity: 0.48, width: 0.8, driftX: 0.04 },
  { time: 5.0, x: 0.0, y: 0.19, sizeX: 0.04, sizeY: 0.09, intensity: 1.04, width: 0.9, driftX: 0.0 },
  { time: 5.0, x: 0.0, y: 0.77, sizeX: 0.04, sizeY: 0.09, intensity: 1.04, width: 0.9, driftX: 0.0 },
  { time: 6.1, x: 0.04, y: 0.55, sizeX: 0.04, sizeY: 0.12, intensity: 0.65, width: 0.8, driftX: 0.03 },
  // 9 s: a wide band across the middle, light top centre-right, a lavender spot mid-left
  { time: 9.0, x: 0.14, y: 0.67, sizeX: 0.04, sizeY: 0.08, intensity: 0.54, width: 0.8, driftX: 0.03 },
  { time: 9.0, x: 0.45, y: 0.46, sizeX: 0.32, sizeY: 0.08, intensity: 0.32, width: 0.9, driftX: 0.03 },
  { time: 9.0, x: 0.55, y: 0.12, sizeX: 0.14, sizeY: 0.08, intensity: 0.32, width: 0.8, driftX: 0.02 },
  // the left-most slat keeps glowing (as in the reference)
  { time: 5.0, x: 0.006, y: 0.5, sizeX: 0.01, sizeY: 0.4, intensity: 0.35, width: 6.0, driftX: 0.0 },
];

/**
 * Colour ramps: display brightness (0..1) → sRGB colour.
 * V1 is measured from the reference (median colour of each brightness band).
 * V2 is the ONLY change of Version 2: molten magenta → orange → amber.
 */
export type Ramp = [number, string][];

/** Colour of the bright glint on each flute edge (part of the palette). */
export const GLINT_COLORS: Record<"v1" | "v2", string> = { v1: "#4aa8ff", v2: "#ffb347" };

export const PALETTES: Record<"v1" | "v2", Ramp> = {
  v1: [
    [0, "#000106"], [0.025, "#020418"], [0.075, "#02124f"], [0.125, "#042073"], [0.175, "#052d96"],
    [0.225, "#093ab5"], [0.275, "#1147cf"], [0.325, "#1c54e4"], [0.375, "#2b61ef"], [0.425, "#3d6cf4"],
    [0.475, "#4f78f7"], [0.55, "#6e86f9"], [0.65, "#9c9cfb"], [0.75, "#b6b8fc"], [0.85, "#d4d4fd"],
    [0.95, "#f0f1fd"], [1, "#fefefe"],
  ],
  v2: [
    [0, "#030002"], [0.025, "#0b0108"], [0.075, "#3d0331"], [0.125, "#63064a"], [0.175, "#8a0b5a"],
    [0.225, "#b0145e"], [0.275, "#cf2258"], [0.325, "#e5384a"], [0.375, "#f2523a"], [0.425, "#f86c2e"],
    [0.475, "#fb8427"], [0.55, "#fd9f33"], [0.65, "#ffbb55"], [0.75, "#ffd07f"], [0.85, "#ffe2ab"],
    [0.95, "#fff3dc"], [1, "#fffcf5"],
  ],
};
