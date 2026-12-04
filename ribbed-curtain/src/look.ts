/**
 * look.ts — every light / atmosphere / texture setting, shared by V1 and V2.
 * Tuned in the LookDev composition against measured reference frames
 * (see ../scripts/measure-look.py and lookdev/compare-*.png).
 */
export const LOOK = {
  // 1. Exposure & tone: the shading value (0..~1.3) is mapped through the palette ramp.
  exposure: 0.44,
  blackLift: 0.0, // shading floor so the darkest flute is still the deep ramp colour, never black
  rampGamma: 0.85, // >1 pushes more of the frame into the dark stops

  // 2. Light: one large soft light pool behind the glass, drifting on a closed loop.
  ambient: 1.0,
  poolStrength: 0.07,
  poolRadius: 0.9, // in frame heights (Gaussian sigma)
  poolCentre: [0.74, 0.84] as [number, number], // x (0..1 of width), y (0..1 of height, 0 = top)
  poolOrbit: [0.08, 0.1] as [number, number], // radius of the drift path
  poolPhase: 0.35, // radians
  pulseAmount: 0.12, // light-gain pulse: flute contrast peaks at the start of each cycle
  pulsePhase: 0.3, // radians
  liftAmount: 0.09, // additive brightness swell (reference: mean 136 <-> 147 per cycle)
  liftPhase: 1.6, // radians — brightest ~38 frames into each cycle
  leftFalloff: 0.3, // left edge sits darker in every reference frame
  bottomLift: 0.2, // bottom third is brighter than the top third

  // Flute shading
  keyLightX: 0.55, // key light comes from the right (x component of its direction)
  fluteTilt: 2.4, // how steep the flute sides are (stronger light/shadow per flute)
  secondPool: 0.15, // weak second pool that wanders once per loop
  diffuse: 0.66,
  specular: 0.12,
  shininess: 10,
  edgeLine: 0.8, // thin bright line on flute edges (refraction catch-light)
  edgeWidth: 0.1, // in flute widths
  ribBrightnessJitter: 0.45, // per-flute random brightness (some flutes catch more light)
  verticalVariation: 0.1, // how much the light catch changes down each flute
  tint: 0.28, // strength of the per-flute accent tint (palette.accent)
  lineBottom: 0.25, // catch-lines grow brighter towards the bottom of the frame

  // 3. Atmosphere: soft, diffused glass — highlights bleed slightly (no haze/fog in reference).
  softness: 0.1,
  glow: 0.5, // soft bloom of the bright catch-lights into neighbouring flutes
  glowThreshold: 0.35, // horizontal blur radius, in flute widths

  // 5. Texture: fine grain, in 8-bit code values (std), applied after the ramp.
  grain: 0.9,

  // 6. Lens
  vignette: 0.0, // reference corner/centre ratio ~0.91-0.97 (mostly from the light pool)
} as const;

export type Look = typeof LOOK;
