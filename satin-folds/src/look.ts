/**
 * Look settings shared by V1 and V2: exposure, lights, sheen, texture, output.
 * Tuned in the LookDev composition against the reference with scripts/measure-look.py.
 */
export const LOOK = {
  exposure: 0.66,
  /** Tone-map shoulder: out = 1 - exp(-x * k). */
  toneK: 1.2,

  // ---- lights (directions are in fabric space: x right, y DOWN the frame, z towards the camera) ----
  /** Key light: violet, from the right and slightly below, grazing. */
  keyDir: [-0.45, -0.62, 0.18] as [number, number, number],
  keyIntensity: 1.15,
  /** Key falloff across the frame: dim at the top-left, strong at the bottom-right. */
  keyGradientLow: 0.12,
  keyGradientHigh: 4.2,
  /** Cool fill from the top-left (the blue on the upper folds). */
  coolDir: [0.25, -0.85, 0.2] as [number, number, number],
  coolIntensity: 0.55,

  // ---- satin BRDF ----
  /** Wrapped diffuse (0 = Lambert, 1 = fully wrapped). */
  wrap: 0.0,
  /** Anisotropic satin lobes: width ALONG the fold (across = 30% / 18% of it) and weight. */
  sheenPower: 1.4,
  sheenWeight: 0.3,
  glossPower: 0.45,
  glossWeight: 0.2,
  /** Fold occlusion: troughs fall back to the base colour. */
  troughDarkness: 0.97,
  /** Broad soft light pools on the lower-right flanks. */
  pool: 0.9,

  // ---- travelling light ----
  sweepIntensity: 3.8,
  sweepRadius: 0.45,

  // ---- texture / output ----
  /** Fine weave/micro-roughness noise on the normal (0..1). */
  microNormal: 0.0,
  grain: 0.0025,
  dither: 1.0 / 255.0,
};
