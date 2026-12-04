// ---------------------------------------------------------------------------
// LOOK: every light / atmosphere / texture / lens setting. Shared by V1 and V2.
// Tuned against the reference with scripts/measure-look.py (see lookdev/).
// ---------------------------------------------------------------------------
export const LOOK = {
  // HUD strokes (design units; 1 unit = 4.28 px at 4K)
  lineWidth: 0.72,
  thinWidth: 0.6,
  hudOpacity: 0.76,
  hudSoft: 0.5, // lens softness of the HUD strokes (design units of blur)
  hudCrisp: 0.45, // share of the un-blurred strokes laid back over the soft ones
  // glow around HUD strokes: two blurred copies added on top (linear light)
  glowTight: { blur: 2.2, amount: 0.665 },
  glowWide: { blur: 9.0, amount: 0.6 },
  // soft coloured glow pools behind dials (config: GLOW_POOLS)
  poolGain: 1.0,
  // nebula
  nebulaGain: 0.85,
  nebulaNoise: 0.5, // cloudy modulation depth
  nebulaNoiseScale: 0.011, // per design unit
  nebulaDrift: 0.6, // design units per second (very slow)
  // black surround: elliptical mask (design units)
  mask: { cx: 452, cy: 250, rx: 480, ry: 280, soft: 0.35 },
  // planet shading
  planet: {
    light: [0.85, 0.3, 0.35] as [number, number, number], // light dir (x right, y up, z towards viewer)
    ambient: 0.03,
    exposureDark: 0.45, // brightness before the light-up
    exposureLit: 1.5,
    surfaceScale: 3.2,
    rimGlow: 0.35,
    limb: 0.45, // brightness at the limb relative to the disc centre
    atmosphere: 0.05, // soft blue glow just outside the planet limb
    atmosphereWidth: 6,
    splashSoft: 0.12,
    splashFibre: 0.55, // streaky fibre contrast inside the ink
  },
  diamondSplash: { reach: 36, fibre: 0.5, soft: 0.1, alpha: 0.95 },
  flare: { core: 6.5, halo: 36, wide: 120, coreGain: 5.0, haloGain: 0.6, wideGain: 0.05 },
  // film grain (sRGB std-dev) and banding dither
  grain: 0.0049,
  // the reference never reaches pure black: a tiny lift (linear light)
  blackLift: [0, 0, 0] as [number, number, number],
  dither: 1.0 / 255.0,
} as const;

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const lin = (hex: string) => hexToRgb(hex).map(srgbToLinear) as [number, number, number];
