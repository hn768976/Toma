// Look settings shared by V1 and V2: exposure, glow, atmosphere, grain.
export const LOOK = {
  exposure: 1.15,
  toneMap: false, // HUD colours are designed in display space: plain clamp
  // bright elements (markers, dots) are pushed above 1.0 so they bloom
  boardGain: 0.85,
  glowGain: 1.0,
  bloom: { intensity: 0.8, threshold: 0.26, smoothing: 0.3, radius: 0.62 },
  // depth fade into the dark (exp2 fog on the board)
  fogColor: "#06030d",
  fogNear: 13,
  fogFar: 26,
  vignette: { offset: 0.3, darkness: 0.45 },
  softness: 1.3, // px at 1080p
  grain: 0.6,
  blackPoint: 0.014,
  // low-frequency "data mist" floating just above the board (additive)
  mist: { opacity: 0.07, height: 0.6, cells: 7 },
};
