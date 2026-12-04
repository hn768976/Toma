import type { PostLook } from "./engine/post";

/**
 * Every look setting (exposure, glow, haze, grain, lens) lives here and is
 * shared by V1 and V2. Tuned in the LookDev composition with
 * scripts/measure-look.py.
 */
export const LOOK = {
  post: {
    toneMapping: "ACES_FILMIC",
    exposure: 1.0,
    bloom: { threshold: 0.45, smoothing: 0.3, intensity: 0.55, radius: 0.55 },
    grain: 0.012,
    vignette: 0.3,
    vignetteRoundness: 2.0,
    chromaticAberration: 0.003,
    lift: [0.0, 0.0, 0.0],
    gain: [1.0, 1.0, 1.0],
    saturation: 1.0,
    contrast: 1.0,
    contrastPivot: 0.1,
    soften: 0.3,
  } satisfies PostLook as PostLook,
  scene: {
    panelFrame: 0.9, // border brightness
    panelFill: 0.035,
    panelText: 0.85,
    gridIntensity: 0.22,
    dottedIntensity: 0.45,
    dashIntensity: 0.9,
    stringIntensity: 0.8,
    emberIntensity: 0.25,
    depthFade: 0.045, // distance haze: contribution falls off exp(-k * (depth - focus))
    bgGain: 1.0,
  },
};
