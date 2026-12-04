/**
 * ribbed-curtain — all easy-to-change numbers live here.
 * Colours are sRGB hex strings; the shader converts them to linear light.
 */
export const VIDEO = {
  width: 3840,
  height: 2160,
  fps: 30,
  // Reference: 10.043 s at 29.97 fps -> round(10.043 * 30) = 301 frames.
  durationInFrames: 301,
  // Number of light cycles in one loop. 301 / 2 = 150.5 frames per cycle (reference ~150).
  cyclesPerLoop: 2,
} as const;

export const RIBS = {
  // Main flutes across the frame width (reference: ~35-40 evenly spaced pleats).
  count: 38,
  // Fine secondary flutes, as a multiple of the main count (reference shows a ~15 px harmonic).
  fineMultiplier: 2.3,
  // 0..0.45 — how irregular the flute widths are.
  widthJitter: 0.18,
  // How strongly the fine flutes mix into the main ones (0..1).
  fineMix: 0.08,
  // Sideways sway of the highlights, in flute widths.
  swayAmplitude: 0.1,
  // Seed for every random choice (mulberry32-style hash in the shader).
  seed: 1337,
} as const;

/** A colour ramp, dark -> bright. Five stops, sampled from the reference by luminance rank. */
export type Palette = {
  name: string;
  stops: [string, string, string, string, string];
  /** Tint carried by some flutes (brightness is preserved). */
  accent: string;
};

// V1: sampled from reference A (2 %, 25 %, 50 %/75 %, 98 %, 99.9 % luminance ranks).
export const PALETTE_V1: Palette = {
  name: "blue-violet (reference)",
  stops: ["#3a4fe8", "#4259f0", "#6662ee", "#9c8efc", "#d6c0ff"],
  accent: "#a43cf0",
};

// V2: same design, a warm sunset-coral ramp (complementary to the reference's blue).
export const PALETTE_V2: Palette = {
  name: "ember-coral",
  // each stop has the same Rec.709 luma as the matching V1 stop, so V2 keeps V1's contrast
  stops: ["#d9341b", "#e33f16", "#ec5017", "#f58645", "#ffc088"],
  accent: "#f2335c",
};
