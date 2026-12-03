// Look settings shared by V1 and V2: exposure, blur, bloom, grain, vignette.
// Pixel values are for a 3840 px wide frame (scaled automatically).

export const LOOK = {
  exposure: 0.66,
  // depth of field: circle of confusion (radius px) = aperture * |d - f| / d
  aperture: 140,
  nearBias: 1.1, // >0 blurs the near side more than the far side (as in the reference)
  maxCoc: 150,
  // 1 = blurred lines conserve energy (fade), lower keeps them brighter
  blurKeep: 0.12, // chart lines + nodes
  gridBlurKeep: 0.35, // grid fades into the dark when defocused
  // line + node sizes (world units, so they shrink with distance)
  lineHalfWidth: 0.03,
  ringRadius: 0.165,
  ringHalfWidth: 0.02,
  gridHalfWidth: 0.034,
  gridDotPeriod: 0.05,
  particleRadius: 0.045,
  // intensities (multipliers on the config colours)
  lineGain: 1.0,
  nodeGain: 1.2,
  nodeFill: 0.18, // faint fill inside a sharp ring
  gridGain: 1.0,
  particleGain: 2.3,
  bokehGain: 0.8, // how bright a fully defocused hexagon stays
  bokehEdge: 3.0,
  // px softness of the hexagon edge (above) and largest hexagon radius (px at 4K)
  maxBokeh: 150,
  // bloom (tight core + wide halo)
  bloomCore: 0.24,
  bloomMid: 0.26,
  bloomWide: 0.15,
  // atmosphere: faint navy haze (the reference is not pure black: ~90% of
  // its pixels carry a dim navy tint), modulated by the wide glow
  haze: [0.0045, 0.0058, 0.016],
  hazeGlow: 0.8,
  // finish
  vignette: 0.92, // 0 = none
  grain: 0.009, // luma grain (faded to 0 in pure black)
  dither: 1 / 255,
  softClip: 0.74, // highlight shoulder start
};
