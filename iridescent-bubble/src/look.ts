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
  /** overall gain on the interior light (after keyframe colour) */
  innerGain: 0.8,
  /** saturation boost applied in the finish pass (1 = none) */
  saturation: 1.3,
  /** streaky caustic detail inside the bubble */
  caustics: 0.14,
  /** shape of the interior light: base + k*rho^4 brightening toward the rim */
  innerEdgeLift: 0.9,
  /** soft inner light spot: amplitude and radius (bubble radii) */
  spotAmount: 9.0,
  /** white specular wash at the highlight: peak = spotWhite * L / (L + 0.08), L = current key luminance (linear) */
  spotWhite: 1.2,
  /** radius of that white core, bubble radii */
  spotWhiteRadius: 0.2,
  spotRadius: 0.65,
  /** measured brightness centroids understate where the highlight sits: offset gain */
  spotOffsetGain: 3.2,
  /** darkening on the side opposite the highlight (0..1) */
  shadeOpposite: 0.35,
  /** the spot (and white spill) is damped when the key colour is already bright */
  brightDamp: 0.55,
  /** blotchy variation of the interior light */
  innerMottle: 0.06,
  /** how much the iridescent tint colours the interior (0..1) */
  innerTint: 0.05,
  /** rim: gain, peak position and width (rho = sin of view angle) */
  rimGain: 1.1,
  rimPeak: 0.952,
  rimWidth: 0.027,
  /** iridescence saturation on the rim (0 = white, 1 = full interference colour) */
  rimSaturation: 0.55,
  /** variation of rim brightness around the circumference */
  rimMottle: 0.85,
  /** rim is brighter on the highlight side: 0 = uniform ring */
  rimDirectional: 0.75,
  /** reflections of the env lights in the film */
  specGain: 0.3,
  /** crisp rim glints (config GLINTS): overall gain (linear, >1 clips to white) */
  glintGain: 1.8,
  /** how much the film colour tints the glints (0 = pure white) */
  glintTint: 0.3,
  /** bloom (UnrealBloomPass on half-float targets) */
  bloomStrength: 0.24,
  bloomRadius: 0.0,
  bloomThreshold: 0.1,
  /** width of the threshold's soft knee (luminance); avoids hard bloom contours */
  bloomKnee: 0.5,
  /** per-mip weights (finest first): keeps the glow tight like the reference */
  bloomMipWeights: [1.0, 0.4, 0.1, 0.0, 0.0],
  /** grain std-dev (0..1), faded out toward pure black */
  grain: 0.004,
  /** lens softness: gaussian blur sigma in 1080p pixels (scaled with resolution) */
  softness: 0.12,
  /** +-1/255 dither (not applied on the black background) */
  dither: 1.0 / 255,
  /** anything darker than this (0..1) is forced to exact black, so the bg keys cleanly */
  blackClamp: 1.5 / 255,
};
