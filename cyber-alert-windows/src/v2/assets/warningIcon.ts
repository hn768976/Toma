// Warning icon: outlined rounded-corner triangle + exclamation bar + dot, with the short bar
// underneath (as on the reference's small warnings). Drawn from SVG path strings (Path2D) into a
// transparent, premultiplied, sRGB, mipmapped CanvasTexture. No randomness.
//
// Geometry is defined in "icon units": the triangle's outer bounding box is 100 units wide and
// TRI_HEIGHT units tall, top-left at (0,0). The underline sits below it and is wider than the
// triangle, so with the underline the content box starts at x < 0.
//
// Proportions measured on the reference (cyber_ref.mp4, ~6 s, big centre icon and small icons):
//   triangle outer H/W 0.89-0.91, stroke ~6.5% of the width, generously rounded corners,
//   bar from ~22% to ~68% of the height (slightly tapered), dot centred at ~82%,
//   underline ~1.45x the triangle width, gap ~0.8 stroke, thickness ~1.6 stroke.
import { CanvasTexture } from "three";
import { createCanvas, finishTexture, get2d } from "./textureCommon";

export const WARNING_ICON_DEFAULT_COLOR = "#FF3B4F";
export const WARNING_ICON_DEFAULT_STROKE = 0.07; // stroke width / triangle width
export const WARNING_ICON_DEFAULT_PADDING = 0.08; // transparent margin per side, fraction of sizePx

const TRI_W = 100;
const TRI_H = 90;
const UNDERLINE_W = 110; // icon units (1.1x the triangle; review: the 1.45x bar read as a shelf)

const f = (n: number) => (Math.round(n * 1000) / 1000).toString();

// Path of the Minkowski sum of a convex polygon (clockwise on screen, y down) with a disc of
// radius r: straight offset edges joined by circular arcs. Exact rounded corners at any r.
const roundedConvexPath = (pts: [number, number][], r: number): string => {
  const n = pts.length;
  const normal = (i: number): [number, number] => {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % n];
    const dx = bx - ax;
    const dy = by - ay;
    const l = Math.hypot(dx, dy);
    return [dy / l, -dx / l]; // outward for clockwise-on-screen winding
  };
  let d = "";
  for (let i = 0; i < n; i++) {
    const [nx, ny] = normal(i);
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const s: [number, number] = [a[0] + nx * r, a[1] + ny * r];
    const e: [number, number] = [b[0] + nx * r, b[1] + ny * r];
    if (i === 0) d += `M${f(s[0])} ${f(s[1])}`;
    else if (r > 0) d += `A${f(r)} ${f(r)} 0 0 1 ${f(s[0])} ${f(s[1])}`;
    d += `L${f(e[0])} ${f(e[1])}`;
  }
  const [nx0, ny0] = normal(0);
  if (r > 0) d += `A${f(r)} ${f(r)} 0 0 1 ${f(pts[0][0] + nx0 * r)} ${f(pts[0][1] + ny0 * r)}`;
  return d + "Z";
};

// Vertical capsule with different cap radii (tapered bar).
const taperedBarPath = (cx: number, yTop: number, yBot: number, rTop: number, rBot: number): string => {
  const t = yTop + rTop;
  const b = yBot - rBot;
  return (
    `M${f(cx - rTop)} ${f(t)}` +
    `A${f(rTop)} ${f(rTop)} 0 0 1 ${f(cx + rTop)} ${f(t)}` +
    `L${f(cx + rBot)} ${f(b)}` +
    `A${f(rBot)} ${f(rBot)} 0 0 1 ${f(cx - rBot)} ${f(b)}Z`
  );
};

const circlePath = (cx: number, cy: number, r: number): string =>
  `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;

const roundRectPath = (x: number, y: number, w: number, h: number, r: number): string => {
  const q = Math.min(r, w / 2, h / 2);
  return (
    `M${f(x + q)} ${f(y)}L${f(x + w - q)} ${f(y)}A${f(q)} ${f(q)} 0 0 1 ${f(x + w)} ${f(y + q)}` +
    `L${f(x + w)} ${f(y + h - q)}A${f(q)} ${f(q)} 0 0 1 ${f(x + w - q)} ${f(y + h)}` +
    `L${f(x + q)} ${f(y + h)}A${f(q)} ${f(q)} 0 0 1 ${f(x)} ${f(y + h - q)}` +
    `L${f(x)} ${f(y + q)}A${f(q)} ${f(q)} 0 0 1 ${f(x + q)} ${f(y)}Z`
  );
};

export type WarningIconPaths = {
  /** Outer + inner rounded triangle; fill with the "evenodd" rule. */
  triangle: string;
  /** Exclamation bar + dot (nonzero fill). */
  exclamation: string;
  /** Bar under the triangle (nonzero fill). */
  underline: string;
  /** Content box in icon units, without and with the underline. */
  box: { x: number; y: number; w: number; h: number };
  boxWithUnderline: { x: number; y: number; w: number; h: number };
};

/** SVG path data for a given stroke ratio (stroke width / triangle width). */
export const buildWarningIconPaths = (strokeRatio = WARNING_ICON_DEFAULT_STROKE): WarningIconPaths => {
  const s = Math.max(0.02, Math.min(0.2, strokeRatio)) * TRI_W;
  const rO = 1.5 * s; // outer corner radius
  const rI = rO - s; // inner corner radius (concentric)
  // triangle of arc centres; outer = C (+) disc(rO), inner = C (+) disc(rI)
  const C: [number, number][] = [
    [TRI_W / 2, rO],
    [TRI_W - rO, TRI_H - rO],
    [rO, TRI_H - rO],
  ];
  const triangle = roundedConvexPath(C, rO) + roundedConvexPath(C, rI);

  const cx = TRI_W / 2;
  const barTopR = Math.max(2.2, 0.66 * s);
  const barBotR = barTopR * 0.8;
  const dotR = Math.max(2.8, 0.74 * s);
  const exclamation =
    taperedBarPath(cx, TRI_H * 0.22, TRI_H * 0.68, barTopR, barBotR) + circlePath(cx, TRI_H * 0.825, dotR);

  const gap = 0.9 * s;
  const thick = 0.6 * s;
  const ux = (TRI_W - UNDERLINE_W) / 2;
  const underline = roundRectPath(ux, TRI_H + gap, UNDERLINE_W, thick, thick * 0.3);

  return {
    triangle,
    exclamation,
    underline,
    box: { x: 0, y: 0, w: TRI_W, h: TRI_H },
    boxWithUnderline: { x: ux, y: 0, w: UNDERLINE_W, h: TRI_H + gap + thick },
  };
};

const DEFAULT_PATHS = buildWarningIconPaths();
/** SVG path strings at the default stroke ratio (icon units, see header). */
export const WARNING_TRIANGLE_PATH = DEFAULT_PATHS.triangle;
export const WARNING_EXCLAMATION_PATH = DEFAULT_PATHS.exclamation;
export const WARNING_UNDERLINE_PATH = DEFAULT_PATHS.underline;
/** viewBox ("x y w h") of the default icon with the underline, and without it. */
export const WARNING_ICON_VIEWBOX = (() => {
  const b = DEFAULT_PATHS.boxWithUnderline;
  return `${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)}`;
})();
export const WARNING_ICON_VIEWBOX_NO_UNDERLINE = `0 0 ${TRI_W} ${TRI_H}`;

type Layout = { W: number; H: number; scale: number; ox: number; oy: number; box: WarningIconPaths["box"] };

const layout = (sizePx: number, withUnderline: boolean, padding: number, strokeRatio: number): Layout => {
  const p = buildWarningIconPaths(strokeRatio);
  const box = withUnderline ? p.boxWithUnderline : p.box;
  const pad = Math.max(0, padding) * sizePx;
  const W = Math.max(8, Math.round(sizePx));
  const scale = (W - 2 * pad) / box.w;
  const H = Math.max(8, Math.round(box.h * scale + 2 * pad));
  return { W, H, scale, ox: pad - box.x * scale, oy: (H - box.h * scale) / 2 - box.y * scale, box };
};

/**
 * Texture width / height for the given options (use it to size the plane: planeW = planeH * aspect).
 * Exact for a texture of that sizePx; the value is also stored on texture.userData.aspect.
 */
export const warningIconAspect = (
  opts: { withUnderline?: boolean; padding?: number; strokeRatio?: number; sizePx?: number } = {},
): number => {
  const l = layout(
    opts.sizePx ?? 1024,
    opts.withUnderline ?? true,
    opts.padding ?? WARNING_ICON_DEFAULT_PADDING,
    opts.strokeRatio ?? WARNING_ICON_DEFAULT_STROKE,
  );
  return l.W / l.H;
};

/** Plane width / height for the default icon (with underline, default padding). */
export const WARNING_ICON_ASPECT = warningIconAspect();
/** Plane width / height for the default icon without the underline. */
export const WARNING_ICON_ASPECT_NO_UNDERLINE = warningIconAspect({ withUnderline: false });

export type WarningIconUserData = {
  aspect: number; // width / height of the texture
  /** The triangle's outer box in UV space (u right, v UP as in three), for aligning/anchoring. */
  triangleUV: { u0: number; v0: number; u1: number; v1: number };
  /** Centre of the triangle in UV space (v up). */
  triangleCenterUV: { u: number; v: number };
};

export const makeWarningIconTexture = (opts: {
  sizePx: number; // texture width in px (render at 2x the on-screen width)
  color?: string;
  strokeRatio?: number; // stroke width / triangle width, default 0.07
  withUnderline?: boolean; // default true
  padding?: number; // transparent margin per side as a fraction of sizePx, default 0.08
  withExclamation?: boolean; // default true (off for far-defocused icons: a blurred "!" turns into a bow-tie blob)
  glow?: number; // alpha (0..1) of a soft red halo drawn under the icon ("over", not additive: no violet fringe)
  glowRadius?: number; // halo blur radius as a fraction of the texture width (default 0.022)
  core?: string; // colour of a hot inner core along the stroke centre (eroded copy of the shape)
}): CanvasTexture => {
  const color = opts.color ?? WARNING_ICON_DEFAULT_COLOR;
  const strokeRatio = opts.strokeRatio ?? WARNING_ICON_DEFAULT_STROKE;
  const withUnderline = opts.withUnderline ?? true;
  const padding = opts.padding ?? WARNING_ICON_DEFAULT_PADDING;
  const paths = buildWarningIconPaths(strokeRatio);
  const L = layout(opts.sizePx, withUnderline, padding, strokeRatio);

  const cv = createCanvas(L.W, L.H);
  const g = get2d(cv);
  const withExcl = opts.withExclamation ?? true;
  const draw = () => {
    g.save();
    g.setTransform(L.scale, 0, 0, L.scale, L.ox, L.oy);
    g.fillStyle = color;
    g.fill(new Path2D(paths.triangle), "evenodd");
    if (withExcl) g.fill(new Path2D(paths.exclamation));
    if (withUnderline) g.fill(new Path2D(paths.underline));
    g.restore();
  };
  if (opts.glow && opts.glow > 0) {
    g.save();
    g.filter = `blur(${(L.W * (opts.glowRadius ?? 0.022)).toFixed(2)}px)`;
    g.globalAlpha = Math.min(1, opts.glow);
    draw();
    g.restore();
  }
  draw();
  if (opts.core) {
    // hot core: the shape eroded to about the middle 45% of the stroke (blurred alpha, high threshold)
    const tmp = createCanvas(L.W, L.H);
    const t = get2d(tmp);
    t.filter = `blur(${(strokeRatio * TRI_W * L.scale * 0.22).toFixed(2)}px)`;
    t.save();
    t.setTransform(L.scale, 0, 0, L.scale, L.ox, L.oy);
    t.fillStyle = "#fff";
    t.fill(new Path2D(paths.triangle), "evenodd");
    if (withExcl) t.fill(new Path2D(paths.exclamation));
    t.restore();
    const d = t.getImageData(0, 0, L.W, L.H);
    const c = opts.core.replace("#", "");
    const cr = parseInt(c.slice(0, 2), 16);
    const cg = parseInt(c.slice(2, 4), 16);
    const cb = parseInt(c.slice(4, 6), 16);
    for (let i = 0; i < d.data.length; i += 4) {
      const a = d.data[i + 3] / 255;
      const k = Math.min(1, Math.max(0, (a - 0.8) / 0.15));
      d.data[i] = cr;
      d.data[i + 1] = cg;
      d.data[i + 2] = cb;
      d.data[i + 3] = Math.round(255 * k * k * (3 - 2 * k));
    }
    t.filter = "none";
    t.putImageData(d, 0, 0);
    g.drawImage(tmp, 0, 0);
  }

  const tex = finishTexture(cv);
  const x0 = L.ox / L.W;
  const x1 = (L.ox + TRI_W * L.scale) / L.W;
  const yTop = L.oy / L.H;
  const yBot = (L.oy + TRI_H * L.scale) / L.H;
  const ud: WarningIconUserData = {
    aspect: L.W / L.H,
    triangleUV: { u0: x0, u1: x1, v0: 1 - yBot, v1: 1 - yTop },
    triangleCenterUV: { u: (x0 + x1) / 2, v: 1 - (yTop + yBot) / 2 },
  };
  tex.userData = ud;
  tex.name = "warningIcon";
  return tex;
};
