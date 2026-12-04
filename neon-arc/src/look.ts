/**
 * neon-arc look settings, shared by V1 and V2 (fitted to the reference with a
 * numpy copy of the shader, then checked in the LookDev stills).
 *
 * Light E (half-float) = core + near glow + wide glow for the ring and the wave;
 * s = 1 - exp(-E); colour = PALETTE(s); background stays exactly #000021.
 */

/** sRGB ramp sampled from the reference: navy background -> pure blue -> lavender-white core. */
export const PALETTE_BLUE: [number, number, number][] = [
  [0, 0, 33], [1, 0, 43], [2, 0, 54], [4, 0, 64], [4, 0, 75], [4, 0, 85], [5, 0, 96], [5, 0, 106],
  [6, 0, 116], [7, 3, 127], [7, 3, 137], [7, 3, 148], [8, 4, 158], [10, 4, 169], [10, 4, 179], [11, 4, 189],
  [12, 4, 200], [15, 4, 210], [18, 7, 221], [25, 12, 231], [32, 19, 242], [45, 31, 252], [56, 41, 255], [56, 41, 255],
  [74, 47, 255], [95, 64, 255], [117, 84, 255], [139, 101, 255], [161, 133, 255], [182, 156, 255], [204, 178, 255], [226, 195, 255],
];

export const LOOK = {
  ring: {
    /** thin hot core (crisp white line) */
    hotCore: 0.35, hotWidth: 0.0016,
    /** soft core */
    core: 0.89, coreWidth: 0.0068,
    /** near glow (exponential), stronger on the outside of the ring by `asym` */
    glow: 0.168, glowLen: 0.014, asym: 0.2,
    /** wide glow / haze */
    haze: 0.54, hazeLen: 0.0498,
    /** the legs widen toward the bottom of the frame (1 = twice as wide at the bottom edge) */
    legWiden: 0.8,
  },
  wave: {
    /** where the wave leaves the ring it softens: core fades out over this distance */
    mergeDist: 0.06,
    glow: 0.24, glowLen: 0.0316,
    /** the wave stays a wide, bright ribbon where it meets the ring: extra glow (amount, reach in H units) */
    joinGlow: 0.35, joinLen: 0.05,
    haze: 0.300, hazeLen: 0.1077,
  },
  /**
   * The reference's glow is strongest when the whole shape is lit and tightens
   * while it is partly erased. Glow/haze scale with litFraction^litGlowExp, and the
   * wave's soft glow narrows to `waveTight` x its width when little is lit.
   */
  litGlowExp: 0.7,
  waveTight: 0.55,
  /** extra wide haze on the outside of the ring (reference haze leans outward) */
  hazeAsym: 0.2,
  /** lavender (sRGB, added at full near-glow energy) that the line's near glow carries */
  glowTint: [80, 42, 0] as [number, number, number],
  /** faint haze rising along the left/right frame edges (amount, falloff in H units) */
  edgeHaze: 0.065,
  edgeLen: 0.09,
  /** stroke width at a front shrinks to this fraction (taper) */
  taperMinWidth: 0.35,
  /** film grain (fine, like the reference) and final ±1/255 dither, both off on the flat background */
  grain: 0.007,
  dither: 1.0,
};

/**
 * Version 2 camera: the design is a flat plane; V2 views it from a different
 * angle: a Dutch angle (camera rolled 16 degrees) from slightly below, so the
 * arch leans and one ribbon sits low while the other rides high. Line and glow
 * widths stay as on screen in V1. V1 uses the straight-on view.
 */
export const CAMERA_V2 = {
  /** camera tilt away from straight-on, degrees (negative = camera moves down, looks up) */
  pitch: -20,
  /** camera swing to the side around the target, degrees (positive = camera moves right) */
  yaw: 0,
  /** camera roll, degrees */
  roll: -16,
  /** vertical field of view, degrees */
  fov: 40,
  /** how much line and glow widths are measured on screen instead of on the tilted plane (1 = the same on-screen widths as V1, 0 = pure perspective thinning) */
  widthComp: 1.0,
  /** point on the design plane the camera looks at (H units) */
  target: [0.87, 0.52] as [number, number],
  /** distance from the target, H units */
  distance: 1.42,
};
