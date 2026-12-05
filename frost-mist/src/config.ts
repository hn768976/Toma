// Colours, counts and timings. Edit here; V1 and V2 share everything except `palettes`.

export const FPS = 30;
/** Reference A has 750 frames (25.025 s @ 29.97); 750 frames @ 30 = 25.000 s, within one frame. */
export const DURATION_IN_FRAMES = 750;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export type Palette = {
  /** deepest colour of the ice cavities */
  deep: string;
  /** body colour of the ice */
  mid: string;
  /** pale, frosty colour of the ice surface */
  pale: string;
  /** highlight on ridges (specular) */
  ridge: string;
  /** colour of the drifting mist */
  mist: string;
  /** colour of the twinkling sparkles */
  sparkle: string;
};

export const palettes: Record<"v1" | "v2", Palette> = {
  // Sampled from the reference: p1 #7CB5CD, p25 #C7E3F0, p75 #E4F5FD, p99.5 #F8FFFF.
  v1: {
    deep: "#5A9AB5",
    mid: "#A0C9DC",
    pale: "#D6ECF6",
    ridge: "#F8FCFA",
    mist: "#F6FCFF",
    sparkle: "#FFFFFF",
  },
  // Version 2: amethyst / lavender ice; each colour has the same linear luminance as its V1 counterpart.
  v2: {
    deep: "#A67CED",
    mid: "#D0B8F7",
    pale: "#EEE6FB",
    ridge: "#FFFBFF",
    mist: "#FBF7FF",
    sparkle: "#FFFFFF",
  },
};

export const sparkles = {
  /** number of sparkle slots; each slot twinkles, then re-appears elsewhere */
  slots: 64,
  /** twinkle period range in seconds (fade in + fade out) */
  periodMin: 1.1,
  periodMax: 2.4,
  /** fraction of each period during which the sparkle is visible */
  duty: 0.55,
  /** arm length (tip to centre) as a fraction of frame width */
  sizeMin: 0.016,
  sizeMax: 0.036,
  /** >1 pushes sparkles toward the left / bottom of frame */
  biasLeft: 1.6,
  biasBottom: 1.35,
  seed: 20260412,
};

export const mist = {
  /** how fast the mist billows (noise units per second along time axis) */
  evolveSpeed: 0.055,
  /** slow drift of the whole mist field, fraction of frame width per second */
  drift: [-0.0012, 0.0004] as [number, number],
};

/**
 * Where and when the mist gathers comes from src/mist-guide.ts: a coarse 32x18
 * density map every 0.5 s, measured from the reference with
 * scripts/extract-mist-guide.py (it rises from 1 s to a peak at 12 s, thins by 20 s).
 */

/** LookDev moments (in frames): start, middle (= peak brightness at 12 s), end. */
export const lookDevFrames = [0, 360, 747] as const;
