// Look settings shared by V1 and V2: exposure, lights, atmosphere, bloom,
// grain.  Tuned against the reference with scripts/measure-look.py.

type V3 = [number, number, number];

export const LOOK = {
  // tone mapping (applied in FinishEffect): ACES filmic, then sRGB output
  exposure: 1.1,
  // display-space black point: crushes the faint veil so shadows read black
  blackPoint: 0.011,

  // key: a tall soft strip light to the right and slightly behind the rows.
  // It paints the bright vertical reflection band near each drum's right edge;
  // the satin black paint stays near black elsewhere.
  strip: { color: "#f6f6ee", intensity: 0.35, width: 4.5, height: 14, position: [9.0, 1.5, -4.2] as V3, target: [0, 0.9, 0] as V3 },
  // raking key from the right / slightly behind: broad diffuse gradient that
  // peaks near each drum's right edge, left half falls to black
  key: { color: "#f3f3ec", intensity: 2.3, direction: [1, 0.3, -0.75] as V3 },
  // weak front fill (from camera, above): lifts the white labels, barely the paint
  fill: { color: "#f1f1ec", intensity: 6.3, direction: [-0.1, 1, 0.32] as V3 },
  // faint ambient so the shadow side is not dead
  ambient: { sky: "#2e2c1c", ground: "#000000", intensity: 0.32 },
  envIntensity: 0.015,
  // albedo multiplier per tier (the upper/back tier sits further from the light)
  tierBrightness: [1.1, 0.46, 0.5],
  // self-illumination of the printed label/diamond (linear, x albedo mask)
  labelSelfLight: 0.14,

  // paint
  paintRoughness: 0.62,
  paintClearcoat: 0.0,
  paintClearcoatRoughness: 0.45,

  // atmosphere: black exponential fog (depth fade into the void)
  fogColor: "#000000",
  fogDensity: 0.05,

  // bloom (soft halo around the white labels)
  bloom: { intensity: 0.3, threshold: 0.7, smoothing: 0.2, radius: 0.45 },

  // lens: vignette and a slight softness (px at 1080p)
  vignette: { offset: 0.3, darkness: 0.4 },
  softness: 1.7,

  // grain, in 8-bit code values (std-dev), faded out in pure black
  grain: 0.3,
};
