// ---------------------------------------------------------------------------
// LOOK: every light / atmosphere / texture setting for the LED wall.
// Shared by V1 and V2. Tuned against the reference with scripts/measure-look.py.
// ---------------------------------------------------------------------------

// LED colour ramp: emission energy E (0..~1.2) -> sRGB colour of the lamp face.
// Stops were sampled from the reference (LED centre colour per brightness bin):
// dim lamps are violet, mid lamps pink/peach, saturated lamps gold, with white-hot centres.
export const LAMP_RAMP: [number, string][] = [
  [0.0, "#050307"],
  [0.06, "#1d1129"],
  [0.15, "#31194b"],
  [0.25, "#3f2a54"],
  [0.35, "#5e2f84"],
  [0.45, "#7c3a98"],
  [0.54, "#9c44a0"],
  [0.62, "#ba56a4"],
  [0.7, "#de72a0"],
  [0.78, "#f47470"],
  [0.86, "#ff9c48"],
  [0.93, "#ffb450"],
  [0.98, "#ffbc58"],
  [1.05, "#ffd382"],
  [1.2, "#fff4dc"], // white-hot lamp centres (only the core of a lit lamp gets here)
];

export const LOOK = {
  // exposure: multiplies the band intensity before the ramp (1 = plateau hits ramp top)
  exposure: 1.0,
  // per-LED emission when off (idle lamp face barely visible)
  offEmission: 0.05,
  // floor intensity applied to every lamp (ambient spill from the rig)
  ambient: 0.0,
  // lamp face
  lampRadius: 0.44, // in cell pitch units (cell = 160 px at 4K)
  lampEdge: 0.1, // edge softness (pitch units)
  centreHot: 0.5, // extra energy in the lamp centre (0 = flat face)
  coreFalloff: 2.6, // >1 shrinks the blown core so an amber body shows round it
  rimLevel: 0.5, // energy at the lamp rim relative to the centre (blown core -> orange -> pink rim)
  rimRing: 0.18, // extra energy in a thin ring just inside the lamp edge
  die: 0.6, // hot point at the lamp centre (the LED die), seen in part-lit lamps
  ragged: 0.04, // rim radius wobble (ragged, starburst-like edge)
  // lens texture: irregular speckle + streaks, random per lamp
  lensFreq: 4.5, // texture scale across the lamp
  lensAmount: 0.24, // modulation depth (visible on dim lamps, clips away in the core)
  lensRing: 0.5, // streak component weight
  // fine parallel lines across every lamp (count across the lamp, modulation depth)
  grating: { lines: 3.8, depth: 0.07 },
  // glow (analytic bloom around each lamp, linear-light, additive)
  haloColor: "#ab34d2", // magenta spill right around lit lamps (tight halo)
  haloColorWide: "#2a1a36", // deep violet wide spill (shadows)
  haloTight: { sigma: 0.55, amount: 0.5 },
  // spill of lit neighbours onto unlit lamp faces (keeps the grid readable)
  spill: 0.45,
  // a few "hot" lamps run brighter and throw a small white burst (sensor flare)
  hotLamps: { boost: 0.4, burstRadius: 0.6, burst: 0.2 },
  haloWide: { sigma: 1.0, amount: 0.03 },
  // background behind the lamps (linear add); the reference is near-black purple
  background: "#09070c",
  // film grain (std-dev in sRGB units), faded out towards black
  grain: 0.004,
  // ±1/255 dither in the final pass (banding control)
  dither: 1.0 / 255.0,
  // vignette: corners of the reference wall read ~30% darker over the clip
  vignette: 0.35,
  // camera veil: flat violet lift proportional to the mean wall brightness
  veil: { color: "#161317", amount: 0.16 },
} as const;

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
