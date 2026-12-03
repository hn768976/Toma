// The look: tone, wash layers, edge pooling, paper texture, grain. V1 and V2 share everything here
// except the palette (V2's one change).

export type Palette = {
  paper: string; // lightest: bare paper / white blooms
  wash1: string; // light wash
  wash2: string; // mid wash
  wash3: string; // dark pigment
  accent: string; // deepest pigment pooling (rare)
};

// Version 1: warm sepia / raw-umber wash on cream paper (sampled from the reference).
export const PALETTE_V1: Palette = {
  paper: "#e2dccf",
  wash1: "#d4c8b4",
  wash2: "#c2b099",
  wash3: "#a3917f",
  accent: "#7a6455",
};

// Version 2: the one change — the same wash in cool indigo / slate ink on blue-grey paper.
export const PALETTE_V2: Palette = {
  paper: "#d9dde2",
  wash1: "#bfc9d4",
  wash2: "#9fb0c3",
  wash3: "#7890aa",
  accent: "#4a6283",
};

export const LOOK = {
  // 1. Tone: where along the pigment field each wash colour sits (field is ~0..1)
  stops: [0.3, 0.52, 0.68, 0.83, 0.95] as [number, number, number, number, number],
  contrast: 0.78,
  // pigment gradient across the sheet: + = heavier towards the right (x) / bottom (y)
  tilt: [0.12, 0.1] as [number, number],

  // Watercolour wash layers: soft thresholds whose boundaries collect a darker pigment rim
  washThresholds: [0.44, 0.58, 0.7] as [number, number, number],
  edgeDarken: 0.035, // how much darker the pooled tide-line rim is (fraction of the colour)
  rimWidth: 0.07, // width of the tide-line rim, field units
  edgeRoughness: 0.012, // fine fractal roughening of the wash edges, field units

  // 5. Texture
  granulation: 0.07, // pigment settling into the paper tooth (scaled by pigment amount)
  paperTooth: 0.02, // fine paper relief on bare paper
  paperScalePx: 3.0, // size of the paper tooth cell, px @4K
  mottle: 0.03, // medium-scale blotchy variation of the wash
  grain: 0.03, // film grain amplitude (fraction of full scale)
  grainCellPx: 12, // grain cell size in px @4K

  // 6. Lens / softness
  softenPx: 14, // final softening radius, px @4K (the reference is soft, not crisp)
  vignette: 0.1, // very slight corner darkening
};
