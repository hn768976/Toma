/**
 * HOW it looks. Shared by V1 and V2 — tune here.
 * Light values are linear scene light; the final grade maps them to display with
 * a per-channel exponential curve (1 − e^(−x·exposure)), which is what makes the
 * red core burn to orange/yellow and the teal core to white, like the reference.
 */
export const LOOK = {
  exposure: 1.0,
  /** Light passing through the frosted front faces (1 = fitted reference level). */
  transmission: 1.0,
  /** Inner side walls of the glass cubes, lit from outside by the neighbouring lights. */
  innerWallGain: 1.0,
  innerWallWidth: 0.8,
  innerWallBeta: 1.5,
  /** Glass absorption (in cube pitches): light reaching a face through n cubes is dimmed by
   *  e^(−|dx|/absorbX − |dy|/absorbY). Fitted to the reference panels (scripts: fit-panels). */
  absorbX: 11.42,
  absorbY: 6.47,
  /** Tight hot core around each light, on top of the diffuser falloff. */
  coreGain: 25,
  coreBeta: 3.43,
  /** Light channelled along the gaps: lights the rails/beams, stretched along x. */
  leakGain: 0.66,
  leakStretch: 0.25,
  leakBeta: 2.5,
  /** Column leak (light escaping up/down the vertical gaps), relative to the row leak. */
  leakVertical: 0.5,
  /** Light skimming along the light row: bright streaks on the vertical rails (long in x, narrow in y). */
  glint: { gain: 0.4, stretch: 0.1, beta: 1.5, width: 0.08, irregular: 0.85 },
  /** Side blocks: vertical rails glow in the other light's colour (complementary accents),
   *  horizontal beams in the light's own colour (relative strength `horizontal`). */
  sideStrip: { gain: 0.15, stretch: 0.2, beta: 2.0, yFalloff: 0.5, horizontal: 0.5 },
  /** Rungs get this fraction of the gap light (they read darker than the rails). */
  rungLeak: 0.15,
  /** Frosted-glass texture: multi-scale variation of the transmission. */
  frostLarge: 0.06,
  frostFine: 0.0,
  /** Directly lit faces: cube sides, back layer, trusses. Direct light falls off as 1/d^(2·directBeta). */
  directGain: 1.0,
  directBeta: 1.0,
  sideGain: 1.0,
  backLayerGain: 0.05,
  trussAlbedo: 0.08,
  /** How much the camera-facing truss faces lose the gap light (backlit silhouettes, 0..1). */
  trussSilhouette: 0.8,
  trussSpecular: 1.5,
  trussShininess: 60,
  /** Edge glow on the cube bevels (light leaking out of the glass edges). */
  rimGain: 0.6,
  /** Ambient floor so nothing goes perfectly black (the reference never does). */
  ambient: 0.0,
  bloom: { threshold: 0.6, smoothing: 0.5, intensity: 0.2 },
  /** Film grain in 8-bit units (std), faded out in pure black. */
  grain: 0.3,
  dither: 1.0,
  vignette: 0.0,
  /** Lens softness (blur radius in 1080p pixels); the reference is slightly soft. */
  softness: 1.8,
};
export type Look = typeof LOOK;
