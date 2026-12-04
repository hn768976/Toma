/**
 * look.ts — exposure, light, atmosphere, glow and texture for both versions.
 * Tuned in the LookDev composition against the reference (see lookdev/).
 */
export const LOOK = {
  // 1. Exposure & tone mapping (neutral tone mapping in the post chain, sRGB output; ACES bleached the neon hues)
  exposure: 1.0,
  toneMapping: "neutral" as "neutral" | "aces",

  // 2. Light
  tubeIntensity: 5.2, // HDR multiplier of the tube body
  coreIntensity: 0.9, // HDR multiplier of the white-hot core line
  spillStrength: 0.004,
  slabStrength: 0.95, // soft coloured wash the tubes throw on the wall behind them
  slabWidth: 0.36, // metres: width scale of the wall wash
  // studio ambient (the room is visible even with every tube off)
  ambientColour: "#4a07b4",
  ambientWall: 0.37,
  ambientFloor: 0.42,
  ambientSpread: [2.7, 2.1] as [number, number], // soft-box size on the wall (x, y), metres
  ambientCentreY: 1.6,
  cornerShadow: 0.08, // darkening where floor meets wall
  cornerShadowWidth: 0.06, // metres

  // floor reflection (two lobes: a tight one under the tube, a wide blurry one)
  reflectSharp: 4.4,
  reflectSharpRough: 0.03,
  reflectWide: 0.9,
  reflectWideRough: 0.03,
  fresnelF0: 0.12,
  reflectFade: 4.8, // metres of travel over which reflections fade (1/e)

  // 3. Atmosphere: none in the reference beyond the soft-box falloff and bloom haze.
  // 4. Glow / bloom (pmndrs postprocessing, mip-map blur)
  bloomIntensity: 3.0,
  bloomThreshold: 0.15,
  bloomSmoothing: 0.35,
  bloomRadius: 0.7,

  // 5. Texture: the reference is a clean CG render (grain std ~0.02): no grain, dither only.
  grain: 0.0,
  // 6. Lens
  vignetteOffset: 0.3,
  vignetteDarkness: 0.22,
} as const;
