/**
 * Content for the HUD alert: palettes, layout, timings, camera.
 * Plane units ~= pixels of the 596x336 reference at the panel's depth;
 * plane coordinates: x right, y down, origin at the panel centre.
 */
export const FPS = 30;
export const DURATION_FRAMES = 300; // 10.000 s, matches the reference exactly
export const WIDTH = 3840;
export const HEIGHT = 2160;

export type Palette = {
  bgLeft: string; // background tint on the left (lit) side
  bgRight: string; // background on the right (shadow) side
  spot: string; // small hot light in the upper left
  code: string; // scrolling code text
  frame: string; // HUD frame lines
  number: string; // readout digits
  alert: string; // ALERT text + warning triangle
  barA: string; // outer bar columns
  barB: string; // middle bar column
  barTrack: string; // unlit bar segments
  barBand: string; // translucent light band behind each meter column
  dots: string; // data dot matrix
  dust: string; // specks on the glass
  haze: string; // atmospheric veil
};

/** Version 1: the reference's monochrome red alert grade (sampled hex values). */
export const PALETTE_V1: Palette = {
  bgLeft: "#42100D",
  bgRight: "#190407",
  spot: "#FF3A16",
  code: "#D08070",
  frame: "#D8301A",
  number: "#F06A40",
  alert: "#FF4C0A",
  barA: "#F0621C",
  barB: "#3C7AB4",
  barTrack: "#7A6666",
  barBand: "#C8B0B0",
  dots: "#F0A898",
  dust: "#F0B0A0",
  haze: "#6A1408",
};

/** Version 2: same design, icy cyan "system" grade (palette change only). */
export const PALETTE_V2: Palette = {
  bgLeft: "#062A3A",
  bgRight: "#02090F",
  spot: "#2FD8FF",
  code: "#3AA8C8",
  frame: "#1AB8E0",
  number: "#2CCBF0",
  alert: "#46E6FF",
  barA: "#29D9F5",
  barB: "#E8A020",
  barTrack: "#0E3040",
  barBand: "#7FA8B8",
  dots: "#A0E8F8",
  dust: "#B0F0FF",
  haze: "#0A4A60",
};

export const FONTS_USED = { alert: "Rajdhani", mono: "Share Tech Mono" };

export const LAYOUT = {
  pxPerUnit: 5, // texture density (4K-ready)
  extent: { x0: -360, x1: 440, y0: -250, y1: 250 },
  panel: { x0: -170, x1: 170, y0: -72, y1: 72, chamfer: 22, line: 1.6 },
  topTab: { x0: -38, x1: 78, inset: 10, height: 20 },
  bottomTab: { x0: -8, x1: 92, inset: 9, height: 16 },
  number: { cx: 20, cy: -81, size: 14 },
  triangle: { cx: -86, cy: -5, h: 72, w: 52, stroke: 3.0 },
  alert: { x: -40, baseline: 26, size: 106, tracking: 1.5, scaleX: 0.75, weight: 500 },
  extrude: { dx: -2.6, dy: 2.4, strength: 0.32 },
  glyphThin: 0.9, // erodes the font strokes (units) for the thin neon letter look,
  bars: { x0: 200, colW: 27, gap: 27, y0: -150, y1: 104, segH: 7, segGap: 4.5, bandTop: -235, bandBottom: 140, bandAlpha: 0.34 },
  dots: { x0: 50, y0: -150, cols: 16, rows: 12, step: 8, size: 2.4 },
  dots2: { x0: 176, y0: 30, cols: 3, rows: 9, step: 8, size: 2.2 }, // short dot column right of the panel's lower corner
  code: { x0: -222, lineH: 15, size: 7.0, scrollPerSecond: 16, mipBias: 2.3 },
  spot: { x: -164, y: -114, r: 6, halo: 24 },
};

/** "measured": ALERT/triangle brightness follow the envelopes in flicker.ts (reference timing).
 *  "procedural": seeded hold-based flicker using TIMING.alert / TIMING.triangle below. */
export const FLICKER_SOURCE: "measured" | "procedural" = "measured";
/** Contrast curve applied to the measured envelopes (>1 makes the dim states darker, full states unchanged). */
export const FLICKER_GAMMA = { alert: 1.0, triangle: 1.5 };

/** Flicker / update timings measured from the reference. */
export const TIMING = {
  alert: { minHold: 1, maxHold: 3, pFull: 0.62, pMid: 0.29, seed: 7001 }, // remainder = low
  triangle: { minHold: 2, maxHold: 6, pFull: 0.7, dim: 0.42, seed: 7002 },
  numberEveryFrames: 1,
  bars: { minHold: 8, maxHold: 20, seed: 7003 },
  dotsEveryFrames: 3,
};

/** Camera: static framing with a slow push-in and a slight swing (as in the reference). */
export const CAMERA = {
  vfovDeg: 30,
  distance: 627, // plane units: the panel's depth so that 1 unit ~ 1 reference pixel
  panelScreen: [-37, -4] as [number, number], // panel centre offset from screen centre (units, y up)
  yawDeg: 20, // right side of the HUD recedes
  pitchDeg: -2,
  pushIn: 0.035, // fraction of distance over the clip
  swingDeg: 0.6,
};
