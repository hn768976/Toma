// Look settings shared by V1 and V2: exposure, light, atmosphere, glow,
// texture and lens. Tuned against the reference with scripts/measure-look.py.

export const LOOK = {
  // 1. exposure / tone mapping (ACES Filmic, sRGB out)
  exposure: 0.7,
  saturation: 0.2, // HueSaturationEffect, -1..1
  contrast: 0.05, // BrightnessContrastEffect (deepens the black level)
  brightness: 0.0,

  // 2. light
  hemi: { sky: "#3a3444", ground: "#0b0909", intensity: 0.12 },
  key: { color: "#d8c0b8", intensity: 0.17, dir: [-1.0, 0.55, 0.6] as [number, number, number] },
  envIntensity: 0.38, // RoomEnvironment reflections on ICs
  lidEnv: 0.04, // reflections on the chip lids / hub
  fanLight: {
    color: "#ff6a28",
    intensity: 6.5,
    distance: 3.6,
    height: 1.4,
    // intensity over time (s): low while seen from above (no orange pooling on
    // the board), stronger in the low close-up where the reference board is warm-lit
    intensityKeys: [
      [0, 6.5],
      [5.0, 7.5],
      [10.0, 11.0],
    ] as [number, number][],
  },
  pinLight: { color: "#ff9a48", intensity: 0.8, distance: 3.2 },
  blueLight: { color: "#3c86ff", intensity: 1.6, distance: 2.6 },
  traceSpill: { orange: "#ff7a30", blue: "#3a8cff", intensity: 1.6, distance: 2.6 },
  nChipLight: { color: "#ff6a2c", intensity: 3.5, distance: 2.4 },

  // 3. atmosphere
  fog: {
    color: "#0b0707",
    density: 0.04,
    // density over time (s): the depth fade deepens as the camera drops low,
    // so the far board and its out-of-focus lights sink into darkness at the end
    densityKeys: [
      [0, 0.04],
      [4.0, 0.04],
      [7.0, 0.065],
      [10.0, 0.095],
    ] as [number, number][],
  },

  // 4. glow / bloom (mip-map bloom, fixed internal height = resolution independent)
  bloom: { threshold: 0.7, smoothing: 0.3, intensity: 0.85, radius: 0.62, height: 540 },

  // emissive multipliers (linear HDR)
  traceIntensity: 2.0,
  dotIntensity: 1.7,
  fanIntensity: 3.0,
  screenIntensity: 1.35,
  pinIntensity: 4.2,
  smallPinIntensity: 0.22,
  stripIntensity: 3.2,
  nLightIntensity: 7,

  // atmosphere: floating dust (soft, out of focus, below the bloom threshold)
  dust: { size: 0.17, intensity: 0.75, bigShare: 0.1, bigSize: 0.5, bigIntensity: 0.2 },
  boardLineGlow: 0.38, // emissive strength of the faint blue board grid

  // 5. texture
  grain: 0.012, // film grain amplitude (sRGB units), faded out in pure black

  // 6. lens
  dof: {
    // bokeh scale over time (s) for V1; V2 uses the same curve
    scaleKeys: [
      [0, 0.0],
      [3.0, 0.3],
      [5.0, 2.0],
      [7.0, 4.0],
      [10.0, 7.5],
    ] as [number, number][],
    focusRange: 1.1, // world units of sharp zone
    height: 540,
  },
  vignette: { offset: 0.3, darkness: 0.24 },
  chromaticAberration: 0.0003,
};
