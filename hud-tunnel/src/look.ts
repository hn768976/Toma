/**
 * hud-tunnel - the LOOK: exposure, light, atmosphere, glow, texture, lens.
 * V1 and V2 share every value here except the palette (V2's single change).
 *
 * Colours are sRGB hex; they are converted to linear in the shaders.
 */

export type Palette = {
  name: string;
  /** HUD line/blocks tint (multiplied by per-element brightness) */
  line: string;
  /** dark backing panels */
  panel: string;
  /** key light colour (the glow at the top right) */
  light: string;
  /** background: colour at the light, around it, and far from it */
  bgCore: string;
  bgMid: string;
  bgFar: string;
  /** atmosphere / fog colour multiplier (fog takes the background colour at that pixel) */
  haze: string;
  dust: string;
  /** split-tone grade: shadows / highlights tint (subtle) */
  shadowTint: string;
  highlightTint: string;
  /** grade saturation (part of the palette: the reference is near-monochrome) */
  saturation: number;
};

export const PALETTES: Record<"v1" | "v2", Palette> = {
  // V1: the reference - near-neutral greys, very slightly cool (sat ~0.04, hue ~230-250 deg)
  v1: {
    name: "Graphite (reference)",
    line: "#f2f5f7",
    panel: "#292a2d",
    light: "#f4f5f8",
    bgCore: "#ffffff",
    bgMid: "#111213",
    bgFar: "#0e0f10",
    haze: "#ffffff",
    dust: "#ffffff",
    // tints are a touch greener than the target: H.264 4:2:0 shifts near-greys toward blue-violet
    shadowTint: "#f4f5f9",
    highlightTint: "#fbfcfd",
    saturation: 0.46,
  },
  // V2: same scene, a different palette - cyan hologram lines under a warm amber key light
  v2: {
    name: "Cyan hologram / amber key",
    line: "#c4f6ff",
    panel: "#1b4a5a",
    light: "#ffb35c",
    bgCore: "#ffd9a6",
    bgMid: "#3e2819",
    bgFar: "#0a1218",
    haze: "#ffd2a0",
    dust: "#ffd9a8",
    shadowTint: "#d8f4ff",
    highlightTint: "#fff2e0",
    saturation: 1.0,
  },
};

export const LOOK = {
  // --- 1. exposure / tone mapping ---------------------------------------
  exposure: 1.0,
  toneMapping: "ACES_FILMIC" as const,

  // --- 2. light -----------------------------------------------------------
  /** key light: a big soft source above the structure, toward the top right of frame */
  keyPos: [1.6, 2.4, 4.5] as [number, number, number],
  keyIntensity: 1.9,
  /** falloff radius of the key (world units) - smaller = more contrast centre/edge */
  keyRadius: 2.4,
  ambient: 0.2,
  /** panel micro texture (multi-scale noise on the dark backing) */
  panelNoise: 0.15,

  // --- background glow (screen space). Fitted to the reference's background
  //     samples through the ACES curve + grade (see QC report). ----------------
  /** glow centre in screen UV (0..1, y up) */
  glowUv: [0.76, 1.03] as [number, number],
  glowRadius: 0.045, // fraction of frame width for the core falloff
  glowPower: 0.8,
  /** HDR gain of the glow core (lets it reach white through the tone curve) */
  glowGain: 2.8,
  /** horizontal stretch of the glow (1 = round) */
  glowStretch: 1.3,
  midRadius: 0.28,

  // --- 3. atmosphere -------------------------------------------------------
  /** exponential depth fog (density per world unit) that fades into the background */
  fogDensity: 0.06,
  fogStart: 6.0,
  /** veil: light spilling over the foreground near the key (additive, screen space) */
  veil: 0.15,
  wispOpacity: 0.2,
  dustBrightness: 2.2,

  // --- 4. glow / bloom ----------------------------------------------------
  bloomThreshold: 0.8,
  bloomSmoothing: 0.25,
  bloomIntensity: 0.45,
  bloomRadius: 0.85,

  // --- 5. texture -----------------------------------------------------------
  /** film grain std in display space (0..1), added last, faded out in black */
  grain: 0.0035,

  // --- display grade (after tone mapping) ---------------------------------
  /** saturation comes from the palette */
  grade: { black: 0.004, lift: 0.01, white: 0.9, gamma: 0.82 },

  // --- 6. lens ----------------------------------------------------------------
  dof: {
    /** distance from the camera that is sharp (world units) */
    focusDistance: 8.8,
    /** the centre of the focus sphere (world units): everything within focusRange of it is sharp */
    focusPoint: [0.0, 0.0, -0.3] as [number, number, number],
    /** radius around the focus point that stays fully sharp; blur then ramps up over focusRange */
    sharpRadius: 2.0,
    focusRange: 1.8,
    bokehScale: 10.0,
    /** DOF works at this fraction of the output resolution (lower = smoother big bokeh) */
    resolutionScale: 0.25,
  },
  /** lens softness: negative unsharp mask (amount, radius in 1080p px) */
  soften: { amount: -0.1, radius: 1.5 },
  vignetteOffset: 0.3,
  vignetteDarkness: 0.66,
};

export type Look = typeof LOOK;
