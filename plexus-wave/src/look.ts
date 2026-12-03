// Look settings shared by V1 and V2: exposure, depth of field, fog, bloom, grain, lens.
// Tuned on the LookDev stills against the reference (see QC-report.md).

export const LOOK = {
  // Tone: ACES filmic (Narkowicz fit) applied to the emissive layers.
  exposure: 1.3,
  // Depth of field: blur radius (px at 4K) = aperture * |1/d - 1/focus|
  focus: 5.2,
  aperture: 280,
  cocMaxDots: 24,
  cocMaxNodes: 36,
  // Emissive energy of each layer (relative brightness)
  dotEnergy: 2.2,
  lineEnergy: 1.8,
  nodeEnergy: 3.0,
  nodeCore: 1.2,
  crestSparkle: 1.5, // white sparkle on in-focus crests
  // Distance (world units) inside which elements fade out near the lens
  dotNearFade: 1.6,
  nearFade: 1.3,
  // Background: soft glow behind the surface (display-space colour in the palette)
  bgGlowPos: [0.22, 0.12] as [number, number],
  bgGlowSize: 0.4,
  // Fog: emissive intensity fades with distance beyond fogStart.
  fogStart: 10,
  fogDensity: 0.055,
  hazeAmount: 0.0, // additive coloured haze near the surface horizon
  // Bloom: blurred copies of the emissive layer added back.
  bloomStrength: 0.75,
  bloomRadius: 0.8, // weight falloff across the mip chain (higher = wider)
  // Lens
  vignette: 0.36,
  grain: 0.012, // faint compression-like grain seen in the reference
  dither: 1.0, // +-1/255 triangular dither in the final pass
};

export type Look = typeof LOOK;
