// Look settings shared by Version 1 and Version 2 (step 4A look development).
// Exposure -> light -> atmosphere -> glow -> texture -> lens.

export const LOOK = {
  // 1. Exposure and tone mapping (ACES filmic, sRGB output).
  exposure: 0.95,

  // 3. Atmosphere: haze the beams scatter in.
  hazeDensity: 0.85,
  hazeNoiseAmount: 1.0, // 0 = perfectly even haze, 1 = very patchy
  hazeNoiseScale: [0.3, 1.6, 0.5] as [number, number, number], // stretched sideways = drifting smoke layers
  hazeDrift: [0.05, 0.004, 0.02] as [number, number, number], // m/s
  hazeBox: [4.0, -12.0, 3.0, -1.0] as [number, number, number, number], // z front, z back, fade (m), floor y
  hazeCeiling: [5.7, 0.9] as [number, number], // haze thins out from this height (m) over this distance: dark above the rig
  flareCeilingLift: 0.35, // m the haze ceiling rises during the flare moments
  phaseG: 0.45,
  falloff: 0.7, // distance falloff exponent on r^2 (1 = inverse-square)
  beamGain: 7,
  // fine smoke wisps drifting through the beams (amount 0..1, scale per reference px)
  smoke: 0.3,
  smokeScale: 0.12,
  marchStart: 1.0, // m from camera
  marchEnd: 30.0,
  marchSteps: 72,
  volumeDivisor: 2, // volumetric pass resolution = output / divisor (it's soft)

  // 4. Glow: fixture cores, halos and horizontal lens streaks, plus bloom.
  coreRadiusPx: 3.4, // at 768 px wide; scaled to output
  coreIntensity: 22,
  coreWhite: 0.12, // how white-hot the cores are (0 = pure light colour)
  haloRadiusPx: 4.5,
  haloIntensity: 2.8,
  facingHalo: 0.45, // extra halo when aimed at the lens
  facingHaloRadiusPx: 8,
  streakLengthPx: 18,
  streakThicknessPx: 2.6,
  streakIntensity: 0.75,
  facingStreak: 5,
  sparkleRadiusPx: 1.6,
  sparkleIntensity: 0.25,
  bloomStrength: 0.1,
  bloomRadius: 0.85,

  // 5. Texture: film grain (hash of pixel + frame), faded out in pure black.
  grain: 0.0,
  // Triangular dither against banding (8-bit levels, peak) in cells of this many
  // px of a 1080-px frame; +-1 level in 1-px cells is wiped out by H.264 at CRF 16.
  // Both grain and dither fade out in pure black, which stays #000000.
  ditherAmount: 1.3,
  ditherCellPx: 2,

  // 6. Lens.
  vignette: 0.75,
  // Final colour saturation after tone mapping (1 = unchanged).
  saturation: 0.95,
};
