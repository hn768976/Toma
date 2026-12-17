// Look settings shared by Version 1 and Version 2 (tuned in the LookDev stills).
export const LOOK = {
  exposure: 1.2, // linear multiplier before tone mapping
  toneMapping: "ACES_FILMIC" as const, // AGX desaturated the blues too much in look-dev
  // Lighting
  envIntensity: 1.0, // reflection environment strength on the coins
  keyLight: 0.6, // HDR value of the soft key card behind/above (in the env map)
  fillLight: 1.4,
  topLight: 1.4, // overhead softbox seen in the coin faces
  horizonBand: 3.0, // bright band reflected in the coin edges
  keyDirect: 0.0, // direct key light (crisp highlights on the coin rims)
  // Backdrop gradient, in frame-height units from the bottom (0) to the top (1)
  backdrop: {
    // the gradient rises as the camera cranes up (start of the clip → end)
    start: { horizonY: 0.04, midY: 0.3, topY: 0.68 },
    end: { horizonY: 0.26, midY: 0.66, topY: 1.02 },
  },
  // Atmosphere: the slab's far edge fades into the horizon colour
  fogDensity: 0.032,
  horizonGlowStrength: 0.7,
  // Glow (arrows): HDR multipliers > 1 are picked up by bloom
  arrowCoreHDR: 1.7,
  arrowShaftHDR: 1.2,
  arrowHaloStrength: 0.14, // soft halo baked into the arrow shader
  arrowHaloWidth: 0.9, // halo radius in arrow-widths
  edgeLineHDR: 1.5,
  bloom: { intensity: 0.45, threshold: 0.7, smoothing: 0.3, radius: 0.66, levels: 7 },
  // Contact shadows under each stack (0 = none, 1 = black)
  contactShadow: 0.95,
  // Slab reflection
  reflectionStrength: 0.18,
  reflectionBlur: 3.0, // texel radius at 1080p
  reflectionResolution: 0.5, // fraction of the drawing buffer
  // Texture / lens
  grain: 0.01,
  vignette: 0.2,
};
