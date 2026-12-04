// Draws the sharp scene layer (everything except the background, bloom and lens)
// into a Canvas 2D context. Pure function of time `t` (seconds) and the camera.
import { noise3D } from "@remotion/noise";
import {
  bars,
  FLOOR_Y,
  BAR_OUTLINE,
  DOT_BELOW_TOP,
  DASH_CORNER,
  DASH_ZIGZAG_BARS,
  DASH_GHOST_OFFSET,
  DASH_GHOST_BARS,
  BAR_LIGHT_DELAY,
  BAR_LIGHT_TIME,
  PARTICLES_PER_KPX,
  timing,
  BAR_GRADIENT,
  DASH_START,
  arrowPts,
  ARROW_TIP,
  ARROW_WIDTH,
  ARROW_HEAD_LEN,
  ARROW_HEAD_W,
  palette,
  grid,
  labels,
  map as M,
  camera,
  DESIGN_W,
  DESIGN_H,
} from "../config";
import { look } from "../look";
import { mulberry32 } from "../random";
import { buildMap } from "./map";

export type Variant = "v1" | "v2";
type Layer = keyof typeof camera.parallax;
export type Xf = { s: number; ox: number; oy: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mixHex = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)),
    pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// ------------------------------------------------------------------ camera
export const layerXf = (variant: Variant, layer: Layer, t: number): Xf => {
  if (variant === "v1") return { s: 1, ox: 0, oy: 0 };
  const k = camera.parallax[layer];
  const p = easeInOutSine(clamp01((t - camera.moveStart) / (camera.moveEnd - camera.moveStart)));
  const z = camera.startZoom + (camera.endZoom - camera.startZoom) * p;
  const s = 1 + (z - 1) * k;
  const cx = DESIGN_W / 2 + (camera.endCenter[0] - DESIGN_W / 2) * p * k + camera.driftX * p * k;
  const cy = DESIGN_H / 2 + (camera.endCenter[1] - DESIGN_H / 2) * p * k;
  // screen = (design - c) * s + screenCentre
  return { s, ox: DESIGN_W / 2 - cx * s, oy: DESIGN_H / 2 - cy * s };
};

// ------------------------------------------------------------------ bar animation
const backOut = (x: number, over: number) => {
  // ease-out with a small overshoot that settles (damped)
  if (x >= 1) return 1;
  const e = 1 - Math.pow(1 - x, 3);
  const bump = Math.sin(Math.PI * Math.min(1, x * 1.25)) * over * Math.pow(x, 1.5);
  return e + bump * (1 - x) * 2.2;
};
export const barHeight = (i: number, t: number) => {
  const b = bars[i];
  const H = FLOOR_Y - b.top;
  const t0 = timing.barStarts[i];
  const x = (t - t0) / timing.barRise;
  if (x <= 0) return 0;
  return H * backOut(Math.min(1, x), timing.barOvershoot);
};

// particles: fixed per bar, generated once from a seed
type P = { u: number; v: number; r: number; a: number; ph: number; sp: number };
const particles: P[][] = bars.map((b, i) => {
  const rnd = mulberry32(1000 + i * 77);
  const w = b.x1 - b.x0,
    h = FLOOR_Y - b.top;
  const n = Math.round(((w * h) / 1000) * PARTICLES_PER_KPX);
  return Array.from({ length: n }, () => {
    const v = Math.pow(rnd(), 0.85); // spread over the whole height, slightly denser low
    return { u: rnd(), v, r: 1.4 + rnd() * 2.8, a: 0.45 + rnd() * 0.55, ph: rnd(), sp: 0.4 + rnd() * 1.4 };
  });
});

// ------------------------------------------------------------------ arrow geometry
const catmull = (pts: [number, number][], n: number) => {
  const out: [number, number][] = [];
  const P = [pts[0], ...pts, ARROW_TIP];
  const Q = [...P, ARROW_TIP];
  for (let i = 1; i < Q.length - 2; i++) {
    const [p0, p1, p2, p3] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]];
    for (let j = 0; j < n; j++) {
      const s = j / n,
        s2 = s * s,
        s3 = s2 * s;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * s + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * s2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * s3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * s + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3),
      ]);
    }
  }
  out.push(ARROW_TIP);
  return out;
};
const arrowCurve = catmull(arrowPts, 24);
const arrowLen: number[] = [0];
for (let i = 1; i < arrowCurve.length; i++) {
  const dx = arrowCurve[i][0] - arrowCurve[i - 1][0],
    dy = arrowCurve[i][1] - arrowCurve[i - 1][1];
  arrowLen.push(arrowLen[i - 1] + Math.hypot(dx, dy));
}
const ARROW_TOTAL = arrowLen[arrowLen.length - 1];

// offscreen layer for the map (re-used between frames; cleared every frame)
let mapCanvas: HTMLCanvasElement | null = null;
const mapLayer = (ctx: CanvasRenderingContext2D) => {
  const W = ctx.canvas.width,
    H = ctx.canvas.height;
  if (!mapCanvas || mapCanvas.width !== W || mapCanvas.height !== H) {
    mapCanvas = document.createElement("canvas");
    mapCanvas.width = W;
    mapCanvas.height = H;
  }
  const mc = mapCanvas.getContext("2d")!;
  mc.setTransform(1, 0, 0, 1, 0, 0);
  mc.clearRect(0, 0, W, H);
  return mc;
};

// ------------------------------------------------------------------ main draw
export const drawScene = (ctx: CanvasRenderingContext2D, t: number, variant: Variant, px: number) => {
  const W = ctx.canvas.width,
    H = ctx.canvas.height;
  // start every frame from the default 2D state, so nothing set while drawing the previous frame
  // (line caps, dashes, filters…) can leak into this one: a cold frame must equal a warm frame
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  ctx.miterLimit = 10;
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.shadowBlur = 0;
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, W, H);
  const use = (layer: Layer) => {
    const x = layerXf(variant, layer, t);
    ctx.setTransform(px * x.s, 0, 0, px * x.s, px * x.ox, px * x.oy);
    return x;
  };
  // one device pixel in design units for the current layer
  let dpx = 1 / px;

  // ---------------- grid hairlines
  {
    const x = use("grid");
    dpx = 1 / (px * x.s);
    ctx.lineWidth = Math.max(dpx, 0.9);
    for (const gx of grid.xs) {
      const g = ctx.createLinearGradient(0, 20, 0, 980);
      g.addColorStop(0, rgba(palette.grid, 0));
      g.addColorStop(0.35, rgba(palette.grid, look.gridOpacity));
      g.addColorStop(0.75, rgba(palette.grid, look.gridOpacity));
      g.addColorStop(1, rgba(palette.grid, 0));
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(gx, 20);
      ctx.lineTo(gx, 980);
      ctx.stroke();
    }
    for (const gy of grid.ys) {
      const g = ctx.createLinearGradient(80, 0, 1840, 0);
      g.addColorStop(0, rgba(palette.grid, 0));
      g.addColorStop(0.3, rgba(palette.grid, look.gridOpacity));
      g.addColorStop(0.7, rgba(palette.grid, look.gridOpacity));
      g.addColorStop(1, rgba(palette.grid, 0));
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(80, gy);
      ctx.lineTo(1840, gy);
      ctx.stroke();
    }
  }

  // ---------------- dotted map
  {
    const md = buildMap();
    use("map");
    // drawn into an offscreen layer, then blurred onto the frame (the map is behind the focus plane)
    const mc = mapLayer(ctx);
    mc.setTransform(ctx.getTransform());
    {
      const k = M.breathMin + (1 - M.breathMin) * (0.5 + 0.5 * Math.cos((2 * Math.PI * t) / M.breathPeriod));
      const [ax, ay] = M.breathAnchor;
      mc.translate(ax, ay);
      mc.scale(k, k);
      mc.translate(-ax, -ay);
    }
    const cxm = (M.x0 + M.x1) / 2,
      cym = (M.y0 + M.y1) / 2;
    const rx = (M.x1 - M.x0) * 0.55,
      ry = (M.y1 - M.y0) * 0.75;
    const d = md.dots;
    mc.fillStyle = palette.mapDot;
    for (let i = 0; i < d.length; i += 2) {
      const x = d[i],
        y = d[i + 1];
      const ex = (x - cxm) / rx,
        ey = (y - cym) / ry;
      const edge = clamp01(2.2 - Math.sqrt(ex * ex + ey * ey) * 2.0);
      // slow drifting bright patches (shimmer) + fine sparkle
      const n1 = noise3D("map-patch", x * 0.0042, y * 0.0062, t * 0.11);
      const n2 = noise3D("map-fine", x * 0.03, y * 0.03, t * 0.5);
      const patch = clamp01(0.45 + 0.95 * n1);
      // depth fade: the map dissolves into haze toward the left and the bottom
      const fadeL = clamp01((x - M.x0) / ((M.x1 - M.x0) * 0.38));
      const fadeB = clamp01((M.y1 + 30 - y) / ((M.y1 - M.y0) * 0.45));
      const a = look.mapOpacity * edge * (0.5 + 0.5 * fadeL) * (0.35 + 0.65 * fadeB) * (0.55 + 0.45 * patch) * (0.8 + 0.2 * n2);
      if (a < 0.01) continue;
      mc.globalAlpha = Math.min(1, a);
      mc.beginPath();
      mc.arc(x, y, M.dotRadius * (0.85 + 0.35 * patch), 0, Math.PI * 2);
      mc.fill();
    }
    mc.globalAlpha = 1;
    // coastline outline
    mc.save();
    const cg = mc.createRadialGradient(cxm, cym, 0, cxm, cym, rx * 1.05);
    cg.addColorStop(0, rgba(palette.mapCoast, look.coastOpacity));
    cg.addColorStop(0.85, rgba(palette.mapCoast, look.coastOpacity * 0.85));
    cg.addColorStop(1, rgba(palette.mapCoast, look.coastOpacity * 0.3));
    mc.strokeStyle = cg;
    mc.lineWidth = 1.1;
    mc.stroke(md.coast);
    mc.restore();
    const sc = ctx.getTransform().a;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = `blur(${(look.mapBlur * sc).toFixed(2)}px)`;
    ctx.drawImage(mc.canvas, 0, 0);
    ctx.restore();
  }

  // ---------------- small numeric labels
  {
    use("labels");
    ctx.font = `13px ShareTechMono`;
    ctx.textBaseline = "middle";
    for (const l of labels) {
      const ph = (t * 0.23 + l.blink) % 1;
      const on = ph < 0.62 ? 1 : 0.15;
      const nn = noise3D("lbl", l.x * 0.01, l.y * 0.01, t * 0.8);
      ctx.fillStyle = rgba(palette.label, look.labelOpacity * on * (0.75 + 0.25 * nn));
      ctx.fillText(l.text, l.x, l.y);
    }
  }

  // ---------------- bars
  const bx = use("bars");
  dpx = 1 / (px * bx.s);
  const Hmax = FLOOR_Y - bars[bars.length - 1].top;
  const dots: [number, number, number][] = [];
  const corners: [number, number][] = [];
  bars.forEach((b, i) => {
    const h = barHeight(i, t);
    if (h < 0.5) return;
    const w = b.x1 - b.x0;
    const top = FLOOR_Y - h;
    const s = Math.min(1, h / Hmax);
    // a bar rises dark and lights up shortly after (outline, glow point and cyan fill)
    const lit = clamp01((t - timing.barStarts[i] - BAR_LIGHT_DELAY) / BAR_LIGHT_TIME);
    // body gradient: measured profile of the tallest bar, compressed for shorter bars
    const gamma = Math.max(0.12, Math.pow(s, 0.9));
    const g = ctx.createLinearGradient(0, top, 0, FLOOR_Y);
    for (const [r, col] of BAR_GRADIENT) g.addColorStop(Math.min(1, Math.pow(r, 1 / gamma)), col);
    ctx.fillStyle = palette.barUnlit;
    ctx.fillRect(b.x0, top, w, h);
    ctx.globalAlpha = (0.2 + 0.8 * lit) * (0.12 + 0.88 * Math.pow(s, 1.4));
    ctx.fillStyle = g;
    ctx.fillRect(b.x0, top, w, h);
    ctx.globalAlpha = 1;
    // particles
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x0, top, w, h);
    ctx.clip();
    for (const p of particles[i]) {
      const H0 = FLOOR_Y - b.top;
      const y = FLOOR_Y - ((p.v * H0 + t * 6 * p.sp) % H0);
      if (y < top) continue;
      const x = b.x0 + p.u * w;
      const tw = 0.5 + 0.5 * Math.sin((t * p.sp * 2.2 + p.ph) * Math.PI * 2);
      const depth = (y - top) / Math.max(h, 1); // more visible in the dark lower part
      ctx.fillStyle = rgba(palette.particle, p.a * (0.35 + 0.65 * tw) * (0.15 + 0.85 * Math.pow(Math.min(1, depth * 1.05), 1.3)));
      ctx.fillRect(x - p.r / 2, y - p.r / 2, p.r, p.r);
    }
    ctx.restore();
    // outline: top + sides only (the reference has no bright bottom edge); sides fade near the floor
    const o = BAR_OUTLINE;
    const openRect = () => {
      ctx.beginPath();
      ctx.moveTo(b.x0 + o * 0.5, FLOOR_Y);
      ctx.lineTo(b.x0 + o * 0.5, top + o * 0.5);
      ctx.lineTo(b.x1 - o * 0.5, top + o * 0.5);
      ctx.lineTo(b.x1 - o * 0.5, FLOOR_Y);
    };
    const sideFade = (hex: string, a: number) => {
      const sg = ctx.createLinearGradient(0, top, 0, FLOOR_Y);
      sg.addColorStop(0, rgba(hex, a));
      sg.addColorStop(Math.max(0, 1 - 40 / Math.max(h, 1)), rgba(hex, a * 0.85));
      sg.addColorStop(1, rgba(hex, a * 0.25));
      return sg;
    };
    ctx.lineJoin = "miter";
    ctx.strokeStyle = sideFade(palette.outlineGlow, 0.32 * lit * (0.35 + 0.65 * s));
    ctx.lineWidth = o * 3.2;
    openRect();
    ctx.stroke();
    ctx.strokeStyle = lit < 1 ? sideFade(mixHex(palette.outlineUnlit, palette.outlineSide, lit), 0.75 + 0.25 * lit) : sideFade(palette.outlineSide, 0.75 + 0.25 * s);
    ctx.lineWidth = o;
    openRect();
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.outlineCore, lit * (0.3 + 0.7 * s));
    ctx.lineWidth = o * 0.55;
    ctx.beginPath();
    ctx.moveTo(b.x0 + o * 0.5, top + o * 0.5);
    ctx.lineTo(b.x1 - o * 0.5, top + o * 0.5);
    ctx.stroke();
    // dot position (follows the top)
    const dy = Math.min(DOT_BELOW_TOP, h * 0.5);
    dots.push([(b.x0 + b.x1) / 2, top + dy, clamp01(h / 12) * lit]);
    corners.push([b.x0 + DASH_CORNER[0], top + Math.min(DASH_CORNER[1], h * 0.5)]);
  });

  // ---------------- dashed connector (zig-zag over the first bars, straight after) + faint copy above
  if (dots.length > 1) {
    const path = (ox: number, oy: number, maxBars: number) => {
      ctx.beginPath();
      ctx.moveTo(DASH_START[0] + ox, DASH_START[1] + oy);
      ctx.lineTo(dots[0][0] + ox, dots[0][1] + oy);
      for (let i = 1; i < Math.min(dots.length, maxBars); i++) {
        if (dots[i][2] < 0.5) break; // the line reaches a bar once it has lit up
        if (i < DASH_ZIGZAG_BARS) ctx.lineTo(corners[i][0] + ox, corners[i][1] + oy);
        ctx.lineTo(dots[i][0] + ox, dots[i][1] + oy);
      }
    };
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = 0;
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = rgba(palette.dash, 0.5);
    path(DASH_GHOST_OFFSET[0], DASH_GHOST_OFFSET[1], DASH_GHOST_BARS);
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.dash, 0.95);
    path(0, 0, dots.length);
    ctx.stroke();
    ctx.restore();
  }
  // ---------------- star dots
  for (const [x, y, a] of dots) {
    const tw = 0.85 + 0.15 * Math.sin(t * 3.1 + x * 0.05);
    const R = 74 + 24 * (1 - Math.min(1, (FLOOR_Y - y) / 500));
    const rg = ctx.createRadialGradient(x, y, 0, x, y, R);
    rg.addColorStop(0, rgba("#bdeeff", 0.85 * a * tw));
    rg.addColorStop(0.08, rgba("#6fd2ff", 0.9 * a * tw));
    rg.addColorStop(0.22, rgba(palette.dotGlow, 0.72 * a * tw));
    rg.addColorStop(0.42, rgba(palette.dotGlow, 0.42 * a * tw));
    rg.addColorStop(0.65, rgba(palette.dotGlow, 0.12 * a * tw));
    rg.addColorStop(1, rgba(palette.dotGlow, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    // horizontal glare
    const hg = ctx.createLinearGradient(x - 22, 0, x + 22, 0);
    hg.addColorStop(0, rgba(palette.dotGlow, 0));
    hg.addColorStop(0.5, rgba("#bfefff", 0.3 * a));
    hg.addColorStop(1, rgba(palette.dotGlow, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(x - 22, y - 0.8, 44, 1.6);
    ctx.fillStyle = rgba("#ffffff", a);
    ctx.beginPath();
    ctx.arc(x, y, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------------- arrow
  {
    use("arrow");
    const p = clamp01((t - timing.arrowStart) / (timing.arrowEnd - timing.arrowStart));
    const pe = 1 - Math.pow(1 - p, 1.6); // fast start, eases into the head position
    if (pe > 0) {
      const L = ARROW_TOTAL * pe;
      let n = arrowLen.findIndex((v) => v >= L);
      if (n < 0) n = arrowLen.length - 1;
      const pts = arrowCurve.slice(0, n + 1);
      const front = pts[pts.length - 1];
      const prev = pts[Math.max(0, pts.length - 4)];
      let ang = Math.atan2(front[1] - prev[1], front[0] - prev[0]);
      if (pts.length < 4) ang = -0.05;
      const headBase: [number, number] = [front[0] - Math.cos(ang) * ARROW_HEAD_LEN * 0.6, front[1] - Math.sin(ang) * ARROW_HEAD_LEN * 0.6];
      // ribbon with width tapering from tail to head
      const ribbon = (wMul: number) => {
        const left: [number, number][] = [],
          right: [number, number][] = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(pts.length - 1, i + 1)];
          const tx = b[0] - a[0],
            ty = b[1] - a[1];
          const l = Math.hypot(tx, ty) || 1;
          const nx = -ty / l,
            ny = tx / l;
          const u = arrowLen[i] / ARROW_TOTAL;
          const w = (ARROW_WIDTH * wMul * (0.12 + 0.88 * Math.pow(u, 0.9))) / 2;
          const q = i === pts.length - 1 ? headBase : pts[i];
          left.push([q[0] + nx * w, q[1] + ny * w]);
          right.push([q[0] - nx * w, q[1] - ny * w]);
        }
        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (const q of left) ctx.lineTo(q[0], q[1]);
        for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
      };
      const tailX = arrowCurve[0][0];
      const grad = (color: string, a: number) => {
        const g = ctx.createLinearGradient(tailX, 0, ARROW_TIP[0], 0);
        g.addColorStop(0, rgba(color, 0));
        g.addColorStop(0.12, rgba(color, a * 0.3));
        g.addColorStop(0.3, rgba(color, a * 0.5));
        g.addColorStop(0.65, rgba(color, a * 0.9));
        g.addColorStop(1, rgba(color, a));
        return g;
      };
      // broad soft blue band under the tail (fades out toward the left end)
      {
        const tb = ctx.createLinearGradient(tailX, 0, tailX + (ARROW_TIP[0] - tailX) * 0.6, 0);
        tb.addColorStop(0, rgba(palette.arrowGlow, 0));
        tb.addColorStop(0.15, rgba(palette.arrowGlow, 0.22));
        tb.addColorStop(0.55, rgba(palette.arrowGlow, 0.16));
        tb.addColorStop(1, rgba(palette.arrowGlow, 0));
        const sc0 = ctx.getTransform().a;
        ctx.filter = `blur(${(9 * sc0).toFixed(2)}px)`;
        ctx.strokeStyle = tb;
        ctx.lineWidth = ARROW_WIDTH * 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        const nTail = Math.max(2, Math.floor(pts.length * 0.6));
        ctx.moveTo(pts[0][0], pts[0][1] + ARROW_WIDTH * 0.8);
        for (let i = 1; i < nTail; i++) ctx.lineTo(pts[i][0], pts[i][1] + ARROW_WIDTH * 0.8);
        ctx.stroke();
        ctx.filter = "none";
      }
      // very wide faint haze that lights the map around the arrow
      const sc = ctx.getTransform().a; // device px per design px
      ctx.filter = `blur(${(26 * sc).toFixed(2)}px)`;
      ctx.fillStyle = grad("#5cc6ff", 0.1);
      ribbon(9);
      ctx.fill();
      // wide soft cyan halo
      ctx.filter = `blur(${(7 * sc).toFixed(2)}px)`;
      ctx.fillStyle = grad(palette.arrowGlow, 0.34);
      ribbon(4.6);
      ctx.fill();
      ctx.filter = "none";
      // thin bright cyan core, white only toward the head
      ctx.fillStyle = grad(palette.arrowBody, 0.82);
      ribbon(1.0);
      ctx.fill();
      const cg2 = ctx.createLinearGradient(tailX, 0, ARROW_TIP[0], 0);
      cg2.addColorStop(0, rgba(palette.arrowCore, 0));
      cg2.addColorStop(0.7, rgba(palette.arrowCore, 0.0));
      cg2.addColorStop(0.9, rgba(palette.arrowCore, 0.75));
      cg2.addColorStop(1, rgba(palette.arrowCore, 1));
      ctx.fillStyle = cg2;
      ribbon(0.55);
      ctx.fill();
      // head
      const hl = ARROW_HEAD_LEN,
        hw = ARROW_HEAD_W / 2;
      const tip: [number, number] = [front[0] + Math.cos(ang) * hl * 0.4, front[1] + Math.sin(ang) * hl * 0.4];
      const bx2 = tip[0] - Math.cos(ang) * hl,
        by2 = tip[1] - Math.sin(ang) * hl;
      const nx = -Math.sin(ang),
        ny = Math.cos(ang);
      const headA = clamp01(pe * 6);
      ctx.fillStyle = rgba(palette.arrowGlow, 0.35 * headA);
      ctx.beginPath();
      ctx.moveTo(tip[0] + Math.cos(ang) * 4, tip[1] + Math.sin(ang) * 4);
      ctx.lineTo(bx2 + nx * (hw + 4), by2 + ny * (hw + 4));
      ctx.lineTo(bx2 - nx * (hw + 4), by2 - ny * (hw + 4));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(palette.arrowCore, headA);
      ctx.beginPath();
      ctx.moveTo(tip[0], tip[1]);
      ctx.lineTo(bx2 + nx * hw, by2 + ny * hw);
      ctx.lineTo(bx2 + Math.cos(ang) * hl * 0.22, by2 + Math.sin(ang) * hl * 0.22);
      ctx.lineTo(bx2 - nx * hw, by2 - ny * hw);
      ctx.closePath();
      ctx.fill();
      // arrival flash
      const fl = clamp01(1 - (t - timing.arrowEnd) / timing.headFlash) * (p >= 1 ? 1 : 0);
      const front2 = p >= 1 ? 1 : 0.35;
      const fr = 85;
      const fg = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], fr);
      fg.addColorStop(0, rgba("#e8fbff", 0.5 * Math.max(fl, 0.5 * front2)));
      fg.addColorStop(0.25, rgba(palette.arrowGlow, 0.22 * Math.max(fl, 0.55)));
      fg.addColorStop(1, rgba(palette.arrowGlow, 0));
      ctx.fillStyle = fg;
      ctx.fillRect(tip[0] - fr, tip[1] - fr, fr * 2, fr * 2);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  void dpx;
};
