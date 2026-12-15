// Every look setting in one place (shared by V1 and V2): exposure, tone mapping, fog,
// bloom, depth of field, vignette, grain, glow strengths and the final grade.
import type { PostLook } from "./engine/post";

export const LOOK = {
  post: {
    exposure: 1.1,
    toneMapping: "agx",
    bloom: { threshold: 1.0, smoothing: 0.25, intensity: 1.0, radius: 0.72, levels: 7 },
    dof: { enabled: true, focusDistance: 10, focusRange: 3.2, bokehScale: 6.0 },
    vignette: { strength: 0.45, radius: 0.32, softness: 0.85 },
    grain: 0.005,
    lift: [0.0016, 0.0026, 0.0042], // linear light: tiny values lift the sRGB black level noticeably
    gain: [1, 1, 1],
    saturation: 1.0,
  } satisfies PostLook as PostLook,
  fogDensity: 0.038,
  envIntensity: 0.27,
  traceBase: 1.1, // HDR emissive multiplier of a lit trace
  traceDim: 0.25, // fraction of traces that are only faintly lit
  pulseGain: 5.0, // HDR multiplier of a pulse head
  rimGain: 1.6, // chip rim emissive (white-hot edge)
  glintGain: 2.2,
  strayGain: 0.35, // stray traces away from the chip are dimmer
  underIntensity: 14,
  underGlow: 0.06, // soft additive blue glow over the foreground board
  keyIntensity: 0.8,
};
