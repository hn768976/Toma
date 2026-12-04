// Procedural HUD dashboard drawn with Canvas 2D.  The layout is generated once
// from a seed; drawFrame(t) redraws every widget for time t (seconds), so the
// texture is a pure function of the frame number.  The tile repeats
// seamlessly (rows and panels sum exactly to TILE units).
import {noise2D} from "@remotion/noise";
import {COLORS, LIFE, MESH, SEED, TILE, WIDGET_MIX, STROKE} from "./config";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Kind = keyof typeof WIDGET_MIX;
type Widget = {
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number[]; // per-widget random numbers
  on: [number, number][]; // visibility intervals (s)
  accent: string;
  label: string;
};
type Panel = {x: number; y: number; w: number; h: number; bg: boolean};

const rand = mulberry32(SEED);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const LABELS = ["DATA", "DOC", "NOV", "SYS", "NET", "LOAD", "RATE", "FLOW", "SYNC", "CORE", "AVG", "MAX"];

function weightedKind(): Kind {
  const entries = Object.entries(WIDGET_MIX) as [Kind, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let u = rand() * total;
  for (const [k, w] of entries) {
    u -= w;
    if (u <= 0) return k;
  }
  return entries[0][0];
}

function lifeIntervals(): [number, number][] {
  const out: [number, number][] = [];
  let t = -rand() * 8;
  while (t < 26) {
    const on = LIFE.onMin + rand() * (LIFE.onMax - LIFE.onMin);
    out.push([t, t + on]);
    t += on + LIFE.offMin + rand() * (LIFE.offMax - LIFE.offMin);
  }
  return out;
}

// ------------------------------------------------------------------ layout
export const PANELS: Panel[] = [];
export const WIDGETS: Widget[] = [];
(() => {
  const heights: number[] = [];
  let sum = 0;
  while (sum < TILE - 3.6) {
    const h = pick([2.4, 2.8, 3.2, 3.6]);
    heights.push(h);
    sum += h;
  }
  heights.push(TILE - sum);
  let y = 0;
  for (const rh of heights) {
    const widths: number[] = [];
    let ws = 0;
    while (ws < TILE - 4.6) {
      const w = pick([2.4, 2.8, 3.2, 3.6, 4.2, 4.6]);
      widths.push(w);
      ws += w;
    }
    widths.push(TILE - ws);
    let x = 0;
    for (const pw of widths) {
      const g = 0.05;
      const panel = {x: x + g, y: y + g, w: pw - 2 * g, h: rh - 2 * g, bg: rand() < 0.6};
      PANELS.push(panel);
      // 1 or 2 widgets per panel
      const split = panel.w > 3.4 && rand() < 0.75 ? "h" : panel.h > 2.7 && rand() < 0.5 ? "v" : "none";
      const cells =
        split === "h"
          ? [
              {x: panel.x, y: panel.y, w: panel.w / 2, h: panel.h},
              {x: panel.x + panel.w / 2, y: panel.y, w: panel.w / 2, h: panel.h},
            ]
          : split === "v"
            ? [
                {x: panel.x, y: panel.y, w: panel.w, h: panel.h / 2},
                {x: panel.x, y: panel.y + panel.h / 2, w: panel.w, h: panel.h / 2},
              ]
            : [panel];
      for (const c of cells) {
        if (rand() < 0.03) continue; // a few empty cells
        const pad = 0.12;
        const r: number[] = [];
        for (let i = 0; i < 24; i++) r.push(rand());
        WIDGETS.push({
          kind: weightedKind(),
          x: c.x + pad,
          y: c.y + pad,
          w: c.w - 2 * pad,
          h: c.h - 2 * pad,
          r,
          on: lifeIntervals(),
          accent: rand() < 0.07 ? COLORS.orange : rand() < 0.5 ? COLORS.cyan : rand() < 0.5 ? COLORS.blue : COLORS.teal,
          label: pick(LABELS),
        });
      }
      x += pw;
    }
    y += rh;
  }
})();

// ------------------------------------------------------------------ drawing
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

/** visibility (0..1) and time since the widget appeared */
function life(wd: Widget, t: number): {a: number; age: number} {
  for (const [s, e] of wd.on) {
    if (t >= s && t <= e + LIFE.fadeOut) {
      const a = Math.min(clamp01((t - s) / LIFE.fadeIn), 1 - clamp01((t - e) / LIFE.fadeOut));
      return {a, age: t - s};
    }
  }
  return {a: 0, age: 0};
}

export class Dashboard {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  base: HTMLCanvasElement;
  mesh: HTMLCanvasElement;
  D: number; // px per unit

  constructor(public density: number) {
    this.D = density;
    const size = Math.round(TILE * density);
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext("2d", {willReadFrequently: false})!;
    this.base = document.createElement("canvas");
    this.base.width = this.base.height = size;
    this.drawBase();
    this.mesh = document.createElement("canvas");
    this.mesh.width = this.mesh.height = size;
    this.drawMesh();
  }

  /** fine dark screen-door mesh laid over everything (static) */
  drawMesh() {
    const c = this.mesh.getContext("2d")!;
    const D = this.D;
    const step = MESH.step;
    c.fillStyle = MESH.color;
    c.globalAlpha = MESH.alpha;
    const lw = Math.max(1, MESH.line * D);
    for (let i = 0; i < Math.round(TILE / step); i++) {
      const v = i * step;
      c.fillRect(0, v * D, TILE * D, lw);
      c.fillRect(v * D, 0, lw, TILE * D);
    }
  }

  /** static layer: background, grid, panel boxes */
  drawBase() {
    const c = this.base.getContext("2d")!;
    const D = this.D;
    c.fillStyle = COLORS.background;
    c.fillRect(0, 0, this.base.width, this.base.height);
    // fine square grid
    c.strokeStyle = COLORS.grid;
    c.lineWidth = Math.max(1, 0.018 * D);
    c.globalAlpha = 0.55;
    const step = 0.4;
    c.beginPath();
    for (let v = 0; v <= TILE + 1e-6; v += step) {
      c.moveTo(v * D, 0);
      c.lineTo(v * D, TILE * D);
      c.moveTo(0, v * D);
      c.lineTo(TILE * D, v * D);
    }
    c.stroke();
    // dots at intersections
    c.globalAlpha = 0.9;
    c.fillStyle = COLORS.gridDot;
    const ds = Math.max(1, 0.035 * D);
    for (let y = 0; y <= TILE; y += step)
      for (let x = 0; x <= TILE; x += step) c.fillRect(x * D - ds / 2, y * D - ds / 2, ds, ds);
    // panels
    for (const p of PANELS) {
      if (p.bg) {
        c.globalAlpha = 0.6;
        c.fillStyle = COLORS.panel;
        c.fillRect(p.x * D, p.y * D, p.w * D, p.h * D);
      }
      c.globalAlpha = p.bg ? 0.35 : 0.15;
      c.strokeStyle = COLORS.panelEdge;
      c.lineWidth = Math.max(1, 0.022 * D);
      c.strokeRect(p.x * D, p.y * D, p.w * D, p.h * D);
    }
    c.globalAlpha = 1;
  }

  drawFrame(t: number) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(this.base, 0, 0);
    for (const wd of WIDGETS) {
      const {a, age} = life(wd, t);
      if (a <= 0.001) continue;
      c.save();
      // pop-in: a slight scale-up from the widget centre while it fades in
      const s = 0.9 + 0.1 * easeOut(age / LIFE.fadeIn);
      const D = this.D;
      c.setTransform(D * s, 0, 0, D * s, (wd.x + (wd.w * (1 - s)) / 2) * D, (wd.y + (wd.h * (1 - s)) / 2) * D);
      c.globalAlpha = a;
      DRAW[wd.kind](c, wd, t, age, this);
      c.restore();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(this.mesh, 0, 0);
  }

  /** text in unit space (font sizes in units, rendered crisply in pixels) */
  text(c: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center", weight = 400) {
    const m = c.getTransform();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const px = m.a * x + m.e;
    const py = m.d * y + m.f;
    c.font = `${weight} ${size * m.a}px Exo2`;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, px, py);
    c.restore();
  }
}

type DrawFn = (c: CanvasRenderingContext2D, wd: Widget, t: number, age: number, d: Dashboard) => void;
const grow = (age: number, dur = 0.9) => easeOut(age / dur);

function roundBar(c: CanvasRenderingContext2D, x: number, y0: number, y1: number, w: number) {
  c.lineCap = "round";
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y0);
  c.lineTo(x, Math.min(y0 - 0.001, y1));
  c.stroke();
}

const DRAW: Record<Kind, DrawFn> = {
  donut(c, wd, t, age, d) {
    const R = Math.min(wd.w, wd.h) * 0.42;
    const cx = wd.w / 2;
    const cy = wd.h / 2;
    const val = (0.35 + 0.55 * wd.r[0]) * grow(age, 1.2) + 0.04 * Math.sin(t * 0.8 + wd.r[1] * 6);
    c.lineWidth = (R * 0.09) * STROKE;
    c.strokeStyle = COLORS.deepBlue;
    c.globalAlpha *= 0.9;
    c.beginPath();
    c.arc(cx, cy, Math.max(0, R), 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = wd.accent;
    c.lineCap = "round";
    c.beginPath();
    c.arc(cx, cy, Math.max(0, R), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * val);
    c.stroke();
    c.lineWidth = (R * 0.03) * STROKE;
    c.strokeStyle = COLORS.blue;
    c.beginPath();
    c.arc(cx, cy, Math.max(0, R * 0.72), 0, Math.PI * 2);
    c.stroke();
    d.text(c, String(Math.round(val * 100)), cx, cy, R * 0.62, COLORS.label, "center", 300);
    d.text(c, wd.label, cx, cy - R * 1.18, R * 0.2, COLORS.label);
  },
  arcs(c, wd, t, age, d) {
    const R = Math.min(wd.w, wd.h) * 0.45;
    const cx = wd.w / 2;
    const cy = wd.h / 2;
    const cols = [COLORS.cyan, COLORS.orange, COLORS.blue];
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const rr = R * (1 - i * 0.2);
      const len = (0.35 + 0.5 * wd.r[i]) * grow(age, 1 + i * 0.2);
      const st = wd.r[i + 3] * Math.PI * 2 + t * (0.15 + 0.1 * i) * (i % 2 ? -1 : 1);
      c.lineWidth = (R * (i === 0 ? 0.05 : 0.035)) * STROKE;
      c.strokeStyle = cols[i];
      c.beginPath();
      c.arc(cx, cy, Math.max(0, rr), st, st + Math.PI * 2 * len);
      c.stroke();
    }
    c.lineWidth = (R * 0.02) * STROKE;
    c.strokeStyle = COLORS.deepBlue;
    c.beginPath();
    c.arc(cx, cy, Math.max(0, R * 1.12), 0, Math.PI * 2);
    c.stroke();
    d.text(c, wd.label, cx, cy, R * 0.34, COLORS.label, "center", 300);
  },
  bars(c, wd, t, age) {
    const n = 7 + Math.floor(wd.r[0] * 7);
    const bw = (wd.w / n) * 0.2;
    const g = grow(age, 1.0);
    for (let i = 0; i < n; i++) {
      const hv = (0.25 + 0.7 * Math.abs(Math.sin(wd.r[1] * 20 + i * 1.7))) * (0.85 + 0.15 * Math.sin(t * 1.3 + i));
      const x = (i + 0.5) * (wd.w / n);
      const orange = wd.accent === COLORS.orange && i === Math.floor(wd.r[2] * n);
      c.strokeStyle = orange ? COLORS.orange : i % 3 === 0 ? COLORS.cyan : COLORS.blue;
      roundBar(c, x, wd.h - bw / 2, wd.h - bw / 2 - hv * g * (wd.h - bw), bw);
    }
    c.globalAlpha *= 0.6;
    c.strokeStyle = COLORS.label;
    c.lineWidth = (0.02) * STROKE;
    c.setLineDash([0.06, 0.08]);
    c.beginPath();
    c.moveTo(0, wd.h * 0.2);
    c.lineTo(wd.w, wd.h * 0.12);
    c.stroke();
    c.setLineDash([]);
  },
  mountains(c, wd, t, age) {
    const n = 5 + Math.floor(wd.r[0] * 4);
    const g = grow(age, 1.0);
    const cols = [COLORS.cyan, COLORS.blue, COLORS.teal, COLORS.deepBlue, COLORS.orange, COLORS.violet];
    const peaks: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const px = ((i + 0.5) / n) * wd.w;
      const hv = (0.35 + 0.6 * wd.r[(i + 1) % 24]) * (0.9 + 0.1 * Math.sin(t * 0.9 + i)) * g;
      peaks.push([px, wd.h - hv * wd.h]);
      const half = (wd.w / n) * (0.9 + 0.6 * wd.r[(i + 7) % 24]);
      c.fillStyle = cols[(i + Math.floor(wd.r[9] * 6)) % (wd.accent === COLORS.orange ? 6 : 5)];
      c.globalAlpha = Math.min(1, c.globalAlpha) * 0.85;
      c.beginPath();
      c.moveTo(px - half, wd.h);
      c.lineTo(px, wd.h - hv * wd.h);
      c.lineTo(px + half, wd.h);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = Math.min(1, c.globalAlpha / 0.85);
    c.strokeStyle = COLORS.cyan;
    c.lineWidth = (0.02) * STROKE;
    c.beginPath();
    peaks.forEach(([x, y], i) => (i ? c.lineTo(x, y - 0.12) : c.moveTo(x, y - 0.12)));
    c.stroke();
    c.fillStyle = COLORS.cyan;
    for (const [x, y] of peaks) {
      c.beginPath();
      c.arc(x, y - 0.12, Math.max(0, 0.04), 0, Math.PI * 2);
      c.fill();
    }
  },
  lines(c, wd, t, age) {
    const g = grow(age, 1.2);
    const n = 9;
    const series = wd.accent === COLORS.orange ? [COLORS.orange, COLORS.cyan] : [COLORS.cyan, COLORS.blue];
    series.forEach((col, s) => {
      c.strokeStyle = col;
      c.lineWidth = (s ? 0.035 : 0.045) * STROKE;
      c.beginPath();
      const pts: [number, number][] = [];
      for (let i = 0; i <= n * g; i++) {
        const x = (i / n) * wd.w;
        const y = wd.h * (0.5 + 0.38 * noise2D(`l${wd.r[0]}${s}`, i * 0.22 + t * 0.15, s * 3));
        pts.push([x, y]);
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
      if (!s) {
        c.fillStyle = col;
        for (const [x, y] of pts) {
          c.beginPath();
          c.arc(x, y, Math.max(0, 0.045), 0, Math.PI * 2);
          c.fill();
        }
      }
    });
  },
  area(c, wd, t, age) {
    const g = grow(age, 1.0);
    const grad = c.createLinearGradient(0, 0, 0, wd.h);
    grad.addColorStop(0, COLORS.blue);
    grad.addColorStop(1, "rgba(40,70,180,0)");
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      c.moveTo(0, wd.h);
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * wd.w;
        const y =
          wd.h *
          (0.55 - 0.3 * g * (0.5 + 0.5 * Math.sin(i * 0.35 + wd.r[layer] * 9 + t * 0.6 * (layer ? -1 : 1))) * (layer ? 0.7 : 1));
        if (layer === 0 || i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      if (layer === 0) {
        c.lineTo(wd.w, wd.h);
        c.closePath();
        c.fillStyle = grad;
        c.fill();
      } else {
        // the top edge only (an open line, not an outline)
        c.strokeStyle = wd.accent === COLORS.orange ? COLORS.orange : COLORS.cyan;
        c.lineWidth = (0.03) * STROKE;
        c.stroke();
      }
    }
  },
  hbars(c, wd, t, age, d) {
    const n = 4 + Math.floor(wd.r[0] * 3);
    const g = grow(age, 1.0);
    const bh = (wd.h / n) * 0.14;
    for (let i = 0; i < n; i++) {
      const y = (i + 0.5) * (wd.h / n);
      const len = (0.3 + 0.65 * wd.r[i + 1]) * g * (0.92 + 0.08 * Math.sin(t + i));
      c.strokeStyle = i === n - 1 && wd.accent === COLORS.orange ? COLORS.orange : COLORS.cyan;
      c.lineCap = "round";
      c.lineWidth = bh;
      c.beginPath();
      c.moveTo(wd.w * 0.18, y);
      c.lineTo(wd.w * 0.18 + Math.max(0.01, len * wd.w * 0.8), y);
      c.stroke();
      d.text(c, String(10 + Math.floor(wd.r[i + 8] * 89)), wd.w * 0.08, y, bh * 0.9, COLORS.label, "center", 300);
    }
  },
  bell(c, wd, t, age) {
    const g = grow(age, 1.1);
    const grad = c.createLinearGradient(0, wd.h * 0.2, 0, wd.h);
    grad.addColorStop(0, COLORS.orange);
    grad.addColorStop(1, "rgba(242,132,60,0.15)");
    const mu = 0.5 + 0.08 * Math.sin(t * 0.5 + wd.r[0] * 5);
    c.beginPath();
    c.moveTo(0, wd.h);
    for (let i = 0; i <= 50; i++) {
      const x = i / 50;
      const y = wd.h - Math.exp(-Math.pow((x - mu) / 0.13, 2)) * wd.h * 0.85 * g;
      c.lineTo(x * wd.w, y);
    }
    c.lineTo(wd.w, wd.h);
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = COLORS.label;
    c.lineWidth = (0.02) * STROKE;
    c.beginPath();
    c.moveTo(0, wd.h);
    c.lineTo(wd.w, wd.h);
    c.stroke();
  },
  pie(c, wd, t, age) {
    const R = Math.min(wd.w, wd.h) * 0.4;
    const cols = [COLORS.cyan, COLORS.orange, COLORS.white, COLORS.blue, COLORS.teal];
    let a0 = t * 0.25 + wd.r[0] * 6;
    const g = grow(age, 1.0);
    c.lineWidth = R * 0.32;
    for (let i = 0; i < 5; i++) {
      const seg = (0.1 + 0.25 * wd.r[i + 1]) * g;
      c.strokeStyle = cols[i];
      c.beginPath();
      c.arc(wd.w / 2, wd.h / 2, Math.max(0, R * 0.75), a0, a0 + seg * Math.PI * 1.25);
      c.stroke();
      a0 += seg * Math.PI * 1.25 + 0.06;
    }
  },
  bubbles(c, wd, t, age, d) {
    const g = grow(age, 0.8);
    const R = Math.min(wd.w, wd.h) * 0.24;
    const cols = [COLORS.blue, COLORS.cyan, COLORS.deepBlue, COLORS.orange];
    for (let i = 0; i < 4; i++) {
      const ang = i * 1.7 + wd.r[0] * 6;
      const rr = R * (0.55 + 0.45 * wd.r[i + 1]) * g;
      const x = wd.w / 2 + Math.cos(ang) * R * 0.9;
      const y = wd.h / 2 + Math.sin(ang) * R * 0.7 + 0.05 * Math.sin(t + i);
      c.fillStyle = cols[i];
      c.globalAlpha = Math.min(1, c.globalAlpha) * 0.9;
      c.beginPath();
      c.arc(x, y, Math.max(0, rr), 0, Math.PI * 2);
      c.fill();
      d.text(c, `${Math.floor(10 + wd.r[i + 6] * 80)}%`, x, y, rr * 0.6, COLORS.label, "center", 500);
    }
  },
  wave(c, wd, t, age) {
    const n = 34 + Math.floor(wd.r[0] * 20);
    const g = grow(age, 0.8);
    const bw = (wd.w / n) * 0.3;
    const mid = wd.h * 0.6;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (wd.w / n);
      const up = Math.abs(noise2D(`w${wd.r[1]}`, i * 0.25, t * 0.8)) * wd.h * 0.55 * g + 0.04;
      const dn = Math.abs(noise2D(`v${wd.r[1]}`, i * 0.25, t * 0.8)) * wd.h * 0.3 * g + 0.02;
      c.fillStyle = COLORS.blue;
      c.fillRect(x - bw / 2, mid - up, bw, up);
      c.fillStyle = wd.accent === COLORS.orange || wd.r[5] < 0.4 ? COLORS.orange : COLORS.deepBlue;
      c.fillRect(x - bw / 2, mid, bw, dn);
    }
  },
  ticks(c, wd, t, age, d) {
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const y = (i + 0.5) * (wd.h / rows);
      d.text(c, wd.label, 0.05, y, 0.16, COLORS.label, "left", 400);
      const len = wd.w * (0.25 + 0.5 * Math.abs(Math.sin(wd.r[i] * 9 + t * 0.7))) * grow(age, 0.8);
      c.fillStyle = i % 2 ? COLORS.cyan : COLORS.blue;
      c.fillRect(wd.w * 0.38, y - 0.04, len * 0.6, 0.08);
    }
  },
};
