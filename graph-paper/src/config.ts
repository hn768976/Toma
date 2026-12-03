// Shape, count, timing and colour settings. Change these to restyle the piece.
// Look settings (light wash, paper texture, grain) live in look.ts.

export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
// Reference: 11.400 s at 25 fps -> round(11.4 * 30) = 342 frames (exactly 11.400 s).
export const DURATION_IN_FRAMES = 342;

export const SEED = 77031;

// Stop-motion boil: 12 drawings cycle; 60 holds over the loop (5 full cycles),
// one new drawing every 5.7 frames (0.19 s), as in the reference.
export const BOIL = {
  drawings: 12,
  holds: 60,
  // Per-drawing exposure offsets in 8-bit levels, measured from the reference holds.
  exposure: [1.67, 0.67, 0.67, 1.33, 2.67, 1.67, 2.67, 0.0, 0.0, -2.33, -1.33, -2.33],
  jitterPx: 3, // max sheet shift per drawing, px at 4K
  rotateDeg: 0.03, // max sheet rotation per drawing
};

// Grid, in px at 4K. Pitch measured as 15.55 px at 768 wide.
export const GRID = {
  pitch: 77.75,
  originX: 68,
  originY: 22,
};

// Colours are display sRGB hex.
export const PALETTE_V1 = {
  paper: '#dedcdb',
  ink: '#767472', // grid line pigment (mixed in at low strength)
  inkV: 0.072, // vertical line strength
  inkH: 0.053, // horizontal line strength
  tint: '#ffffff', // multiplied into the light wash (keeps the paper neutral-warm)
};

export type Palette = typeof PALETTE_V1;

// V2: blueprint paper stock. Same grid, light, texture and boil; lines read light on blue.
export const PALETTE_V2: Palette = {
  paper: '#1f4f8e',
  ink: '#e4efff',
  inkV: 0.095,
  inkH: 0.072,
  tint: '#ffffff',
};
