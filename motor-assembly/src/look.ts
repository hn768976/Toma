import type { PostLook } from "./engine/post";

/**
 * Every look setting (exposure, lights, fog, bloom, grain, lens) lives here and
 * is shared by V1 and V2, so the look can be retuned in one place.
 * Tuned in the LookDev composition against scripts/measure-look.py numbers.
 */
export const LOOK = {
  post: {
    toneMapping: "ACES_FILMIC",
    exposure: 0.62,
    bloom: { threshold: 0.5, smoothing: 0.25, intensity: 0.8, radius: 0.55 },
    grain: 0.018,
    vignette: 0.1,
    vignetteRoundness: 2.0,
    chromaticAberration: 0.0012,
    lift: [-0.006, -0.004, -0.012],
    gain: [0.94, 1.0, 1.05],
    saturation: 0.72,
    contrast: 0.8,
    contrastPivot: 0.1,
    soften: 0.45,
    dof: { focusRange: 9.0, bokehScale: 2.2 },
  } satisfies PostLook as PostLook,
  lights: {
    keyIntensity: 4.0,
    keyDir: [-0.45, 1.0, 0.75] as [number, number, number], // from upper-left-front
    fillIntensity: 0.72,
    rimIntensity: 2.8,
    rimDir: [0.8, 0.5, -0.9] as [number, number, number],
    envIntensity: 1.25,
    envStripSoft: 4, // soft-box strip brightness in the scene environment
    envStripHot: 30, // ... in the chrome/metal environment
    chromeEnv: 2.3,
    metalEnv: 0.8,
  },
  fog: { density: 0.012 },
  floorGain: 1.75, // unlit floor exposure compensation (ACES darkens it)
  floorWeave: 0.22, // strength of the fine woven floor texture
  materials: {
    partRoughness: 0.5,
    partClearcoat: 0.1,
    stripeStrength: 0.05,
    metalRoughness: 0.5,
    metalMetalness: 0.3,
    chromeRoughness: 0.08,
    holoIntensity: 0.78,
    holoFresnel: 1.6,
  },
};
