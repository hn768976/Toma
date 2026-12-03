/**
 * glass-orb: everything you might want to change lives here.
 *
 * Colours, counts and timings. Look settings (exposure, bloom, film,
 * grain, vignette) are in `look.ts`. Measured reference values are noted
 * next to the numbers they set; see README.md.
 */

// --- Format -----------------------------------------------------------------
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const FPS = 30;
/** 10.000 s at 30 fps (reference: 10.000 s at 60 fps = 600 frames). */
export const DURATION_IN_FRAMES = 300;

// --- Orb & camera (V1) ------------------------------------------------------
export const ORB = {
  /** Orb radius on screen as a fraction of frame height (reference: 0.417 to the outer edge of the rim line). */
  screenRadius: 0.4145,
  /**
   * Orb centre on screen over the loop (V1 camera), as fractions of frame
   * width / height from the top-left. A slow two-harmonic drift fitted to the
   * reference (about +-5 px x, +-4 px y at 432p; fit error < 0.7 px):
   *   c(t) = mean + c1 cos(2pi t) + s1 sin(2pi t) + c2 cos(4pi t) + s2 sin(4pi t)
   */
  path: {
    x: [0.50139, 0.00362, 0.0003, -0.00258, 0.00387] as [number, number, number, number, number],
    y: [0.49806, -0.00606, -0.0066, -0.00072, -0.00178] as [number, number, number, number, number],
  },
};

/** Vertical field of view of the camera, degrees. */
export const CAMERA_FOV_DEG = 30;

/**
 * V2 camera move: a looping orbit with a push-in/pull-out. At the start of
 * the loop the camera is wide; halfway it is close; it then returns.
 */
export const CAMERA_MOVE_V2 = {
  /** Orb radius on screen (fraction of frame height) when widest / closest. */
  screenRadiusWide: 0.4145,
  screenRadiusClose: 0.5,
  /** Orbit swing around the orb, degrees either side (yaw), and pitch. */
  yawDeg: 18,
  pitchDeg: 6,
};

// --- Lights -----------------------------------------------------------------
/**
 * The bubble is lit by its environment, which it reflects. The camera looks
 * down -z; `elevation` is the angle from the axis straight behind the orb
 * (0 = directly behind, 90 = side-on, 180 = behind the camera) and
 * `azimuth` the screen angle (0 = right, 90 = up). A light at elevation e
 * shows up on the bubble at cos(e/2) of its radius: near 0 deg it lights
 * the rim; around 50 deg it gives the inward flares.
 *
 * Ring lights: two rings of light around the orb whose colour and
 * brightness vary around the ring and over time. Their choreography and
 * radial shape were fitted to the reference (data/ringLights.ts); they
 * light the front surface. Brightness: LOOK.ringGain.
 */

/**
 * Extra lights. `arc` lights are elongated around the axis (`arc` radians
 * long, `size` radians thick); spots are round (`size` = radius).
 * `surface`: which wall reflects them. The blue-violet arcs reflect off the
 * inner back wall as the soft curved wisps inside the orb.
 *
 * Motion (whole cycles per loop, so the video loops seamlessly):
 *   azimuth(t) = azimuth + turns*360*t + swing*sin(2pi*(swingCycles*t + swingPhase))
 *   intensity(t) = intensity * max(0, 1 + pulse*cos(2pi*(pulseCycles*t + pulsePhase)))
 */
export type Light = {
  name: string;
  color: string;
  intensity: number;
  size: number;
  elevation: number;
  azimuth: number;
  turns: number;
  swing: number;
  swingCycles: number;
  swingPhase: number;
  pulse: number;
  pulseCycles: number;
  pulsePhase: number;
  arc?: number;
  surface: "front" | "back" | "both";
};

export const LIGHTS: Light[] = [
  { name: "wispBlue", color: "#6e6ae0", intensity: 1.9, size: 0.17, elevation: 72, azimuth: 205, turns: 0, swing: 70, swingCycles: 1, swingPhase: 0.15, pulse: 0.35, pulseCycles: 1, pulsePhase: 0.1, arc: 0.22, surface: "back" },
  { name: "wispViolet", color: "#9384e6", intensity: 1.7, size: 0.16, elevation: 74, azimuth: 20, turns: 0, swing: 60, swingCycles: 1, swingPhase: 0.65, pulse: 0.35, pulseCycles: 2, pulsePhase: 0.6, arc: 0.2, surface: "back" },
  { name: "wispSide", color: "#7674e4", intensity: 1.8, size: 0.15, elevation: 70, azimuth: 160, turns: 0, swing: 35, swingCycles: 1, swingPhase: 0.4, pulse: 0.5, pulseCycles: 1, pulsePhase: 0.0, arc: 0.16, surface: "back" },
];

// --- Background -------------------------------------------------------------
/**
 * Backdrop colours sampled from the reference on an 8x5 grid (top row first),
 * as seen by the V1 camera. Cells hidden by the orb in the reference are
 * filled from their neighbours. The backdrop is fixed to the world, so the
 * V2 camera move pans across it.
 */
export const BACKGROUND_GRID: string[][] = [
  ["#0f0c20", "#0d091c", "#0c081a", "#0d0719", "#0b0616", "#090513", "#07040f", "#05040d"],
  ["#0e0a1e", "#0d081c", "#0e071c", "#0d071b", "#0b0618", "#0a0513", "#080411", "#06040e"],
  ["#0d091c", "#0e071c", "#0e071c", "#0d071b", "#0c0619", "#0b0515", "#090312", "#07030f"],
  ["#0e071b", "#0e071c", "#10061e", "#0e061c", "#0d0519", "#0c0416", "#0a0313", "#070310"],
  ["#0d061a", "#0e061b", "#0f061d", "#10051d", "#0e051a", "#0c0417", "#0a0313", "#080210"],
];

/** Faint dust specks floating in front of the scene (seeded, looping). */
export type SpeckConfig = {
  seed: number;
  /** How many specks (at most 8); each is visible for part of its cycle. */
  count: number;
  /** Lifetimes per loop (whole number, so the loop stays seamless). */
  cyclesPerLoop: number;
  /** Gaussian radius range, fraction of frame height. */
  size: [number, number];
  /** Peak brightness range (linear light, before tone mapping). */
  brightness: [number, number];
  /** Drift over one lifetime, fractions of width and height (up and to the left). */
  drift: [number, number];
  color: string;
};
export const SPECKS: SpeckConfig = {
  seed: 20261203,
  count: 6,
  cyclesPerLoop: 2,
  size: [0.0011, 0.002],
  brightness: [0.05, 0.14],
  drift: [0.035, 0.03],
  color: "#9a92ff",
};

export type Variant = "v1" | "v2";

// --- Look-dev ---------------------------------------------------------------
/** Key moments for look development: start, peak (brightest), middle. */
export const LOOKDEV_FRAMES = [0, 75, 150];
