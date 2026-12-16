// V2 look: darker and moodier than V1, cool rim light, light haze, tight LED bloom.
import type { PostLook } from "../engine/post";

export const LOOK = {
  post: {
    exposure: 0.72,
    toneMapping: "agx",
    // tight core + medium + wide halo (mipmap bloom); only HDR values above 1.0 bloom
    bloom: { threshold: 1.0, smoothing: 0.2, intensity: 0.5, radius: 0.36, levels: 6 },
    dof: { enabled: true, focusDistance: 0.3, focusRange: 0.17, bokehScale: 5.0 },
    vignette: { strength: 0.35, radius: 0.5, softness: 0.7 },
    grain: 0.008,
    lift: [0.0, 0.0002, 0.0008],
    gain: [1, 1, 1],
    saturation: 1.0,
  } satisfies PostLook as PostLook,
  fogDensity: 0.5, // FogExp2 density (per metre): light atmospheric haze
  envIntensity: 1.2,
  hemiIntensity: 0.2,
  keyIntensity: 1.3,
  rimTopIntensity: 3.2, // grazing from above-behind: lights tray lips, rail tops, cable tops
  rimSideIntensity: 0.35,
  rimLeftIntensity: 2.2, // grazing from the right-behind: tray side trims and handles
  hazeStrength: 0.012, // soft cool haze sprites in depth
  neighbourAlbedo: 1.0, // brightness of the background rack row's trays
  cableStartX: -0.9, // the cable bundle runs from here to past the right edge
  cableRoughness: 0.42,
  cableManager: false, // vertical cable manager at the left post (the bundle starts inside it)
  matteBackground: false, // matte near-black background rack and posts
  ledScale: 1.0, // LED intensity multiplier
};

export type RackLook = typeof LOOK;

// 02 variant (crimson/cyan scheme): the crimson light is kept to thin rims and the haze, so the
// metals still read as neutral dark; darker overall, background rack dimmer
export const LOOK_CRIMSON: RackLook = {
  ...LOOK,
  post: { ...LOOK.post, exposure: 0.56 },
  envIntensity: 0.9,
  hemiIntensity: 0.05,
  rimTopIntensity: 0.45, // hairline crimson rims, not glowing strips
  rimLeftIntensity: 0.55,
  rimSideIntensity: 0.0, // no crimson on the post side faces (they read as red-painted)
  neighbourAlbedo: 0.3,
  fogDensity: 0.3, // less haze: deep blacks
  hazeStrength: 0.006,
  cableStartX: -0.07,
  cableRoughness: 0.68, // matte rubber jacket
  cableManager: true,
  matteBackground: true,
  ledScale: 0.6, // saturated LED cores (aqua/cyan wash to white when brighter)
};
