import type { PostLook } from "./engine/post";

/**
 * Every look setting (exposure, glow, haze, grain, lens) lives here and is
 * shared by V1 and V2. Tuned in the LookDev composition with
 * scripts/measure-look.py.
 */
export const LOOK = {
  post: {
    toneMapping: "NEUTRAL", // keeps bright cyan cyan (ACES bleached it to white)
    exposure: 0.95,
    bloom: { threshold: 0.45, smoothing: 0.25, intensity: 0.42, radius: 0.3 },
    grain: 0.008,
    vignette: 0.0,
    vignetteRoundness: 2.0,
    chromaticAberration: 0.003,
    lift: [0.0, 0.0, 0.0],
    gain: [0.9, 0.98, 1.0],
    saturation: 0.63,
    contrast: 1.1,
    contrastPivot: 0.1,
    soften: 0.0,
  } satisfies PostLook as PostLook,
  scene: {
    panelFrame: 0.6, // border brightness
    panelFill: 0.025,
    heroFrame: 1.35, // hero panel border (relative)
    heroFill: 0.8, // hero panel glass fill (relative)
    subFrame: 0.55, // border brightness of the hero sub-panels (relative)
    latticeFrame: 0.6, // border brightness of the non-hero panels (relative)
    panelText: 1.5,
    gridIntensity: 0.14,
    dottedIntensity: 0.7,
    dashIntensity: 1.25,
    stringIntensity: 0.8,
    emberIntensity: 0.35,
    depthFade: 0.045, // distance haze: contribution falls off exp(-k * (depth - focus))
    bgGain: 1.15,
  },
};
