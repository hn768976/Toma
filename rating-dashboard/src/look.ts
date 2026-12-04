import type { PostLook } from "./engine/post";

/** Surface light and atmosphere on the UI plane (shared by V1 and V2). */
export const SURFACE = {
  // key light: a soft pool of light on the plane (plane units), linear multiplier
  ambient: 1.0,
  keyPos: [19, -6] as [number, number],
  keyRadius: 14,
  keyGain: 0.0,
  keyColor: [0.85, 1.0, 1.08] as [number, number, number],
  // depth haze toward the far side of the plane
  hazeColor: [0.12, 0.25, 0.33] as [number, number, number], // linear (~#62899B, measured top-right of the reference)
  hazeStart: 38.0,
  hazeDensity: 0.12,
  hazeMax: 0.0,
  // screen-space veil: amount = clamp(a*x + b*yFromTop + c, 0, max), x/y in 0..1 (negative = slightly darker toward the bottom-left)
  screenHaze: [1.25, -1.3, -0.16, 0.95] as [number, number, number, number],
  clearColor: "#284F5E",
};

export const LOOK: PostLook = {
  exposure: 1.0,
  toneMap: 0,
  shoulder: 0.86,
  contrast: 1.0,
  pivot: 0.18,
  saturation: 1.0,
  lift: [0, 0, 0],
  gain: [1, 1, 1],
  focusDistance: 37.4,
  cocScale: 0.02,
  maxCoc: 0.03,
  nearCocMul: 0.0,
  bokehSoftness: 1.2,
  // Measured from the reference's sharpness map: focus is a steep band left of
  // centre (a tilt-shift look), not a depth band; far depth adds a little blur.
  tilt: { xBottom: 0.33, xTop: 0.47, halfWidth: 0.19, slopeLeft: 0.019, slopeRight: 0.018, depthWeight: 1.0 },
  bloomThreshold: 0.8,
  bloomKnee: 0.3,
  bloomStrength: 0.05,
  bloomRadius: 0.85,
  bloomTint: [1, 1, 1],
  vignette: 0.0,
  vignetteSoftness: 0.75,
  vignetteRoundness: 0.6,
  chromatic: 0.0012,
  sharpen: 0.12,
  sharpenRadius: 2.6,
  grain: 0.0055,
  grainSize: 1.4,
  dither: true,
};
