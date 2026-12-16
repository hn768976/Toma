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
  rimPower: 0.9, // how quickly the core thins out toward the silhouette
  alphaCenter: 1.0, // cells are solid (kept for reference; shading carries the softness)
  alphaRim: 1.0,

  // Surface texture at three scales
  lumpAmp: 0.07, // silhouette lumps (vertex displacement, x radius)
  lumpFreq: 1.5,
  mottleAmp: 0.14, // medium blotches inside the body
  mottleFreq: 2.2,
  bumpAmp: 0.25, // fine bump on the shading normal
  bumpFreq: 2.6,

  // Atmosphere: distant cells dissolve into the milky medium
  fogStart: 9,
  fogDensity: 0.065,

  // Depth of field: blur sigma as a fraction of frame height = dofK * |z - f| / z
  dofK: 0.019,
  dofMax: 0.06,
  dofMin: 0.0008, // even the focus plane is slightly soft in the reference
  // Backlight: a pale, near-white glow builds just inside the silhouette (translucency)
  rimGlow: 0.38,
  rimGlowColor: "#c9ddf0",
  // Diffusion: soft halo around in-focus edges (mix of a wide blur over the image)
  diffusion: 0.03,
  diffusionSigma: 0.006, // fraction of frame height
  // Defocused layers fade toward the white medium (fraction at the largest blur)
  defocusFade: 0.8,
  frontFade: 0.32, // near-camera blur is paler too, but stays denser than the far bokeh
  // Thin darker outline right at the silhouette
  outline: 0.0, // no darker outline: the rim is lighter (fresnel) instead
  spikeLength: 1.0, // cilia length on the spiky microbes (x body radius)
  // Final pass
  grain: 0.9, // film grain std-dev in 1/255 units (hash of pixel and frame)
  vignette: 0.0, // faint cool corner falloff
};
