// Every look setting (exposure, light, atmosphere, glow, texture, lens) lives here so
// Version 1 and Version 2 share it. Values were tuned in the LookDev composition
// against scripts/measure-look.py numbers from the reference.

export const look = {
  // 1. exposure / tone
  exposure: 1.0, // linear gain applied before output
  blackPoint: 0.0, // lifted black (0 = none)
  whitePoint: 1.0, // values above are clipped (ice highlights clip to white)
  contrast: 1.0, // pivot contrast around 0.85 luma
  highlightShoulder: 0.88, // above this, highlights roll off softly towards white

  // 2. light (soft, cool daylight from the upper left, seen through the ice)
  lightDir: [-0.45, 0.55, 0.7] as [number, number, number],
  lightColor: "#F4FBFF",
  diffuse: 0.42,
  /** 0 = light seen through the ice (no direction), 1 = raking light from lightDir */
  directionalLight: 0.45, // how much the ice relief darkens / brightens with the light
  specular: 0.75, // white glints on ridges
  specularPower: 28,
  reliefScale: 2.8, // strength of the surface normals

  // ice texture scales (in units where frame width = iceScale)
  iceScale: 9.0,
  warp: 1.0, // domain warp strength: how much the crinkles flow
  ridgeSharpness: 1.25,
  /** brightness of thin glassy highlight lines along the creases */
  creaseLines: 0.14,
  fineDetail: 0.3, // amplitude of small crinkles relative to large ones
  /** large-scale tone layout: darker blue bottom-left, brighter top/right */
  layoutStrength: 1.0,
  layoutNoise: 0.5,
  /** large soft, bright frosty patches inside the ice (0..1) */
  frostPatches: 0.75,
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
  mistScale: 1.6, // number of cloud blobs across the frame
  mistThreshold: 0.34, // higher = less mist overall
  mistGuideStrength: 0.85, // how strongly the density guide pulls mist into place
  mistSoftness: 0.42, // edge softness of the clouds
  mistOpacity: 0.24, // veil part of the mist (lowers contrast)
  mistAdditive: 0.13, // light part of the mist (brightens, keeps texture)
  veil: 0.06, // even milky haze over the whole frame
  soften: 0.5, // diffusion of the ice texture, in 1080p pixels
  mistDetail: 0.55, // wispy small-scale detail inside the mist

  // 4. glow: sparkles
  sparkleCore: 0.7, // centre brightness
  sparkleHalo: 0.28, // soft halo brightness
  sparkleHaloSize: 0.45, // halo radius relative to arm length
  sparkleArmWidth: 0.001, // arm thickness, fraction of frame width
  sparkleOpacity: 0.8,

  // 5. texture
  grain: 0.022, // film-grain amplitude (luma, 0..1), faded out near pure white
  grainCellPx: 2, // grain cell size in 4K pixels (1 px at 1080p)

  // 6. lens
  vignette: 0.06, // corner darkening amount
};
