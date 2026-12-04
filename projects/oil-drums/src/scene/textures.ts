import * as THREE from "three";
import { BARREL, COLORS, LABEL } from "../config";
import { mulberry32 } from "../random";

// All textures are drawn once into canvases with a seeded PRNG.
const TEX_W = 2048;
const TEX_H = 1024;
const CIRC = Math.PI * 2 * BARREL.radius; // metres around
const pxPerMU = TEX_W / CIRC; // texture px per metre along u
const pxPerMV = TEX_H / BARREL.height; // texture px per metre along v

/** value noise on a lattice, smooth, tileable horizontally */
const valueNoise = (w: number, h: number, cell: number, rnd: () => number) => {
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell) + 1;
  const grid = new Float32Array(gw * gh).map(() => rnd());
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const gy = y / cell;
    const y0 = Math.floor(gy);
    const fy = gy - y0;
    const sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < w; x++) {
      const gx = x / cell;
      const x0 = Math.floor(gx);
      const fx = gx - x0;
      const sx = fx * fx * (3 - 2 * fx);
      const a = grid[(y0 % gh) * gw + (x0 % gw)];
      const b = grid[(y0 % gh) * gw + ((x0 + 1) % gw)];
      const c = grid[((y0 + 1) % gh) * gw + (x0 % gw)];
      const d = grid[((y0 + 1) % gh) * gw + ((x0 + 1) % gw)];
      out[y * w + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
};

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const drawFlame = (ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  // generic flame pictogram (own drawing): flame + base bar
  ctx.beginPath();
  ctx.moveTo(cx, cy + 0.3 * s);
  ctx.bezierCurveTo(cx - 0.3 * s, cy + 0.3 * s, cx - 0.34 * s, cy - 0.02 * s, cx - 0.16 * s, cy - 0.2 * s);
  ctx.bezierCurveTo(cx - 0.12 * s, cy - 0.08 * s, cx - 0.06 * s, cy - 0.06 * s, cx - 0.06 * s, cy - 0.1 * s);
  ctx.bezierCurveTo(cx - 0.08 * s, cy - 0.26 * s, cx + 0.02 * s, cy - 0.38 * s, cx + 0.06 * s, cy - 0.44 * s);
  ctx.bezierCurveTo(cx + 0.06 * s, cy - 0.28 * s, cx + 0.3 * s, cy - 0.18 * s, cx + 0.28 * s, cy + 0.06 * s);
  ctx.bezierCurveTo(cx + 0.27 * s, cy + 0.22 * s, cx + 0.16 * s, cy + 0.3 * s, cx, cy + 0.3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 0.32 * s, cy + 0.36 * s, 0.64 * s, 0.07 * s);
};

/** Colour map: satin black paint + oval label + hazard diamond at u = 0.5. */
export const makeBarrelColorTexture = () => {
  const rnd = mulberry32(1337);
  const cv = document.createElement("canvas");
  cv.width = TEX_W;
  cv.height = TEX_H;
  const ctx = cv.getContext("2d")!;

  // paint with detail at three scales: large mottling, medium streaks, fine speckle
  const big = valueNoise(TEX_W, TEX_H, 256, rnd);
  const med = valueNoise(TEX_W, TEX_H, 24, rnd);
  const img = ctx.createImageData(TEX_W, TEX_H);
  const base = hexToRgb(COLORS.paint);
  for (let i = 0; i < TEX_W * TEX_H; i++) {
    const k = 1 + (big[i] - 0.5) * 0.08 + (med[i] - 0.5) * 0.02 + (rnd() - 0.5) * 0.01;
    img.data[i * 4] = Math.max(0, Math.min(255, base[0] * k));
    img.data[i * 4 + 1] = Math.max(0, Math.min(255, base[1] * k));
    img.data[i * 4 + 2] = Math.max(0, Math.min(255, base[2] * k));
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // the lower quarter of each drum falls off towards black (light from above)
  const fade = ctx.createLinearGradient(0, TEX_H * 0.7, 0, TEX_H);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,0.75)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, TEX_H * 0.7, TEX_W, TEX_H * 0.3);

  drawLabel(ctx, false);

  // worn edges / scratches over everything (fine scale)
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 60; i++) {
    const x = rnd() * TEX_W;
    const y = rnd() * TEX_H;
    const len = 4 + rnd() * 40;
    const a = (rnd() - 0.5) * 0.6;
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(28,27,25,0.35)" : "rgba(0,0,0,0.45)";
    ctx.lineWidth = 0.6 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
};

/**
 * Emissive mask of the printed graphics.  The reference's labels read bright
 * on every side of the drum (much brighter than the paint), so the print gets
 * a small self-illumination in addition to the lights.
 */
export const makeLabelEmissiveTexture = () => {
  const cv = document.createElement("canvas");
  cv.width = TEX_W;
  cv.height = TEX_H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  drawLabel(ctx, true);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
};

const drawLabel = (ctx: CanvasRenderingContext2D, mask: boolean) => {
  // label (canvas y is flipped vs v)
  const cx = TEX_W * 0.5;
  const ovalCy = TEX_H * (1 - LABEL.ovalV);
  const ow = LABEL.ovalWidth * pxPerMU;
  const oh = LABEL.ovalHeight * pxPerMV;
  const lw = LABEL.strokeFrac * oh;
  ctx.strokeStyle = COLORS.label;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(cx, ovalCy, ow / 2 - lw / 2, oh / 2 - lw / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.label;
  const th = LABEL.textHeight * pxPerMV;
  ctx.font = `500 ${th * 1.22}px Oswald`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.save();
  ctx.translate(cx, ovalCy + th * 0.02);
  ctx.scale(1.0, 1);
  // letter-spaced
  const letters = LABEL.text.split("");
  const spacing = th * LABEL.letterSpacing;
  // a stroke in the label colour makes the condensed face read wider and bolder
  ctx.strokeStyle = COLORS.label;
  ctx.lineWidth = th * 0.03;
  ctx.lineJoin = "round";
  letters.forEach((ch, i) => {
    const x = (i - (letters.length - 1) / 2) * spacing;
    ctx.fillText(ch, x, 0);
    ctx.strokeText(ch, x, 0);
  });
  ctx.restore();

  // hazard diamond
  const dcy = TEX_H * (1 - LABEL.diamondV);
  const ds = (LABEL.diamondSize * pxPerMU) / 2;
  const dsv = (LABEL.diamondSize * pxPerMV) / 2;
  ctx.save();
  ctx.translate(cx, dcy);
  ctx.scale(1, dsv / ds);
  // amber with a lighter, almost glowing centre
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, ds);
  grad.addColorStop(0, "#f7a64a");
  grad.addColorStop(1, COLORS.diamond);
  ctx.fillStyle = grad;
  ctx.globalAlpha = mask ? 0.5 : 1;
  ctx.beginPath();
  ctx.moveTo(0, -ds);
  ctx.lineTo(ds, 0);
  ctx.lineTo(0, ds);
  ctx.lineTo(-ds, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.flame;
  ctx.lineWidth = ds * 0.06;
  ctx.beginPath();
  const e = ds * 0.86;
  ctx.moveTo(0, -e);
  ctx.lineTo(e, 0);
  ctx.lineTo(0, e);
  ctx.lineTo(-e, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = COLORS.flame;
  drawFlame(ctx, 0, -ds * 0.08, ds * 0.95);
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** Roughness map: satin paint with smoother printed label areas. */
export const makeBarrelRoughnessTexture = (baseRoughness: number) => {
  const rnd = mulberry32(4242);
  const w = 1024;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  const big = valueNoise(w, h, 96, rnd);
  const med = valueNoise(w, h, 10, rnd);
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const r = baseRoughness + (big[i] - 0.5) * 0.16 + (med[i] - 0.5) * 0.025;
    const g = Math.max(0, Math.min(255, r * 255));
    img.data[i * 4] = g;
    img.data[i * 4 + 1] = g; // roughness reads the G channel
    img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
};
