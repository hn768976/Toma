// ---------------------------------------------------------------------------
// LOOK: every light / atmosphere / texture setting for the LED wall.
// Shared by V1 and V2. Tuned against the reference with scripts/measure-look.py.
// ---------------------------------------------------------------------------

// LED colour ramp: emission energy E (0..~1.1) -> sRGB colour of the lamp face.
// Stops were sampled from the reference (LED centre colour per brightness bin):
// dim lamps are violet, mid lamps pink/peach, saturated lamps warm white.
export const LAMP_RAMP: [number, string][] = [
  [0.0, "#050307"],
  [0.06, "#18131c"],
  [0.15, "#2a2034"],
  [0.25, "#3f2a54"],
  [0.35, "#5e2f84"],
  [0.45, "#7c3a98"],
  [0.54, "#9c44a0"],
  [0.62, "#ba56a4"],
  [0.7, "#de72a0"],
  [0.78, "#f2958a"],
  [0.86, "#fab27c"],
  [0.93, "#fed99c"],
  [0.98, "#ffeccc"],
  [1.05, "#fff5e2"],
];

export const LOOK = {
  // exposure: multiplies the band intensity before the ramp (1 = plateau hits ramp top)
  exposure: 1.06,
  // per-LED emission when off (idle lamp face barely visible)
  offEmission: 0.012,
  // floor intensity applied to every lamp (ambient spill from the rig)
  ambient: 0.0,
  // lamp face
  lampRadius: 0.42, // in cell pitch units (cell = 160 px at 4K)
  lampEdge: 0.204, // edge softness (pitch units)
  centreHot: 0.2881, // extra energy in the lamp centre (0 = flat face)
  rimLevel: 0.6875, // energy at the lamp rim relative to the centre (blown core -> orange -> pink rim)
  ragged: 0.1, // rim radius wobble (ragged, starburst-like edge)
  // lens texture: irregular speckle + streaks, random per lamp
  lensFreq: 4.5, // texture scale across the lamp
  lensAmount: 0.336, // modulation depth (visible on dim lamps, clips away in the core)
  lensRing: 0.5, // streak component weight
  // glow (analytic bloom around each lamp, linear-light, additive)
  haloColor: "#6c28a6", // magenta spill right around lit lamps (tight halo)
  haloColorWide: "#2a1a36", // deep violet wide spill (shadows)
  haloTight: { sigma: 0.92, amount: 0.192 },
  haloWide: { sigma: 1.2, amount: 0.0769 },
  // background behind the lamps (linear add); the reference is near-black purple
  background: "#030205",
  // film grain (std-dev in sRGB units), faded out towards black
  grain: 0.004,
  // ±1/255 dither in the final pass (banding control)
  dither: 1.0 / 255.0,
  // vignette: corners of the reference wall read ~30% darker over the clip
  vignette: 0.35,
  // camera veil: flat violet lift proportional to the mean wall brightness
  veil: { color: "#161317", amount: 0.162 },
} as const;

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
