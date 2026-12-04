// ---------------------------------------------------------------------------
// hud-dashboard — look settings shared by V1 and V2.  Tune these first.
// ---------------------------------------------------------------------------

export const LOOK = {
  // --- exposure / tone ------------------------------------------------------
  /** overall exposure (linear multiplier before the tone curve) */
  exposure: 0.8,
  /** emissive strength of the widgets on the wall */
  widgetGain: 1.3,

  // --- atmosphere -----------------------------------------------------------
  /** depth fog (FogExp2) colour and density: far wall fades into blue haze */
  fogColor: "#101C66",
  fogDensity: 0.009,
  /** screen-space haze: a soft blue glow (light source) in the top-right */
  hazeColor: "#2550D8",
  hazeStrength: 0.22,
  hazeCenter: [0.86, 0.12] as [number, number],
  hazeRadius: 0.3,
  /** darkening along the left edge (as in the reference) */
  leftShade: 0.65,
  /** cold veil that lifts the blacks (never pure black) */
  blackLift: "#03081F",
  /** colour saturation of the final image (1 = unchanged) */
  saturation: 0.65,

  // --- depth of field -------------------------------------------------------
  /** world-space focus distance offset from the look-at point (0 = in focus) */
  focusOffset: 0.0,
  /** world-space range around the focus distance that stays sharp */
  focusRange: 2.8,
  /** bokeh size (pmndrs DepthOfFieldEffect bokehScale, at 1080p) */
  bokehScale: 8.0,

  // --- glow -----------------------------------------------------------------
  bloomIntensity: 1.4,
  bloomThreshold: 0.18,
  bloomSmoothing: 0.35,
  bloomRadius: 0.85,

  // --- lens / film ----------------------------------------------------------
  vignetteDarkness: 0.72,
  vignetteOffset: 0.32,
  /** film grain std-dev in 8-bit code values */
  grain: 0.06,
};
