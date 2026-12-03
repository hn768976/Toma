/**
 * Look settings shared by Version 1 and Version 2 (tuned in look development against the
 * reference with scripts/measure-look.py). Colours are LINEAR light RGB.
 */
export const LOOK = {
  /** overall exposure multiplier (linear) applied before the sRGB encode */
  exposure: 1.04,
  /** milky haze: fraction mixed toward neutral luminance (softens the saturation of the smoke) */
  haze: 0.04,
  /** ambient light everywhere (the deep indigo of the darkest smoke) */
  base: [0.0021, 0.0, 0.0137] as [number, number, number],
  smoke: {
    /** base noise frequency per frame height: higher = smaller billows */
    scale: 1.36,
    /** domain-warp strength: higher = more curling, swirly smoke */
    warp: 0.15,
    /** how far the smoke morphs over one loop (radius of the time circle in noise space) */
    evolve: 0.35,
    /** whole-loop sway of the smoke body, frame-height units */
    drift: [0.15, -0.1] as [number, number],
    /** density contrast: higher = more separation of dense billows and gaps */
    contrast: 4.4,
    /** fraction of the light that shows even where the smoke is thin */
    floor: 0.68,
    /** brightness of the fine filaments/wisps */
    wisp: 0.72,
    /** fBm gain per octave: higher = fluffier smoke with more fine detail */
    rough: 0.62,
    /** 0 = soft fBm detail, 1 = billowy puffs with dark creases */
    billow: 0.85,
    /** how strongly the fine detail is dragged by the big swirls (higher = stringier) */
    detailWarp: 0.15,
    /** dense, brightly lit smoke shifts toward this colour (linear) */
    hotTint: [0.6, 0.05, 0.25] as [number, number, number],
    hotAmount: 7.0,
    /** light response of the hot tint: 1 = only in the brightest light, lower = also at moderate light */
    hotExponent: 0.3,
  },
  /** light envelope contrast: gamma > 0 concentrates the hot spots around the pivot luminance */
  lightGamma: { gamma: 0.07834, pivot: 0.01493 },
  /** right-side shadow mass: light fades out past `edge` (x 0..1), edge wobbles organically */
  shadow: { edge: 0.9072, softness: 0.11, strength: 1.0, wobble: 0.09 },
  /** faint light shaft rising from the bottom edge (linear colour; x, width, top, lean) */
  shaft: {
    color: [0.032, 0.024, 0.075] as [number, number, number],
    x: 0.462,
    width: 0.018,
    top: 0.68,
    lean: 0.012,
  },
  dust: {
    /** grid cell in composition pixels (3840-wide); one mote at most per cell */
    cell: 60,
    /** chance that a cell holds a mote */
    probability: 0.18,
    /** gaussian sigma of a mote, composition pixels */
    size: 2.2,
    /** brightness that follows the local light / that is always there */
    gain: 4.5,
    ambient: 0.002,
    color: [1.0, 0.55, 1.0] as [number, number, number],
    /** V2 camera: dust zooms as zoom^parallax (nearer than the smoke) */
    parallax: 1.5,
  },
  /** triangular dither amplitude, 1/255 units (prevents banding) */
  dither: 1.0,
  /** fixed film grain std-dev, 1/255 units */
  grain: 0.2,
};
