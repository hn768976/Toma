import * as THREE from "three";
import { mulberry32 } from "../engine/rng";

/**
 * One 4096² canvas holding 4 "pages" of generic, original pseudo-code
 * (1024 px wide, 128 lines each). Panels show a window of a page and scroll
 * through it by whole lines. Alpha carries the glyphs; colour is applied in
 * the shader. Drawn once, deterministically (seeded).
 */
export const ATLAS = {
  size: 4096,
  pages: 4,
  pageWidth: 1024,
  lineHeight: 32,
  lines: 128,
  fontPx: 22,
  charAdvance: 13.2, // JetBrains Mono advance at 22 px
};

const KW = ["if", "for", "while", "return", "const", "let", "else", "switch", "case", "break", "async", "await", "new", "struct", "fn", "match"];
const ID = ["buffer", "state", "node", "index", "offset", "frame", "packet", "cache", "vector", "queue", "handle", "token", "count", "mask", "delta", "result", "addr", "chunk", "sector", "flags"];
const FN = ["update", "parse", "flush", "resolve", "encode", "decode", "alloc", "sync", "dispatch", "compile", "hash", "emit", "scan", "merge", "verify", "load"];
const OP = [" = ", " += ", " == ", " != ", " < ", " >> ", " & ", " | ", " -> ", " := "];

function hex(r: () => number, n: number) {
  let s = "0x";
  for (let i = 0; i < n; i++) s += "0123456789ABCDEF"[Math.floor(r() * 16)];
  return s;
}

function codeLine(r: () => number, depth: number): string {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const ind = "  ".repeat(depth);
  const k = r();
  if (k < 0.12) return `${ind}${pick(KW)} (${pick(ID)}${pick(OP)}${Math.floor(r() * 512)}) {`;
  if (k < 0.22) return `${ind}}`;
  if (k < 0.42) return `${ind}${pick(ID)}[${pick(ID)}]${pick(OP)}${hex(r, 2 + Math.floor(r() * 4))};`;
  if (k < 0.58) return `${ind}${pick(ID)}.${pick(FN)}(${pick(ID)}, ${pick(ID)}_${Math.floor(r() * 64)});`;
  if (k < 0.66) return `${ind}${pick(KW)} ${pick(ID)}${pick(OP)}${pick(FN)}_${pick(ID)}(${Math.floor(r() * 99)});`;
  if (k < 0.72) return `${ind}// ${pick(FN)} ${pick(ID)} ${pick(ID)}`;
  if (k < 0.8) return `${ind}${pick(FN)}(${hex(r, 4)}, ${hex(r, 4)}, ${hex(r, 2)});`;
  if (k < 0.86) return `${ind}[${Math.floor(r() * 9999)}] ${pick(ID)}_${pick(ID)}${pick(OP)}${pick(ID)}`;
  if (k < 0.93) return "";
  return `${ind}${pick(ID)}${pick(OP)}{ ${hex(r, 2)}, ${hex(r, 2)}, ${hex(r, 2)}, ${hex(r, 2)} };`;
}

export function buildAtlas(family: string) {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS.size;
  canvas.height = ATLAS.size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `${ATLAS.fontPx}px '${family}'`;
  ctx.textBaseline = "middle";
  const r = mulberry32(90210);
  for (let p = 0; p < ATLAS.pages; p++) {
    const x0 = p * ATLAS.pageWidth + 8;
    let depth = 0;
    for (let l = 0; l < ATLAS.lines; l++) {
      const y = l * ATLAS.lineHeight + ATLAS.lineHeight / 2;
      // occasional highlighted block (selection-like bar)
      if (r() < 0.05) {
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(x0, y - ATLAS.lineHeight / 2 + 3, (0.3 + 0.6 * r()) * (ATLAS.pageWidth - 16), ATLAS.lineHeight * (1 + Math.floor(r() * 3)) - 6);
      }
      let s = codeLine(r, depth);
      if (s.trim().endsWith("{")) depth = Math.min(4, depth + 1);
      if (s.trim() === "}") depth = Math.max(0, depth - 1);
      const maxChars = Math.floor((ATLAS.pageWidth - 16) / ATLAS.charAdvance);
      if (s.length > maxChars) s = s.slice(0, maxChars);
      const bright = r() < 0.18;
      ctx.fillStyle = bright ? "rgba(255,255,255,1)" : `rgba(255,255,255,${(0.5 + 0.3 * r()).toFixed(3)})`;
      ctx.fillText(s, x0, y);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; // alpha only
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** UV rect (u0, v0 at top-left; u1, v1) of `nLines` lines × `chars` chars of a page, from line `l0`. */
export function atlasWindow(page: number, l0: number, nLines: number, chars: number, colStart = 0) {
  const s = ATLAS.size;
  const u0 = (page * ATLAS.pageWidth + 8 + colStart * ATLAS.charAdvance) / s;
  const u1 = u0 + (chars * ATLAS.charAdvance) / s;
  const vTop = (l0 * ATLAS.lineHeight) / s;
  const vBot = vTop + (nLines * ATLAS.lineHeight) / s;
  return [u0, vTop, u1, vBot] as [number, number, number, number];
}
