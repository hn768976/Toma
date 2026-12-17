import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { COLORS, PanelKind } from "./config";
import { LOOK } from "./look";

// All panel faces are drawn once into canvases (generic, original UI: no real browser,
// app or OS design). Randomness comes from the seeded PRNG passed in.
export const FONT_FAMILY = "PanelMono";

const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

const TOKENS = [
  "init", "scan", "load", "chk", "sync", "buf", "ptr", "net", "node", "auth", "mem", "proc", "queue",
  "hash", "key", "res", "req", "ack", "map", "seg", "blk", "trace", "log", "flag", "port", "route",
  "0x3fa9", "0x00c1", "0xff20", "0x7e14", "=>", "::", "->", "{", "}", "()", "[]", "==", "!=", "&&",
  "true", "null", "void", "ret", "for", "if", "let", "fn", "var", "end", "ok", "err", "set", "get",
];

const codeLine = (rnd: () => number) => {
  const n = 2 + Math.floor(rnd() * 6);
  const parts: string[] = [];
  for (let i = 0; i < n; i++) parts.push(TOKENS[Math.floor(rnd() * TOKENS.length)]);
  return parts.join(rnd() < 0.3 ? "." : " ");
};

const drawCode = (
  g: CanvasRenderingContext2D,
  rnd: () => number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  size: number,
  color: [number, number, number],
  alpha: number,
) => {
  g.font = `500 ${size}px ${FONT_FAMILY}`;
  g.textBaseline = "top";
  const lh = size * 1.45;
  let y = y0;
  let indent = 0;
  while (y + lh < y0 + h) {
    if (rnd() < 0.12) {
      y += lh; // blank line
      continue;
    }
    indent = Math.max(0, Math.min(4, indent + (rnd() < 0.3 ? 1 : rnd() < 0.3 ? -1 : 0)));
    const a = alpha * (0.55 + 0.45 * rnd());
    g.fillStyle = rgba(color, a);
    const text = codeLine(rnd);
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    g.fillText(text, x0 + indent * size * 1.2, y);
    g.restore();
    y += lh;
  }
};

const glassBody = (g: CanvasRenderingContext2D, W: number, H: number, r: number, alphaScale = 1) => {
  const a = LOOK.glassAlpha * alphaScale;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, rgba(COLORS.glassLight, Math.min(1, a * 1.08)));
  grad.addColorStop(1, rgba(COLORS.glass, a * 0.92));
  roundRect(g, 3, 3, W - 6, H - 6, r);
  g.fillStyle = grad;
  g.fill();
  // soft inner edge glow, then a crisp bright rim
  g.lineWidth = W * 0.02;
  g.strokeStyle = rgba(COLORS.rim, 0.1);
  roundRect(g, W * 0.01 + 3, W * 0.01 + 3, W - W * 0.02 - 6, H - W * 0.02 - 6, r);
  g.stroke();
  g.lineWidth = Math.max(2, W * 0.0032);
  g.strokeStyle = rgba(COLORS.rim, 0.95);
  roundRect(g, 3, 3, W - 6, H - 6, r);
  g.stroke();
};

const titleBar = (g: CanvasRenderingContext2D, W: number, H: number, r: number) => {
  const th = Math.min(H * 0.1, W * 0.062);
  g.save();
  roundRect(g, 3, 3, W - 6, H - 6, r);
  g.clip();
  g.fillStyle = rgba(COLORS.titleBar, 0.78);
  g.fillRect(0, 0, W, th);
  g.restore();
  const cy = th / 2 + 2;
  const dr = th * 0.17;
  [COLORS.dotRed, COLORS.dotAmber, COLORS.dotGreen].forEach((c, i) => {
    g.beginPath();
    g.arc(th * 0.6 + i * th * 0.55, cy, dr, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  });
  // two round nav buttons with chevrons
  const bx = th * 0.6 + 3 * th * 0.55 + th * 0.2;
  [0, 1].forEach((i) => {
    const x = bx + i * th * 0.62;
    g.beginPath();
    g.arc(x, cy, th * 0.24, 0, Math.PI * 2);
    g.fillStyle = "rgba(240,244,250,0.95)";
    g.fill();
    g.strokeStyle = "rgba(120,126,140,0.9)";
    g.lineWidth = th * 0.05;
    g.beginPath();
    const d = i === 0 ? -1 : 1;
    g.moveTo(x - d * th * 0.07, cy - th * 0.1);
    g.lineTo(x + d * th * 0.07, cy);
    g.lineTo(x - d * th * 0.07, cy + th * 0.1);
    g.stroke();
  });
  // address bar
  const ax = bx + th * 1.25;
  roundRect(g, ax, cy - th * 0.22, W - ax - th * 0.5, th * 0.44, th * 0.22);
  g.fillStyle = rgba(COLORS.addressBar, 0.9);
  g.fill();
  return th;
};

const iconTile = (g: CanvasRenderingContext2D, W: number, H: number, kind: PanelKind) => {
  const c = rgba(COLORS.icon, 0.95);
  const cx = W / 2;
  const cy = H / 2;
  const s = Math.min(W, H) * 0.5;
  g.strokeStyle = c;
  g.fillStyle = c;
  g.lineJoin = "round";
  if (kind === "folder") {
    // folder: back panel with a tab, lighter front flap
    g.fillStyle = "rgba(225,244,252,0.97)";
    g.beginPath();
    g.moveTo(cx - s * 0.62, cy - s * 0.3);
    g.lineTo(cx - s * 0.62, cy - s * 0.48);
    g.lineTo(cx - s * 0.12, cy - s * 0.48);
    g.lineTo(cx - s * 0.02, cy - s * 0.36);
    g.lineTo(cx + s * 0.62, cy - s * 0.36);
    g.lineTo(cx + s * 0.62, cy + s * 0.42);
    g.lineTo(cx - s * 0.62, cy + s * 0.42);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(70,178,232,0.97)";
    roundRect(g, cx - s * 0.62, cy - s * 0.2, s * 1.24, s * 0.62, s * 0.04);
    g.fill();
  } else if (kind === "doc") {
    // stacked pages with text lines
    g.fillStyle = "rgba(200,214,225,0.9)";
    g.fillRect(cx - s * 0.32, cy - s * 0.5, s * 0.72, s * 0.95);
    g.fillStyle = "rgba(248,250,252,0.97)";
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
    // the letters AI in a light rounded square
    g.lineWidth = s * 0.05;
    roundRect(g, cx - s * 0.45, cy - s * 0.45, s * 0.9, s * 0.9, s * 0.16);
    g.stroke();
    g.font = `500 ${s * 0.5}px ${FONT_FAMILY}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("AI", cx, cy + s * 0.03);
  } else if (kind === "data") {
    g.lineWidth = s * 0.05;
    roundRect(g, cx - s * 0.5, cy - s * 0.42, s, s * 0.84, s * 0.06);
    g.stroke();
    roundRect(g, cx - s * 0.42, cy - s * 0.34, s * 0.84, s * 0.68, s * 0.04);
    g.stroke();
    g.font = `500 ${s * 0.26}px ${FONT_FAMILY}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("DATA", cx, cy + s * 0.01);
  }
};

export const makePanelTexture = (
  kind: PanelKind,
  aspect: number, // width / height
  rnd: () => number,
  maxAniso: number,
): CanvasTexture => {
  const W = kind === "codesheet" ? 1024 : 1024;
  const H = Math.max(64, Math.round(W / aspect));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  const r = W * 0.025;
  if (kind === "codesheet") {
    // floating code text, no panel (background layer). A barely visible backing makes every
    // texel of the sheet write depth, so depth of field blurs the text as one plane instead of
    // treating the gaps between letters as far background (which smeared it into blobs).
    g.fillStyle = "rgba(4,14,30,0.05)";
    g.fillRect(0, 0, W, H);
    const cols = 1 + Math.floor(rnd() * 2);
    for (let c = 0; c < cols; c++) {
      drawCode(g, rnd, (c * W) / cols + W * 0.02, H * 0.02, W / cols - W * 0.04, H * 0.96, W * 0.017, COLORS.codeFar, 1.0);
    }
  } else if (kind === "folder" || kind === "doc" || kind === "ai" || kind === "data") {
    glassBody(g, W, H, r * 2.4, 1.6); // icon tiles: denser, brighter glass than the windows (as in the reference)
    iconTile(g, W, H, kind);
  } else {
    glassBody(g, W, H, r);
    const th = titleBar(g, W, H, r);
    if (kind === "code") {
      // darker inset with code
      g.fillStyle = "rgba(10,30,60,0.35)";
      g.fillRect(W * 0.03, th + H * 0.04, W * 0.94, H - th - H * 0.08);
      drawCode(g, rnd, W * 0.05, th + H * 0.06, W * 0.9, H - th - H * 0.12, W * 0.02, COLORS.code, 0.85);
    } else if (kind === "plain") {
      // faint generic UI blocks
      const rows = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < rows; i++) {
        const y = th + H * 0.1 + i * (H - th) * 0.2;
        g.fillStyle = "rgba(255,255,255,0.16)";
        roundRect(g, W * 0.06, y, W * (0.3 + rnd() * 0.55), (H - th) * 0.09, W * 0.01);
        g.fill();
      }
    }
    // "alert" panels get their triangles as separate emissive meshes
  }
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
};
