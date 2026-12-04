/**
 * Look settings shared by V1 and V2 (tuned in the LookDev stills against the reference).
 */
export const LOOK = {
  /** Multiplies the light field before the colour ramp (overall exposure). */
  exposure: 0.98,
  /** Lifts/lowers the light field (black point of the light, in ramp units). */
  offset: 0.0,
  /** Gamma on the ramp position (>1 = more of the frame sits near the dark base). */
  gamma: 1.1,
  /** Panel edge highlight/shadow strength (fraction of the light step across the edge). */
  edgeAmount: 1.5,
  /** Edge highlight falloff width (fraction of frame height). */
  edgeWidth: 0.006,
  /** Softness of the step between strips (fraction of frame height). */
  edgeSoftness: 0.004,
  /** Extra corner darkening, 0 = none (the reference's light already falls off). */
  vignette: 0.0,
  /** +/- 1/255 ordered-noise dither against banding. */
  dither: 1.0 / 255.0,
  /** Film grain amplitude, mostly in blue (the reference has faint sensor/compression noise). */
  grain: 0.018,
  /** Share of soft, unstripped light mixed over the strips (glow spilling across edges). */
  haze: 0.42,
  /** Ramp position where the hot-spot colour starts to blend in. */
  hotStart: 0.75,
} as const;
