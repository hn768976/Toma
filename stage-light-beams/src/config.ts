// All the easy-to-change numbers for "stage-light-beams": timing, layout,
// colours, counts. Look settings (exposure, haze, bloom, grain) live in look.ts.

export const FPS = 30;
export const DURATION_IN_FRAMES = 600; // 20.000 s, same as the reference
export const WIDTH = 3840;
export const HEIGHT = 2160;

// ---- Rig layout (metres). 6 columns x 2 rows of moving-head fixtures on a
// straight truss, centred on x = 0. Measured from the reference.
export const RIG = {
  columns: 6,
  spacing: 1.5,
  topRowY: 6.0,
  rowGap: 0.311,
  z: 0,
};

// Colour family per column, left to right. Pairs mirror each other.
export const COLUMN_COLORS = [
  "purple",
  "orange",
  "blue",
  "blue",
  "orange",
  "purple",
] as const;
export type BeamColorName = (typeof COLUMN_COLORS)[number];

// Linear-light RGB of each light colour (not sRGB hex: these are light
// emission colours, before exposure and tone mapping). Sampled from the
// reference's beams: purple #572089 -> #855DA5, orange #692E11 -> #AD571D,
// blue #1C3870 -> #416CBE.
export const LIGHT_COLORS: Record<BeamColorName, [number, number, number]> = {
  purple: [0.6, 0.07, 1.55],
  orange: [1.55, 0.4, 0.0],
  blue: [0.02, 0.46, 1.8],
};

// Small dim lights along the lower truss chord (must stay 24: shader size).
export const SPARKLE_COUNT = 24;

// ---- Camera (Version 1: locked off, fitted to the reference so all 12
// fixtures land on the reference's fixture positions within 3 px).
export const CAMERA = {
  position: [1.6701, 5.8232, 9.1762] as [number, number, number],
  yaw: 0.1551, // radians, about world Y
  pitch: -0.2237, // radians, looking slightly down
  fovDeg: 40, // vertical
};

// ---- Version 2: the same show, filmed with a slow crane move. The camera
// orbits around the rig, pushes in and rises over the whole 20 s, always
// framing the truss. Beam directions stay locked to the world (they are
// computed against the Version 1 camera), so the choreography is identical.
export const CAMERA_MOVE_V2 = {
  pivot: [0, 4.2, 0] as [number, number, number], // point the orbit turns around
  orbitDegStart: -24, // negative = camera to the left of the rig
  orbitDegEnd: 18,
  distanceStart: 11.2,
  distanceEnd: 8.6,
  heightStart: 3.4, // camera height (m)
  heightEnd: 6.6,
  lookAtY: 4.4,
};

// ---- Beam timing.
// "Flat" moments: every fixture snaps to horizontal, purple and blue pointing
// inward along the truss (a band of light across the rig), orange pointing
// up and outward (glows in the upper corners). Seconds, measured from the reference.
export const FLARES = [
  { start: -1, end: 0.6 },
  { start: 11.12, end: 12.15 },
  { start: 19.55, end: 21 },
];
export const FLARE_RAMP_SECONDS = 0.45; // swing into / out of a flare (about 13 frames, as in the reference)
export const FLARE_POSE = {
  // screen angle for the LEFT fixture of each pair (+ = toward screen centre)
  alphaDeg: { purple: 95, orange: -96, blue: 92 } as Record<BeamColorName, number>,
  // tilt toward the lens: orange swings out and toward the camera, which throws
  // its glow into the upper corners; purple and blue stay close to the rig plane
  tiltDeg: { purple: 6, orange: 55, blue: 6 } as Record<BeamColorName, number>,
  // the heads keep moving while they flare: a slow sway around the pose
  swayDeg: { purple: 8, orange: 10, blue: 7 } as Record<BeamColorName, number>,
  swayTiltDeg: { purple: 5, orange: 10, blue: 5 } as Record<BeamColorName, number>,
  swayPeriodSeconds: 1.3,
  glare: 0.85, // how much the fixtures glare into the lens during a flare (0..1)
};

// How far each beam tips toward the camera, by its on-screen swing angle:
// beams near vertical are long crisp shafts (low tilt); beams swung far out
// come toward the viewer as wide soft cones (high tilt).
export const TILT = {
  minDeg: 14,
  maxDeg: 40,
  curve: 1.4,
};

// ---- Beam optics.
export const BEAM = {
  coneSigmaDeg: 8.0, // gaussian width of the beam profile
  wideSpillSigmaDeg: 20, // faint wide spill around each beam
  wideSpill: 0.008,
  intensity: 1.0,
};
