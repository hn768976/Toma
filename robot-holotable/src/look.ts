// Look settings shared by V1 and V2. Tuned in LookDev against the reference stills.
export const LOOK = {
  // 1. exposure & tone mapping (AgX applied after bloom; HDR half-float buffers)
  exposure: 0.95,
  toneMapping: "aces" as "aces" | "agx", // ACES keeps the deep navy blacks of the reference; AgX lifts them
  // 2. light
  keyIntensity: 70,
  keyPos: [-2.4, 4.6, 3.2] as [number, number, number],
  rimIntensity: 120,
  rimPos: [0.4, 3.8, -4.2] as [number, number, number],
  fillIntensity: 6,
  frontIntensity: 45,
  frontPos: [0.8, 2.6, 6.5] as [number, number, number],
  hemiIntensity: 0.62,
  envIntensity: 0.38,
  envRoomTint: "#0a1236", // RoomEnvironment walls
  envSoftbox: 0.9, // RoomEnvironment softbox brightness
  robotRimIntensity: 34, // blue rim spot behind each robot
  eyeEmissive: 5,
  // 3. atmosphere
  fogDensity: 0.085,
  fogColor: "#0b1442",
  backGlow: 0.1, // strength of the soft back light behind the table
  hazeStrength: 0.035, // soft volumetric wash + faint light shafts behind the board
  // 4. glow / bloom (multi-scale mipmap bloom; only > 1.0 blooms)
  bloomThreshold: 1.45,
  bloomSmoothing: 0.25,
  bloomIntensity: 0.7,
  bloomRadius: 0.74,
  iconEmissive: 4.0, // white-blue core (4-6x)
  iconHaloGain: 0.5, // wide circular radial-gradient halo, below the bloom threshold
  iconHaloScale: 2.6, // halo sprite diameter in icon widths (soft edge ~ one icon width out)
  hudBand: 1.6, // cyan light band at the HUD edge
  hudSpin: 0.18, // inner HUD ring rotation (rad/s)
  topHaze: 0.065, // soft blue haze from top-left / top-centre on the back wall
  holoEmissive: 5.0,
  ringEmissive: 1.9,
  screenEmissive: 1.2,
  glassEdge: 0.6, // faint refractive glass edge around the board
  nodeEmissive: 9.0,
  // 5. texture
  floorReflect: 0.5,
  floorRoughness: 0.6,
  saturation: 0.8, // post-tonemap saturation (ACES over-saturates the blues)
  grain: 1.0, // std-dev in 1/255 (sRGB) units
  // 6. lens
  chromaticAberration: 0.0009,
  vignette: 0.05,
};
