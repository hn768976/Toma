/**
 * growth-chart — editable data: geometry, colours, counts and timings.
 *
 * Geometry is authored in "reference units" (a 596 × 336 grid that the
 * reference was measured on) and scaled to the 3840 × 2160 composition at
 * draw time, so numbers here can be compared 1:1 with the analysis.
 */

export const COMP = {
  width: 3840,
  height: 2160,
  fps: 30,
  /** 7.007 s reference × 30 fps = 210.2 → 210 frames (7.000 s, −0.007 s). */
  durationInFrames: 210,
} as const;

/** Reference grid the geometry below is measured on. */
export const REF = { width: 596, height: 336 } as const;

export const CHART = {
  /** Vertical (y) axis. */
  axisX: 140,
  axisTop: 82,
  axisBottom: 265,
  /** Horizontal baseline. */
  baselineY: 247,
  baselineLeft: 123,
  baselineRight: 468,
  /** Axis line thickness (reference px). */
  axisWidth: 2.5,
  /** Baseline (x-axis) thickness and opacity: wider but softer than the vertical axis. */
  baselineWidth: 2.6,
  baselineAlpha: 0.82,
  /** Horizontal gridlines (reference y), drawn top → bottom. */
  gridY: [94, 125, 156, 187, 218],
  gridLeft: 122,
  gridRight: 470,
  gridWidth: 1.1,
  /** Gridline opacity, top → bottom (lower lines are slightly brighter). */
  gridAlpha: [0.14, 0.16, 0.18, 0.19, 0.2],
  /** Soft fade at both ends of each gridline (reference px). */
  gridEndFade: 5,
  /** Bars. */
  barCount: 20,
  barFirstLeft: 147.3,
  barPitch: 15.47,
  barWidth: 9.8,
  /** Width (reference px) and opacity of each bar's softer side edges. */
  barEdge: 1.0,
  barEdgeAlpha: 0.6,
  /** Final bar heights above the baseline (reference px). */
  /** Distance (reference px) over which the bar top brightens to full white. */
  barCapFade: 16,
  barHeights: [10, 18, 25, 22, 31, 43, 51, 62, 65, 73, 76, 83, 91, 87, 99, 111, 119, 127, 139, 151],
  /** Green trend line centreline (reference px), measured from the final frame. */
  line: [
    [149, 223.5], [153, 220.5], [157, 218], [161, 216.3], [165, 214.3], [169, 213], [173, 212], [177, 211],
    [181, 210.3], [185, 209.2], [189, 208.4], [193, 207.4], [197, 206.3], [201, 204.6], [205, 202.7],
    [209, 200.5], [213, 197.8], [217, 195.2], [221, 192.2], [225, 189.1], [229, 186], [233, 183.4],
    [237, 181.1], [241, 179], [245, 176.9], [249, 174.9], [253, 173], [257, 171.2], [261, 169.7],
    [265, 168.2], [269, 167], [273, 165.8], [277, 164.6], [281, 163.4], [285, 162.2], [289, 161.1],
    [293, 159.9], [297, 158.6], [301, 157.1], [305, 155.6], [309, 154.1], [313, 152.6], [317, 151],
    [321, 149.1], [325, 147.2], [329, 145.6], [333, 144.5], [337, 143.8], [341, 143.2], [345, 142.6],
    [349, 141.8], [353, 140.7], [357, 139], [361, 136.6], [365, 133.6], [369, 130.2], [373, 127],
    [377, 124.2], [381, 121.9], [385, 120.2], [389, 119], [393, 118], [397, 116.7], [401, 114.6],
    [405, 111.5], [409, 107.4], [413, 102.6], [417, 97.4], [421, 92.6], [425, 88.8], [429, 86.2],
  ] as [number, number][],
  lineWidth: 2.9,
  /** Arrowhead: tip position, length along the direction and half width. */
  arrowTip: [441.5, 79] as [number, number],
  arrowLength: 15,
  arrowHalfWidth: 8.3,
} as const;

export const COLORS = {
  /** Bars: near-white fill; glow tint is in look.ts. */
  bar: [0.975, 0.98, 0.98],
  barTop: [0.9, 0.92, 0.93],
  axis: [0.8, 0.9, 0.97],
  grid: [0.42, 0.68, 0.9],
  /** Trend line and arrowhead (core sampled at #0CFF00–#29FF08). */
  line: [0.2, 0.97, 0.13],
} as const;

/**
 * Timeline (frames at 30 fps). Measured from the reference:
 * 0–4 empty background · 4–34 axes draw on · 10–57 gridlines sweep in ·
 * 10–114 bars grow left → right · 10–128 line draws · 128–134 arrowhead pops ·
 * 134–209 hold.
 */
export const TIMING = {
  axisStart: 3.8,
  axisEnd: 33.8,
  baselineStart: 4.8,
  baselineEnd: 33,
  /** Gridline sweeps: [start, end] frames per line (measured; strong ease-in). */
  gridSweeps: [
    [9.5, 18],
    [21, 30],
    [30, 39],
    [39, 48],
    [48, 57],
  ] as [number, number][],
  gridEasePower: 3,
  barStart: 8.8,
  barStagger: 3.95,
  barDuration: 30,
  /** Line tip x (reference px) against frame: measured keyframes. */
  lineTip: [
    [9.5, 149], [12, 162], [18, 177], [24, 194], [30, 209], [36, 222], [42, 235], [48, 249],
    [54, 264], [60, 279], [66, 296], [72, 313], [78, 324], [84, 336], [90, 352], [96, 365],
    [102, 376], [108, 390], [114, 403], [120, 414], [126, 423], [128.5, 429],
  ] as [number, number][],
  arrowStart: 128,
  arrowDuration: 6,
} as const;

/**
 * Version 2 — camera movement. A 2D virtual camera that starts close on the
 * chart origin, follows the line tip as it climbs, and settles back on the
 * Version 1 framing when the arrowhead lands. Keyframes: [frame, zoom].
 */
export const CAMERA_V2 = {
  zoomKeys: [
    [0, 1.9],
    [20, 1.9],
    [128, 1.38],
    [158, 1.0],
  ] as [number, number][],
  /** How strongly the camera centre follows the line tip (0 = static, 1 = locked). */
  follow: 0.85,
  /** Frame from which the camera eases back to the V1 framing. */
  settleStart: 128,
  settleEnd: 158,
} as const;
