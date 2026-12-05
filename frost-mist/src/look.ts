// Every look setting (exposure, light, atmosphere, glow, texture, lens) lives here so
// Version 1 and Version 2 share it. Values were tuned in the LookDev composition
// against scripts/measure-look.py numbers from the reference.

export const look = {
  // 1. exposure / tone
  exposure: 1.0, // linear gain applied before output
  blackPoint: 0.0, // lifted black (0 = none)
  whitePoint: 1.0, // values above are clipped (ice highlights clip to white)
  contrast: 1.12, // pivot contrast around 0.85 luma
  highlightShoulder: 0.88, // above this, highlights roll off softly towards white

  // 2. light (soft, cool daylight from the upper left, seen through the ice)
  lightDir: [-0.45, 0.55, 0.7] as [number, number, number],
  lightColor: "#F4FBFF",
  diffuse: 0.36,
  /** 0 = light seen through the ice (no direction), 1 = raking light from lightDir */
  directionalLight: 0.45, // how much the ice relief darkens / brightens with the light
  specular: 0.75, // white glints on ridges
  specularPower: 28,
  reliefScale: 2.4, // strength of the surface normals

  // ice texture scales (in units where frame width = iceScale)
  iceScale: 7.0,
  warp: 1.0, // domain warp strength: how much the crinkles flow
  ridgeSharpness: 1.25,
  /** brightness of thin glassy highlight lines along the creases */
  creaseLines: 0.14,
  fineDetail: 0.45, // amplitude of small crinkles relative to large ones
  /** crystals are elongated along this direction (degrees; 45 = upper-left to lower-right) */
  grainAngleDeg: 45,
  grainStretch: 1.7, // how much longer than wide the crystals are
  /** crisp bright crystal veins (frost feathers, hairline cracks) */
  veins: 0.55,
  veinWidthPx: 1.6, // vein width at 1080p
  /** soft refraction streaks along the grain, in the layer under the surface */
  streaks: 0.25,
  /** dense fine crinkles (crest + crease pairs) along the grain, and their frequency */
  crinkle: 0.5,
  crinkleScale: 10,
  /** large-scale tone layout: darker blue bottom-left, brighter top/right */
  layoutStrength: 1.6,
  layoutNoise: 0.5,
  /** large soft, bright frosty patches inside the ice (0..1) */
  frostPatches: 0.4,
  /** radius (fraction of width) of the soft bright pool of light right of centre */
  lightPoolRadius: 0.12,
  lightPoolAmount: 0.2,
  /** fine refractive ripples (small scale tone variation) */
  ripples: 0.05,
  /** tiny static specular flecks / bubbles */
  flecks: 0.9,
  /** darkening of the ice towards the frame edges */
  edgeDarkening: 0.02,

  // 3. atmosphere: mist
  mistScale: 1.15, // number of cloud blobs across the frame
  mistThreshold: 0.34, // higher = less mist overall
  mistGuideStrength: 0.85, // how strongly the density guide pulls mist into place
  mistSoftness: 0.55, // edge softness of the clouds
  mistOpacity: 0.18, // veil part of the mist (lowers contrast)
  mistAdditive: 0.1, // light part of the mist (brightens, keeps texture)
  veil: 0.03, // even milky haze over the whole frame
  soften: 0.5, // diffusion of the ice texture, in 1080p pixels
  mistDetail: 0.55, // wispy small-scale detail inside the mist

  // 4. glow: sparkles
  sparkleCore: 0.35, // centre brightness
  sparkleHalo: 0.28, // soft halo brightness
  sparkleHaloSize: 0.45, // halo radius relative to arm length
  sparkleArmWidth: 0.0007, // arm thickness, fraction of frame width
  sparkleOpacity: 0.8,

  // 5. texture
  grain: 0.016, // film-grain amplitude (luma, 0..1), faded out near pure white
  grainCellPx: 2, // grain cell size in 4K pixels (1 px at 1080p)

  // 6. lens
  vignette: 0.06, // corner darkening amount
};
