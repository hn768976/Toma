// Look settings shared by V1 and V2 (pixel sizes at 3840 px wide).
export const LOOK = {
  // gaps: dotted mesh texture between cells
  gapDotStep: 9,
  gapDotSize: 4,
  // cell backlight: how much darker a cell's top/bottom edge is than its middle
  cellGradient: 0.16,
  // halo radius around the digits (px at 4K)
  textGlowRadius: 12,
  // thins the digit strokes (outline width in px at 4K, traced in the cell colour)
  textThin: 1.2,
  // softness: blend towards a small blur (lens/LED softness)
  softRadius: 1.6, // px at 4K
  softAmount: -0.6, // negative = mild unsharp mask (the reference has thin sharpening outlines)
  // glow (tight core + wider halo)
  bloomCore: 0.26,
  bloomMid: 0.26,
  bloomWide: 0.24,
  bloomThreshold: 0.1,
  // haze: widest glow level, tinted per channel (the reference's warm spill on black)
  haze: [0.55, 0.16, 0.08] as [number, number, number], // only light above this glows
  // light: soft hotspot (uv, y up) with radial falloff, plus a darker bottom
  lightCenter: [0.5, 0.6] as [number, number],
  vignette: 0.58,
  bottomFalloff: 0.12,
  exposure: 0.96,
  shoulder: 0.8, // highlight roll-off start (keeps digit cores off pure white)
  // LED screen texture: dot mask depth and pitch (px at 4K)
  ledMask: 0.08,
  ledPitch: 10,
  // texture
  grain: 0.012,
  dither: 1 / 255,
};
