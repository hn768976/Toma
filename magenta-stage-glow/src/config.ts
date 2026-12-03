/**
 * magenta-stage-glow — everything you might want to change lives here or in look.ts.
 *
 *  - FPS / size / duration (the duration matches the 12.012 s reference: 360 frames at 30 fps)
 *  - light-pool keyframes (src/data/lights.json): position, size, rotation and colour of the
 *    moving light pools, keyed evenly over the loop; edit or regenerate them to change motion
 *  - SPEED: playback-rate multiplier of the light choreography (must stay a whole number to
 *    keep the loop seamless)
 *  - palettes: the three key colours of the design (V1) and their Version 2 replacements
 */
import lights from "./data/lights.json";
import type { LightData } from "./lightModel";

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const DURATION_IN_FRAMES = 360; // round(12.012 s * 30)

export const SPEED = 1;

export const LIGHTS = lights as unknown as LightData;

/**
 * Palette: every light in the scene is a linear mix of three key colours. Version 2 replaces
 * them (through a linear-light 3x3 matrix), so motion, glow shapes and exposure stay identical.
 */
export const PALETTE_V1 = {
  name: "Magenta / violet / indigo (reference)",
  keys: ["#FF0090", "#7A3CFF", "#1A0060"],
} as const;

export const PALETTE_V2 = {
  name: "Teal / ice-blue / deep ocean",
  keys: ["#00E0B0", "#3FA8FF", "#00204A"],
  /**
   * Brightness of each V2 key (linear multiplier on its hex colour), so V2 *looks* as bright as
   * V1. Saturated magenta looks much brighter than its luma suggests (Helmholtz-Kohlrausch
   * effect), so matching luma made the teal look dull. The two light keys use the fit of
   * scripts/fit-palette-scale.py (CIELAB L* with the Fairchild-Pirrotta H-K correction:
   * 0.80, 1.11). The deep backdrop key sits between the luma fit and the H-K fit (1.10), because
   * the H-K formula overstates near-black blues. Checked by eye and by a fresh reviewer.
   */
  keyScale: [0.8, 1.0, 1.1],
} as const;

/** The three look-development moments (composition frames): start, middle, peak. */
export const LOOKDEV_FRAMES = [0, 180, 27] as const; // 27 = brightest reference frame
