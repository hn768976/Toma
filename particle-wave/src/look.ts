// The look: exposure, light, atmosphere, glow, texture and lens. Shared by V1 and V2.
// Colours are sRGB hex; they are converted to linear light before use.
// Pixel sizes are given for the 4K (2160-px-high) composition and scale with the render size.

export const LOOK = {
  // 1. Exposure and tone mapping (per-channel exponential: bright blue rolls off to cyan-white)
  exposure: 0.6,
  blackPoint: 0.0009, // linear value subtracted before tone mapping (sets the black level)
  // Background: very dark navy, slightly lighter towards the centre.
  bgCentre: "#010920",
  bgEdge: "#000110",

  // 2. Light
  dotColor: "#2c86e6", // in-focus dot colour (lit)
  dotShadowColor: "#0d2f8e", // dots on slopes turned away from the key light
  sparkleColor: "#7cc8ff", // glitter dots: cyan-white
  dotIntensity: 13,
  focusBoost: 1.0, // extra brightness for dots inside the sharp focus band
  focusBoostCocPx: 10, // ...fading out as the blur circle grows past this (px @4K)
  keyLightDir: [-0.35, 0.75, -0.55] as [number, number, number], // from back-left, above
  rimStrength: 0.6, // grazing-angle brightening on crests (back light)
  rimPower: 4.0,
  ridgeGlow: 180.0, // back light caught on the far ridge's crest (becomes the soft streak)
  ridgeBlurPx: 170, // extra defocus (px @4K) on the glowing crest so it reads as a soft streak
  ridgeGlowColor: "#35b4ff",
  // Soft pool of light on the surface (world x, z, radius): the centre-left is lit, edges fall off.
  pool: { x: -1.2, z: -5.0, radius: 5.0, floor: 0.16 },

  // Distances below are relative to the camera's focus distance (so the look follows any camera).
  // The foreground (between the camera and the focus band) falls into shadow.
  nearFade: { start: -3.0, end: 1.0, floor: 0.2 },
  // ...and so does the far field, where rows seen at a grazing angle pile up into a bright band.
  farFade: { start: -0.5, end: 5.0, floor: 0.3 },

  // 3. Atmosphere
  fogDensity: 0.04, // exp2 fog towards the background colour, per world unit of camera distance
  dustIntensity: 1.0,
  dustColor: "#56c8ff",

  // 4. Glow / bloom (two widths: tight + wide)
  bloomTight: 0.06,
  bloomWide: 0.11,
  bloomTightRadiusPx: 18,
  bloomWideRadiusPx: 150,

  // Depth of field: circle-of-confusion diameter (px @4K) = cocScale(Far) * (|d - focus| / d) ^ cocPower
  cocScale: 800, // near side (between camera and focus)
  cocScaleFar: 450, // far side: the distant crest melts into a soft streak
  cocPower: 2.0, // >1 keeps a wider band sharp around the focus distance
  cocMaxPx: 100, // largest blur circle on the surface
  dustCocMaxPx: 28, // largest bokeh circle of the floating dust (keeps the bokeh small)
  dotWorldSize: 0.0125, // in-focus dot diameter (world units)
  minDotPx: 3.6, // smallest rendered sprite (px @4K); smaller dots keep their energy but not their size

  // 5. Texture
  grain: 0.02, // film grain amplitude (fraction of full scale), faded out in pure black
  grainCellPx: 2, // grain cell size in px @4K (1 px at 1080p)

  // 6. Lens
  vignette: 0.45, // darkening strength at the corners
  vignetteRoundness: 1.25,
};
