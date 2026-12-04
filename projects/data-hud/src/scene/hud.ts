import { BOARD, Palette } from "../config";
import { mulberry32 } from "../random";

// Procedural HUD board.  A seeded layout of modules (node graphs, bar charts,
// horizontal bar lists, number columns, gauges, polygon networks, area charts,
// dot fields, translucent panels, label strips) is placed on a grid of cells,
// then drawn tile by tile into canvases.  Everything is a pure function of the
// seed, so every tile is identical on every render.

export type Module = {
  kind: "nodes" | "bars" | "hbars" | "text" | "gauges" | "poly" | "area" | "dots" | "panel" | "strip";
  x: number; // cell coordinates (board space, y up)
  y: number;
  w: number;
  h: number;
  seed: number;
};

const SIZES: Record<Module["kind"], [number, number][]> = {
  nodes: [[5, 4], [6, 5], [4, 4]],
  bars: [[5, 2], [6, 2], [4, 2], [3, 1]],
  hbars: [[3, 4], [4, 3], [3, 3]],
  text: [[2, 4], [3, 5], [2, 3]],
  gauges: [[3, 2], [4, 2], [4, 3], [5, 3]],
  poly: [[4, 3], [3, 3]],
  area: [[6, 2], [5, 2]],
  dots: [[3, 3], [2, 3], [3, 2]],
  panel: [[2, 2], [3, 2], [2, 1], [4, 2], [1, 1]],
  strip: [[5, 1], [4, 1], [6, 1]],
};

const WEIGHTS: [Module["kind"], number][] = [
  ["nodes", 3.6],
  ["bars", 2.2],
  ["hbars", 2],
  ["text", 3],
  ["gauges", 1.8],
  ["poly", 1],
  ["area", 1.8],
  ["dots", 2.2],
  ["strip", 0.9],
];

export const layoutBoard = () => {
  const rnd = mulberry32(BOARD.seed);
  const W = BOARD.tilesX * BOARD.cellsPerTile;
  const H = BOARD.tilesY * BOARD.cellsPerTile;
  const occ = new Uint8Array(W * H);
  const mods: Module[] = [];
  const free = (x: number, y: number, w: number, h: number) => {
    if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (occ[j * W + i]) return false;
    return true;
  };
  const take = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) occ[j * W + i] = 1;
  };
  const total = WEIGHTS.reduce((a, b) => a + b[1], 0);
  for (let attempt = 0; attempt < 5000; attempt++) {
    let r = rnd() * total;
    let kind: Module["kind"] = "nodes";
    for (const [k, wgt] of WEIGHTS) {
      r -= wgt;
      if (r <= 0) {
        kind = k;
        break;
      }
    }
    const sz = SIZES[kind][Math.floor(rnd() * SIZES[kind].length)];
    const x = Math.floor(rnd() * W);
    const y = Math.floor(rnd() * H);
    if (free(x, y, sz[0], sz[1])) {
      take(x, y, sz[0], sz[1]);
      mods.push({ kind, x, y, w: sz[0], h: sz[1], seed: Math.floor(rnd() * 1e9) });
    }
  }
  // second pass: fill most remaining gaps with small modules (dense board, like the reference)
  const SMALL: [Module["kind"], number, number][] = [
    ["strip", 2, 1],
    ["strip", 3, 1],
    ["text", 1, 2],
    ["text", 2, 2],
    ["dots", 2, 2],
    ["dots", 1, 2],
    ["bars", 3, 1],
    ["hbars", 2, 2],
    ["nodes", 3, 3],
    ["gauges", 2, 1],
  ];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (occ[y * W + x] || rnd() < 0.25) continue;
      for (let t = 0; t < 6; t++) {
        const [kind, w, h] = SMALL[Math.floor(rnd() * SMALL.length)];
        if (free(x, y, w, h)) {
          take(x, y, w, h);
          mods.push({ kind, x, y, w, h, seed: Math.floor(rnd() * 1e9) });
          break;
        }
      }
    }
  }
  // translucent panels overlap other modules (drawn first, underneath)
  const panels: Module[] = [];
  for (let i = 0; i < W * H * 0.16; i++) {
    const sz = SIZES.panel[Math.floor(rnd() * SIZES.panel.length)];
    panels.push({ kind: "panel", x: Math.floor(rnd() * W), y: Math.floor(rnd() * H), w: sz[0], h: sz[1], seed: Math.floor(rnd() * 1e9) });
  }
  return [...panels, ...mods];
};

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const num = (r: () => number) => (r() * 900 + 20).toFixed(1);

/**
 * Draw the board region covered by one tile.  ctx is a canvas of
 * cellsPerTile * pxPerCell square; (tx, ty) the tile index.  Modules that
 * straddle tiles are drawn on each tile (clipped by the canvas), so tiles meet
 * without seams.  `glow` = true draws only the bright accents (for the emissive
 * glow layer); false draws the full board.
 */
export const drawTile = (ctx: CanvasRenderingContext2D, tx: number, ty: number, mods: Module[], pal: Palette, glow: boolean) => {
  const C = BOARD.pxPerCell;
  const N = BOARD.cellsPerTile;
  const S = N * C;
  ctx.save();
  ctx.fillStyle = glow ? "#000" : pal.board;
  ctx.fillRect(0, 0, S, S);
  // board coords -> canvas: x right, y up (canvas y down)
  ctx.translate(-tx * S, S + ty * S);
  ctx.scale(1, -1);

  const x0 = tx * N - 7;
  const x1 = (tx + 1) * N + 1;
  const y0 = ty * N - 6;
  const y1 = (ty + 1) * N + 1;

  // grid
  if (!glow) {
    ctx.strokeStyle = hexA(pal.grid, 0.75);
    ctx.lineWidth = C * 0.014;
    ctx.beginPath();
    for (let i = tx * N; i <= (tx + 1) * N; i++) {
      ctx.moveTo(i * C, ty * S);
      ctx.lineTo(i * C, (ty + 1) * S);
    }
    for (let j = ty * N; j <= (ty + 1) * N; j++) {
      ctx.moveTo(tx * S, j * C);
      ctx.lineTo((tx + 1) * S, j * C);
    }
    ctx.stroke();
  }
  // dots at grid intersections
  const dr = mulberry32(BOARD.seed ^ 0x55aa);
  const W = BOARD.tilesX * N;
  const H = BOARD.tilesY * N;
  for (let j = 0; j <= H; j++) {
    for (let i = 0; i <= W; i++) {
      const v = dr();
      const warm = dr() < 0.025;
      if (i < tx * N - 1 || i > (tx + 1) * N + 1 || j < ty * N - 1 || j > (ty + 1) * N + 1) continue;
      const col = warm ? pal.alert : pal.gridDot;
      if (glow && !warm && v > 0.35) continue;
      ctx.fillStyle = hexA(col, glow ? 0.9 : 0.85);
      ctx.beginPath();
      ctx.arc(i * C, j * C, C * (warm ? 0.03 : 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const m of mods) {
    if (m.x + m.w < x0 + 6 || m.x > x1 || m.y + m.h < y0 + 5 || m.y > y1) continue;
    const r = mulberry32(m.seed);
    const X = m.x * C;
    const Y = m.y * C;
    const Wd = m.w * C;
    const Hd = m.h * C;
    switch (m.kind) {
      case "panel":
        if (glow) break;
        ctx.fillStyle = hexA(pal.panel, 0.22 + r() * 0.3);
        ctx.fillRect(X + C * 0.04, Y + C * 0.04, Wd - C * 0.08, Hd - C * 0.08);
        break;
      case "nodes":
        drawNodes(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "bars":
        drawBars(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "hbars":
        drawHBars(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "text":
        if (!glow) drawText(ctx, X, Y, Wd, Hd, C, r, pal);
        break;
      case "gauges":
        drawGauges(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "poly":
        drawPoly(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "area":
        drawArea(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
      case "dots":
        if (!glow) drawDots(ctx, X, Y, Wd, Hd, C, r, pal);
        break;
      case "strip":
        drawStrip(ctx, X, Y, Wd, Hd, C, r, pal, glow);
        break;
    }
  }
  ctx.restore();
};

// text is drawn un-flipped
const label = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left") => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  ctx.font = `500 ${size}px "IBM Plex Mono"`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, 0, 0);
  ctx.restore();
};

const box = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, C: number, r: () => number, pal: Palette, glow: boolean) => {
  if (!glow) {
    ctx.fillStyle = hexA(pal.primary, 0.45);
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hexA(pal.primaryBright, 0.5);
    ctx.lineWidth = C * 0.012;
    ctx.strokeRect(x, y, w, h);
    label(ctx, num(r), x + w * 0.58, y + h * 0.5, h * 0.5, hexA(pal.text, 0.95), "center");
  } else {
    r();
  }
  // marker at the left end
  const warm = r() < 0.18;
  ctx.fillStyle = warm ? pal.accent : pal.primaryBright;
  if (glow) ctx.fillStyle = warm ? pal.accentBright : hexA(pal.primaryBright, 0.6);
  ctx.fillRect(x - h * 0.02, y + h * 0.2, h * 0.16, h * 0.6);
};

function drawNodes(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const hubs = 1 + Math.floor(r() * 2);
  for (let k = 0; k < hubs; k++) {
    const hx = X + W * (0.1 + r() * 0.3);
    const hy = Y + H * (0.15 + r() * 0.7);
    const n = 3 + Math.floor(r() * 4);
    const bw = C * 1.1;
    const bh = C * 0.36;
    for (let i = 0; i < n; i++) {
      const bx = X + W * (0.45 + r() * 0.4);
      const by = Y + H * ((i + 0.5) / n) * 0.9 + H * 0.03;
      if (!glow) {
        ctx.strokeStyle = hexA(pal.primaryBright, 0.55);
        ctx.lineWidth = C * 0.012;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(bx, by + bh / 2);
        ctx.stroke();
      }
      box(ctx, bx, by, bw, bh, C, r, pal, glow);
    }
    ctx.fillStyle = glow ? pal.primaryBright : pal.primaryBright;
    ctx.beginPath();
    ctx.arc(hx, hy, C * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBars(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = 18 + Math.floor(r() * 22);
  const bw = (W * 0.9) / n;
  let v = 0.3 + r() * 0.3;
  for (let i = 0; i < n; i++) {
    v = Math.max(0.08, Math.min(1, v + (r() - 0.45) * 0.35));
    const h = H * 0.7 * v;
    const warm = r() < 0.05;
    const x = X + W * 0.05 + i * bw;
    if (glow) {
      if (warm) {
        ctx.fillStyle = hexA(pal.accent, 0.85);
        ctx.fillRect(x, Y + H * 0.05 + h * 0.5, bw * 0.7, h * 0.5);
      } else if (v > 0.7) {
        ctx.fillStyle = hexA(pal.primaryBright, 0.5);
        ctx.fillRect(x, Y + H * 0.05 + h - C * 0.06, bw * 0.7, C * 0.06);
      }
      continue;
    }
    const g = ctx.createLinearGradient(0, Y, 0, Y + h);
    g.addColorStop(0, hexA(pal.primary, 0.5));
    g.addColorStop(1, hexA(warm ? pal.accent : pal.primaryBright, 0.95));
    ctx.fillStyle = g;
    ctx.fillRect(x, Y + H * 0.05, bw * 0.7, h);
  }
  if (!glow) {
    ctx.fillStyle = hexA(pal.primaryBright, 0.6);
    ctx.fillRect(X + W * 0.04, Y + H * 0.03, W * 0.92, C * 0.02);
  }
}

function drawHBars(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = 7 + Math.floor(r() * 8);
  const bh = (H * 0.9) / n;
  for (let i = 0; i < n; i++) {
    const len = W * (0.25 + r() * 0.65);
    const warm = r() < 0.06;
    const y = Y + H * 0.05 + i * bh;
    if (glow) {
      if (warm) {
        ctx.fillStyle = hexA(pal.accent, 0.9);
        ctx.fillRect(X + W * 0.22, y, len * 0.85, bh * 0.45);
      }
      continue;
    }
    ctx.fillStyle = hexA(warm ? pal.accent : pal.primary, warm ? 0.95 : 0.8);
    ctx.fillRect(X + W * 0.22, y, len * 0.85, bh * 0.55);
  }
  if (!glow) label(ctx, "DATA", X + W * 0.02, Y + H * 0.5, C * 0.16, hexA(pal.text, 0.8));
}

function drawText(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette) {
  const rows = Math.floor(H / (C * 0.17));
  const size = C * 0.11;
  for (let j = 0; j < rows; j++) {
    let s = "";
    const len = Math.floor((W / (size * 0.62)) * (0.5 + r() * 0.45));
    for (let k = 0; k < len; k++) s += r() < 0.18 ? " " : String.fromCharCode(48 + Math.floor(r() * (r() < 0.75 ? 10 : 2)));
    label(ctx, s, X + C * 0.05, Y + H - (j + 0.6) * C * 0.17, size, hexA(pal.text, 0.35 + r() * 0.45));
  }
}

function drawGauges(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = Math.max(1, Math.floor(W / (C * 1.6)));
  for (let i = 0; i < n; i++) {
    const cx = X + (i + 0.5) * (W / n);
    const cy = Y + H * 0.5;
    const R = Math.min(W / n, H) * 0.38;
    if (!glow) {
      ctx.strokeStyle = hexA(pal.primaryBright, 0.45);
      ctx.lineWidth = C * 0.012;
      for (const f of [1, 0.72]) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.lineWidth = C * 0.05;
      ctx.strokeStyle = hexA(pal.primaryBright, 0.8);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
    const a0 = r() * Math.PI * 2;
    ctx.strokeStyle = glow ? pal.accentBright : pal.accent;
    ctx.lineWidth = C * 0.05;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.45, a0, a0 + 0.6 + r() * 0.8);
    ctx.stroke();
    ctx.lineWidth = C * 0.03;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.86, a0 + 2, a0 + 2.4);
    ctx.stroke();
  }
}

function drawPoly(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = 5 + Math.floor(r() * 4);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.5;
    const rr = 0.3 + r() * 0.2;
    pts.push([X + W * (0.5 + Math.cos(a) * rr), Y + H * (0.5 + Math.sin(a) * rr)]);
  }
  if (!glow) {
    ctx.fillStyle = hexA(pal.primary, 0.12);
    ctx.strokeStyle = hexA(pal.gridDot, 0.6);
    ctx.lineWidth = C * 0.012;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const [x, y] of pts) {
    const warm = r() < 0.12;
    ctx.fillStyle = warm ? pal.accent : pal.gridDot;
    if (glow && !warm) continue;
    ctx.beginPath();
    ctx.arc(x, y, C * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArea(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = 40;
  let v = 0.3 + r() * 0.2;
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    v = Math.max(0.1, Math.min(0.95, v + (r() - 0.48) * 0.15));
    ys.push(v);
  }
  if (glow) return;
  const g = ctx.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, hexA(pal.primary, 0.05));
  g.addColorStop(1, hexA(pal.primary, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(X, Y);
  ys.forEach((yy, i) => ctx.lineTo(X + (i / n) * W, Y + yy * H));
  ctx.lineTo(X + W, Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hexA(pal.primaryBright, 0.7);
  ctx.lineWidth = C * 0.014;
  ctx.beginPath();
  ys.forEach((yy, i) => (i ? ctx.lineTo(X + (i / n) * W, Y + yy * H) : ctx.moveTo(X, Y + yy * H)));
  ctx.stroke();
}

function drawDots(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette) {
  const step = C * 0.07;
  for (let y = Y + step; y < Y + H; y += step) {
    for (let x = X + step; x < X + W; x += step) {
      if (r() < 0.45) continue;
      ctx.fillStyle = hexA(pal.primaryBright, 0.12 + r() * 0.35);
      ctx.fillRect(x, y, step * 0.45, step * 0.45);
    }
  }
}

function drawStrip(ctx: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, C: number, r: () => number, pal: Palette, glow: boolean) {
  const n = 3 + Math.floor(r() * 4);
  const bw = (W * 0.9) / n;
  for (let i = 0; i < n; i++) {
    const x = X + W * 0.05 + i * bw;
    if (!glow) {
      ctx.fillStyle = hexA(pal.primary, 0.35);
      ctx.fillRect(x, Y + H * 0.3, bw * 0.85, H * 0.4);
      label(ctx, num(r), x + bw * 0.5, Y + H * 0.5, H * 0.17, hexA(pal.text, 0.8), "center");
    } else {
      r();
    }
    // mostly blue tick marks; only some are amber (the reference keeps orange sparse)
    const warm = r() < 0.25;
    if (glow && !warm) continue;
    ctx.fillStyle = warm ? (glow ? pal.accentBright : pal.accent) : hexA(pal.primaryBright, 0.8);
    ctx.fillRect(x + bw * 0.04, Y + H * 0.32, bw * 0.05, H * 0.36);
  }
}
