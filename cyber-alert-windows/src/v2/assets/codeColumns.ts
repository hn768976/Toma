// Dense, seeded pseudo-code in several columns on a transparent background, for the background
// depth layers. The texture tiles in both directions (RepeatWrapping): the line pitch is adjusted
// so a whole number of lines fills the height and every column stays inside its own cell, so the
// scene can scroll it with texture.offset.y. Invented identifiers only; deterministic from `seed`.
import { CanvasTexture, RepeatWrapping } from "three";
import { mulberry32 } from "../../engine/random";
import { createCanvas, finishTexture, get2d } from "./textureCommon";

/** Font family registered by loadCodeFont (bundled JetBrains Mono 500). */
export const CODE_FONT_FAMILY = "CyberCodeMono";
export const CODE_FONT_STACK = `"${CODE_FONT_FAMILY}", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
export const CODE_DEFAULT_COLOR = "#5FD0FF";
/** line pitch / font size before the exact-tiling adjustment */
export const CODE_LINE_HEIGHT = 1.42;

const fontLoads = new Map<string, Promise<void>>();

/**
 * Register the bundled mono font under CODE_FONT_FAMILY. Call with
 * staticFile("fonts/JetBrainsMono-500.woff2") behind delayRender BEFORE creating code textures
 * (canvas text drawn before the font is ready falls back to the system monospace).
 * Idempotent per URL; a failed load is not cached.
 */
export const loadCodeFont = (staticFileUrl: string): Promise<void> => {
  let p = fontLoads.get(staticFileUrl);
  if (!p) {
    p = (async () => {
      const ff = new FontFace(CODE_FONT_FAMILY, `url(${staticFileUrl})`, { weight: "500", style: "normal" });
      await ff.load();
      document.fonts.add(ff);
    })();
    p.catch(() => fontLoads.delete(staticFileUrl));
    fontLoads.set(staticFileUrl, p);
  }
  return p;
};

// ---------- pseudo-code generator ----------
// Plain, generic JavaScript-like code: real keywords and operators, short everyday identifiers
// (a reviewer reading a frame should see ordinary code, not invented words).
const IDS = [
  "data", "buffer", "index", "node", "value", "count", "result", "items", "key", "next", "size", "offset",
  "packet", "stream", "socket", "auth", "token", "user", "config", "status", "queue", "cache", "entry",
  "list", "map", "input", "output", "len", "chunk", "header", "payload", "event", "handler", "state", "port",
  "host", "id", "hash", "flags", "mode", "limit", "retry", "time", "path", "file", "line", "err", "res", "req",
];
const FUNCS = [
  "parse", "encode", "decode", "read", "write", "send", "update", "check", "verify", "load", "init", "connect",
  "close", "push", "filter", "reduce", "resolve", "validate", "scan", "flush", "hash", "match", "lookup", "emit",
];
const KW = ["const", "let", "var", "return", "if", "else", "for", "while", "function", "await", "async", "new", "true", "false", "null"];
const OPS = ["===", "!==", "<", ">", "<=", ">=", "&&", "||"];
const BOPS = ["+", "-", "&", "|", "^", "<<", ">>", "*", "%"];

type Rng = () => number;
const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const HEXD = "0123456789ABCDEF";
const hex = (r: Rng, n: number) => {
  let s = "";
  for (let i = 0; i < n; i++) s += HEXD[Math.floor(r() * 16)];
  return s;
};
const word = (r: Rng) => pick(r, IDS);
const ident = (r: Rng): string => {
  const x = r();
  if (x < 0.6) return pick(r, IDS);
  if (x < 0.85) {
    const b = pick(r, IDS);
    return pick(r, IDS) + b[0].toUpperCase() + b.slice(1);
  }
  return pick(r, IDS) + Math.floor(r() * 8);
};
const fnName = (r: Rng) => {
  const f = pick(r, FUNCS);
  if (r() < 0.4) return f;
  const b = pick(r, IDS);
  return f + b[0].toUpperCase() + b.slice(1);
};
const num = (r: Rng) => (r() < 0.45 ? "0x" + hex(r, pick(r, [2, 2, 4, 8])) : String(Math.floor(r() * (r() < 0.5 ? 16 : 1024))));
const args = (r: Rng) => {
  const n = Math.floor(r() * 3.2);
  const a: string[] = [];
  for (let i = 0; i < n; i++) a.push(r() < 0.3 ? num(r) : ident(r));
  return a.join(", ");
};

type Line = { text: string; kind: "code" | "comment" | "hex" | "blank" };

class CodeGen {
  depth = 0;
  constructor(private r: Rng, private density: number) {}
  next(): Line & { indent: number } {
    const r = this.r;
    if (r() < (1 - this.density) * 0.35) return { text: "", kind: "blank", indent: 0 };
    let indent = this.depth;
    let t: string;
    let kind: Line["kind"] = "code";
    const x = r();
    if (this.depth > 0 && x < 0.13) {
      this.depth--;
      indent = this.depth;
      t = r() < 0.2 && this.depth < 5 ? "} else {" : r() < 0.3 ? "};" : "}";
      if (t === "} else {") this.depth++;
    } else if (x < 0.25 && this.depth < 5) {
      t = pick(r, [
        () => `if (${ident(r)} ${pick(r, OPS)} ${num(r)}) {`,
        () => `for (let i = 0; i < ${ident(r)}.length; i++) {`,
        () => `function ${fnName(r)}(${ident(r)}, ${ident(r)}) {`,
        () => `while (${ident(r)} ${pick(r, OPS)} ${num(r)}) {`,
        () => `const ${ident(r)} = {`,
        () => `${ident(r)}.forEach((${word(r)}) => {`,
        () => `async function ${fnName(r)}(${ident(r)}) {`,
      ])();
      this.depth++;
    } else if (x < 0.33) {
      kind = "comment";
      t = "// " + pick(r, ["check " + word(r), fnName(r) + " " + word(r), "TODO: " + fnName(r), "update " + word(r) + " " + word(r), "retry on " + word(r)]);
    } else if (x < 0.39) {
      kind = "hex";
      const n = 2 + Math.floor(r() * 5);
      const w: string[] = ["0x" + hex(r, 8) + ":"];
      for (let i = 0; i < n; i++) w.push(hex(r, 4));
      t = w.join(" ");
    } else {
      t = pick(r, [
        () => `const ${ident(r)} = ${fnName(r)}(${args(r)});`,
        () => `${ident(r)}.${fnName(r)}(${args(r)});`,
        () => `${ident(r)}[${pick(r, ["i", "index", num(r)])}] = ${ident(r)} ${pick(r, BOPS)} ${num(r)};`,
        () => `return ${ident(r)} ${pick(r, BOPS)} ${num(r)};`,
        () => `${ident(r)}: ${num(r)},`,
        () => `let ${ident(r)} = ${ident(r)}.${word(r)};`,
        () => `const ${ident(r)} = await ${fnName(r)}(${ident(r)});`,
        () => `${ident(r)} = (${ident(r)} ${pick(r, BOPS)} ${num(r)}) & 0xFF;`,
        () => `if (!${ident(r)}) return ${pick(r, ["null", "false", "-1", "0"])};`,
        () => `${ident(r)}.${pick(r, ["push", "set", "write", "emit"])}(${ident(r)});`,
            ])();
    }
    return { text: t, kind, indent };
  }
}

const hexToRgb = (c: string): [number, number, number] => {
  const m = c.trim().replace("#", "");
  const v = m.length === 3 ? m.split("").map((h) => h + h).join("") : m.slice(0, 6);
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const mixWhite = (c: [number, number, number], t: number): [number, number, number] =>
  c.map((v) => Math.round(v + (255 - v) * t)) as [number, number, number];

export const makeCodeColumnsTexture = (opts: {
  widthPx: number;
  heightPx: number;
  seed: number;
  columns: number;
  fontPx: number; // glyph size in texture px; render so that on-screen size is ~1/2 of this (2x rule)
  color?: string; // default #5FD0FF
  opacity?: number; // global alpha multiplier, default 0.9
  density?: number; // 0..1: fewer blank lines and longer lines as it grows, default 0.85
  /** alpha of a uniform dark backing (0 = fully transparent, default). A tiny value such as 0.04
   *  makes the whole plane write depth, which keeps DOF from treating the gaps as far background. */
  backing?: number;
  /** optional external seeded rng; overrides `seed` */
  rng?: () => number;
}): CanvasTexture => {
  const r = opts.rng ?? mulberry32(opts.seed);
  const W = Math.round(opts.widthPx);
  const H = Math.round(opts.heightPx);
  const cols = Math.max(1, Math.floor(opts.columns));
  const fontPx = Math.max(4, opts.fontPx);
  const density = Math.max(0.05, Math.min(1, opts.density ?? 0.85));
  const opacity = opts.opacity ?? 0.9;
  const base = hexToRgb(opts.color ?? CODE_DEFAULT_COLOR);
  const bright = mixWhite(base, 0.45);
  const dim = base;

  const cv = createCanvas(W, H);
  const g = get2d(cv);
  if (opts.backing && opts.backing > 0) {
    g.fillStyle = `rgba(4,14,30,${opts.backing})`;
    g.fillRect(0, 0, W, H);
  }
  g.font = `500 ${fontPx}px ${CODE_FONT_STACK}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  // no programming ligatures (=> ≥ ⟸ ...): plain glyphs read as raw terminal text, like the ref
  g.textRendering = "optimizeSpeed";
  const charW = g.measureText("0000000000").width / 10 || fontPx * 0.6;

  const rows = Math.max(1, Math.round(H / (fontPx * CODE_LINE_HEIGHT)));
  const pitch = H / rows; // exact vertical tiling
  const cellW = W / cols;
  const gutter = Math.min(cellW * 0.12, fontPx * 1.6);
  const indentW = charW * 2;

  for (let c = 0; c < cols; c++) {
    // per-column variation: inset, max line length and brightness
    const x0 = c * cellW + gutter * (0.5 + r() * 0.5);
    const maxW = cellW - gutter - (x0 - c * cellW);
    const colAlpha = 0.85 + r() * 0.15;
    const maxChars = Math.max(4, Math.floor(maxW / charW));
    const lenScale = 0.45 + 0.55 * density;
    const gen = new CodeGen(r, density);
    // warm up so columns do not all start at depth 0
    const warm = Math.floor(r() * 12);
    for (let i = 0; i < warm; i++) gen.next();

    for (let row = 0; row < rows; row++) {
      const ln = gen.next();
      if (ln.kind === "blank") continue;
      const indentChars = Math.round((ln.indent * indentW) / charW);
      let budget = Math.max(3, Math.floor((maxChars - indentChars) * (0.55 + 0.45 * r()) * lenScale + maxChars * 0.25 * density));
      budget = Math.min(budget, maxChars - indentChars);
      if (budget < 3) continue;
      let text = ln.text;
      if (text.length > budget) {
        const cut = text.lastIndexOf(" ", budget);
        text = text.slice(0, cut > budget * 0.5 ? cut : budget);
      }
      const y = (row + 0.5) * pitch;
      const x = x0 + ln.indent * indentW;
      const lineA = colAlpha * opacity * (0.8 + 0.2 * r());
      if (ln.kind === "comment") {
        g.fillStyle = rgba(dim, lineA * 0.7);
        g.fillText(text, x, y);
        continue;
      }
      if (ln.kind === "hex") {
        g.fillStyle = rgba(dim, lineA * 0.9);
        g.fillText(text, x, y);
        continue;
      }
      // token-wise: a few highlighted tokens (keywords / numbers) brighter, like a syntax theme
      const parts = text.split(/(\s+)/);
      let cx = x;
      for (const p of parts) {
        if (!p) continue;
        if (!/^\s+$/.test(p)) {
          const isKw = KW.includes(p.replace(/[^a-z]/g, ""));
          const isNum = /0x[0-9A-F]+|^\d+/.test(p);
          const hi = isKw || (isNum && r() < 0.6) || r() < 0.06;
          g.fillStyle = rgba(hi ? bright : base, lineA * (hi ? 1 : 0.94));
          g.fillText(p, cx, y);
        }
        cx += p.length * charW;
      }
    }
  }

  const tex = finishTexture(cv, { wrap: RepeatWrapping });
  tex.userData = { rows, pitchPx: pitch, columns: cols };
  tex.name = "codeColumns";
  return tex;
};
