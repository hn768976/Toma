/**
 * neon-line-chart — the LOOK: exposure, light, atmosphere, glow, texture, lens.
 * V1 and V2 share these values; tune here.
 * Colours are linear-light RGB unless marked sRGB.
 */
export const LOOK = {
  // 1. Exposure and tone mapping (ACES Filmic, sRGB output)
  exposure: 1.18,
  saturation: 1.45, // colour grade in linear light: pushes the neon rims to pure red / green, greys untouched

  // 2. Light: a soft warm-neutral pool of light on the board (measured fall-off from the reference)
  board: {
    // sRGB-ish albedo of the board and its grid
    lightColor: [1.0, 0.965, 0.88] as [number, number, number], // warm, slightly brownish (as the reference plate)
    // main pool (gaussian) + broad flat-topped plateau; solved through the tone curve
    pool: { intensity: 0.037, center: [3.6, 3.5] as [number, number], radiusX: 5.6, radiusY: 4.6 },
    plateau: {
      intensity: 0.0052,
      center: [11.738, 5.336] as [number, number],
      radiusX: 6.188,
      radiusUp: 7.924,
      radiusDown: 4.761,
      power: 5.394,
    },
    ambient: 0.0008, // fill so the board never sits in a perfect void
    gridGain: 2.5, // grid lines vs cell brightness
    gridWidthPx: 1.25, // grid line width in 1080p pixels
    borderColor: 0.1, // light-grey frame (linear) …
    borderSpotGain: 3.0, // … plus how much the pool of light brightens it
    labelColor: 0.17, // axis numbers (linear)
    labelSpotGain: 3.0,
    labelFloor: 0.25,
  },

  // 3. Atmosphere: depth fade towards the far (upper-right) corner + dust motes
  atmosphere: {
    dustSizePx: 2.2, // 1080p pixels
    dustIntensity: 0.9,
  },

  // 4. Glow (line profile across its width, in world units) + bloom
  neon: {
    red: {
      core: [14.0, 12.0, 11.0] as [number, number, number], // HDR: clips to a warm white-hot core
      glow: [3.0, 0.17, 0.01] as [number, number, number], // red band (orange where it is hottest) + soft halo
      innerWidth: 0.042,
      halo: 0.95,
      puffWhite: 1, // whitish-grey smoke at the arrowhead
    },
    green: {
      core: [9.0, 14.0, 9.0] as [number, number, number],
      glow: [0.02, 0.8, 0.03] as [number, number, number],
      innerWidth: 0.04,
      halo: 0.8,
      puffWhite: 0.3, // mostly green bloom at the arrowhead
    },
    coreWidth: 0.022,
    innerGain: 2.2, // half-width of the hot core
    glowWidth: 0.04, // gaussian sigma of the tight glow
    haloWidth: 0.11, // exponential fall-off of the wide halo (world)
    tailFade: 0.18, // the erasing tail fades over 2× this (world)
    ribbonHalfWidth: 0.6,
    // cast glow: blurred mirror image of the lines in the glossy board
    reflection: { depth: 0.55, width: 0.03, blurPx: 24, red: 0.015, green: 0.34 },
    arrowFlare: { drawing: 0.85, resting: 0.85, radius: 0.24 },
  },
  bloom: { threshold: 1.5, smoothing: 0.6, intensity: 0.1, radius: 0.7, levels: 8 },

  // 5. Texture: fixed film grain (hash of pixel + frame), faded out in pure black
  grain: 0.003,

  // 6. Lens
  vignette: { offset: 0.3, darkness: 0.3 },
  softness: 1.2, // 1080p-pixel radius of a gentle lens blur (the reference is soft)
};
