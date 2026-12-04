// ---------------------------------------------------------------------------
// hud-dashboard — look settings shared by V1 and V2.  Tune these first.
// ---------------------------------------------------------------------------

export const LOOK = {
  // --- exposure / tone ------------------------------------------------------
  /** overall exposure (linear multiplier before the tone curve) */
  exposure: 1.0,
  /** emissive strength of the widgets on the wall */
  widgetGain: 0.6521,
  /** brightness of panel backgrounds / grid relative to the texture */
  panelGain: 1.0,

  // --- atmosphere -----------------------------------------------------------
  /** depth fog (FogExp2) colour and density: far wall fades into blue haze */
  fogColor: "#1A2A6E",
  fogDensity: 0.01385,
  /** screen-space haze: a soft blue glow (light source) in the top-right */
  hazeColor: "#2A4AA8",
  hazeStrength: 0.17,
  hazeCenter: [0.86, 0.12] as [number, number],
  hazeRadius: 0.55,
  /** darkening along the left edge (as in the reference) */
  leftShade: 0.25,
  /** cold veil that lifts the blacks (never pure black) */
  blackLift: "#040920",
  /** colour saturation of the final image (1 = unchanged) */
  saturation: 0.78,

  // --- depth of field -------------------------------------------------------
  /** world-space focus distance offset from the look-at point (0 = in focus) */
  focusOffset: 0.0,
  /** world-space range around the focus distance that stays sharp */
  focusRange: 2.493,
  /** bokeh size (pmndrs DepthOfFieldEffect bokehScale, at 1080p) */
  bokehScale: 9.354,

  // --- glow -----------------------------------------------------------------
  bloomIntensity: 1.141,
  bloomThreshold: 0.28,
  bloomSmoothing: 0.35,
  bloomRadius: 0.7,

  // --- lens / film ----------------------------------------------------------
  vignetteDarkness: 0.95,
  vignetteOffset: 0.3,
  /** film grain std-dev in 8-bit code values */
  grain: 0.08,
};
