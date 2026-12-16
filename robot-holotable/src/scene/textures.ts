import * as THREE from "three";
import { PALETTE, SEED } from "../config";
import { mulberry32 } from "../rng";

// All textures are drawn procedurally on 2D canvases (no fonts, images or text:
// "text" is drawn as rounded bars), so every render is identical and self-contained.

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
};

const toTex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
};

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

// ---------------------------------------------------------------------------
// Dashboard hologram (generic project board: columns of cards, flow, charts)
// ---------------------------------------------------------------------------
export const makeDashboard = () => {
  const W = 2048;
  const H = 1180;
  const { c, ctx } = canvas(W, H);
  const rand = mulberry32(SEED + 11);
  // glass panel
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "rgba(40,150,210,0.5)");
  g.addColorStop(1, "rgba(20,105,170,0.46)");
  rr(ctx, 6, 6, W - 12, H - 12, 34);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(170,235,255,1)";
  ctx.stroke();
  // header
  ctx.fillStyle = "rgba(190,235,255,0.9)";
  rr(ctx, 300, 48, 250, 22, 11);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(50 + i * 34, 60, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W - 200 + i * 50, 60, 12, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(190,235,255,0.85)";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // sidebar
  ctx.fillStyle = "rgba(12,50,100,0.45)";
  rr(ctx, 30, 110, 230, H - 150, 20);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i === 0 ? "rgba(120,210,255,0.55)" : "rgba(170,220,255,0.75)";
    if (i === 0) {
      rr(ctx, 44, 132, 202, 46, 12);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(200,240,255,0.85)";
    ctx.beginPath();
    ctx.arc(74, 155 + i * 62, 11, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, 98, 147 + i * 62, 80 + rand() * 60, 16, 8);
    ctx.fill();
  }
  // card helper
  const card = (x: number, y: number, w: number, h: number, accent: string, rows: number) => {
    ctx.fillStyle = "rgba(20,70,120,0.8)";
    rr(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,200,255,0.55)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accent;
    rr(ctx, x + 22, y + 20, w * 0.42, 15, 7);
    ctx.fill();
    for (let r = 0; r < rows; r++) {
      const yy = y + 56 + r * 30;
      ctx.fillStyle = "rgba(170,215,250,0.6)";
      rr(ctx, x + 22, yy, (w - 60) * (0.45 + rand() * 0.5), 11, 5);
      ctx.fill();
    }
    // progress bar
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    rr(ctx, x + 22, y + h - 34, w - 44, 12, 6);
    ctx.fill();
    ctx.fillStyle = accent;
    rr(ctx, x + 22, y + h - 34, (w - 44) * (0.35 + rand() * 0.55), 12, 6);
    ctx.fill();
  };
  // three columns of task cards
  const cols = [
    { x: 300, accent: "#9fe6ff" },
    { x: 760, accent: "#f2b8d4" },
    { x: 1220, accent: "#7fd0ff" },
  ];
  for (const col of cols) {
    ctx.fillStyle = "rgba(10,40,85,0.5)";
    rr(ctx, col.x - 16, 110, 440, 520, 22);
    ctx.fill();
    ctx.fillStyle = "rgba(210,240,255,0.95)";
    rr(ctx, col.x, 128, 120, 18, 9);
    ctx.fill();
    ctx.fillStyle = col.accent;
    rr(ctx, col.x, 162, 408, 10, 5);
    ctx.fill();
    card(col.x, 196, 408, 190, col.accent, 3);
    card(col.x, 408, 408, 190, col.accent, 3);
  }
  // donut chart
  const cx = 1820;
  const cy = 260;
  const segs = [
    [0.0, 0.46, PALETTE.accentCyan],
    [0.46, 0.72, PALETTE.accentPink],
    [0.72, 0.9, PALETTE.accentYellow],
  ] as const;
  ctx.lineWidth = 34;
  for (const [a, b, colr] of segs) {
    ctx.strokeStyle = colr;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, -Math.PI / 2 + a * Math.PI * 2, -Math.PI / 2 + b * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(220,245,255,0.95)";
  rr(ctx, cx - 40, cy - 12, 80, 24, 12);
  ctx.fill();
  ctx.fillStyle = "rgba(14,52,104,0.72)";
  rr(ctx, 1690, 410, 300, 220, 16);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = [PALETTE.accentCyan, PALETTE.accentPink, PALETTE.accentYellow, "#9fd8ff"][i];
    ctx.beginPath();
    ctx.arc(1716, 448 + i * 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(190,230,255,0.75)";
    rr(ctx, 1740, 441 + i * 48, 120 + rand() * 100, 13, 6);
    ctx.fill();
  }
  // flow connectors
  ctx.strokeStyle = "rgba(150,225,255,0.95)";
  ctx.lineWidth = 5;
  const path = (pts: [number, number][]) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  };
  path([[504, 630], [504, 760], [900, 760]]);
  path([[964, 630], [964, 700]]);
  path([[1424, 630], [1424, 760], [1100, 760]]);
  path([[1000, 800], [1000, 900], [1300, 900]]);
  for (const [x, y] of [[1000, 760], [1150, 900], [504, 700]] as [number, number][]) {
    ctx.fillStyle = "rgba(20,70,130,1)";
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  card(300, 820, 400, 170, PALETTE.accentCyan, 2);
  card(760, 700, 230, 100, PALETTE.accentCyan, 0);
  // bar chart panel
  ctx.fillStyle = "rgba(14,52,104,0.72)";
  rr(ctx, 1320, 700, 670, 420, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,200,255,0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "rgba(210,240,255,0.9)";
  rr(ctx, 1350, 725, 190, 16, 8);
  ctx.fill();
  const bars = 14;
  const pts: [number, number][] = [];
  for (let i = 0; i < bars; i++) {
    const hgt = 60 + (i / bars) * 170 + rand() * 90;
    const x = 1370 + i * 43;
    const grad = ctx.createLinearGradient(0, 1080 - hgt, 0, 1080);
    grad.addColorStop(0, "rgba(225,245,255,1)");
    grad.addColorStop(1, "rgba(120,210,255,0.3)");
    ctx.fillStyle = grad;
    rr(ctx, x, 1080 - hgt, 22, hgt, 5);
    ctx.fill();
    pts.push([x + 11, 1050 - hgt * 0.8 - 30]);
  }
  ctx.strokeStyle = PALETTE.accentPink;
  ctx.lineWidth = 6;
  path(pts);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = "rgba(170,215,250,0.6)";
    rr(ctx, 1370 + i * 86, 1096, 40, 9, 4);
    ctx.fill();
  }
  // bottom-left user tile
  ctx.fillStyle = "rgba(190,235,255,0.8)";
  ctx.beginPath();
  ctx.arc(90, H - 90, 26, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, 130, H - 100, 100, 14, 7);
  ctx.fill();
  return toTex(c);
};

// ---------------------------------------------------------------------------
// Icon tiles: rounded square outline + glyph. Values are 0..1 here; the
// material multiplies them into HDR so bloom gives a white-hot core.
// ---------------------------------------------------------------------------
export type Glyph = "lock" | "pen" | "gears" | "chart";
export const makeIcon = (glyph: Glyph) => {
  const S = 512;
  const { c, ctx } = canvas(S, S);
  rr(ctx, 30, 30, S - 60, S - 60, 70);
  ctx.lineWidth = 22;
  ctx.strokeStyle = "rgba(255,255,255,1)"; // outline + symbol are the only emissive pixels;
  ctx.stroke(); //                             the material tints them blue-white
  ctx.strokeStyle = "rgba(255,255,255,1)";
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const m = S / 2;
  if (glyph === "lock") {
    ctx.beginPath();
    ctx.arc(m - 20, m - 40, 70, Math.PI, 0);
    ctx.lineTo(m + 50, m);
    ctx.moveTo(m - 90, m);
    ctx.lineTo(m - 90, m - 40);
    ctx.stroke();
    rr(ctx, m - 140, m - 10, 240, 170, 26);
    ctx.fill();
    // keyhole
    ctx.fillStyle = "rgba(30,80,150,1)";
    ctx.beginPath();
    ctx.arc(m - 20, m + 55, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(m - 28, m + 60, 16, 50);
    // shield badge
    ctx.fillStyle = "rgba(210,240,255,1)";
    ctx.beginPath();
    ctx.moveTo(m + 105, m + 20);
    ctx.quadraticCurveTo(m + 150, m + 40, m + 175, m + 30);
    ctx.lineTo(m + 175, m + 110);
    ctx.quadraticCurveTo(m + 170, m + 170, m + 105, m + 200);
    ctx.quadraticCurveTo(m + 40, m + 170, m + 35, m + 110);
    ctx.lineTo(m + 35, m + 30);
    ctx.quadraticCurveTo(m + 60, m + 40, m + 105, m + 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(30,80,150,1)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(m + 75, m + 110);
    ctx.lineTo(m + 100, m + 135);
    ctx.lineTo(m + 140, m + 85);
    ctx.stroke();
  } else if (glyph === "pen") {
    ctx.save();
    ctx.translate(m, m);
    ctx.rotate(-Math.PI / 4);
    rr(ctx, -40, -150, 80, 230, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-40, 80);
    ctx.lineTo(0, 150);
    ctx.lineTo(40, 80);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-40, -100);
    ctx.lineTo(40, -100);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(m - 150, m + 160);
    ctx.lineTo(m + 20, m + 160);
    ctx.stroke();
  } else if (glyph === "gears") {
    const gear = (x: number, y: number, r: number, teeth: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a0 = (i / (teeth * 2)) * Math.PI * 2;
        const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.78;
        ctx.arc(x, y, rad, a0, a1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(30,80,150,1)";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(210,240,255,1)";
    };
    gear(m - 55, m + 40, 120, 9);
    gear(m + 105, m - 95, 78, 8);
  } else {
    // rising bar chart with arrow
    const base = m + 150;
    [
      [-150, 90],
      [-75, 150],
      [0, 120],
      [75, 210],
    ].forEach(([x, h]) => {
      rr(ctx, m + x - 26, base - h, 52, h, 8);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(m - 165, m - 10);
    ctx.lineTo(m - 60, m - 90);
    ctx.lineTo(m + 10, m - 50);
    ctx.lineTo(m + 150, m - 160);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m + 80, m - 165);
    ctx.lineTo(m + 160, m - 170);
    ctx.lineTo(m + 155, m - 90);
    ctx.stroke();
  }
  return toTex(c);
};

// ---------------------------------------------------------------------------
// Holographic HUD for the table top (radial rings, ticks, sectors)
// ---------------------------------------------------------------------------
export const makeTableHud = () => {
  const S = 2048;
  const { c, ctx } = canvas(S, S);
  const m = S / 2;
  const rand = mulberry32(SEED + 29);
  ctx.translate(m, m);
  const ring = (r: number, w: number, a: number, dash?: number[]) => {
    ctx.setLineDash(dash ?? []);
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgba(120,230,255,${a})`;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  // soft inner wash
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, m);
  wash.addColorStop(0, "rgba(20,120,220,0.12)");
  wash.addColorStop(0.8, "rgba(10,70,170,0.08)");
  wash.addColorStop(1, "rgba(10,40,100,0)");
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(0, 0, m, 0, Math.PI * 2);
  ctx.fill();
  ring(960, 20, 1);
  ring(900, 9, 0.9, [40, 22]);
  ring(820, 14, 1);
  ring(700, 7, 0.75, [10, 14]);
  ring(560, 16, 0.95);
  ring(420, 7, 0.8, [60, 30]);
  ring(300, 12, 1);
  ring(140, 14, 1);
  ctx.setLineDash([]);
  // ticks
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    const long = i % 10 === 0;
    ctx.strokeStyle = `rgba(140,235,255,${long ? 0.95 : 0.55})`;
    ctx.lineWidth = long ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 830, Math.sin(a) * 830);
    ctx.lineTo(Math.cos(a) * (long ? 890 : 862), Math.sin(a) * (long ? 890 : 862));
    ctx.stroke();
  }
  // sector arcs and radial spokes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rand() * 0.2;
    ctx.strokeStyle = "rgba(120,230,255,0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 300, Math.sin(a) * 300);
    ctx.lineTo(Math.cos(a) * 820, Math.sin(a) * 820);
    ctx.stroke();
    ctx.lineWidth = 26;
    ctx.strokeStyle = "rgba(90,200,255,0.5)";
    ctx.beginPath();
    ctx.arc(0, 0, 620 + rand() * 60, a + 0.05, a + 0.2 + rand() * 0.25);
    ctx.stroke();
  }
  // map-like blobs
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2;
    const r = 320 + rand() * 220;
    ctx.fillStyle = `rgba(100,220,255,${0.2 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, 18 + rand() * 50, 10 + rand() * 30, a, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c);
};

// ---------------------------------------------------------------------------
// Inner HUD ring for the table top (turns slowly): ticks, arcs and small nodes
// ---------------------------------------------------------------------------
export const makeHudRing = () => {
  const S = 1024;
  const { c, ctx } = canvas(S, S);
  const m = S / 2;
  ctx.translate(m, m);
  const ring = (r: number, w: number, a: number, dash?: number[]) => {
    ctx.setLineDash(dash ?? []);
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgba(150,240,255,${a})`;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(495, 10, 1);
  ring(455, 5, 0.85, [26, 16]);
  ring(300, 8, 0.95);
  ring(190, 4, 0.8, [8, 10]);
  ring(90, 9, 1);
  ctx.setLineDash([]);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const long = i % 6 === 0;
    ctx.strokeStyle = `rgba(170,245,255,${long ? 1 : 0.7})`;
    ctx.lineWidth = long ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 380, Math.sin(a) * 380);
    ctx.lineTo(Math.cos(a) * (long ? 440 : 418), Math.sin(a) * (long ? 440 : 418));
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.lineWidth = 22;
    ctx.strokeStyle = "rgba(120,230,255,0.75)";
    ctx.beginPath();
    ctx.arc(0, 0, 340, a + 0.1, a + 0.9);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = "rgba(220,252,255,1)";
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 300, Math.sin(a) * 300, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c);
};
