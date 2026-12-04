// Look settings shared by V1 and V2 (exposure, glow, texture, lens).
export const LOOK = {
  // field -> LED brightness
  litLow: 0.22, // field value where LEDs start to light
  litHigh: 0.64, // field value where LEDs are fully lit
  // LED dot shape (ref px). Dots grow with their brightness: dim fringe dots are
  // small and separate, fully lit dots overlap vertically into scalloped bars.
  coreSigmaX: 6.0, // fully lit
  coreSigmaY: 6.0,
  coreSigmaXMin: 3.4, // barely lit (soft blue bokeh-like dots)
  coreSigmaYMin: 3.8,
  // each column samples the field with its own vertical offset, so columns end at
  // their own heights (bar-graph edge instead of a smooth contour)
  columnJitterY: 16,
  coreFlatness: 2.0, // 1 = Gaussian, >1 = flatter top, crisper edge
  coreGain: 2.2,
  haloSigma: 6.5, // horizontal
  haloSigmaY: 9, // vertical
  columnVariation: 0.3, // static per-column brightness variation (+-15%)
  haloGain: 0.45,
  // LED bloom = lit-LED mask blurred at two scales (ref px), mapped through the palette ramp:
  // background = ramp(bloomBias + bloomGain * bloom)
  bloomTightSigma: 12,
  bloomWideSigma: 60,
  bloomTightWeight: 0.3,
  bloomGain: 1.1,
  bloomBias: -0.04,
  bgGain: 1.0,
  bgMax: 0.56, // cap on the glow behind the LEDs: gaps between bright bars stay blue
  // veiling glare: the more of the frame is lit, the more the dark pools lift to azure
  veilGain: 0.32,
  veilStart: 0.45, // no veil below this lit share

  // exposure / tone: out = 1 - exp(-exposure * c)  (soft shoulder, clips to white)
  exposure: 3.4,
  // texture: fixed film grain amplitude (0..1 units), faded out in pure black
  grain: 0.009,
  // vignette strength (0 = off); reference shows none
  vignette: 0.0,
  // +-1/255 dither against banding
  dither: 1.0 / 255,
};
