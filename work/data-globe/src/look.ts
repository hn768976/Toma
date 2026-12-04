/** Look settings shared by V1 and V2 (tuned in the LookDev stills against the reference). */
export const LOOK = {
  /** Tone mapping: ACES Filmic, then sRGB output. */
  exposure: 0.9,
  /** Glyph brightness (linear multiplier) and keyword brightness. */
  glyphGain: 1.7,
  keywordGain: 3.2,
  /** Per-cell brightness variation of ordinary glyphs (0..1). */
  glyphVariation: 0.35,
  /** Key light: a soft pool of blue light on the globe, centred where each camera sees
   *  keySpot at frame 0: x as a fraction of the frame width, y as a fraction of the visible
   *  surface below the horizon (or frame top); radius in world units. */
  keySpot: [0.92, 0.05] as [number, number],
  keyRadius: 0.028,
  keyPower: 5.0,
  /** Wide soft spill of the key (3x its radius). */
  keyWide: 0.5,
  keySpread: 3.5,
  /** Foreground dimming: [start distance, end distance, brightness at start] (world units). */
  near: [0.09, 0.125, 0.15] as [number, number, number],
  /** Surface ripple: row bend (cells) and how much the slopes darken (0..1). */
  ripple: [0.5, 0.45] as [number, number],
  /** Ambient fill everywhere else. */
  fill: 0.85,
  /** Horizon haze (fresnel glow towards the limb) strength and falloff. */
  haze: 0.8,
  hazePower: 3.0,
  /** Distance fog towards the background colour (exp2 density). */
  fogDensity: 1.6,
  /** Camera-to-surface distance, at the middle of the visible surface, that the depth-based settings
   *  below are written for (focus, foreground dimming, fog, key radius); each camera scales them by
   *  its own distance there. With the globe filling the frame (V1) that point is the frame centre. */
  referenceDistance: 0.138,
  /** Depth of field (world units from the camera). */
  focusDistance: 0.145,
  focusRange: 0.035,
  /** Blur ramps: focusRange times these on the near and far side of the focus. */
  focusNearScale: 1.2,
  focusFarScale: 2.2,
  bokehScale: 8.0,
  /** Bloom (mipmap blur). */
  bloomThreshold: 0.2,
  bloomSmoothing: 0.4,
  bloomIntensity: 0.9,
  bloomRadius: 0.8,
  /** Display-space grade gamma after tone mapping (>1 deepens the blacks). */
  gradeGamma: 1.32,
  /** Film grain amplitude (0..1 of full scale) — faded out in black. */
  grain: 0.035,
  /** Vignette darkness (0 = off). */
  vignette: 0.3,
} as const;
