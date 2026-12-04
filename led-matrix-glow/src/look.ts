/**
 * HOW it looks — fitted to the reference by least squares (scripts/fit-led-look.py),
 * shared by V1 and V2. Units: reference pixels of a 898-wide frame.
 *
 * Per LED of level v (0..1), in linear light:
 *   core  = white disc, radius coreR0 + coreR1·v, soft edge ±coreEdge, intensity coreIntensity·v^corePower
 *   halo  = haloAmp·v^haloPower·exp(−d/haloScale)                     (glow colour)
 *   fog   = v^fogPower·(fogAmp·gauss(d, fogSigma) + fog2Amp·gauss(d, fog2Sigma)) (glow colour)
 * Display = (1 − exp(−exposure·L))^(1/gamma) per channel: the green clips first, so
 * hot halos whiten towards the core like an over-exposed camera.
 */
export const LOOK = {
  coreR0: 3.5,
  coreR1: 7.5000,
  coreEdge: 3.5,
  coreIntensity: 2.0094,
  corePower: 0.0500,
  haloAmp: 8.9462,
  haloScale: 7.5000,
  haloPower: 2.3742,
  fogAmp: 0.1003,
  fogSigma: 24.1028,
  fog2Amp: 0.0531,
  fog2Sigma: 45.7248,
  fogPower: 4.0214,
  /** LEDs farther than this (ref px) contribute nothing; glow fades over the last 40 px. */
  window: 190.0,
  /** 0 = pure white core, 1 = core in the glow colour (small LEDs read greenish-white). */
  coreTint: 0.0,
  /** Extra core tint for dim LEDs: tint = coreTint + coreDimTint·(1 − v)³ (bright cores stay white). */
  coreDimTint: 1.0000,
  /** Highlight desaturation after the tone curve: + bleed·peak^bleedPower in every channel
   *  (measured from the reference: red ≈ 0.03 at green 0.2, ≈ 0.0008 at green 0.05). */
  bleed: 0.7000,
  bleedPower: 2.2000,
  /** Cores fade in over levels 0..coreGate. The core response is nearly flat (corePower),
   *  so without this gate a barely-on LED draws a clear dot and the whole grid shows in
   *  dark areas; the reference's dark areas are empty. */
  coreGate: 0.15,
  /** Broad wash behind lit regions ("slab"): slabAmp·((S − slabThreshold)/(1 − slabThreshold))^slabPower,
   *  S = average LED level within slabRadius ref px (smooth compact kernel). It fills a lit region
   *  with coloured light like the reference, while the threshold keeps dark bands black. */
  slabAmp: 0.14,
  slabRadius: 160,
  slabThreshold: 0.40,
  slabPower: 2.0,
  /** Strength of the faint diffuser-cell seams in the haze (0 = none). */
  cellTexture: 0.0,
  exposure: 0.92,
  gamma: 2.2,
  /** ±1/255 triangular dither against banding (faded out in pure black). */
  dither: 1.0,
};
export type Look = typeof LOOK;
