// Every look setting lives here so V1 and V2 share it (exposure, light, fog,
// glow, texture, lens). Tuned in LookDev-data-grid against measure-look.py.

export const look = {
  // 1. exposure / tone mapping (ACES Filmic, sRGB output)
  exposure: 1.0,

  // 2. light: the grid is emissive; the "light" is a soft glow behind the plane
  bgGlowCenter: [0.45, 0.46] as [number, number], // uv, y measured from top
  bgGlowRadius: [0.39, 0.5] as [number, number], // gaussian radius (fraction of width / height)
  bgNoise: 0.012, // very soft large-scale mottling of the background
  // milky haze over the horizon band: fraction of grid light it hides, band centre / half-height (y from top)
  haze: 0.15,
  hazeBand: [0.5, 0.16] as [number, number],

  // 3. atmosphere
  fogDensity: 0.55, // exponential fade of the grid with distance (per cell)
  fogStart: 7.6, // cells before fog starts
  nearFade: [3.8, 6.4] as [number, number], // grid fades in between these distances (cells)

  // depth of field: blur circle diameter in px at 1080p = aperture * |d - focus| / d
  aperture: 48,

  // 4. glow
  /** gentle undulation of the grid lines (cells), one full wave cycle per loop */
  gridRipple: 0.035,
  lineWidth: 0.0032, // half-width of a grid line, cells
  lineIntensity: 3.9,
  dotRadius: 0.008, // cells
  dotIntensity: 48,
  dotHalo: 0.08, // soft halo around each dot (relative)
  dotHaloSize: 3.4, // halo radius relative to the dot radius
  // fine halftone of specks on the plane
  speckGrid: 14, // specks per cell along each axis
  speckDensity: 0.4, // fraction of speck positions that are lit
  speckRadius: 0.0036, // cells
  speckIntensity: 6,
  dustSizePx: 1.3, // fine dust speck radius at 1080p
  dustIntensity: 6,
  moteSizePx: 7,
  moteIntensity: 0.5,

  // 5. texture
  grain: 0.0004, // film grain amplitude (display space)

  // 6. lens
  // diffusion filter (glow): share of the scene light spread over a disc of this radius at 1080p
  diffusion: 0.3,
  diffusionRadiusPx: 7,
  vignette: 0.015, // extra vignette (the background gradient already darkens the edges)
};
