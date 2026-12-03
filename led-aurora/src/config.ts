// led-aurora — counts, colours and timing in one place.
// (Light / exposure / texture settings live in src/look.ts.)

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
// Reference: 12.012 s at 29.97 fps (360 frames) -> round(12.012 * 30) = 360 frames = 12.000 s
export const DURATION_FRAMES = 360;

// The reference runs at 29.97 fps; its tracks are keyed in reference frames.
export const REF_FPS = 30000 / 1001;

// Colour families tracked from the reference (order matters: index in the shader).
// The family colours themselves come from the tracks (they drift over time,
// as in the reference).
export const FAMILIES = [
  // `warm` adds red relative to blue: the reference's cyan is a slightly warm
  // teal and its deep blues lean indigo.
  { name: "cyan", warm: 0.0 },
  { name: "blue", warm: 0.14 },
] as const;

// Highlight colour the brightest crests roll off toward (sampled top 1%: #B1DFFA)
export const HIGHLIGHT = "#BDEAF0";
// Background: pure black, kept at exactly #000000.
export const BACKGROUND = "#000000";

// LED wall: dot pitch and dot size in composition (4K) pixels.
export const LED = {
  pitch: 20, // 20 px at 4K = 10 px at 1080p = 4 px at the reference's 768 px width
  dotFill: 0.5, // dot edge / pitch (square dots, as in the reference)
};

// Version 2 — camera movement: a slow push-in toward the LED wall that follows
// the light (it aims at the light's centre of mass, heavily smoothed so it moves
// like a camera operator, not a tracker). The dot grid visibly grows while the
// light keeps flowing.
export const V2_CAMERA = {
  zoomFrom: 1.0,
  zoomTo: 1.8,
  followSmoothing: 45, // frames (gaussian sigma) for the follow path
  follow: 0.85, // 0 = push straight at the centre, 1 = fully follow the light
};

export const LOOKDEV_MOMENTS = [
  { id: "start", frame: 0 },
  { id: "middle", frame: 180 },
  { id: "peak", frame: 164 }, // brightest moment of the reference (mean luminance max)
] as const;
