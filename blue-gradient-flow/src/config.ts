// Easy-to-change numbers for "blue-gradient-flow": timing, palettes, edge
// lines. Look settings (contrast, glow sizes, dither) live in look.ts.

export const FPS = 30;
// 12.000 s. The reference is 12.012 s at 29.97 fps (360 frames); 360 frames
// at 30 fps is 0.012 s shorter, well under one frame (0.033 s).
export const DURATION_IN_FRAMES = 360;
export const WIDTH = 3840;
export const HEIGHT = 2160;

// The motion loops seamlessly over this many frames (frame 360 == frame 0).
export const LOOP_FRAMES = 360;

export type Palette = {
  // Colour ramp from the darkest to the brightest part of the flowing field,
  // indexed by brightness (gamma-encoded luma 0..1). sRGB hex.
  ramp: { at: number; color: string }[];
  // Thin glowing lines along the top and bottom edges.
  lineCore: string;
  lineGlow: string;
};

// Version 1: sampled from the reference (mean colour per brightness level).
export const PALETTE_V1: Palette = {
  ramp: [
    { at: 0.04, color: "#000B3A" },
    { at: 0.093, color: "#011851" },
    { at: 0.146, color: "#02286C" },
    { at: 0.199, color: "#043889" },
    { at: 0.252, color: "#0648A3" },
    { at: 0.305, color: "#0758BD" },
    { at: 0.358, color: "#0868D3" },
    { at: 0.411, color: "#0879E2" },
    { at: 0.463, color: "#078BEC" },
    { at: 0.516, color: "#069DF2" },
    { at: 0.569, color: "#04B0F5" },
    { at: 0.622, color: "#03C3FA" },
  ],
  lineCore: "#9CEAE4",
  lineGlow: "#1AA2F4",
};

// Version 2: the same design in a warm palette, plum -> magenta -> coral.
// Each stop keeps the brightness (HSV value, the brightest channel) of the
// matching V1 stop, so the dark areas stay as deep and the light band peaks the
// same way; only the hue changes (and saturation eases off toward the coral top).
export const PALETTE_V2: Palette = {
  ramp: [
    { at: 0.04, color: "#2C003A" },
    { at: 0.093, color: "#480151" },
    { at: 0.146, color: "#6C046A" },
    { at: 0.199, color: "#890875" },
    { at: 0.252, color: "#A30F77" },
    { at: 0.305, color: "#BD1876" },
    { at: 0.358, color: "#D3246F" },
    { at: 0.411, color: "#E23065" },
    { at: 0.463, color: "#EC3D59" },
    { at: 0.516, color: "#F24B4F" },
    { at: 0.569, color: "#F56B59" },
    { at: 0.622, color: "#FA8D69" },
  ],
  lineCore: "#FFD4BF",
  lineGlow: "#E8436E",
};

export const PALETTES = { v1: PALETTE_V1, v2: PALETTE_V2 };
export type PaletteName = keyof typeof PALETTES;
