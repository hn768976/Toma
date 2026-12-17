// Look settings shared by Version 1 and Version 2 (tuned in the LookDev stills).
export const LOOK = {
  exposure: 1.22,
  toneMapping: "HUE_PRESERVING" as "HUE_PRESERVING" | "ACES_FILMIC" | "NEUTRAL" | "AGX",
  tone: { knee: 0.6, white: 0.7, whiteStart: 4.0, whiteEnd: 20.0 }, // hue-preserving curve (see engine/HuePreservingToneEffect.ts)
  // glass
  glassAlpha: 0.45, // body opacity (0–1)
  glassGain: 1.0, // brightness multiplier of the glass colour
  tileGain: 0.9, // icon tiles read brighter than the windows
  rimHDR: 1.15, // HDR boost of the bright cyan rim texels (> bloom threshold → soft bright edges)
  // red alerts
  alertHDR: 5.0, // emissive multiplier (brief: 5–8×); the hue-preserving curve keeps it red
  alertHalo: 0.15, // strength of the round halo baked into the triangle shader
  alertHaloWidth: 0.16, // halo falloff in triangle sizes
  fieldAlertBoost: 1.0,
  flybyAlertBoost: 7.0, // the two hand-placed fly-by alerts run hotter so they blow out into big pink-white blooms when defocused
  codeGain: 3.2, // code text is emissive (blooms slightly)
  // background
  bgGlow: 0.15,
  // depth of field
  dof: { focusRange: 2.2, bokehScale: 14.0 },
  // bloom
  bloom: { intensity: 1.0, threshold: 0.8, smoothing: 0.3, radius: 0.75, levels: 7 },
  // motion blur on the fast move: sub-frames per frame and shutter (fraction of a frame)
  motionBlur: { samples: 10, shutter: 0.6, minSpeed: 0.25 },
  // texture / lens
  grain: 0.012,
  vignette: 0.1,
};
