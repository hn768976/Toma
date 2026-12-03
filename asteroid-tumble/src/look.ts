// Look settings shared by V1 and V2: exposure, light, texture.
// The background stays pure black (0,0,0): no fog, no grain or dither on black.
export const LOOK = {
  exposure: 1.0,
  // hard key light from the right, slightly above and behind the rock
  key: { dir: [0.95, -0.38, -0.1] as [number, number, number], intensity: 2.4, colour: [1, 1, 1] as [number, number, number] },
  // faint fill so the night side shows a little relief
  fill: { dir: [-0.6, 0.25, 0.75] as [number, number, number], intensity: 0.075 },
  // weak shadowless light from the key side: bounce inside craters, softer terminator
  bounce: { intensity: 0.16 },
  ambient: 0.0,
  shadow: { mapSize: 4096, bias: -0.0004, normalBias: 0.012, radius: 5.0 },
  surface: {
    albedo: 0.42, // grey regolith
    albedoVariation: 0.18, // blotchy darker/brighter patches
    bumpScale: 0.015, // fine crater/grit bump in the shader
    bumpFreq: 15.0,
  },
  bloom: { threshold: 0.98, smoothing: 0.1, intensity: 0.0, radius: 0.4, levels1080: 5 },
  vignette: 0,
  grain: 0.006,
};
