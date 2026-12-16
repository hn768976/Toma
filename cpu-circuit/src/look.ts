// Every look setting in one place (shared by V1 and V2): exposure, tone mapping, fog,
// bloom, depth of field, vignette, grain, glow strengths and the final grade.
import type { PostLook } from "./engine/post";

export const LOOK = {
  post: {
    exposure: 1.12,
    toneMapping: "agx",
    bloom: { threshold: 1.0, smoothing: 0.25, intensity: 0.7, radius: 0.68, levels: 7 },
    dof: { enabled: true, focusDistance: 10, focusRange: 2.8, bokehScale: 6.0 },
    vignette: { strength: 0.45, radius: 0.32, softness: 0.85 },
    grain: 0.005,
    lift: [0.0012, 0.0018, 0.003], // linear light: tiny values lift the sRGB black level noticeably
    gain: [1, 1, 1],
    saturation: 1.0,
  } satisfies PostLook as PostLook,
  fogDensity: 0.03,
  envIntensity: 0.2,
  traceBase: 0.5, // faint blue edge glow of a trace (the light comes from the pulses)
  traceDim: 0.25, // fraction of traces that are only faintly lit
  pulseGain: 9.0, // HDR multiplier of a pulse head (6-10x: bloom picks it up)
  rimGain: 0.9, // chip rim emissive (white-hot edge)
  glintGain: 2.5,
  // the reference's black level rises slightly over the push-in: lift scale at 0 s -> at liftRamp.seconds
  liftRamp: { from: 0.72, to: 1.07, seconds: 7 },
  sparkleGain: 520.0, // HDR multiplier of a sparkle at its peak
  sparkleSize: 0.04, // world size of a sparkle sprite
  strayGain: 0.35, // stray traces away from the chip are dimmer
  underIntensity: 14,
  underGlow: 0.06, // soft additive blue glow over the foreground board
  keyIntensity: 0.8,
};
