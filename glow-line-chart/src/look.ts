// Look settings shared by V1 and V2: exposure, blur, bloom, grain, vignette.
// Pixel values are for a 3840 px wide frame (scaled automatically).

export const LOOK = {
  exposure: 0.5,
  // depth of field: circle of confusion (radius px) = aperture * |d - f| / d
  aperture: 190,
  nearBias: 0.8, // >0 blurs the near side more than the far side (as in the reference)
  maxCoc: 150,
  // 1 = blurred lines conserve energy (fade), lower keeps them brighter
  blurKeep: 0.02, // chart lines + nodes on the near side (stay bright)
  blurKeepFar: 0.3, // far side: blurred lines fade and deepen (as in the reference)
  gridBlurKeep: 0.35, // grid fades into the dark when defocused
  // line + node sizes (world units, so they shrink with distance)
  lineHalfWidth: 0.032,
  ringRadius: 0.055, // hollow ring nodes on the lines (was 0.12)
  ringHalfWidth: 0.011,
  gridHalfWidth: 0.036,
  gridDotPeriod: 0.05,
  particleRadius: 0.02, // round sparkle dots (was 0.045)
  // intensities (multipliers on the config colours)
  lineGain: 1.4,
  nodeGain: 1.5,
  nodeFill: 0.08, // faint fill inside a sharp ring
  gridGain: 0.95,
  particleGain: 2.3,
  sparkleGain: 2.2, // extra gain on the white pinpoint sparkles
  bokehGain: 0.65, // how bright a fully defocused hexagon stays
  bokehEdge: 10.0,
  // px softness of the hexagon edge (above) and largest hexagon radius (px at 4K)
  maxBokeh: 30, // (was 140)
  bokehScale: 0.3, // hexagon size relative to the blur it would have (1 = full)
  bokehSkip: 224, // particles blurred more than this (px at 4K) are skipped: too close to the lens
  // bloom (tight core + wide halo)
  bloomCore: 0.24,
  bloomMid: 0.26,
  bloomWide: 0.15,
  // atmosphere: faint navy haze (the reference is not pure black: ~90% of
  // its pixels carry a dim navy tint), modulated by the wide glow
  haze: [0.003, 0.0038, 0.011],
  hazeGlow: 0.8,
  // finish
  vignette: 1.0, // 0 = none
  vignetteShape: [0.85, 1.3] as [number, number], // x, y weights: the corners and top/bottom darken, the line ends stay bright
  grain: 0.009, // luma grain (faded to 0 in pure black)
  dither: 1 / 255,
  softClip: 0.74, // highlight shoulder start
};
