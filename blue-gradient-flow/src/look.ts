// Look settings shared by V1 and V2 (step 4A). Distances are in pixels of a
// 432-px-tall frame (the reference's height) and scale with the output.

export const LOOK = {
  // Exposure / tone: the field's brightness is remapped as gain * s + offset
  // before the colour ramp.
  fieldGain: 1.0,
  fieldOffset: 0.0,
  // Toe: pushes the darkest parts of the field a little deeper (the
  // reference's shadows sit right on its darkest navy).
  toeAmount: 0.014,
  toeStart: 0.065,
  toeEnd: 0.12,
  // Highlights past the brightest ramp stop keep brightening at this rate (1 = linear).
  hotRolloff: 0.5,
  // Faint milky lift added in sRGB (the reference's soft haze carries a touch of red).
  milkyLift: [0.008, 0.003, 0.0] as [number, number, number],

  // Edge lines (top and bottom): a hot core, a tight glow and a long soft one.
  // Fitted to the reference by scripts/analysis/fit_lines.py.
  lineCorePx: 2.6, // half-height of the flat core
  lineCoreSoftPx: 2.5,
  lineCoreStrength: 0.76,
  lineGlowPx: 7.0,
  lineGlowStrength: 0.8,
  lineHazePx: 12.1,
  lineHazeStrength: 0.135,
  // Fraction of the width over which each line fades in at both ends, and the
  // brightness left at the very end.
  lineEndFade: 0.2,
  lineEndLevel: 0.27,
  // Irregular brightness along the lines (the reference's lines are not perfectly even).
  lineVariation: 0.12,

  // Texture: the reference is a clean digital gradient; its only "grain" is
  // compression mottle, which is not reproduced. The dither below already
  // measures above the reference's noise, so no extra grain.
  grain: 0.0,
  // Triangular dither against banding, in 8-bit levels (peak), and its cell size
  // in pixels of a 1080-px frame. It has to survive H.264 at CRF 16: +-1 level
  // in 1-px cells is wiped out by the encoder and the gradients band again.
  ditherAmount: 2.5,
  ditherCellPx: 2,
};
