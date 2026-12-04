// hud-globe — content, layout, timing and palettes.
// HUD positions are measured on the reference (596×336) and scaled to the
// 1920×1080 design space with K; the renderer scales design px to the canvas.

export const FPS = 30;
export const DURATION_FRAMES = 511; // 17.0333 s (reference 17.04 s, −0.0067 s)
export const COMP_WIDTH = 3840;
export const COMP_HEIGHT = 2160;
export const DESIGN_W = 1920;
export const DESIGN_H = 1080;
export const K = 1920 / 596;

// ------------------------------------------------------------------ globe + camera
export const globe = {
  center: [0.505, 0.475] as [number, number], // screen position (fraction of W, H)
  radius: 0.315, // fraction of frame height
  fov: 22, // degrees (vertical)
  startLon: -18, // longitude facing the camera at t = 0 (North Atlantic)
  degPerSecond: -16.2, // view moves west: N. Atlantic at 1 s, Americas ≈ 4–5 s, India by 16.5 s (as in the reference)
  viewLat: 40, // north pole tipped toward the viewer (Greenland near the top at 1 s)
  roll: -8, // axis roll (degrees)
  atmosphereScale: 1.075,
};
// slow drift seen in the reference: the HUD (and background) slide right and push in a little;
// the globe itself stays put
export const PAN_PER_SECOND = 0.0016; // fraction of frame width per second (positive = right)
export const HUD_ZOOM_PER_SECOND = 0.0012; // HUD scale growth per second about the frame centre

// ------------------------------------------------------------------ build-in timing (s)
export const build = {
  globeOnly: 0.7,
  chart: 0.75,
  ladder: 1.05,
  tabs: 1.2,
  leftTable: 1.45,
  lowerPanel: 1.7,
  progress: 1.9,
  steps: 2.1,
  rightDonut: 2.0,
  connectors: 2.3,
  topBars: 2.6,
  leftDonut: 2.75,
  bottom: 2.9,
  extras: 3.2,
  done: 3.6,
};

// ------------------------------------------------------------------ palettes
export type Palette = {
  name: string;
  hud: string; // main line colour
  hudBright: string; // highlights, active rows
  hudDim: string; // secondary lines
  hudFill: string; // panel fills
  text: string;
  // globe
  ocean: string;
  oceanDeep: string;
  landDark: string;
  land: string;
  landBright: string;
  ice: string;
  rim: string;
  fill: string; // cool fill light from lower right
  key: string;
  atmosphere: string;
  // background
  bgA: string;
  bgB: string;
  nebula: string;
  nebula2: string;
  star: string;
};

export const PALETTE_V1: Palette = {
  name: "mint terminal",
  hud: "#2fc47e",
  hudBright: "#2fe896",
  hudDim: "#1c6b52",
  hudFill: "#1d6e55",
  text: "#4bd99a",
  ocean: "#0d3a3e",
  oceanDeep: "#082430",
  landDark: "#1d4f30",
  land: "#3daa52",
  landBright: "#a6f0a0",
  ice: "#e4ffc0",
  rim: "#3ae0b0",
  fill: "#2a5c9a",
  key: "#c8ffd8",
  atmosphere: "#2bc9b0",
  bgA: "#0f2532",
  bgB: "#081a23",
  nebula: "#22485e",
  nebula2: "#2e3f62",
  star: "#9fe6c4",
};

// Version 2: the same design graded as an amber / gold trading terminal.
// Every V1 colour keeps its saturation and its luminance; only the hue moves, so brightness,
// contrast and the split-tone structure stay the same: greens → amber/gold, the cool
// blue-teal shadows → deep warm red-brown.
const hexToHsl = (hex: string): [number, number, number] => {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h < 0 ? h + 360 : h, s, l];
};
const hslToHex = (h: number, s: number, l: number) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const t = (v: number) => Math.round(Math.min(1, Math.max(0, v + m)) * 255).toString(16).padStart(2, "0");
  return `#${t(r)}${t(g)}${t(b)}`;
};
export const AMBER = { hueAt160: 38, slope: 0.4, shadowHue: 22, shadowFrom: 185 };
// relative luminance (linear light), so the swap keeps how bright each colour looks, not just HSL lightness
const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const linRgb = (hex: string) => [1, 3, 5].map((i) => toLin(parseInt(hex.slice(i, i + 2), 16) / 255));
const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const amber = (hex: string) => {
  const [h, s, l] = hexToHsl(hex);
  const nh = h >= AMBER.shadowFrom ? AMBER.shadowHue : AMBER.hueAt160 + (h - 160) * AMBER.slope;
  const swapped = hslToHex(h >= AMBER.shadowFrom ? nh : Math.min(52, Math.max(30, nh)), s, l); // clamp to the amber band (no reds, no olives)
  // match the V1 colour's luminance
  const a = linRgb(hex), b = linRgb(swapped);
  const k = luma(b) > 0 ? luma(a) / luma(b) : 1;
  const t = (v: number) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, v * k)))) * 255).toString(16).padStart(2, "0");
  return `#${t(b[0])}${t(b[1])}${t(b[2])}`;
};
// Warm browns look darker than cool navies of the same luminance (the eye credits saturated blues
// with extra brightness), so the V2 background and oceans get a small luminance lift to read as
// deep as V1's rather than as empty black.
export const AMBER_DARK_LIFT = { keys: ["bgA", "bgB", "nebula", "nebula2", "ocean", "oceanDeep"], gain: 1.35 };
const lift = (hex: string, gain: number) => {
  const t = (v: number) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, v * gain)))) * 255).toString(16).padStart(2, "0");
  const c = linRgb(hex);
  return `#${t(c[0])}${t(c[1])}${t(c[2])}`;
};
export const PALETTE_V2: Palette = Object.fromEntries(
  Object.entries(PALETTE_V1).map(([k, v]) => [
    k,
    k === "name" ? "amber terminal" : AMBER_DARK_LIFT.keys.includes(k) ? lift(amber(v), AMBER_DARK_LIFT.gain) : amber(v),
  ]),
) as Palette;

// ------------------------------------------------------------------ HUD data
export const pairs = ["#EURUSD", "#USDJPY", "#GBPUSD", "#USDCAD", "#AUDUSD", "#NZDUSD", "#USDCHF"];
export const tableRows = ["AUD/USD", "USD/BRL", "CAD/EUR", "INR/GBP", "CZK/ILS", "ARS/MXN", "TRY/USD", "EUR/DKK", "RUB/TND"];
export const ladder = [8400, 8300, 8200, 8100, 8000, 7900, 7800, 7700, 7600, 7500];
export const times = ["9:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00"];
export const steps = ["Step 1", "Step 2", "Step 3", "Step 4", "Step 5", "Step 6"];
export const menu = ["SETTINGS", "ANALYSIS", "LOCAL", "PLANNING", "REVIEW"];
export const chips = ["RIN 0.33 GBR", "CTK 0.76 ILS", "ARS 0.75 MXN"];
