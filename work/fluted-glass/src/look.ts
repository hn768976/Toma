/**
 * fluted-glass — the LOOK: exposure, light, atmosphere, glow, texture, lens.
 * V1 and V2 share these values (V2 only swaps the colour ramp in config.ts).
 */
export const LOOK = {
  // 1. Exposure: scene light → display brightness, d = 1 − exp(−light × exposure) ^ gamma
  exposure: 1.55,
  gamma: 1.3,
  whiteClip: 1.2, // >1 lets the hottest light clip to pure white
  floor: 0.0007, // the darkest areas are a deep navy, never pure black

  // 2. Light: the soft blobs behind the glass (shape and motion are in config.ts)
  blobFalloff: 2.0, // 2 = gaussian; higher = flatter-topped, sharper-edged blobs

  // 3. Atmosphere: a faint wash of light so the dark gaps are not empty
  wash: 0.0015,

  // 4. Glass (refraction + edge glints)
  glass: {
    minify: 3.0, // each flute shows a slice this many flute-widths wide, mirrored
    curve: 0.2, // cylindrical-lens distortion (0 = flat prism)
    offsetJitter: 3.0, // random sideways shift of each flute's view (in flute widths)
    gainJitter: 0.4, // random brightness of each flute
    yJitter: 0.06, // random vertical shift of each flute's view (fraction of height)
    glintFloor: 0.002,
    glintThreshold: 0.05, // light behind a rim below this gives no glint
    glintKnee: 0.3, // above the threshold, the glint ramps in over this much light // rims all but vanish where there is no light behind them
    glintColorGain: 0.9, // how strongly the glint is tinted with the palette's glint colour
    seamDark: 0.6, // brightness right at a seam (0 = black line)
    seamWidth: 0.06, // fade-in from the seam (fraction of the flute)
    glint: 5.0, // bright thin highlight next to each seam (refracted light)
    glintPos: 0.07,
    glintWidth: 0.024, // varies per flute with its gain
    shade: 0.4, // each flute is darker on its left edge, brighter on its right (a rounded strip)
    verticalSoft: 0.03, // vertical smear inside the glass (fraction of height)
  },

  // 5. Texture: fixed film grain (hash of pixel + frame), plus ±1/255 dither
  grain: 0.0025,

  // 6. Lens: none in the reference (vignette ratio ≈ 1)
  vignette: 0.0,
  softness: 1.8, // 1080p-pixel radius of a gentle lens blur (the reference is soft)
};
