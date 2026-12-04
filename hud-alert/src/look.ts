import type { PostLook } from "./engine/post";

/** Atmosphere on the HUD plane (shared by V1 and V2). Colours come from the palette. */
export const SURFACE = {
  bgGain: 1.22,
  codeGain: 1.35,
  hudGain: 0.5,
  alertGain: 0.55,
  dynGain: 0.21,
  spotGain: 0.45,
  panelShade: 0.25,
  codeInPanel: 0.7, // how much of the background code is held back behind the panel glass (0..1) // how much the panel glass darkens what is behind it (0..1)
  dotsGain: 0.75,
  smudge: { scale: 34, amount: 0.3, darken: 0.04 }, // dirty-screen mottling: size (units), strength, overall darkening
  bgFalloff: -0.22,
  lightPool: [0.4, 0.45, 0.75, 0.76] as [number, number, number, number], // centre x,y (screen 0..1, y up), radius, floor // background darkening toward the bottom of frame
  hudHalo: { gain: 0.22, lod: 3.6 }, // soft glow around the frame lines (HUD texture mip level)
  glyphHalo: { gain: 0.4, lod: 3.3 }, // neon halo around ALERT and the triangle (glyph-mask mip level)
  screenGrid: { period: 3.0, width: 0.22, depth: 0.1 }, // faint display mesh (plane units) // how much the panel interior darkens what is behind it
  // soft horizontal light band drifting through the lower left (screen space)
  streak: { y: 0.28, width: 0.07, gain: 0.18, drift: 0.02 },
};

export const LOOK: PostLook = {
  exposure: 1.0,
  toneMap: 2,
  shoulder: 0.55,
  contrast: 1.0,
  pivot: 0.18,
  saturation: 1.0,
  lift: [0, 0, 0],
  gain: [1, 1, 1],
  focusDistance: 627,
  cocScale: 0.0,
  maxCoc: 0.02,
  nearCocMul: 1.0,
  bokehSoftness: 1.0,
  tilt: { xBottom: 0.45, xTop: 0.47, halfWidth: 0.22, slopeLeft: 0.025, slopeRight: 0.025, depthWeight: 0.0 },
  bloomThreshold: 0.25,
  bloomKnee: 0.2,
  bloomStrength: 0.4,
  bloomRadius: 0.8,
  bloomTint: [1, 1, 1],
  vignette: 0.08,
  vignetteSoftness: 0.7,
  vignetteRoundness: 0.6,
  chromatic: 0.0015,
  sharpen: 0.0,
  sharpenRadius: 2.0,
  grain: 0.006,
  grainSize: 1.4,
  dither: true,
};
