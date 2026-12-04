/**
 * ticker-table - the LOOK: exposure, light, atmosphere, texture, lens.
 * V1 and V2 share every value here (V2 only changes the camera angle).
 * Colours are sRGB hex.
 */
export const PALETTE = {
  // light (silver) rows: top of tile / bottom of tile
  lightTop: "#b4c3d4",
  lightBottom: "#a6b5c8",
  // blue rows
  blueTop: "#3f5b7b",
  blueBottom: "#35506f",
  // thin gaps between tiles
  gap: "#232d3b",
  // bevel highlight on the upper edge of each tile
  bevel: "#dfe8f2",
  /** the wider channel left of the ticker column */
  groove: "#232d3b",
  /** thin column seams (light bevel lines) */
  seam: "#a7b6c8",
  text: "#05080d",
  /** arrows in the ticker column: light, not black */
  arrowOnLight: "#4f6f97",
  arrowOnBlue: "#e9f0f8",
  textOnBlue: "#04070c",
  dust: "#e8f0ff",
  // atmosphere colour the far table fades into
  haze: "#2c4058",
  /** veil colour (thin haze over the whole frame) */
  veil: "#6d7f96",
  light: "#f2f6ff",
};

export const LOOK = {
  // 1. exposure / tone mapping
  exposure: 1.0,
  // 2. light: a soft, cool key from above-right, falling off across the table
  keyPos: [-2.0, 18.0, 12.0] as [number, number, number],
  keyRadius: 15.0,
  keyIntensity: 2.1,
  ambient: 0.2,
  /** soft specular sheen across the tiles (glossy plastic look) */
  sheen: 0.22,
  // 3. atmosphere: depth fade into a dark blue haze
  fogDensity: 0.02,
  fogStart: 40.0,
  /** 0..1 mix toward PALETTE.veil everywhere */
  veil: 0.06,
  // 4. glow / bloom (very light - the reference has no hard glows)
  bloomThreshold: 0.72,
  bloomIntensity: 0.5,
  bloomRadius: 0.6,
  // 5. texture
  grain: 0.005,
  /** texture resolution of the table canvas (px) */
  textureSize: 4096,
  // display grade
  grade: { black: 0.055, lift: 0.0, white: 1.0, gamma: 1.0, saturation: 0.9, shadowTint: "#ffffff", highlightTint: "#ffffff" },
  // 6. lens
  /** depth of field; the focus distance belongs to each camera (config.ts CAMERAS) */
  dof: { focusRange: 5.0, bokehScale: 5.0, resolutionScale: 0.25, tilt: 0.0 },
  /** unsharp mask (amount, radius in 1080p pixels) */
  sharpen: { amount: 1.0, radius: 1.0 },
  vignetteOffset: 0.35,
  vignetteDarkness: 0.2,
  dustBrightness: 1.0,
};
