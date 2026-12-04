// ---------------------------------------------------------------------------
// led-wall — look settings shared by V1 and V2 (exposure, light colours,
// bloom, grain).  V2 differs ONLY by `palette`.
// Colours are given as sRGB hex and converted to linear light in the shader.
// ---------------------------------------------------------------------------

export type Palette = {
  name: string;
  /** colour of a fully lit bulb face */
  lit: string;
  /** colour of the hot centre / filament streaks of a lit bulb */
  core: string;
  /** colour of the streaks of an unlit bulb (reflected ambient light) */
  offStreak: string;
  /** base colour of the bulb disc when off */
  offDisc: string;
  /** backing panel between the bulbs */
  backing: string;
  /** colour of a dimly lit bulb (streaks glowing faintly) */
  dim: string;
  /** amber rim of a brightly lit bulb */
  rim: string;
  /** tint of the bloom / halo light */
  halo: string;
  /** star glint colour */
  glint: string;
};

// Version 1 — warm tungsten cream, violet shadows (sampled from the reference:
// lit #F0EADB, half #A9968A, off streak #3D3540, backing #0B0812).
export const WARM: Palette = {
  name: "warm",
  lit: "#F5CB7A",
  core: "#FFEFC0",
  offStreak: "#C4AEC8",
  offDisc: "#05030A",
  backing: "#070410",
  dim: "#E2C8D4",
  rim: "#F0C08A",
  halo: "#E9C397",
  glint: "#FFF4E8",
};

// Version 2 — cold "ice" LED: cyan-white cores, teal halos, blue-violet backing.
export const ICE: Palette = {
  name: "ice",
  lit: "#BFEFFF",
  core: "#F0FDFF",
  offStreak: "#7C8FC0",
  offDisc: "#0E1426",
  backing: "#03050E",
  dim: "#A8C4F0",
  rim: "#4CB8F0",
  halo: "#7FD8F0",
  glint: "#E8FCFF",
};

export const LOOK = {
  /** overall exposure before the tone curve */
  exposure: 1.5,
  /** HDR intensity of a fully lit bulb face (drives bloom) */
  litIntensity: 1.05,
  /** outer edge of a lit bulb's glowing face, in bulb radii (lit bulbs look bigger) */
  litRim: 1.05,
  /** extra intensity of the bright centre of a lit bulb */
  hotspot: 0.8,
  /** brightness of the filament streaks of a lit bulb */
  litStreakContrast: 2.6,
  /** how much a fully lit bulb fills in between its streaks (0..1) */
  litFill: 0.25,
  /** extra fill when a bulb is driven to full / flash (streaks merge) */
  flashFill: 0.6,
  /** exponent shaping the streak lines (higher = thinner lines) */
  streakSharpness: 4.5,
  /** brightness of streaks on an off bulb */
  offStreakGain: 0.004,
  /** how much off-bulb streaks brighten when neighbours are lit */
  offAmbientGain: 0.6,
  /** softness of the bulb edge (fraction of radius) */
  edgeSoftness: 0.08,
  /** near halo around a lit bulb (strength, falloff — higher = tighter) */
  haloNear: 0.035,
  haloFalloff: 9.0,
  /** bloom: total strength and weights of the 6 levels (fine → wide) */
  /** bloom threshold (HDR) and soft knee: only bright light blooms */
  bloomThreshold: 0.35,
  bloomKnee: 0.25,
  bloomStrength: 0.85,
  bloomWeights: [0.8, 0.7, 0.5, 0.35, 0.25, 0.15],
  /** glint (star flare) strength and length in bulb radii */
  glintStrength: 0.0,
  glintLength: 2.2,
  /** vignette: 0 = none, 1 = corners black */
  vignette: 0.34,
  /** film grain standard deviation in 8-bit code values */
  grain: 1.0,
};
