// Hero window chrome: title bar strip with red/yellow/green dots, back/forward round buttons
// with arrows and a grey address bar. Everything below the title bar is transparent so the glass
// body shows through. Vector drawing from SVG path strings (Path2D); no randomness.
//
// Proportions measured on the reference hero window (cyber_ref.mp4 at ~6 s: window 515 x 346 px,
// title bar 44 px). All element sizes are relative to the title bar height `th`, so they keep the
// reference look for any window aspect; the title bar height is a fraction of the texture height.
import { CanvasTexture } from "three";
import { createCanvas, finishTexture, get2d } from "./textureCommon";

export const HERO_UI_RATIOS = {
  /** title bar height / window height (ref 44/346) */
  titleBar: 0.127,
  /** window corner radius / window width; match the glass slab (RoundedBox radius ~4% of width) */
  cornerRadius: 0.04,
  /** vertical centre of the controls / th (slightly below the middle, as in the ref) */
  controlsY: 0.53,
  /** traffic-light dots */
  dotDiameter: 0.285, // / th
  dotFirstX: 0.716, // centre of the red dot from the window's left edge / th
  dotSpacing: 0.545, // centre to centre / th
  /** back / forward buttons */
  buttonDiameter: 0.445, // / th
  buttonFirstX: 2.477, // centre of the back button from the left edge / th
  buttonSpacing: 0.59, // / th
  /** address bar */
  addressLeft: 3.477, // left edge from the window's left edge / th
  addressRightMargin: 0.84, // right edge to the window's right edge / th
  addressHeight: 0.386, // / th
  addressRadius: 0.3, // corner radius / address bar height
} as const;

export const HERO_UI_COLORS = {
  // composited-over-glass colours measured on the ref, un-composited for ~0.9 alpha
  titleTop: "rgba(203,212,224,0.93)",
  titleBottom: "rgba(186,193,208,0.93)",
  red: "#E02B4C",
  yellow: "#F4AE3D",
  green: "#2BD68E",
  button: "#F7F8FC",
  buttonShadow: "rgba(40,55,90,0.28)",
  arrow: "#9FA2AF",
  address: "rgba(146,149,163,0.96)",
} as const;

// Unit glyphs (button radius = 1, centred on 0,0); stroked with round caps.
export const HERO_BACK_ARROW_PATH = "M0.6 0L-0.6 0M-0.2 -0.42L-0.62 0L-0.2 0.42";
export const HERO_FORWARD_ARROW_PATH = "M-0.6 0L0.6 0M0.2 -0.42L0.62 0L0.2 0.42";
const ARROW_STROKE = 0.16; // in button radii

export type HeroUILayout = {
  widthPx: number;
  heightPx: number;
  titleBarPx: number;
  cornerRadiusPx: number;
  controlsYPx: number;
  dots: { x: number; y: number; r: number; color: string }[];
  buttons: { x: number; y: number; r: number; dir: "back" | "forward" }[];
  address: { x: number; y: number; w: number; h: number; r: number };
  /** v (three UV, up) of the title bar's lower edge: the glass body is v in [0, bodyTopV]. */
  bodyTopV: number;
};

const f = (n: number) => (Math.round(n * 100) / 100).toString();

export const getHeroUILayout = (
  widthPx: number,
  heightPx: number,
  titleBarRatio: number = HERO_UI_RATIOS.titleBar,
  cornerRadiusRatio: number = HERO_UI_RATIOS.cornerRadius,
): HeroUILayout => {
  const R = HERO_UI_RATIOS;
  const W = Math.round(widthPx);
  const H = Math.round(heightPx);
  const th = Math.max(4, titleBarRatio * H);
  const cy = th * R.controlsY;
  const dots = [HERO_UI_COLORS.red, HERO_UI_COLORS.yellow, HERO_UI_COLORS.green].map((color, i) => ({
    x: th * (R.dotFirstX + i * R.dotSpacing),
    y: cy,
    r: (th * R.dotDiameter) / 2,
    color,
  }));
  const buttons = (["back", "forward"] as const).map((dir, i) => ({
    x: th * (R.buttonFirstX + i * R.buttonSpacing),
    y: cy,
    r: (th * R.buttonDiameter) / 2,
    dir,
  }));
  const ax = th * R.addressLeft;
  const ah = th * R.addressHeight;
  const aw = Math.max(ah, W - th * R.addressRightMargin - ax);
  return {
    widthPx: W,
    heightPx: H,
    titleBarPx: th,
    cornerRadiusPx: cornerRadiusRatio * W,
    controlsYPx: cy,
    dots,
    buttons,
    address: { x: ax, y: cy - ah / 2, w: aw, h: ah, r: ah * R.addressRadius },
    bodyTopV: 1 - th / H,
  };
};

// Title bar outline: rounded top corners (radius r), square bottom.
const titleBarPath = (W: number, th: number, r: number): string => {
  const q = Math.min(r, th, W / 2);
  return `M0 ${f(th)}L0 ${f(q)}A${f(q)} ${f(q)} 0 0 1 ${f(q)} 0L${f(W - q)} 0A${f(q)} ${f(q)} 0 0 1 ${f(W)} ${f(q)}L${f(W)} ${f(th)}Z`;
};

const roundRectPath = (x: number, y: number, w: number, h: number, r: number): string => {
  const q = Math.min(r, w / 2, h / 2);
  return (
    `M${f(x + q)} ${f(y)}L${f(x + w - q)} ${f(y)}A${f(q)} ${f(q)} 0 0 1 ${f(x + w)} ${f(y + q)}` +
    `L${f(x + w)} ${f(y + h - q)}A${f(q)} ${f(q)} 0 0 1 ${f(x + w - q)} ${f(y + h)}` +
    `L${f(x + q)} ${f(y + h)}A${f(q)} ${f(q)} 0 0 1 ${f(x)} ${f(y + h - q)}` +
    `L${f(x)} ${f(y + q)}A${f(q)} ${f(q)} 0 0 1 ${f(x + q)} ${f(y)}Z`
  );
};

const circlePath = (cx: number, cy: number, r: number): string =>
  `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;

export const makeHeroUITexture = (opts: {
  widthPx: number; // render at 2x the on-screen size of the window
  heightPx: number;
  titleBarRatio?: number; // title bar height / heightPx, default 0.127 (ref)
  /** top corner radius / widthPx; default 0.04 = the glass slab's radius (the ref itself is ~0.028) */
  cornerRadiusRatio?: number;
}): CanvasTexture => {
  const L = getHeroUILayout(opts.widthPx, opts.heightPx, opts.titleBarRatio, opts.cornerRadiusRatio);
  const C = HERO_UI_COLORS;
  const W = L.widthPx;
  const th = L.titleBarPx;
  const cv = createCanvas(W, L.heightPx);
  const g = get2d(cv);

  // title bar strip
  const grad = g.createLinearGradient(0, 0, 0, th);
  grad.addColorStop(0, C.titleTop);
  grad.addColorStop(1, C.titleBottom);
  g.fillStyle = grad;
  g.fill(new Path2D(titleBarPath(W, th, L.cornerRadiusPx)));

  // traffic-light dots
  for (const d of L.dots) {
    g.fillStyle = d.color;
    g.fill(new Path2D(circlePath(d.x, d.y, d.r)));
  }

  // back / forward buttons: white disc with a soft contact shadow, grey arrow
  for (const b of L.buttons) {
    const disc = new Path2D(circlePath(b.x, b.y, b.r));
    g.save();
    g.shadowColor = C.buttonShadow;
    g.shadowBlur = b.r * 0.35;
    g.shadowOffsetY = b.r * 0.12;
    g.fillStyle = C.button;
    g.fill(disc);
    g.restore();
    g.save();
    g.setTransform(b.r, 0, 0, b.r, b.x, b.y);
    g.strokeStyle = C.arrow;
    g.lineWidth = ARROW_STROKE;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke(new Path2D(b.dir === "back" ? HERO_BACK_ARROW_PATH : HERO_FORWARD_ARROW_PATH));
    g.restore();
  }

  // address bar
  const a = L.address;
  g.fillStyle = C.address;
  g.fill(new Path2D(roundRectPath(a.x, a.y, a.w, a.h, a.r)));

  const tex = finishTexture(cv);
  tex.userData = { layout: L };
  tex.name = "heroUI";
  return tex;
};
