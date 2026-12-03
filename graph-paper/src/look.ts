// Look settings shared by V1 and V2: light wash, paper texture at several scales, grain.
// Tuned on the LookDev stills against the reference (see QC-report.md).

// Low-frequency light wash measured from the reference (8-bit levels, 9 rows x 12
// columns, top row first). Darker top-centre and bottom-centre, brighter on the right.
export const WASH = [
  [-1.13, -0.49, -1.66, -2.41, -3.13, -3.52, -2.94, -2.19, -0.46, 0.71, 1.2, 0.09],
  [-0.34, 0.14, -0.79, -1.85, -2.49, -2.73, -2.29, -1.38, 0.12, 1.34, 1.87, 0.78],
  [0.34, 0.64, -0.05, -1.18, -1.91, -2.09, -1.99, -0.83, 0.81, 1.84, 2.26, 1.46],
  [0.62, 1.14, 0.34, -0.61, -1.3, -1.72, -1.66, -0.52, 1.2, 2.45, 2.56, 1.88],
  [0.98, 1.28, 0.73, -0.36, -0.77, -0.8, -0.7, 0.31, 1.64, 2.81, 2.7, 1.87],
  [1.07, 1.64, 0.95, 0.03, -0.83, -1.38, -0.99, 0.03, 1.64, 2.57, 2.68, 1.76],
  [0.73, 1.33, 0.6, -0.11, -1.04, -1.44, -0.99, 0.06, 1.56, 2.48, 2.7, 1.69],
  [0.31, 0.66, -0.23, -0.77, -1.63, -2.13, -1.47, -0.43, 0.84, 1.89, 2.2, 1.28],
  [-0.56, 0.17, -0.91, -1.58, -2.27, -3.11, -2.55, -1.52, 0.09, 1.39, 1.64, 0.34],
];

export const LOOK = {
  washScale: 1.0, // multiplies the measured wash
  washWobble: 1.1, // extra per-drawing light variation, levels
  mottleLarge: 2.0, // paper mottling ~ 600 px, changes a little per drawing, levels
  mottleMid: 1.8, // ~ 170 px, soft cloudy blotches
  fibre: 0.8, // fine anisotropic fibres
  grain: 2.3, // per-drawing grain (re-rolled every drawing), levels at 4K
  grainSize: 4.0, // px at 4K
  lineWidth: 5.5, // grid line FWHM, px at 4K
  lineVariation: 0.42, // how much line strength varies along its length
  lineBreaks: 0.025, // share of segments where a line nearly vanishes
  softness: 1.0, // overall optical softness (blur of the fine detail), px at 4K
  warmShift: 0.2, // hue rises with brightness: about 6 deg in darker paper, 37 deg in the brightest
  tempGradient: 1.0, // levels: cool centre-left to warm top-right
  dust: 6, // levels, darkness of rare dust specks on the sheet
  mottleSmall: 0.9, // fine blotchy paper texture ~ 40 px
  bottomEdge: 58, // levels, dark strip on the last few rows of the frame
  lineWaver: 1.2, // px at 4K, lines waver slightly along their length
  dither: 1.0,
};

export type Look = typeof LOOK;
