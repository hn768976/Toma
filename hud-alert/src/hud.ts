import { FLICKER_GAMMA, FLICKER_SOURCE, FONTS_USED, FPS, LAYOUT, Palette, TIMING } from "./config";
import { ALERT_ENVELOPE, TRIANGLE_ENVELOPE } from "./flicker";
import { SURFACE } from "./look";

const SURFACE_PANEL_SHADE = SURFACE.panelShade;
import { hash, mulberry32 } from "./engine/rng";

const L = LAYOUT;
const E = L.extent;
const PPU = L.pxPerUnit;
export const TEX_W = Math.round((E.x1 - E.x0) * PPU);
export const TEX_H = Math.round((E.y1 - E.y0) * PPU);

/** Region redrawn every frame: readout, bars, dot matrix. */
export const DYN = { x0: 150, x1: 380, y0: -245, y1: 150 };
export const DYN_W = Math.round((DYN.x1 - DYN.x0) * PPU);
export const DYN_H = Math.round((DYN.y1 - DYN.y0) * PPU);

/** Code layer: tall tile that scrolls (repeats vertically). */
export const CODE = { x0: -230, x1: 250, y0: 0, y1: 920 };
export const CODE_W = Math.round((CODE.x1 - CODE.x0) * PPU);
export const CODE_H = Math.round((CODE.y1 - CODE.y0) * PPU);

type Ctx = CanvasRenderingContext2D;

const units = (ctx: Ctx, ox: number, oy: number) => ctx.setTransform(PPU, 0, 0, PPU, -ox * PPU, -oy * PPU);

const text = (ctx: Ctx, ox: number, oy: number, s: string, x: number, y: number, font: string, size: number, color: string, align: CanvasTextAlign = "left", baseline: CanvasTextBaseline = "alphabetic", tracking = 0, scaleX = 1, weight = 600) => {
  ctx.save();
  ctx.setTransform(scaleX, 0, 0, 1, 0, 0);
  ctx.font = `${font.includes("Mono") ? 400 : weight} ${Math.round(size * PPU)}px "${font}"`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (tracking) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${tracking * PPU}px`;
  ctx.fillText(s, ((x - ox) * PPU) / scaleX, (y - oy) * PPU);
  ctx.restore();
};

// --- original pseudo-code for the background layer ---------------------------------
const CODE_LINES = [
  "struct node_ctx *ctx = node_lookup(reg, id);",
  "if (!ctx)",
  "    return -ENODEV;",
  "",
  "/* Hold the lock while the table is rebuilt */",
  "spin_lock(&ctx->table_lock);",
  "ctx->nslots = round_up(count, SLOT_ALIGN);",
  "for (i = 0; i < ctx->nslots; i++) {",
  "    slot = &ctx->slots[i];",
  "    slot->state = SLOT_IDLE;",
  "    atomic_set(&slot->refs, 0);",
  "}",
  "spin_unlock(&ctx->table_lock);",
  "",
  "err = verify_checksum(ctx->hdr, ctx->len);",
  "if (err) {",
  "    report_fault(ctx, FAULT_CRC);",
  "    goto out_release;",
  "}",
  "else {",
  "    for (j = 0; j < ctx->nblocks; j++)",
  "        blk = load_block(ctx, j);",
  "    mark_ready(ctx);",
  "}",
  "",
  "static int scan_region(u32 base, u32 len)",
  "{",
  "    u32 off;",
  "    for (off = 0; off < len; off += PAGE)",
  "        probe_page(base + off);",
  "    return 0;",
  "}",
  "out_release:",
  "    release_ctx(ctx);",
  "    return err;",
  "/* watchdog: escalate if no ack */",
  "if (++ctx->misses > MAX_MISSES)",
  "    raise_alarm(ctx, ALARM_LEVEL_3);",
];

export const drawCode = (ctx: Ctx, pal: Palette) => {
  ctx.clearRect(0, 0, CODE_W, CODE_H);
  const c = L.code;
  const n = Math.floor((CODE.y1 - CODE.y0) / c.lineH);
  for (let i = 0; i < n; i++) {
    const base = CODE_LINES[i % CODE_LINES.length];
    const line = base && hash(i, 32) < 0.6 ? `${base}    /* ${["sync", "retry", "lock held", "stage 2", "verify", "flush"][i % 6]} */` : base;
    if (!line) continue;
    const a = 0.55 + 0.45 * hash(i, 31);
    ctx.globalAlpha = a;
    text(ctx, CODE.x0, CODE.y0, line, c.x0 + 8, CODE.y0 + (i + 0.7) * c.lineH, FONTS_USED.mono, c.size, pal.code);
  }
  ctx.globalAlpha = 1;
};

// --- static HUD: frame, rules, dashes, angled lines, dust ------------------------------
const panelPath = (ctx: Ctx, grow = 0) => {
  const p = L.panel;
  const t = L.topTab;
  const b = L.bottomTab;
  const x0 = p.x0 - grow, x1 = p.x1 + grow, y0 = p.y0 - grow, y1 = p.y1 + grow, k = p.chamfer;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + k);
  ctx.lineTo(x0 + k, y0);
  ctx.lineTo(t.x0, y0);
  ctx.lineTo(t.x0 + t.inset, y0 - t.height);
  ctx.lineTo(t.x1 - t.inset, y0 - t.height);
  ctx.lineTo(t.x1, y0);
  ctx.lineTo(x1 - k, y0);
  ctx.lineTo(x1, y0 + k);
  ctx.lineTo(x1, y1 - k);
  ctx.lineTo(x1 - k, y1);
  ctx.lineTo(b.x1, y1);
  ctx.lineTo(b.x1 - b.inset, y1 + b.height);
  ctx.lineTo(b.x0 + b.inset, y1 + b.height);
  ctx.lineTo(b.x0, y1);
  ctx.lineTo(x0 + k, y1);
  ctx.lineTo(x0, y1 - k);
  ctx.closePath();
};

export const drawStatic = (ctx: Ctx, pal: Palette) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, TEX_W, TEX_H);
  units(ctx, E.x0, E.y0);
  const p = L.panel;
  // panel interior: a faint dark glass (alpha darkens what is behind)
  panelPath(ctx);
  ctx.fillStyle = `rgba(0,0,0,${SURFACE_PANEL_SHADE})`;
  ctx.fill();
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = p.line;
  ctx.lineJoin = "miter";
  ctx.stroke();
  // rules inside the top and bottom edges
  ctx.lineWidth = 1.2;
  const rule = (xa: number, xb: number, y: number) => {
    ctx.beginPath();
    ctx.moveTo(xa, y);
    ctx.lineTo(xb, y);
    ctx.stroke();
  };
  rule(-128, -44, p.y0 + 7);
  rule(-120, -44, p.y0 + 12);
  rule(84, 146, p.y0 + 7);
  rule(84, 152, p.y0 + 12);
  rule(-118, -18, p.y1 - 8);
  rule(-110, -18, p.y1 - 3);
  rule(100, 150, p.y1 - 8);
  rule(40, 86, p.y1 + 4);
  ctx.fillStyle = pal.frame;
  for (const [x, y, r] of [[-150, p.y0 + 9, 2.4], [-142, p.y0 + 9, 2.4], [-140, p.y1 - 5, 2.4], [-132, p.y1 - 5, 2.4], [62, p.y1 + 10, 1.6]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // short dashes on the inner left edge
  for (let i = 0; i < 3; i++) ctx.fillRect(p.x0 + 6, -8 + i * 17, 3, 11);
  // outer angled HUD lines (top right and bottom right)
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(76, -260);
  ctx.lineTo(100, -150);
  ctx.lineTo(300, -146);
  ctx.lineTo(330, -128);
  ctx.moveTo(96, 260);
  ctx.lineTo(132, 114);
  ctx.lineTo(350, 92);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // dust and scratches on the glass, concentrated near the panel's upper left
  const rnd = mulberry32(90210);
  ctx.fillStyle = pal.dust;
  ctx.strokeStyle = pal.dust;
  for (let i = 0; i < 320; i++) {
    const cluster = rnd() < 0.5; // a soft round patch at the panel's top-left corner, the rest spread thinly
    const ang = rnd() * Math.PI * 2;
    const rad = 30 * Math.pow(rnd(), 1.4); // dense centre, feathered edge
    const cx = cluster ? -148 + Math.cos(ang) * rad : -175 + Math.pow(rnd(), 1.6) * 330;
    const cy = cluster ? -54 + Math.sin(ang) * rad * 0.75 : -105 + Math.pow(rnd(), 1.5) * 170;
    ctx.globalAlpha = cluster ? (0.25 + rnd() * 0.55) * (1 - (rad / 30) * 0.6) : 0.08 + rnd() * 0.22;
    if (rnd() < 0.8 || !cluster) {
      ctx.beginPath();
      ctx.arc(cx, cy, 0.25 + rnd() * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const a = rnd() * Math.PI;
      const len = 2 + rnd() * 6;
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

/** Glyph canvas covers only the panel area. */
export const GLY = { x0: -180, x1: 210, y0: -110, y1: 110 };
export const GLY_W = Math.round((GLY.x1 - GLY.x0) * PPU);
export const GLY_H = Math.round((GLY.y1 - GLY.y0) * PPU);

/**
 * Glyph masks, one channel each (white on black, opaque canvas):
 * R = ALERT, G = triangle, B = ALERT depth copy, A unused (=1).
 */
export const drawGlyphs = (canvas: HTMLCanvasElement) => {
  const W = canvas.width;
  const H = canvas.height;
  const layer = (fn: (c: Ctx) => void) => {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    fn(c);
    return c.getImageData(0, 0, W, H).data;
  };
  const a = L.alert;
  const tr = L.triangle;
  const drawAlert = (c: Ctx, dx: number, dy: number) => {
    text(c, GLY.x0, GLY.y0, "ALERT", a.x + dx, a.baseline + dy, FONTS_USED.alert, a.size, "#fff", "left", "alphabetic", a.tracking, a.scaleX, a.weight);
    // thin the strokes: outline the glyphs in black
    c.save();
    c.setTransform(a.scaleX, 0, 0, 1, 0, 0);
    c.font = `${a.weight} ${Math.round(a.size * PPU)}px "${FONTS_USED.alert}"`;
    (c as unknown as { letterSpacing: string }).letterSpacing = `${a.tracking * PPU}px`;
    c.strokeStyle = "#000";
    c.lineWidth = L.glyphThin * PPU;
    c.lineJoin = "round";
    c.strokeText("ALERT", ((a.x + dx - GLY.x0) * PPU) / a.scaleX, (a.baseline + dy - GLY.y0) * PPU);
    c.restore();
  };
  const drawTri = (c: Ctx, dx: number, dy: number) => {
    units(c, GLY.x0, GLY.y0);
    const x = tr.cx + dx, y = tr.cy + dy;
    c.strokeStyle = "#fff";
    c.fillStyle = "#fff";
    c.lineWidth = tr.stroke;
    c.lineJoin = "miter";
    c.beginPath();
    c.moveTo(x, y - tr.h / 2);
    c.lineTo(x + tr.w / 2, y + tr.h / 2);
    c.lineTo(x - tr.w / 2, y + tr.h / 2);
    c.closePath();
    c.stroke();
    c.fillRect(x - 2.2, y - 10, 4.4, 24);
    c.fillRect(x - 2.2, y + 19, 4.4, 5);
    c.setTransform(1, 0, 0, 1, 0, 0);
  };
  const ex = L.extrude;
  const r = layer((c) => drawAlert(c, 0, 0));
  const g = layer((c) => drawTri(c, 0, 0));
  const b = layer((c) => {
    drawAlert(c, ex.dx, ex.dy);
    drawTri(c, ex.dx, ex.dy);
  });
  const ctx = canvas.getContext("2d")!;
  const out = ctx.createImageData(W, H);
  for (let i = 0; i < out.data.length; i += 4) {
    out.data[i] = r[i];
    out.data[i + 1] = g[i];
    out.data[i + 2] = b[i];
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
};


// --- per-frame values (pure functions of the frame) ------------------------------------
const stepValue = (frame: number, seed: number, minHold: number, maxHold: number, value: (k: number) => number) => {
  let start = 0;
  for (let k = 0; ; k++) {
    const hold = minHold + Math.floor(hash(seed, k, 1) * (maxHold - minHold + 1));
    if (frame < start + hold) return { v: value(k), k, t: (frame - start) / hold, prev: k > 0 ? value(k - 1) : value(k), start };
    start += hold;
  }
};

export const alertLevel = (frame: number) => {
  if (FLICKER_SOURCE === "measured") return Math.pow(Math.min(1, ALERT_ENVELOPE[Math.min(frame, ALERT_ENVELOPE.length - 1)]), FLICKER_GAMMA.alert);
  const T = TIMING.alert;
  return stepValue(frame, T.seed, T.minHold, T.maxHold, (k) => {
    const u = hash(T.seed, k, 2);
    const w = hash(T.seed, k, 3);
    if (u < T.pFull) return 0.9 + 0.1 * w;
    if (u < T.pFull + T.pMid) return 0.5 + 0.35 * w;
    return 0.1 + 0.3 * w;
  }).v;
};

export const triangleLevel = (frame: number) => {
  if (FLICKER_SOURCE === "measured") return Math.pow(Math.min(1, TRIANGLE_ENVELOPE[Math.min(frame, TRIANGLE_ENVELOPE.length - 1)]), FLICKER_GAMMA.triangle);
  const T = TIMING.triangle;
  return stepValue(frame, T.seed, T.minHold, T.maxHold, (k) => (hash(T.seed, k, 2) < T.pFull ? 0.92 + 0.08 * hash(T.seed, k, 3) : T.dim)).v;
};

export const readout = (frame: number) => {
  const k = Math.floor(frame / TIMING.numberEveryFrames);
  const v = 10000 + Math.floor(hash(k, 5150) * 8999999) / 100;
  return v.toFixed(2);
};

const barLevel = (frame: number, col: number) => {
  const T = TIMING.bars;
  const s = stepValue(frame, T.seed + col * 17, T.minHold, T.maxHold, (k) => {
    const lo = [0.32, 0.22, 0.28][col];
    const hi = [0.78, 0.82, 0.72][col];
    return lo + (hi - lo) * hash(T.seed, col, k);
  });
  const blend = Math.min(1, (frame - s.start) / 2);
  return s.prev + (s.v - s.prev) * blend;
};

export const drawDynamic = (ctx: Ctx, pal: Palette, frame: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, DYN_W, DYN_H);
  units(ctx, DYN.x0, DYN.y0);
  // segmented bar meters
  const b = L.bars;
  const nSeg = Math.floor((b.y1 - b.y0 + b.segGap) / (b.segH + b.segGap));
  // tall translucent light bands behind each meter column
  ctx.fillStyle = pal.barBand;
  for (let col = 0; col < 4; col++) {
    const x = b.x0 + col * (b.colW + b.gap);
    ctx.globalAlpha = col === 3 ? b.bandAlpha * 0.6 : b.bandAlpha;
    ctx.fillRect(x - 2, b.bandTop, b.colW + 4, b.bandBottom - b.bandTop);
  }
  for (let col = 0; col < 4; col++) {
    const x = b.x0 + col * (b.colW + b.gap);
    const lvl = col < 3 ? barLevel(frame, col) : 0;
    const lit = Math.round(lvl * nSeg);
    for (let s = 0; s < nSeg; s++) {
      const y = b.y1 - (s + 1) * b.segH - s * b.segGap;
      const on = s < lit;
      ctx.fillStyle = on ? (col === 1 ? pal.barB : pal.barA) : pal.barTrack;
      ctx.globalAlpha = on ? 1 : col === 3 ? 0.4 : 0.65;
      ctx.fillRect(x, y, b.colW, b.segH);
    }
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

/** Bright per-frame layer: the readout and the data dots (they run hotter than the bars). */
export const DOTS = { x0: -30, y0: LAYOUT.dots.y0 - 4, x1: 204, y1: 110 };
export const DOTS_W = Math.round((DOTS.x1 - DOTS.x0) * PPU);
export const DOTS_H = Math.round((DOTS.y1 - DOTS.y0) * PPU);

export const drawDots = (ctx: Ctx, pal: Palette, frame: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, DOTS_W, DOTS_H);
  // readout in the top tab
  const n = L.number;
  text(ctx, DOTS.x0, DOTS.y0, readout(frame), n.cx, n.cy, FONTS_USED.mono, n.size, pal.number, "center", "middle", 0.6);
  units(ctx, DOTS.x0, DOTS.y0);
  const d = L.dots;
  const k = Math.floor(frame / TIMING.dotsEveryFrames);
  for (let i = 0; i < d.cols; i++) {
    for (let j = 0; j < d.rows; j++) {
      if (hash(i, j, 77) >= 0.62) continue;
      const v = hash(i, j, k, 78);
      const sparkle = v > 0.96; // a few near-white flecks per update
      ctx.fillStyle = sparkle ? pal.dust : pal.dots;
      ctx.globalAlpha = sparkle ? 0.55 : v < 0.3 ? 0.05 : 0.08 + 0.35 * v;
      ctx.fillRect(d.x0 + i * d.step, d.y0 + j * d.step, d.size, d.size);
    }
  }
  const d2 = L.dots2;
  ctx.fillStyle = pal.dots;
  for (let i = 0; i < d2.cols; i++) {
    for (let j = 0; j < d2.rows; j++) {
      if (hash(i, j, 79) >= 0.7) continue;
      const v = hash(i, j, k, 80);
      ctx.globalAlpha = v < 0.3 ? 0.05 : 0.08 + 0.3 * v;
      ctx.fillRect(d2.x0 + i * d2.step, d2.y0 + j * d2.step, d2.size, d2.size);
    }
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

export const codeScroll = (frame: number) => (L.code.scrollPerSecond * frame) / FPS;
