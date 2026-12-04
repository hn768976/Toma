// Everything you would want to change about the video lives here: canvas
// size, timings, grid geometry, candle data, line paths and the two palettes.
// Geometry was measured on the 898×506 reference frame and is stored in those
// units ("ref px"); REF_SCALE maps it to the 3840×2160 composition.

export const FPS = 30;
export const DURATION_IN_FRAMES = 300; // 10.000 s, same as the reference
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const SEED = 3955032;

export const REF_W = 898;
export const REF_SCALE = WIDTH / REF_W; // 4.276

// ---------------------------------------------------------------- number grid
export const GRID = {
  x0: 72.5, // first vertical rule (ref px)
  dx: 124.85, // column pitch
  y0: 32.4, // first horizontal rule
  dy: 39.35, // row pitch
  cols: [-1, 7] as [number, number], // column index range (partially off-screen at both sides)
  rows: [-1, 12] as [number, number],
  fontSize: 18.6, // ref px (digits ~13 ref px tall, Arimo Bold)
  letterSpacing: 0, // ref px
  xOffset: -1.5, // text sits a little left of the cell centre (ref px)
  // every cell redraws its number on its own beat; periods are in frames and all
  // divide DURATION_IN_FRAMES, and values repeat every 300 frames -> seamless loop
  periods: [5, 6, 10, 12, 15],
};

// ---------------------------------------------------------------- candles
// [index, kind ("w" = hollow / up, "r" = filled / down), body top, body bottom,
//  wick top, wick bottom (rest position, ref px), settle offset (ref px, eases to
//  0 after the candle appears), drift (ref px, eased in late in the shot),
//  drift start (s)] - measured per candle on the reference
export type Candle = [number, "w" | "r", number, number, number, number, number, number, number];
export const CANDLE_X0 = 4.0; // x of candle 0 (ref px)
export const CANDLE_DX = 10.375; // candle pitch
export const CANDLE_BODY_W = 5.6;
export const CANDLE_OUTLINE_W = 1.3;
export const CANDLE_WICK_W = 0.8;
// appear / disappear sweep, measured on the 25 fps reference (frame 46 + 0.5 k)
export const CANDLE_APPEAR_S = 1.84;
export const CANDLE_VANISH_S = 7.98;
export const CANDLE_STEP_S = 0.02; // per candle, left to right
export const CANDLE_FLICKER_S = 0.2; // glitchy flicker before appearing / after vanishing
export const CANDLE_FLICKER_ON = 0.38; // share of flicker frames a candle is visible
export const CANDLE_FLICKER_JUMP = 70; // random vertical jump while flickering in (ref px)
export const CANDLE_SETTLE_S = 2.2; // time to ease from the settle offset to rest
export const CANDLE_DRIFT_S = 2.2; // duration of the late drift
export const CANDLES: Candle[] = [
  [0, "w", 301, 337, 281, 345, 16, 8, 6.80], [1, "w", 325, 357, 320, 364, -10, -28, 5.84], [2, "w", 269, 323, 268, 350, 1, -14, 6.00],
  [3, "r", 216, 246, 204, 263, 24, 15, 5.96], [4, "r", 196, 231, 178, 253, 34, 8, 6.72], [5, "w", 142, 195, 115, 222, 25, 0, 7.92],
  [6, "w", 174, 189, 167, 196, 26, -6, 7.28], [7, "w", 143, 165, 132, 176, 0, 0, 7.96], [8, "r", 136, 199, 104, 231, 6, 0, 8.00],
  [9, "w", 80, 143, 79, 144, 36, 18, 6.08], [10, "r", 129, 142, 120, 149, 30, -2, 7.88], [11, "w", 115, 159, 90, 183, 15, -1, 8.04],
  [12, "w", 143, 201, 142, 202, -10, -29, 5.76], [13, "w", 105, 135, 105, 151, 57, 30, 6.40], [14, "r", 132, 201, 96, 233, 16, -6, 6.48],
  [15, "r", 152, 191, 132, 209, 12, -2, 7.80], [16, "w", 167, 211, 145, 232, 0, -11, 7.00], [17, "w", 181, 207, 181, 219, 0, -17, 6.56],
  [18, "r", 162, 209, 158, 209, 20, -2, 7.08], [19, "r", 144, 179, 128, 199, 26, 12, 6.96], [20, "r", 168, 199, 154, 215, 36, 14, 6.80],
  [21, "w", 221, 236, 221, 236, 0, -13, 6.64], [22, "r", 183, 247, 152, 279, 32, 7, 7.08], [23, "r", 233, 259, 212, 273, 10, -8, 6.52],
  [24, "r", 262, 286, 240, 301, -3, -24, 6.00], [25, "w", 223, 296, 188, 335, 17, -8, 7.36], [26, "w", 204, 242, 185, 261, 24, 20, 6.28],
  [27, "w", 233, 250, 233, 253, 58, 12, 5.88], [28, "w", 201, 270, 201, 271, 25, 15, 6.20], [29, "w", 212, 283, 177, 319, 5, 1, 8.40],
  [30, "r", 232, 311, 230, 351, -4, -26, 5.88], [31, "r", 250, 265, 242, 271, 4, -12, 7.04], [32, "w", 199, 240, 178, 240, 0, 20, 6.68],
  [33, "w", 183, 259, 183, 259, 48, 20, 5.72], [34, "w", 250, 259, 240, 259, 0, -12, 6.60], [35, "w", 232, 293, 201, 337, 0, -19, 6.60],
  [36, "w", 221, 230, 221, 230, 0, 14, 7.08], [37, "r", 228, 269, 208, 293, 18, 8, 6.60], [38, "r", 250, 287, 232, 303, 19, 0, 8.60],
  [39, "r", 276, 303, 258, 315, 16, -4, 7.16], [40, "r", 268, 342, 262, 381, 16, -6, 7.16], [41, "w", 274, 336, 255, 342, 19, 6, 6.72],
  [42, "w", 285, 313, 284, 328, 0, 24, 7.20], [43, "w", 329, 371, 307, 392, 22, -12, 7.24], [44, "r", 353, 404, 328, 431, 4, -22, 6.92],
  [45, "r", 340, 383, 334, 385, 8, -10, 5.68], [46, "w", 364, 398, 347, 416, 0, -24, 7.40], [47, "w", 316, 338, 316, 338, 30, 29, 7.28],
  [48, "w", 339, 393, 312, 421, 0, -14, 7.08], [49, "r", 300, 329, 298, 353, 38, 30, 5.80], [50, "r", 298, 347, 272, 377, 24, 16, 6.00],
  [51, "w", 280, 329, 249, 353, 17, 14, 7.76], [52, "r", 322, 382, 304, 411, 26, -2, 8.72], [53, "w", 262, 327, 261, 359, 33, 29, 5.88],
  [54, "w", 320, 383, 288, 415, 0, -29, 6.00], [55, "w", 279, 321, 279, 322, 32, 23, 6.92], [56, "r", 316, 367, 286, 393, 6, -14, 6.76],
  [57, "r", 312, 391, 272, 431, 19, -16, 6.48], [58, "w", 309, 369, 305, 379, 10, 0, 9.00], [59, "w", 368, 388, 365, 388, 0, -32, 6.24],
  [60, "r", 298, 353, 272, 383, 14, 24, 6.00], [61, "w", 340, 411, 340, 412, 17, -20, 5.76], [62, "r", 340, 401, 308, 431, 8, -9, 7.24],
  [63, "r", 372, 403, 358, 419, 8, -30, 6.48], [64, "r", 332, 353, 330, 355, 12, 10, 5.96], [65, "r", 296, 329, 276, 347, 20, 30, 7.48],
  [66, "w", 313, 332, 313, 342, 28, 16, 6.96], [67, "w", 321, 328, 316, 328, 0, 4, 7.56], [68, "r", 294, 323, 292, 339, 28, 12, 5.96],
  [69, "w", 273, 324, 248, 349, 12, 15, 6.92], [70, "r", 270, 335, 234, 367, 26, 5, 7.40], [71, "r", 288, 333, 286, 357, 6, -8, 6.12],
  [72, "w", 271, 301, 271, 316, 35, 17, 6.08], [73, "r", 262, 332, 226, 369, 30, 8, 6.52], [74, "w", 308, 353, 284, 376, 20, -20, 6.76],
  [75, "w", 317, 338, 317, 349, 1, -10, 7.40], [76, "r", 290, 322, 290, 341, 24, 20, 5.84], [77, "r", 287, 345, 258, 377, 14, 22, 7.56],
  [78, "w", 311, 382, 276, 418, 16, 4, 7.44], [79, "r", 354, 379, 338, 391, 26, -2, 8.56], [80, "w", 345, 379, 327, 397, 19, 12, 7.00],
  [81, "r", 356, 373, 354, 383, 22, 19, 5.80], [82, "w", 399, 427, 399, 446, 0, -19, 7.52], [83, "r", 371, 435, 364, 469, 6, -6, 6.20],
  [84, "r", 368, 413, 344, 441, 8, 10, 6.52], [85, "w", 405, 467, 405, 501, 13, -32, 7.56], [86, "r", 402, 427, 396, 434, 0, 0, 7.00],
];

// ---------------------------------------------------------------- lines
// polyline vertices (ref px), draw start / speed (ref px per second along the
// path) and erase start / speed. The erase eats the line from its start.
export type LineDef = {
  id: "w1" | "w2" | "r";
  points: [number, number][];
  drawStart: number;
  drawSpeed: number;
  eraseStart: number;
  eraseSpeed: number;
  width: number; // ref px
};
export const LINES: LineDef[] = [
  {
    id: "w2",
    points: [[-4, 259], [22, 228], [130, 168], [222, 170], [296, 282], [390, 210], [472, 297], [582, 331], [650, 270], [692, 400], [745, 350], [776, 381], [815, 432], [880, 455], [904, 462]],
    drawStart: 0.91,
    drawSpeed: 780,
    eraseStart: 6.14,
    eraseSpeed: 770,
    width: 1.45,
  },
  {
    id: "r",
    points: [[-4, 344], [140, 280], [215, 330], [295, 425], [390, 383], [413, 335], [493, 177], [555, 282], [575, 287], [680, 297], [762, 440], [863, 386], [904, 406]],
    drawStart: 0.505,
    drawSpeed: 840,
    eraseStart: 6.94,
    eraseSpeed: 810,
    width: 1.5,
  },
  {
    id: "w1",
    points: [[-4, 197], [222, 62], [340, 368], [448, 222], [540, 262], [575, 272], [683, 233], [712, 258], [872, 418], [904, 432]],
    drawStart: 0.058,
    drawSpeed: 855,
    eraseStart: 6.5,
    eraseSpeed: 868,
    width: 1.4,
  },
];

// ---------------------------------------------------------------- palettes
export type Palette = {
  background: string; // stays exact (pure black in V1)
  gridText: string;
  gridRule: string;
  candleUp: string; // hollow candle outline
  candleUpWick: string;
  candleUpFill: string; // inside of hollow candles
  candleDown: string; // filled candle
  candleDownWick: string;
  lineLight: string; // w1 / w2
  lineAccent: string; // r
};

export const PALETTES: Record<"v1" | "v2", Palette> = {
  // V1: matched to the reference
  v1: {
    background: "#000000",
    gridText: "#e2dae3",
    gridRule: "#130f14",
    candleUp: "#bebcbe",
    candleUpWick: "#8c8a8c",
    candleUpFill: "#000000",
    candleDown: "#d0060a",
    candleDownWick: "#5e0508",
    lineLight: "#c8c6c8",
    lineAccent: "#a80a16",
  },
  // V2: palette change only - "bull market terminal": teal/green up candles,
  // amber down candles, cyan and amber trend lines, cool blue-grey grid.
  v2: {
    background: "#000000",
    gridText: "#b4e8f4",
    gridRule: "#0b171c",
    candleUp: "#2fe0a0",
    candleUpWick: "#23a87a",
    candleUpFill: "#000000",
    candleDown: "#ffa21a",
    candleDownWick: "#6e4208",
    lineLight: "#8fe6ff",
    lineAccent: "#ff7a1a",
  },
};

// look-dev still moments (s): lines drawing, full chart, chart breaking up
export const LOOKDEV_TIMES = [1.0, 5.0, 8.4];
