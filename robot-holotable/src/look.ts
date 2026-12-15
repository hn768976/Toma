// Look settings shared by V1 and V2. Tuned in LookDev against the reference stills.
export const LOOK = {
  // 1. exposure & tone mapping (AgX applied after bloom; HDR half-float buffers)
  exposure: 1.34,
  toneMapping: "aces" as "aces" | "agx", // ACES keeps the deep navy blacks of the reference; AgX lifts them
  // 2. light
  keyIntensity: 70,
  keyPos: [-2.4, 4.6, 3.2] as [number, number, number],
  rimIntensity: 120,
  rimPos: [0.4, 3.8, -4.2] as [number, number, number],
  fillIntensity: 6,
  frontIntensity: 45,
  frontPos: [0.8, 2.6, 6.5] as [number, number, number],
  hemiIntensity: 0.38,
  envIntensity: 1.25,
  // 3. atmosphere
  fogDensity: 0.085,
  fogColor: "#06061c",
  backGlow: 0.14, // strength of the soft back light behind the table
  hazeStrength: 0.08, // soft volumetric wash + faint light shafts behind the board
  // 4. glow / bloom (multi-scale mipmap bloom; only > 1.0 blooms)
  bloomThreshold: 1.45,
  bloomSmoothing: 0.25,
  bloomIntensity: 0.92,
  bloomRadius: 0.8,
  iconEmissive: 11.0,
  holoEmissive: 6.2,
  ringEmissive: 4.0,
  screenEmissive: 1.5,
  nodeEmissive: 9.0,
  // 5. texture
  floorReflect: 0.24,
  floorRoughness: 0.6,
  saturation: 0.8, // post-tonemap saturation (ACES over-saturates the blues)
  grain: 1.0, // std-dev in 1/255 (sRGB) units
  // 6. lens
  chromaticAberration: 0.0009,
  vignette: 0.0,
};
