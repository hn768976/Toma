import * as THREE from "three";
import { mulberry32 } from "../random";
import { BOARD_TILE, COLORS, SEED } from "../config";

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

const tex = (c: HTMLCanvasElement, srgb: boolean, aniso = 8) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

// Board tile: a dense rectilinear mesh of thin blue-grey traces with vias and
// a multi-scale mottling, plus an emissive copy for the faint line glow.
export const makeBoardTextures = () => {
  const rand = mulberry32(SEED + 11);
  const N = 4096;
  const ppu = N / BOARD_TILE; // pixels per unit
  const alb = canvas(N, N);
  const emi = canvas(N, N);
  const a = alb.getContext("2d")!;
  const e = emi.getContext("2d")!;
  a.fillStyle = COLORS.board;
  a.fillRect(0, 0, N, N);
  e.fillStyle = "#000";
  e.fillRect(0, 0, N, N);

  // large + medium scale mottling (wrap-safe: draw 9 copies near edges)
  const blot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, col);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
  };
  for (let i = 0; i < 60; i++) {
    const v = rand() < 0.5 ? "rgba(70,80,110,0.10)" : "rgba(0,0,0,0.16)";
    blot(a, rand() * N, rand() * N, (0.8 + rand() * 2.5) * ppu, v);
  }
  for (let i = 0; i < 500; i++) {
    const v = rand() < 0.5 ? "rgba(80,90,120,0.07)" : "rgba(0,0,0,0.10)";
    blot(a, rand() * N, rand() * N, (0.1 + rand() * 0.4) * ppu, v);
  }

  const line = (x0: number, y0: number, x1: number, y1: number, w: number, ca: string, ce: string | null) => {
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        a.strokeStyle = ca;
        a.lineWidth = w;
        a.beginPath();
        a.moveTo(x0 + ox, y0 + oy);
        a.lineTo(x1 + ox, y1 + oy);
        a.stroke();
        if (ce) {
          e.strokeStyle = ce;
          e.lineWidth = w;
          e.beginPath();
          e.moveTo(x0 + ox, y0 + oy);
          e.lineTo(x1 + ox, y1 + oy);
          e.stroke();
        }
      }
  };

  // long grid traces (vertical and horizontal), broken into segments
  const snap = 0.04 * ppu;
  for (const dir of [0, 1]) {
    let p = rand() * 0.3 * ppu;
    while (p < N) {
      const pos = Math.round(p / snap) * snap;
      let s = 0;
      while (s < N) {
        const len = (0.3 + rand() * 2.8) * ppu;
        const gap = (0.05 + rand() * 0.9) * ppu;
        if (rand() < 0.78) {
          const bright = rand() < 0.16;
          const w = bright ? 2.2 : 1.6 + rand() * 1.2;
          const ca = bright ? COLORS.boardLineBright : COLORS.boardLine;
          const ce = bright ? "rgba(60,120,230,0.7)" : "rgba(40,80,150,0.32)";
          if (dir === 0) line(pos, s, pos, s + len, w, ca, ce);
          else line(s, pos, s + len, pos, w, ca, ce);
          // vias at segment ends
          if (rand() < 0.35) {
            const vx = dir === 0 ? pos : s + len;
            const vy = dir === 0 ? s + len : pos;
            a.fillStyle = "#4a5f80";
            a.beginPath();
            a.arc(vx, vy, 3.5, 0, Math.PI * 2);
            a.fill();
          }
        }
        s += len + gap;
      }
      p += (0.12 + rand() * 0.42) * ppu;
    }
  }
  // short stubs and pads
  for (let i = 0; i < 9000; i++) {
    const x = rand() * N;
    const y = rand() * N;
    const l = (0.03 + rand() * 0.18) * ppu;
    const horiz = rand() < 0.5;
    line(x, y, horiz ? x + l : x, horiz ? y : y + l, 1.4, "#33445c", null);
  }
  for (let i = 0; i < 3000; i++) {
    a.fillStyle = rand() < 0.5 ? "#3c4250" : "#1a1c22";
    const s = (0.012 + rand() * 0.02) * ppu;
    a.fillRect(rand() * N, rand() * N, s, s * (0.5 + rand()));
  }
  // fine grain
  const img = a.getImageData(0, 0, N, N);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 6;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  a.putImageData(img, 0, 0);

  const ta = tex(alb, true, 16);
  const te = tex(emi, true, 16);
  for (const t of [ta, te]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  return { albedo: ta, emissive: te };
};

// Fan: 10 broad swept blades, soft-edged, hot centre fading to deep orange-red at the rim.
export const makeFanTexture = () => {
  const N = 1024;
  const c = canvas(N, N);
  const g = c.getContext("2d")!;
  const cx = N / 2;
  const R = N / 2;
  g.fillStyle = "#000";
  g.fillRect(0, 0, N, N);
  // recess floor (seen between blades)
  const floor = g.createRadialGradient(cx, cx, 0, cx, cx, R);
  floor.addColorStop(0, "#fff0c8");
  floor.addColorStop(0.3, "#ffb070");
  floor.addColorStop(0.45, "#6a1a0e");
  floor.addColorStop(1, "#2a0806");
  g.fillStyle = floor;
  g.beginPath();
  g.arc(cx, cx, R * 0.99, 0, Math.PI * 2);
  g.fill();

  const blade = g.createRadialGradient(cx, cx, R * 0.2, cx, cx, R);
  blade.addColorStop(0, "#fff2e0");
  blade.addColorStop(0.3, "#ffc8a8");
  blade.addColorStop(0.55, "#ff8a5c");
  blade.addColorStop(0.8, "#d8402a");
  blade.addColorStop(1, "#8a1a0c");
  g.filter = "blur(5px)"; // soft blade edges (reads as slight motion blur)
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const r0 = R * 0.27;
    const r1 = R * 0.95;
    const sweep = 1.25; // radians of curl from hub to rim
    const width = ((Math.PI * 2) / n) * 0.74;
    g.beginPath();
    const steps = 24;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const r = r0 + (r1 - r0) * f;
      const ang = a0 + sweep * Math.pow(f, 0.8);
      const p = [cx + Math.cos(ang) * r, cx + Math.sin(ang) * r];
      if (s === 0) g.moveTo(p[0], p[1]);
      else g.lineTo(p[0], p[1]);
    }
    for (let s = steps; s >= 0; s--) {
      const f = s / steps;
      const r = r0 + (r1 - r0) * f;
      const ang = a0 + width * (0.55 + 0.45 * f) + sweep * Math.pow(f, 0.8);
      g.lineTo(cx + Math.cos(ang) * r, cx + Math.sin(ang) * r);
    }
    g.closePath();
    g.fillStyle = blade;
    g.fill();
    // leading-edge highlight
    g.strokeStyle = "rgba(255,240,210,0.55)";
    g.lineWidth = 3;
    g.stroke();
  }
  g.filter = "none";
  // rim ring
  g.strokeStyle = "#7a2a12";
  g.lineWidth = R * 0.04;
  g.beginPath();
  g.arc(cx, cx, R * 0.975, 0, Math.PI * 2);
  g.stroke();
  return tex(c, true);
};

// Pixelated blue-white "screen" of the two secondary chips.
export const makeScreenTexture = (seed: number) => {
  const rand = mulberry32(SEED + seed);
  const N = 256;
  const c = canvas(N, N);
  const g = c.getContext("2d")!;
  g.fillStyle = "#2a4a78";
  g.fillRect(0, 0, N, N);
  const cells = 14;
  const s = N / cells;
  for (let y = 0; y < cells; y++)
    for (let x = 0; x < cells; x++) {
      const v = rand();
      const l = 62 + v * 30;
      g.fillStyle = `hsl(${198 + rand() * 12}, ${35 + rand() * 25}%, ${l + 6}%)`;
      const w = rand() < 0.3 ? s * 2 - 3 : s - 3;
      g.fillRect(x * s + 1.5, y * s + 1.5, w, s - 3);
    }
  const t = tex(c, true);
  t.magFilter = THREE.LinearFilter;
  return t;
};

// Soft round sprite for dust motes.
export const makeDotSprite = () => {
  const N = 64;
  const c = canvas(N, N);
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.75)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, N, N);
  return tex(c, true, 1);
};
