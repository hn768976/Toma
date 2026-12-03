// grain-blobs — counts, colours and timing in one place.
// (Grain / softness / exposure settings live in src/look.ts.)

export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
// Reference: 30.030 s at 29.97 fps (900 frames) -> round(30.03 * 30) = 901 frames = 30.033 s
export const DURATION_FRAMES = 901;

// The reference is a palindrome (it plays forward, then the same in reverse),
// so it loops seamlessly. Time is folded: frame f and frame (901 - f) show the
// same picture and frame 901 would equal frame 0. The tracks cover the first
// half of the reference: reference frames 0..450 at 29.97 fps, whose mirror
// point is reference frame 449.5.
export const LOOP_FRAMES = DURATION_FRAMES; // period of the fold
export const REF_HALF = 449.5; // reference frame at the turnaround

export type Palette = {
  ground: string; // the paper colour everything sits on
  inkA: string; // first ink  (V1: pink)
  inkB: string; // second ink (V1: periwinkle); where both overlap you get violet
};

// Version 1: measured from the reference. Ground #FAF9FA (the median of its
// brightest pixels: a near-neutral paper white), inks unmixed from the clip;
// their overlap gives its violet (#C297FA).
export const PALETTE_V1: Palette = {
  ground: "#FAF9FA",
  inkA: "#F0A4FB", // pink       (240,164,251)
  inkB: "#B2A3F9", // periwinkle (178,163,249)
};

// Version 2 — palette change: a warm "apricot sunset" (coral + amber) on cream. Same lightness
// structure as V1 (inks of similar depth over a light ground), so the blobs,
// grain and motion read identically; only the colour family changes.
export const PALETTE_V2: Palette = {
  ground: "#FDF9F2", // warm cream (same luminance as the V1 ground)
  inkA: "#FFA690", // coral (same luminance as the V1 pink)
  inkB: "#EDA048", // amber (same luminance as the V1 periwinkle); overlap -> burnt orange
};

export const LOOKDEV_MOMENTS = [
  { id: "start", frame: 0 },
  { id: "middle", frame: 450 }, // the turnaround of the palindrome
  { id: "peak", frame: 250 }, // most colour on screen
] as const;
