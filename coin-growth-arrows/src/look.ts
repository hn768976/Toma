// Look settings shared by Version 1 and Version 2 (tuned in the LookDev stills).
export const LOOK = {
  exposure: 1.0, // linear multiplier before tone mapping
  toneMapping: "NEUTRAL" as const, // Khronos PBR Neutral: keeps the blues saturated (ACES turned the arrows milky, AgX greyed the blues)
  // Lighting
  envIntensity: 1.7, // reflection environment strength on the coins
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
  arrowCoreHDR: 1.0,
  arrowShaftHDR: 1.0,
  arrowHaloStrength: 0.3, // soft halo baked into the arrow shader
  arrowHaloWidth: 0.6, // halo radius in arrow-widths
  arrowRimHDR: 1.6, // hot neon rim just inside the arrow silhouette (this is what blooms)
  edgeLineHDR: 1.8,
  bloom: { intensity: 0.7, threshold: 0.8, smoothing: 0.3, radius: 0.7, levels: 7 },
  // Contact shadows under each stack (0 = none, 1 = black)
  contactShadow: 1.0,
  // Slab reflection
  reflectionStrength: 0.18,
  reflectionBlur: 3.0, // texel radius at 1080p
  reflectionResolution: 0.5, // fraction of the drawing buffer
  // Texture / lens
  grain: 0.01,
  vignette: 0.2,
};
