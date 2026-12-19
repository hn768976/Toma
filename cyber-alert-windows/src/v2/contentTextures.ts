// Face content for the non-hero panels (icon tiles, field windows). Drawn once into canvases
// with transparent backgrounds: the glass itself is real 3D geometry now.
import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { PanelKind } from "../config";
import { codeColumnTexture, FONT_STACK_V2, heroUITexture } from "./textures";

const finish = (cv: HTMLCanvasElement) => {
  const t = new CanvasTexture(cv);
  t.premultiplyAlpha = true; // same convention as ./assets
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

const iconTile = (g: CanvasRenderingContext2D, W: number, H: number, kind: PanelKind) => {
  const cx = W / 2;
  const cy = H / 2;
  const s = Math.min(W, H) * 0.5;
  g.lineJoin = "round";
  g.strokeStyle = "rgba(240,250,255,0.96)";
  g.fillStyle = "rgba(240,250,255,0.96)";
  if (kind === "folder") {
    g.fillStyle = "rgba(228,246,253,0.98)";
    g.beginPath();
    g.moveTo(cx - s * 0.62, cy - s * 0.3);
    g.lineTo(cx - s * 0.62, cy - s * 0.48);
    g.lineTo(cx - s * 0.12, cy - s * 0.48);
    g.lineTo(cx - s * 0.02, cy - s * 0.36);
    g.lineTo(cx + s * 0.62, cy - s * 0.36);
    g.lineTo(cx + s * 0.62, cy + s * 0.3);
    g.lineTo(cx - s * 0.62, cy + s * 0.3);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(62,170,228,0.98)";
    g.beginPath();
    g.roundRect(cx - s * 0.62, cy - s * 0.2, s * 1.24, s * 0.62, s * 0.04);
    g.fill();
  } else if (kind === "doc") {
    g.fillStyle = "rgba(206,218,228,0.94)";
    g.fillRect(cx - s * 0.32, cy - s * 0.5, s * 0.72, s * 0.95);
    g.fillStyle = "rgba(248,250,252,0.98)";
    g.fillRect(cx - s * 0.42, cy - s * 0.42, s * 0.72, s * 0.95);
    g.strokeStyle = "rgba(110,120,135,0.9)";
    g.lineWidth = s * 0.035;
    for (let i = 0; i < 8; i++) {
      const y = cy - s * 0.3 + i * s * 0.1;
      g.beginPath();
      g.moveTo(cx - s * 0.34, y);
      g.lineTo(cx + s * (i % 3 === 2 ? 0.05 : 0.22), y);
      g.stroke();
    }
  } else if (kind === "ai") {
    // generic chip: square core with pin stubs on all four sides, "AI" in the middle
    const c = s * 0.34; // half size of the core
    g.lineWidth = s * 0.045;
    g.beginPath();
    g.roundRect(cx - c, cy - c, c * 2, c * 2, s * 0.08);
    g.stroke();
    g.lineCap = "round";
    g.lineWidth = s * 0.035;
    const pins = 5;
    for (let i = 0; i < pins; i++) {
      const o = -c + (c * 2 * (i + 0.5)) / pins;
      const L0 = c + s * 0.05;
      const L1 = c + s * 0.16;
      g.beginPath();
      g.moveTo(cx + o, cy - L0);
      g.lineTo(cx + o, cy - L1);
      g.moveTo(cx + o, cy + L0);
      g.lineTo(cx + o, cy + L1);
      g.moveTo(cx - L0, cy + o);
      g.lineTo(cx - L1, cy + o);
      g.moveTo(cx + L0, cy + o);
      g.lineTo(cx + L1, cy + o);
      g.stroke();
    }
    g.font = `500 ${s * 0.36}px ${FONT_STACK_V2}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("AI", cx, cy + s * 0.02);
  } else if (kind === "data") {
    g.lineWidth = s * 0.05;
    g.beginPath();
    g.roundRect(cx - s * 0.5, cy - s * 0.42, s, s * 0.84, s * 0.06);
    g.stroke();
    g.beginPath();
    g.roundRect(cx - s * 0.42, cy - s * 0.34, s * 0.84, s * 0.68, s * 0.04);
    g.stroke();
    g.font = `500 ${s * 0.26}px ${FONT_STACK_V2}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("DATA", cx, cy + s * 0.01);
  }
};

// Tile icon, transparent background.
export const tileTexture = (kind: PanelKind, wPx: number, hPx: number) => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(wPx);
  cv.height = Math.round(hPx);
  const g = cv.getContext("2d")!;
  if (kind === "ai") {
    // faint code inside the tile (as on the reference's chip tile), clipped to the tile
    const code = codeColumnTexture(4242, cv.width * 0.84, cv.height * 0.84, Math.max(6, cv.width / 30), 2, 0.8);
    g.globalAlpha = 0.16;
    g.filter = `blur(${(cv.width / 500).toFixed(2)}px)`;
    g.drawImage(code.image as CanvasImageSource, cv.width * 0.08, cv.height * 0.08);
    g.filter = "none";
    g.globalAlpha = 1;
    code.dispose();
  }
  iconTile(g, cv.width, cv.height, kind);
  return finish(cv);
};

// Field window face: title bar (from the hero UI asset) + code inset or faint UI blocks.
export const windowTexture = (kind: PanelKind, wPx: number, hPx: number, rnd: () => number, near = false) => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(wPx);
  cv.height = Math.round(hPx);
  const g = cv.getContext("2d")!;
  const W = cv.width;
  const H = cv.height;
  const th = Math.min(H * 0.1, W * 0.062);
  if (near) {
    // near (always strongly defocused) windows: faint window chrome, so their bokeh still carries
    // a little detail (title bar, dots) without turning into a pastel stripe
    const ui = heroUITexture(W, H);
    g.globalAlpha = 0.45;
    g.drawImage(ui.image as CanvasImageSource, 0, 0, W, H);
    g.globalAlpha = 1;
    ui.dispose();
  } else {
    const ui = heroUITexture(W, H);
    g.drawImage(ui.image as CanvasImageSource, 0, 0, W, H);
    ui.dispose();
  }
  if (kind === "code") {
    g.fillStyle = "rgba(6,22,48,0.35)";
    g.beginPath();
    g.roundRect(W * 0.03, th + H * 0.04, W * 0.94, H - th - H * 0.08, W * 0.01);
    g.fill();
    const code = codeColumnTexture(Math.floor(rnd() * 100000), W * 0.9, H - th - H * 0.12, Math.max(8, W / 34), 2, 0.8);
    g.globalAlpha = 0.9;
    g.drawImage(code.image as CanvasImageSource, W * 0.05, th + H * 0.06);
    g.globalAlpha = 1;
    code.dispose();
  } else if (kind === "plain") {
    const rows = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < rows; i++) {
      const y = th + H * 0.1 + i * (H - th) * 0.2;
      g.fillStyle = "rgba(235,250,255,0.18)";
      g.beginPath();
      g.roundRect(W * 0.06, y, W * (0.3 + rnd() * 0.55), (H - th) * 0.09, W * 0.01);
      g.fill();
    }
  }
  return finish(cv);
};
