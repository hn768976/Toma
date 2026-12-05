/**
 * iridescent-bubble - look settings shared by V1 and V2 (exposure, tone mapping,
 * light/rim shape, bloom, grain, dither). Tuned in the LookDev composition
 * against the reference with scripts/measure-look.py.
 */
export const LOOK = {
  /**
   * Tone mapping. "shoulder" = linear (no toe, so the dark violet/blue interior keeps
   * its measured colour) + a soft highlight shoulder that rolls flashes into white,
   * applied in the finish pass. Neutral / ACES / AgX are available for comparison;
   * Neutral's toe crushed the reference's dark interior colours (red channel -70%).
   */
  toneMapping: "shoulder" as "shoulder" | "neutral" | "aces" | "agx",
  /** shoulder: values (display-encoded) above this start to roll off toward white */
  shoulderStart: 0.9,
  exposure: 1.0,
  /** saturation boost applied in the finish pass (1 = none) */
  saturation: 1.0,
  /** streaky caustic detail inside the bubble */
  caustics: 0.06,
  /** blotchy variation of the interior light */
  innerMottle: 0.0,
  /** how much the iridescent tint colours the interior (0..1) */
  innerTint: 0.02,
  /** measured light map (src/lightgrid.ts): overall gain on the measured light */
  lightMapGain: 1.0,
  // contrast expansion of the measured light map around each frame's mean (1 = as measured)
  lightMapContrast: 1.2,
  // the outer two rings (rim light) are pulled this far toward their ring mean, so the rim stays
  // lit all the way round as in the reference
  rimEven: 0.0,
  /** soft, smeared sheen under the rim streaks (relative to one streak line) */
  rimSheen: 0.22,
  /** colour bias of the rim streaks (the reference's rim is mostly cyan, teal and white) */
  rimHue: [0.8, 1.04, 1.08] as [number, number, number],
  /** colour of the soft fringe outside the silhouette */
  haloTint: [0.75, 1.0, 1.12] as [number, number, number],
  /** fine glitter of small bright glints along the rim band */
  rimGlitter: 0.0,
  /** extra gain on the interior (inside the rim zone) */
  innerMapGain: 1.12,
  /** silhouette radius / measured radius (the map's radius includes the edge glow) */
  lightMapScale: 0.95,
  /** glossy crescent reflections in the outer interior: strength (0..1), base level and arc gain
   * (base + gain * mean(arcs) should be ~1 so the measured light level is kept) */
  arcs: 0.5,
  arcBase: 1.0,
  arcGain: 0.5,
  /** rim zone (rho): from here the rim streaks take over from the interior detail */
  rimZone: [0.86, 0.93] as [number, number],
  /** share of the measured rim light that stays smooth (the rest is carried by the streaks) */
  rimFloor: 0.38,
  /** gain of the rim streak structure (sets the rim zone's mean against the measured light) */
  rimStreakGain: 3.4,
  /** rim streaks: peak position and width (rho = sin of view angle, 1 = silhouette) */
  rimPeak: 0.972,
  rimWidth: 0.05,
  /** iridescence saturation on the rim (0 = white, 1 = full interference colour) */
  rimSaturation: 0.95,
  /** variation of rim brightness around the circumference */
  rimMottle: 0.85,
  /** reflections of the env lights in the film */
  specGain: 0.15,
  /** soft fringe outside the edge (additive shell): shell size (bubble radii), fall-off width
   * outside the silhouette (bubble radii) and gain on the measured rim light */
  haloScale: 1.08,
  haloWidth: 0.025,
  haloGain: 0.25,
  /** crisp rim glints (config GLINTS): overall gain (linear, >1 clips to white) */
  glintGain: 0.5,
  /** how much the film colour tints the glints (0 = pure white) */
  glintTint: 0.35,
  /** bloom (UnrealBloomPass on half-float targets) */
  bloomStrength: 0.16,
  bloomRadius: 0.0,
  bloomThreshold: 0.1,
  /** width of the threshold's soft knee (luminance); avoids hard bloom contours */
  bloomKnee: 0.5,
  /** per-mip weights (finest first): keeps the glow tight like the reference */
  bloomMipWeights: [1.0, 0.4, 0.08, 0.0, 0.0],
  /** grain std-dev (0..1), faded out toward pure black */
  grain: 0.004,
  /** lens softness: gaussian blur sigma in 1080p pixels (scaled with resolution) */
  softness: 0.12,
  /** +-1/255 dither (not applied on the black background) */
  dither: 1.0 / 255,
  /** anything darker than this (0..1) is forced to exact black, so the bg keys cleanly */
  blackClamp: 1.5 / 255,
};
