/**
 * Easy-to-change settings: size, timing, palettes.
 * Look settings (exposure, rays, halo, grain...) live in look.ts.
 */
export const FPS = 30;
// Reference: 5.05 s at 60 fps -> round(5.05 * 30) = 152 frames (5.0667 s, +0.017 s)
export const DURATION_IN_FRAMES = 152;
export const WIDTH = 3840;
export const HEIGHT = 2160;

export type Palette = {
  /** background at top / middle / bottom of frame */
  bgTop: string;
  bgMid: string;
  bgBot: string;
  /** luminance (0..255) -> colour stops for the glowing curtain */
  ramp: [number, string][];
  /** colour of the haze veil lifted around the curtain */
  veil: string;
  /** tint multiplied into the upper, dimmer parts of the rays */
  highTint: string;
  highTintAmt: number;
};

// Version 1: sampled from the reference (luminance bins -> mean colour).
export const PALETTE_REF: Palette = {
  bgTop: "#1a1f36",
  bgMid: "#15192a",
  bgBot: "#151a40",
  ramp: [
    [27.5, "#1a1f3b"],
    [42.5, "#202955"],
    [57.5, "#27387b"],
    [72.5, "#2a499b"],
    [87.5, "#2f5aaf"],
    [102.5, "#326dbe"],
    [117.5, "#377fc8"],
    [132.5, "#3a93ce"],
    [147.5, "#40a6d1"],
    [162.5, "#4db7d2"],
    [177.5, "#63c5d2"],
    [192.5, "#78d2cc"],
    [207.5, "#92dccf"],
    [240.0, "#bdf0e0"],
  ],
  veil: "#6f7894",
  highTint: "#b4a0ff",
  highTintAmt: 0.6,
};

// ---- Version 2: "boreal" palette -------------------------------------------
// Same luminance at every stop as Version 1 (so the light, glow and contrast are
// unchanged), but the hues follow a natural aurora: violet / magenta in the dim
// upper rays, emerald green at the bright lower edge.
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const hex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
function hsv(h: number, s: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return 1 - s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}
/** colour with hue h (deg) and saturation s whose luminance is Y (0..255) */
export function atLuminance(h: number, s: number, Y: number): string {
  let [r, g, b] = hsv(h, s).map((v) => v * 255) as [number, number, number];
  const k = Y / lum(r, g, b);
  r *= k;
  g *= k;
  b *= k;
  // if a channel clips, blend toward white keeping luminance
  for (let i = 0; i < 20 && Math.max(r, g, b) > 255; i++) {
    r = Math.min(r, 255);
    g = Math.min(g, 255);
    b = Math.min(b, 255);
    const d = Y - lum(r, g, b);
    const room = 255 * 1 - lum(r, g, b) + 1e-6;
    const t = Math.max(0, d / room);
    r += (255 - r) * t;
    g += (255 - g) * t;
    b += (255 - b) * t;
  }
  return hex(r, g, b);
}

const BOREAL_HUES: [number, number][] = [
  // [hue, saturation] per ramp stop: violet -> indigo -> teal -> emerald -> pale mint.
  // The hue path goes through blue/teal (never through grey); magenta comes from the upper-ray tint.
  [262, 0.55], [266, 0.62], [268, 0.6], [250, 0.42], [205, 0.42], [178, 0.58],
  [168, 0.68], [160, 0.74], [154, 0.78], [149, 0.74], [146, 0.66], [144, 0.56], [142, 0.45], [140, 0.3],
];
export const PALETTE_BOREAL: Palette = {
  bgTop: atLuminance(265, 0.45, 35),
  bgMid: atLuminance(250, 0.4, 29),
  bgBot: atLuminance(200, 0.55, 30),
  ramp: PALETTE_REF.ramp.map(([y], i) => [y, atLuminance(BOREAL_HUES[i][0], BOREAL_HUES[i][1], y)]),
  veil: "#7a7090",
  highTint: "#ff8cf0",
  highTintAmt: 0.45,
};

export const VARIANTS = {
  v1: { palette: PALETTE_REF },
  v2: { palette: PALETTE_BOREAL },
} as const;
export type VariantId = keyof typeof VARIANTS;
