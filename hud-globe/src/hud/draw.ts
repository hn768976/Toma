// Financial HUD, drawn with Canvas 2D in design space (1920×1080) — every value is a
// pure function of time t (seconds) and the palette. Coordinates are measured on the
// reference (596×336) and scaled with K.
import { noise2D } from "@remotion/noise";
import { K, build, Palette, pairs, tableRows, ladder, times, steps, menu, chips } from "../config";
import { mulberry32 } from "../random";
import { look } from "../look";

const R = (v: number) => v * K;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp01(a)})`;
};

// appear: 0→1 over `dur`, with a short HUD flicker while switching on
const appear = (t: number, t0: number, dur = 0.35) => {
  const x = (t - t0) / dur;
  if (x <= 0) return 0;
  if (x >= 1.6) return 1;
  const flick = x < 1 ? (hash(Math.floor(t * 30) + t0 * 97) > 0.35 ? 1 : 0.35) : 1;
  return easeOut(x) * flick;
};

// ---------------------------------------------------------------- precomputed data
const rnd = mulberry32(4242);
const SERIES = Array.from({ length: 900 }, () => rnd());
let acc = 0.5;
const WALK = SERIES.map((v) => (acc = Math.min(0.95, Math.max(0.05, acc + (v - 0.5) * 0.12))));
const CANDLES = Array.from({ length: 400 }, (_, i) => {
  const o = 0.25 + 0.5 * WALK[(i * 2) % WALK.length];
  const c = Math.min(0.95, Math.max(0.05, o + (rnd() - 0.5) * 0.25));
  return { o, c, hi: Math.max(o, c) + rnd() * 0.1, lo: Math.min(o, c) - rnd() * 0.1 };
});
const BARS28 = Array.from({ length: 28 }, () => 0.2 + rnd() * 0.8);
const TABLE_VALS = tableRows.map(() => (0.2 + rnd() * 0.9).toFixed(2));

export type HudCtx = {
  ctx: CanvasRenderingContext2D;
  t: number;
  p: Palette;
};

const mono = (px: number) => `${px}px ShareTechMono`;
const sans = (px: number, w = 500) => `${w} ${px}px Rajdhani`;

// ---------------------------------------------------------------- primitives
const line = (c: CanvasRenderingContext2D, pts: [number, number][], prog = 1) => {
  // draws a polyline in ref px, revealed along its length by `prog`
  if (prog <= 0) return;
  const P = pts.map(([x, y]) => [R(x), R(y)] as [number, number]);
  let total = 0;
  const seg: number[] = [];
  for (let i = 1; i < P.length; i++) {
    const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    seg.push(l);
    total += l;
  }
  let left = total * clamp01(prog);
  c.beginPath();
  c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length && left > 0; i++) {
    const f = Math.min(1, left / seg[i - 1]);
    c.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f);
    left -= seg[i - 1];
  }
  c.stroke();
};

const arrowHead = (c: CanvasRenderingContext2D, x: number, y: number, ang: number, size: number) => {
  const s = R(size);
  c.beginPath();
  c.moveTo(R(x) + Math.cos(ang) * s, R(y) + Math.sin(ang) * s);
  c.lineTo(R(x) + Math.cos(ang + 2.5) * s, R(y) + Math.sin(ang + 2.5) * s);
  c.lineTo(R(x) + Math.cos(ang - 2.5) * s, R(y) + Math.sin(ang - 2.5) * s);
  c.closePath();
  c.fill();
};

const rect = (c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, fill?: string, stroke?: string) => {
  if (fill) {
    c.fillStyle = fill;
    c.fillRect(R(x0), R(y0), R(x1 - x0), R(y1 - y0));
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.strokeRect(R(x0), R(y0), R(x1 - x0), R(y1 - y0));
  }
};

const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(s, R(x), R(y));
};

// horizontal wipe clip from centre (mode "c") or left ("l")
const wipe = (c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, k: number, mode: "c" | "l" = "c") => {
  c.beginPath();
  if (mode === "c") {
    const cx = (x0 + x1) / 2,
      hw = ((x1 - x0) / 2) * k;
    c.rect(R(cx - hw), R(y0 - 2), R(hw * 2), R(y1 - y0 + 4));
  } else c.rect(R(x0 - 2), R(y0 - 2), R((x1 - x0) * k + 4), R(y1 - y0 + 4));
  c.clip();
};

// ---------------------------------------------------------------- the HUD
export const drawHud = ({ ctx: c, t, p }: HudCtx) => {
  const lw = look.hud.lineWidth;
  c.lineWidth = lw;
  c.lineCap = "butt";
  const A = look.hud.alpha;
  // faint panel fills are boosted by look.hud.fill; already-solid fills keep their alpha
  const fillA = (v: number) => Math.max(v, Math.min(v * look.hud.fill, 0.42));

  // ============ build-in wireframes: thin panel outlines, a long guide line and a marker arrive first
  {
    const frames: [number, number, number, number][] = [
      [110, 123, 495, 198],
      [50, 123, 108, 203],
      [372, 104, 458, 115],
      [113, 104, 215, 115],
    ];
    frames.forEach(([x0, y0, x1, y1], i) => {
      const k = appear(t, 0.45 + i * 0.08, 0.25) * (1 - clamp01((t - 2.4) / 0.8));
      if (k <= 0) return;
      c.strokeStyle = rgba(p.hud, 0.45 * k * A);
      c.lineWidth = lw * 0.8;
      c.strokeRect(R(x0), R(y0), R(x1 - x0), R(y1 - y0));
    });
    const gl = appear(t, 0.5, 0.3);
    if (gl > 0) {
      c.strokeStyle = rgba(p.hud, 0.5 * gl * A);
      line(c, [[37, 236], [37 + 250 * easeOut((t - 0.5) / 0.9), 236]]);
      c.fillStyle = rgba(p.hudBright, 0.7 * gl * A);
      arrowHead(c, 109, 119, 0, 3);
    }
  }

  // ============ central chart panel (110,123)-(495,198)
  {
    const k = easeOut((t - build.chart) / 0.6);
    const a = appear(t, build.chart, 0.3) * A;
    if (k > 0) {
      c.save();
      wipe(c, 110, 118, 500, 210, k);
      c.lineWidth = lw;
      rect(c, 110, 123, 495, 198, rgba(p.hudFill, fillA(0.1) * a), rgba(p.hud, 0.55 * a));
      // grid
      c.strokeStyle = rgba(p.hudDim, 0.55 * a);
      c.beginPath();
      for (let x = 137; x < 495; x += 36.5) {
        c.moveTo(R(x), R(123));
        c.lineTo(R(x), R(198));
      }
      for (let y = 135; y < 198; y += 12.5) {
        c.moveTo(R(110), R(y));
        c.lineTo(R(495), R(y));
      }
      c.stroke();
      // scrolling line chart (left part)
      const scroll = t * 9; // samples per second
      c.strokeStyle = rgba(p.hudBright, 0.8 * a);
      c.lineWidth = lw * 1.1;
      c.beginPath();
      const n = 70;
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(i + scroll) % WALK.length;
        const fr = (i + scroll) % 1;
        const v = WALK[idx] * (1 - fr) + WALK[(idx + 1) % WALK.length] * fr;
        const x = 118 + (i / (n - 1)) * 115;
        const y = 194 - v * 55 - (i / n) * 18;
        if (i === 0) c.moveTo(R(x), R(y));
        else c.lineTo(R(x), R(y));
      }
      c.stroke();
      // candlesticks (right part), new candle every 0.5 s
      const cs = Math.floor(t * 2);
      for (let i = 0; i < 34; i++) {
        const cd = CANDLES[(i + cs) % CANDLES.length];
        const x = 262 + i * 6.2;
        const base = 192,
          span = 52;
        const up = cd.c >= cd.o;
        c.strokeStyle = rgba(up ? p.hud : p.hudDim, 0.75 * a);
        c.lineWidth = lw * 0.8;
        c.beginPath();
        c.moveTo(R(x), R(base - cd.hi * span));
        c.lineTo(R(x), R(base - cd.lo * span));
        c.stroke();
        c.fillStyle = rgba(up ? p.hud : p.hudDim, (up ? 0.8 : 0.6) * a);
        const y0 = base - Math.max(cd.o, cd.c) * span,
          h = Math.max(0.8, Math.abs(cd.o - cd.c) * span);
        c.fillRect(R(x - 1.3), R(y0), R(2.6), R(h));
      }
      // time axis
      times.forEach((s, i) => text(c, s, 176 + i * 38.5 - 38.5, 205, sans(21, 500), rgba(p.text, 0.75 * a), "center"));
      c.restore();
    }
  }

  // ============ tabs (115..215, 110) and (375..455, 110)
  {
    const a = appear(t, build.tabs) * A;
    if (a > 0) {
      const pi = Math.floor(t / 3.2) % pairs.length;
      rect(c, 113, 104, 215, 115, rgba(p.hudFill, fillA(0.18) * a), rgba(p.hudDim, 0.8 * a));
      c.fillStyle = rgba(p.hudBright, 0.9 * a);
      c.fillRect(R(118), R(107.5), R(4), R(4));
      const q = (1.3354 + 0.0004 * noise2D("q", t * 0.6, 0)).toFixed(5);
      text(c, `${q}/${(Number(q) - 0.00002).toFixed(5)}`, 126, 109.6, mono(15), rgba(p.text, 0.55 * a));
      text(c, pairs[pi], 179, 109.6, sans(19, 600), rgba(p.hudBright, 0.95 * a));
      rect(c, 372, 104, 458, 115, rgba(p.hudFill, fillA(0.18) * a), rgba(p.hudDim, 0.8 * a));
      text(c, (0.8962 + 0.0003 * noise2D("q2", t * 0.6, 0)).toFixed(4) + "1", 378, 109.6, mono(15), rgba(p.text, 0.5 * a));
      text(c, pairs[(pi + 4) % pairs.length], 412, 109.6, sans(19, 600), rgba(p.hudBright, 0.95 * a));
      c.strokeStyle = rgba(p.hud, 0.5 * a);
      line(c, [
        [123, 119],
        [240, 119],
      ]);
    }
  }

  // ============ price ladder (463, 131..193)
  {
    const a = appear(t, build.ladder) * A;
    if (a > 0) {
      const hi = 2; // 8200 stays highlighted (as in the reference)
      ladder.forEach((v, i) => {
        const y = 131 + i * 6.85;
        const on = i === hi;
        if (on) rect(c, 462, y - 3, 501, y + 3.2, rgba(p.hudBright, 0.85 * a));
        text(c, `${v}.00000`, 464, y, mono(23), on ? rgba("#04140e", a) : rgba(p.text, 0.8 * a));
      });
    }
  }

  // ============ small numbers column over the globe (343, 126..173)
  {
    const a = appear(t, build.ladder + 0.3) * A;
    if (a > 0) {
      const vals = [750, 743, 700, 643];
      const ys = [126, 138, 150, 173];
      vals.forEach((v, i) => {
        const d = Math.round(3 * noise2D("n" + i, t * 0.8, i));
        const s = `0.00000${v + d}`;
        if (i === 1) {
          rect(c, 340, ys[i] - 3.4, 376, ys[i] + 3.4, rgba(p.hudFill, fillA(0.65) * a));
          c.fillStyle = rgba(p.hudBright, 0.8 * a);
          arrowHead(c, 336, ys[i], Math.PI, 3);
        }
        text(c, s, 343, ys[i], mono(16), rgba(i === 1 ? p.hudBright : p.text, 0.85 * a));
      });
    }
  }

  // ============ left table (50,123)-(108,203)
  {
    const k = easeOut((t - build.leftTable) / 0.5);
    const a = appear(t, build.leftTable) * A;
    if (k > 0) {
      c.save();
      wipe(c, 50, 120, 108, 206, k, "l");
      rect(c, 50, 123, 108, 204, rgba(p.hudFill, fillA(0.12) * a), rgba(p.hudDim, 0.7 * a));
      text(c, "▣  Exchange rates", 54, 127.5, sans(14), rgba(p.text, 0.55 * a));
      const act = Math.floor(t / 1.3) % tableRows.length;
      tableRows.forEach((r, i) => {
        const y = 135.5 + i * 7.4;
        if (i % 2 === 0) rect(c, 51, y - 3.3, 107, y + 3.3, rgba(p.hudFill, fillA(0.1) * a));
        if (i === act) rect(c, 51, y - 3.3, 52.2, y + 3.3, rgba(p.hudBright, 0.9 * a));
        text(c, r, 55, y, sans(13.5), rgba(p.text, (i === act ? 0.95 : 0.55) * a));
        text(c, TABLE_VALS[i], 76, y, mono(13), rgba(p.text, 0.55 * a));
        text(c, (1.1 + 0.4 * hash(i)).toFixed(4), 90, y, mono(12), rgba(p.hudDim, 0.9 * a));
      });
      c.restore();
    }
  }

  // ============ right table (524,133)-(574,190)
  {
    const a = appear(t, build.extras) * A;
    if (a > 0) {
      rect(c, 524, 133, 575, 190, rgba(p.hudFill, fillA(0.1) * a), rgba(p.hudDim, 0.6 * a));
      for (let i = 0; i < 7; i++) {
        const y = 139 + i * 7.3;
        if (i % 2 === 1) rect(c, 525, y - 3.2, 574, y + 3.2, rgba(p.hudFill, fillA(0.12) * a));
        text(c, tableRows[(i + 2) % tableRows.length], 527, y, sans(12.5), rgba(p.text, 0.45 * a));
        text(c, TABLE_VALS[(i + 3) % TABLE_VALS.length], 548, y, mono(12), rgba(p.text, 0.45 * a));
      }
    }
  }

  // ============ top bar-chart panel (123,55)-(253,92)
  {
    const a = appear(t, build.topBars) * A;
    const k = easeOut((t - build.topBars) / 0.6);
    if (a > 0) {
      rect(c, 123, 55, 253, 92, rgba(p.hudFill, fillA(0.08) * a), rgba(p.hudDim, 0.55 * a));
      c.strokeStyle = rgba(p.hudDim, 0.5 * a);
      for (const y of [62, 70, 78, 86]) line(c, [[127, y], [252, y]]);
      for (let i = 0; i < 5; i++) {
        const h = (0.55 + 0.4 * hash(i + 3) + 0.08 * noise2D("tb" + i, t * 0.4, 0)) * 32 * k;
        rect(c, 140 + i * 22, 90 - h, 152 + i * 22, 90, rgba(p.hudFill, fillA(0.55) * a), rgba(p.hud, 0.3 * a));
      }
      ["2019", "2020", "2021", "2022", "2023"].forEach((s, i) => text(c, s, 146 + i * 22, 95, sans(11), rgba(p.text, 0.4 * a), "center"));
    }
  }

  // ============ progress bar (226,25)-(411,40) + 0 / 100
  {
    const a = appear(t, build.progress) * A;
    if (a > 0) {
      const v = Math.round(69 * easeOut((t - build.progress) / 4.5) + clamp01((t - 8) / 8));
      rect(c, 226, 27, 411, 39, rgba(p.hudFill, fillA(0.12) * a), rgba(p.hudDim, 0.7 * a));
      rect(c, 227, 28, 227 + 1.83 * v, 38, rgba(p.hudFill, fillA(0.35) * a));
      text(c, `${v}%`, 320, 33, sans(18, 600), rgba(p.text, 0.85 * a), "center");
      text(c, "0", 232, 48, sans(17), rgba(p.text, 0.7 * a), "center");
      text(c, "100", 406, 48, sans(17), rgba(p.text, 0.7 * a), "center");
    }
  }

  // ============ step chevrons (349..509, 53..67)
  {
    const a = appear(t, build.steps) * A;
    if (a > 0) {
      const active = Math.min(steps.length - 1, Math.floor((t - build.steps) / 0.9));
      steps.forEach((s, i) => {
        const x = 349 + i * 26.5;
        const on = i <= active;
        const k = clamp01((t - build.steps - i * 0.08) / 0.2);
        if (k <= 0) return;
        c.fillStyle = rgba(on ? p.hudBright : p.hudDim, (on ? 0.6 : 0.45) * a * k);
        c.beginPath();
        c.moveTo(R(x), R(58));
        c.lineTo(R(x + 22), R(58));
        c.lineTo(R(x + 25), R(61.5));
        c.lineTo(R(x + 22), R(65));
        c.lineTo(R(x), R(65));
        c.lineTo(R(x + 3), R(61.5));
        c.closePath();
        c.fill();
        c.fillStyle = rgba("#000000", 0.5 * a * k);
        c.fillRect(R(x + 12), R(61), R(1), R(1));
        text(c, s, x + 12, 54, sans(14, 600), rgba(p.text, 0.75 * a * k), "center");
      });
      menu.forEach((m, i) => text(c, m, 382 + i * 27, 88, sans(11), rgba(p.text, 0.28 * a), "center"));
    }
  }

  // ============ donuts
  const donut = (x: number, y: number, r: number, w: number, t0: number, seed: number) => {
    const a = appear(t, t0) * A;
    if (a <= 0) return;
    const rot = t * 0.25 + seed;
    c.lineWidth = R(w);
    c.strokeStyle = rgba(p.hudDim, 0.75 * a);
    c.beginPath();
    c.arc(R(x), R(y), R(r), 0, Math.PI * 2);
    c.stroke();
    // saturated segments separated by dark gaps, with a faint glow
    const grow = easeOut((t - t0) / 0.8);
    const segs: [number, number, string][] = [
      [0.0, 0.43, p.hudBright],
      [0.47, 0.71, p.hud],
      [0.75, 0.9, p.hud],
    ];
    for (const [s0, s1, col] of segs) {
      const a0 = rot + Math.PI * 2 * s0 * grow,
        a1 = rot + Math.PI * 2 * s1 * grow;
      c.strokeStyle = rgba(col, 0.18 * a);
      c.lineWidth = R(w * 1.8);
      c.beginPath();
      c.arc(R(x), R(y), R(r), a0, a1);
      c.stroke();
      c.lineWidth = R(w);
      c.strokeStyle = rgba(col, 0.95 * a);
      c.beginPath();
      c.arc(R(x), R(y), R(r), a0, a1);
      c.stroke();
    }
    c.lineWidth = lw;
    c.strokeStyle = rgba(p.hud, 0.5 * a);
    c.beginPath();
    c.arc(R(x), R(y), R(r - w * 0.9), 0, Math.PI * 2);
    c.stroke();
  };
  donut(83, 88, 14, 4.6, build.leftDonut, 1.3);
  donut(526, 223, 13.5, 5.2, build.rightDonut, 4.1);

  // ============ connectors and arrows
  {
    c.lineWidth = lw * 1.25;
    const conn = (pts: [number, number][], t0: number, head = true, alpha = 0.8) => {
      const k = easeOut((t - t0) / 0.5);
      const a = appear(t, t0, 0.2) * A * alpha;
      if (k <= 0) return;
      c.strokeStyle = rgba(p.hud, a);
      line(c, pts, k);
      if (head && k >= 0.98) {
        const [x1, y1] = pts[pts.length - 1];
        const [x0, y0] = pts[pts.length - 2];
        c.fillStyle = rgba(p.hud, a);
        arrowHead(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), 3.2);
      }
    };
    conn([[58, 100], [58, 67], [72, 60]], build.connectors);
    conn([[97, 68], [117, 43], [143, 43]], build.connectors + 0.1, false);
    conn([[133, 39], [217, 39]], build.connectors + 0.2);
    conn([[449, 112], [463, 100], [513, 100], [534, 74]], build.connectors + 0.15);
    conn([[120, 210], [120, 150]], build.connectors + 0.3);
    conn([[68, 210], [120, 210]], build.connectors + 0.25, false);
    conn([[396, 211], [478, 211]], build.connectors + 0.35);
    conn([[463, 298], [483, 288], [516, 288], [520, 272]], build.bottom);
    conn([[452, 315], [470, 305], [505, 305], [518, 296]], build.bottom + 0.15);
    conn([[519, 197], [519, 122]], build.extras, true, 0.7);
    conn([[505, 210], [520, 197]], build.extras, false, 0.6);
    conn([[47, 271], [107, 271]], build.bottom, false, 0.9);
    conn([[123, 271], [243, 271]], build.bottom + 0.1, false, 0.9);
    conn([[142, 315], [463, 315]], build.bottom + 0.2, false, 0.55);
    conn([[304, 273], [304, 305], [312, 305]], build.bottom + 0.3, false, 0.8);
    conn([[2, 205], [12, 196]], build.extras + 0.1, true, 0.6);
    // big outline up-arrows
    const bigArrow = (x: number, y0: number, y1: number, t0: number) => {
      const k = easeOut((t - t0) / 0.5);
      const a = appear(t, t0) * A * 0.75;
      if (k <= 0) return;
      const top = y1 + (y0 - y1) * (1 - k);
      c.strokeStyle = rgba(p.hud, a);
      line(c, [[x - 2, y0], [x - 2, top + 7], [x - 7, top + 7], [x, top], [x + 7, top + 7], [x + 2, top + 7], [x + 2, y0]]);
    };
    bigArrow(526, 65, 27, build.extras);
    bigArrow(123, 173, 131, build.connectors + 0.4);
  }

  // ============ lower-left area-chart panel (75,218)-(238,255)
  {
    const k = easeOut((t - build.lowerPanel) / 0.6);
    const a = appear(t, build.lowerPanel) * A;
    if (k > 0) {
      c.save();
      wipe(c, 75, 216, 238, 258, k, "l");
      rect(c, 75, 218, 238, 255, rgba(p.hudFill, fillA(0.08) * a), rgba(p.hudDim, 0.6 * a));
      c.strokeStyle = rgba(p.hudDim, 0.4 * a);
      for (let x = 95; x < 238; x += 20) line(c, [[x, 219], [x, 254]]);
      const sc = t * 6;
      c.beginPath();
      c.moveTo(R(76), R(254));
      for (let i = 0; i <= 80; i++) {
        const idx = (Math.floor(i + sc) + 300) % WALK.length;
        const y = 252 - WALK[idx] * 14 - (i / 80) * 16;
        c.lineTo(R(76 + i * 2.02), R(y));
      }
      c.lineTo(R(238), R(254));
      c.closePath();
      c.fillStyle = rgba(p.hudFill, fillA(0.45) * a);
      c.fill();
      c.strokeStyle = rgba(p.hud, 0.85 * a);
      c.stroke();
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].forEach((s, i) => text(c, s, 85 + i * 20, 258.5, sans(10.5), rgba(p.text, 0.35 * a), "center"));
      c.restore();
    }
  }

  // ============ chips (384..489, 221)
  {
    chips.forEach((s, i) => {
      const a = appear(t, build.extras + 0.1 * i) * A;
      if (a <= 0) return;
      const x = 384 + i * 35.5;
      rect(c, x, 216.5, x + 32, 226, rgba(p.hudFill, fillA(0.22) * a), rgba(p.hudDim, 0.7 * a));
      text(c, s, x + 16, 220, sans(12.5, 600), rgba(p.text, 0.8 * a), "center");
      text(c, "change", x + 4, 224, sans(8.5), rgba(p.text, 0.35 * a));
    });
  }

  // ============ bar strip (336,233)-(491,263) + label bar
  {
    const a = appear(t, build.bottom) * A;
    if (a > 0) {
      rect(c, 336, 233, 491, 263, undefined, rgba(p.hudDim, 0.5 * a));
      BARS28.forEach((v, i) => {
        const h = clamp01(v + 0.25 * noise2D("bs" + i, t * 0.7, i)) * 26 * easeOut((t - build.bottom - i * 0.02) / 0.4);
        rect(c, 339 + i * 5.45, 262 - h, 342.2 + i * 5.45, 262, rgba(p.hudFill, fillA(0.35) * a), rgba(p.hudDim, 0.6 * a));
      });
      rect(c, 336, 265.5, 491, 270.5, rgba(p.hudFill, fillA(0.25) * a));
      text(c, `Updated ${Math.floor(9 + t / 60)}:${String(30 + Math.floor(t)).padStart(2, "0")}`, 413, 268, sans(10.5), rgba(p.text, 0.5 * a), "center");
    }
  }

  // ============ bottom bars (324..449, 283..310)
  {
    const a = appear(t, build.bottom + 0.2) * A;
    if (a > 0) {
      for (let i = 0; i < 8; i++) {
        const h = (0.35 + 0.6 * hash(i * 7.1) + 0.12 * noise2D("bb" + i, t * 0.5, 0)) * 25 * easeOut((t - build.bottom - 0.2 - i * 0.04) / 0.5);
        rect(c, 326 + i * 15.6, 309 - h, 334 + i * 15.6, 309, rgba(p.hudFill, fillA(0.55) * a), rgba(p.hud, 0.35 * a));
      }
    }
  }

  // ============ bottom-centre control panel (150,277)-(227,305) and small verticals
  {
    const a = appear(t, build.bottom + 0.35) * A;
    if (a > 0) {
      rect(c, 150, 277, 189, 303, rgba(p.hudFill, fillA(0.1) * a), rgba(p.hudDim, 0.6 * a));
      rect(c, 192, 277, 227, 303, rgba(p.hudFill, fillA(0.1) * a), rgba(p.hudDim, 0.6 * a));
      for (let i = 0; i < 3; i++) {
        rect(c, 154, 282 + i * 6, 185, 286 + i * 6, rgba(p.hudFill, fillA(0.25) * a));
        rect(c, 196, 282 + i * 6, 223, 286 + i * 6, rgba(p.hudFill, fillA(0.25) * a));
      }
      rect(c, 155, 299.5, 176, 303, rgba(p.hudBright, 0.75 * a));
      rect(c, 196, 299.5, 216, 303, undefined, rgba(p.hudDim, 0.8 * a));
      c.strokeStyle = rgba(p.hud, 0.75 * a);
      c.lineWidth = lw * 1.4;
      for (let i = 0; i < 3; i++) line(c, [[135 + i * 3, 281], [135 + i * 3, 305]]);
      c.lineWidth = lw;
    }
  }
};
