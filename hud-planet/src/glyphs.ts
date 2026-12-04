// Procedural glyph alphabet: original, seeded, made of simple strokes.
// A glyph lives in a box 0.62 wide x 1 tall (y down). Nothing is read from fonts.
import { mulberry32 } from "./rng";

export type Stroke =
  | { k: "l"; x0: number; y0: number; x1: number; y1: number }
  | { k: "a"; cx: number; cy: number; r: number; a0: number; a1: number }
  | { k: "d"; x: number; y: number };
export type Glyph = Stroke[];

const W = 0.62;
const GLYPH_COUNT = 56;

const makeAlphabet = (): Glyph[] => {
  const rnd = mulberry32(90210);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const xs = [0, W / 2, W];
  const ys = [0, 0.5, 1];
  const out: Glyph[] = [];
  for (let g = 0; g < GLYPH_COUNT; g++) {
    const glyph: Glyph = [];
    const parts = 2 + Math.floor(rnd() * 2);
    for (let p = 0; p < parts; p++) {
      const t = rnd();
      if (t < 0.28) {
        const x = pick(xs);
        const y0 = pick([0, 0, 0.5]);
        glyph.push({ k: "l", x0: x, y0, x1: x, y1: y0 === 0 ? pick([0.5, 1, 1]) : 1 });
      } else if (t < 0.45) {
        const y = pick(ys);
        glyph.push({ k: "l", x0: pick([0, 0, W / 2]), y0: y, x1: pick([W / 2, W, W]), y1: y });
      } else if (t < 0.62) {
        glyph.push({ k: "l", x0: pick([0, W]), y0: pick([0, 0.5]), x1: pick([W / 2, 0, W]), y1: pick([0.5, 1]) });
      } else if (t < 0.88) {
        const cy = pick([0.28, 0.5, 0.72]);
        const r = pick([0.22, 0.28, 0.31]);
        const open = pick([0, 90, 180, 270]);
        const span = pick([180, 180, 270]);
        glyph.push({ k: "a", cx: W / 2, cy, r, a0: open, a1: open + span });
      } else {
        glyph.push({ k: "d", x: pick(xs), y: pick([0.2, 0.5, 0.85]) });
      }
    }
    out.push(glyph);
  }
  return out;
};

export const ALPHABET: Glyph[] = makeAlphabet();

// Chevron marks for the big "> < <" style labels (generic arrow marks).
export const CHEVRON_R: Glyph = [
  { k: "l", x0: 0, y0: 0.1, x1: W, y1: 0.5 },
  { k: "l", x0: W, y0: 0.5, x1: 0, y1: 0.9 },
];
export const CHEVRON_L: Glyph = [
  { k: "l", x0: W, y0: 0.1, x1: 0, y1: 0.5 },
  { k: "l", x0: 0, y0: 0.5, x1: W, y1: 0.9 },
];

/** Seeded glyph string: indices into ALPHABET, -1 = space. */
export const glyphString = (seed: number, n: number): number[] => {
  const rnd = mulberry32(seed * 7919 + 17);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const space = i > 0 && i < n - 1 && out[i - 1] !== -1 && rnd() < 0.16;
    out.push(space ? -1 : Math.floor(rnd() * ALPHABET.length));
  }
  return out;
};

/** Draw glyph strokes at (x, y) top-left with glyph height h. Caller sets stroke style. */
export const drawGlyph = (ctx: CanvasRenderingContext2D, g: Glyph, x: number, y: number, h: number) => {
  for (const s of g) {
    ctx.beginPath();
    if (s.k === "l") {
      ctx.moveTo(x + s.x0 * h, y + s.y0 * h);
      ctx.lineTo(x + s.x1 * h, y + s.y1 * h);
      ctx.stroke();
    } else if (s.k === "a") {
      ctx.arc(x + s.cx * h, y + s.cy * h, s.r * h, (s.a0 * Math.PI) / 180, (s.a1 * Math.PI) / 180);
      ctx.stroke();
    } else {
      ctx.arc(x + s.x * h, y + s.y * h, Math.max(0.08 * h, ctx.lineWidth * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

export const GLYPH_ADVANCE = 0.95; // per glyph height
