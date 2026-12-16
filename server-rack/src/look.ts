// Every look setting in one place (shared by V1 and V2): exposure, tone mapping, fog,
// bloom, depth of field, vignette, grain and the final grade.
import type { PostLook } from "./engine/post";

export const LOOK = {
  post: {
    exposure: 0.74,
    toneMapping: "agx",
    bloom: { threshold: 1.0, smoothing: 0.3, intensity: 0.22, radius: 0.25, levels: 6 },
    dof: { enabled: true, focusDistance: 0.3, focusRange: 0.17, bokehScale: 5.0 },
    vignette: { strength: 0.25, radius: 0.55, softness: 0.65 },
    grain: 0.009,
    lift: [0.0, 0.0, 0.0004],
    gain: [1, 1, 1],
    saturation: 1.0,
  } satisfies PostLook as PostLook,
  fogDensity: 1.6, // FogExp2 density (per metre)
  envIntensity: 0.9, // reflections from the procedural softbox environment
  hemiIntensity: 0.45,
  keyPointIntensity: 0.42, // upper-left key (inverse-square falloff)
  handleRimIntensity: 2.0,
  ledHalo: 1.0,
  hazeStrength: 0.01, // soft blue haze sprite over the far end of the rack
};
