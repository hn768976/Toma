// Look settings shared by V1 and V2 (exposure, light, haze, depth of field, grain).
// Tuned in the LookDev composition against the reference stills.

export const LOOK = {
  // Exposure & tone: B is a flat lab-white backdrop. Tone mapping is "none" on purpose:
  // a filmic curve would grey the white; exposure scales linear light before sRGB encode.
  exposure: 1.0,
  toneMapping: "none" as "none" | "aces",

  // Light: soft, broad, cool key from above-left (no hard speculars in the reference)
  keyDir: [-0.45, 0.7, 0.55] as [number, number, number],
  keyAmount: 0.2, // +/- brightness across the cell from the key
  rimPower: 1.4, // how quickly the core thins out toward the silhouette
  alphaCenter: 0.9, // opacity through the thick core
  alphaRim: 0.68, // thin edges let the medium through

  // Surface texture at three scales
  lumpAmp: 0.09, // silhouette lumps (vertex displacement, x radius)
  lumpFreq: 1.5,
  mottleAmp: 0.22, // medium blotches inside the body
  mottleFreq: 2.2,
  bumpAmp: 0.45, // fine bump on the shading normal
  bumpFreq: 2.6,

  // Atmosphere: distant cells dissolve into the milky medium
  fogStart: 9,
  fogDensity: 0.065,

  // Depth of field: blur sigma as a fraction of frame height = dofK * |z - f| / z
  dofK: 0.025,
  dofMax: 0.09,
  dofMin: 0.0004, // even the focus plane is slightly soft in the reference
  // Backlight: a pale, near-white glow builds just inside the silhouette (translucency)
  rimGlow: 0.32,
  rimGlowColor: "#dcebf8",
  // Diffusion: soft halo around in-focus edges (mix of a wide blur over the image)
  diffusion: 0.03,
  diffusionSigma: 0.006, // fraction of frame height
  // Defocused layers fade toward the white medium (fraction at the largest blur)
  defocusFade: 0.38,
  frontFade: 0.12, // near-camera blur is paler too, but stays denser than the far bokeh
  // Thin darker outline right at the silhouette
  outline: 0.35,
  // Final pass
  grain: 0.9, // film grain std-dev in 1/255 units (hash of pixel and frame)
  vignette: 0.0, // faint cool corner falloff
};
