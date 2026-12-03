// Everything you are likely to want to change: layout, palettes, timing,
// number formats. Pixel values are at the 3840x2160 composition size.

export const FPS = 30;
export const DURATION_FRAMES = 300; // reference: 10.000 s (250 f @ 25 fps)
export const WIDTH = 3840;
export const HEIGHT = 2160;

// Layout measured on the 898x506 reference, scaled to 4K.
const SX = WIDTH / 898;
const SY = HEIGHT / 506;
export const LAYOUT = {
  colEdges: [4.5, 93, 184, 274, 450, 627, 717, 892].map((x) => x * SX),
  top: 16.5 * SY,
  rowH: 47.25 * SY,
  rows: 10,
  gap: 10, // dark gap between cells
  fontPx: 134,
  letterSpacing: -1,
  minusGap: 0.1, // extra space between the minus sign and the digits (em)
  padRight: 40, // right padding for right-aligned columns
  // per-column alignment: r = right, c = centre
  align: ['r', 'r', 'r', 'c', 'c', 'r', 'c'] as const,
  // which value pool each column shows
  pool: ['small', 'small', 'neg', 'big', 'big', 'neg', 'big'] as const,
  // horizontal light: brightness multiplier on cell fills per column
  colLight: [0.8, 0.84, 1.0, 0.84, 0.8, 1.0, 0.82],
  // saturation of cell fills per column (the outer columns look browner)
  colSat: [0.72, 0.8, 1.0, 1.0, 1.0, 1.0, 0.78],
};

export type Palette = {
  background: string;
  gap: string;
  cellDim: string; // unlit cell
  cellLit: string; // lit cell (at full column light)
  negCell: string; // background of the change columns (3 and 6)
  negCellLit: string;
  textDim: string; // digits on unlit cells
  textLit: string; // digits on lit cells
  textNeg: string; // negative change values
  textGlow: string; // halo around the digits
  textNegGlow: string; // halo around the negative values
  gapDots: string; // dotted texture in the gaps
};

export const PALETTES: Record<'v1' | 'v2', Palette> = {
  // V1: amber/orange board with red changes (sampled from the reference)
  v1: {
    background: '#000000',
    gap: '#0d0503',
    cellDim: '#421e09',
    cellLit: '#7e4c24',
    negCell: '#331a10',
    negCellLit: '#3f1c0d',
    textDim: '#dc9468',
    textLit: '#ffc08c',
    textNeg: '#ff6252',
    textGlow: '#c8622a',
    textNegGlow: '#e8281a',
    gapDots: '#2a1208',
  },
  // V2: the palette change - cold cyan/steel board with hot magenta changes
  v2: {
    background: '#000000',
    gap: '#02070b',
    cellDim: '#0b2634',
    cellLit: '#1b6e8e',
    negCell: '#2c0a24',
    negCellLit: '#360b2c',
    textDim: '#78b8cc',
    textLit: '#c9f6ff',
    textNeg: '#ff4fa3',
    textGlow: '#1aa6d8',
    textNegGlow: '#ff1a8c',
    gapDots: '#0a2330',
  },
};

// Timing measured on the reference: values tick every 0.08 s (first tick at
// 0.04 s) and the whole table (values + cell shading) changes every 0.96 s
// (first change at 0.92 s).
export const TIMING = {
  tick: 0.08,
  tickOffset: 0.04,
  ticksPerTable: 12,
};

export const DATA = {
  seed: 1234,
  // which cells are lit (fixed for the whole clip, as in the reference), one
  // string per column, rows top to bottom: 1 = lit, 0 = unlit, m = mid level
  // (used for the change columns, which have no lit/unlit pattern)
  litMap: ['1101101000', '1011000101', 'mmmmmmmmmm', '1011000101', '0011011100', 'mmmmmmmmmm', '0100110101'],
  litLevel: {lit: 0.9, unlit: 0.06, mid: 0.5},
  changesPerTick: [0, 1, 2, 3, 4, 6], // picked at random each tick
};
