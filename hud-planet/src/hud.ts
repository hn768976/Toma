// Canvas2D HUD layer. Pure function of time t (seconds) and palette.
// Everything is drawn in design units (898 x 506); the caller sets the scale.
import {
  BOTTOM_CIRCLE,
  CURVES,
  DIAMOND,
  EMBLEM,
  GEAR,
  ICONS,
  MOLECULE,
  PANEL_BOTTOM,
  PANEL_TR,
  Palette,
  PLANET,
  RIGHT_TRIANGLE,
  Span,
  TEXTS,
  Vec2,
} from "./config";
import { ALPHABET, CHEVRON_L, CHEVRON_R, drawGlyph, GLYPH_ADVANCE, glyphString } from "./glyphs";
import { LOOK } from "./look";
import { hash2 } from "./rng";

type Ctx = CanvasRenderingContext2D;
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
/** eased build-on progress 0..1 */
const prog = (t: number, s: Span) => easeOut(clamp01((t - s[0]) / Math.max(1e-6, s[1] - s[0])));
/** flicker when an element switches on: a few frames of on/off, then steady */
const flick = (t: number, s: Span, id: number) => {
  if (t < s[0]) return 0;
  const dt = t - s[0];
  if (dt > 0.16) return 1;
  return hash2(Math.round(t * 30), id) > 0.35 ? 1 : 0.25;
};

const style = (ctx: Ctx, color: string, width: number, alpha: number) => {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha * LOOK.hudOpacity;
};

const arcP = (ctx: Ctx, c: Vec2, r: number, a0: number, a1: number, p: number) => {
  if (p <= 0) return;
  ctx.beginPath();
  ctx.arc(c[0], c[1], r, a0 * D2R, (a0 + (a1 - a0) * p) * D2R, a1 < a0);
  ctx.stroke();
};
const circleP = (ctx: Ctx, c: Vec2, r: number, p: number, start = -90) => arcP(ctx, c, r, start, start + 360, p);
const dot = (ctx: Ctx, c: Vec2, r: number) => {
  ctx.beginPath();
  ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
  ctx.fill();
};

/** polyline drawn on by arc length */
const polyP = (ctx: Ctx, pts: Vec2[], p: number, close = false) => {
  if (p <= 0) return;
  const P = close ? [...pts, pts[0]] : pts;
  let total = 0;
  for (let i = 1; i < P.length; i++) total += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  let left = total * p;
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length && left > 0; i++) {
    const seg = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const k = Math.min(1, left / seg);
    ctx.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k);
    left -= seg;
  }
  ctx.stroke();
};
const bezierPts = (b: [Vec2, Vec2, Vec2, Vec2], n = 48): Vec2[] => {
  const out: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const u = 1 - s;
    const w = [u * u * u, 3 * u * u * s, 3 * u * s * s, s * s * s];
    out.push([
      w[0] * b[0][0] + w[1] * b[1][0] + w[2] * b[2][0] + w[3] * b[3][0],
      w[0] * b[0][1] + w[1] * b[1][1] + w[2] * b[2][1] + w[3] * b[3][1],
    ]);
  }
  return out;
};
const regular = (c: Vec2, r: number, n: number, rotDeg: number): Vec2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (rotDeg + (360 / n) * i) * D2R;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)] as Vec2;
  });

// ---------------------------------------------------------------------------
const drawText = (ctx: Ctx, t: number, pal: Palette, i: number) => {
  const b = TEXTS[i];
  if (t < b.span[0]) return;
  const color = b.color === "line" ? pal.line : b.color === "accent" ? pal.accent : pal.lineDim;
  const lines = b.lines ?? 1;
  const total = b.n * lines;
  let p = clamp01((t - b.span[0]) / (b.span[1] - b.span[0]));
  let seed = b.seed;
  // periodic retype during the hold
  if (b.blink && t > b.span[1] + 0.5) {
    const k = Math.floor((t - b.span[1] - 0.5) / b.blink);
    const ph = (t - b.span[1] - 0.5) - k * b.blink;
    seed = b.seed + 1000 * (k + 1) * (k % 2);
    p = ph < 0.35 ? ph / 0.35 : 1;
  }
  const visible = Math.floor(p * total + 1e-6);
  style(ctx, color, b.big ? b.size * 0.13 : Math.max(0.35, b.size * 0.11), flick(t, b.span, 500 + i));
  ctx.lineCap = "round";
  let drawn = 0;
  for (let l = 0; l < lines && drawn < visible; l++) {
    const str = b.big ? bigString(b.seed, b.n) : glyphString(seed * 31 + l, b.n);
    const y = b.at[1] - b.size / 2 + l * (b.lineGap ?? b.size * 1.5);
    for (let j = 0; j < str.length && drawn < visible; j++, drawn++) {
      const g = str[j];
      if (g === -1) continue;
      const glyph = g === -2 ? CHEVRON_R : g === -3 ? CHEVRON_L : ALPHABET[g];
      drawGlyph(ctx, glyph, b.at[0] + j * b.size * GLYPH_ADVANCE, y, b.size);
    }
  }
  // blinking cursor while typing
  if (p < 1 && Math.round(t * 30) % 4 < 2) {
    ctx.globalAlpha = 0.8;
    const l = Math.min(lines - 1, Math.floor(visible / b.n));
    const j = visible - l * b.n;
    ctx.fillRect(b.at[0] + j * b.size * GLYPH_ADVANCE, b.at[1] - b.size / 2 + l * (b.lineGap ?? b.size * 1.5), b.size * 0.5, b.size);
  }
};
// big labels: a chevron mark followed by seeded glyphs
const bigString = (seed: number, n: number) => {
  const s = glyphString(seed, n);
  s[0] = seed % 2 ? -2 : ALPHABET.length > 40 ? 40 : 0;
  if (n > 2) s[1] = -3;
  return s;
};

// ---------------------------------------------------------------------------
const drawPlanetRings = (ctx: Ctx, t: number, pal: Palette) => {
  const c = PLANET.centre;
  const R = PLANET.rings;
  style(ctx, pal.line, LOOK.lineWidth * 1.3, flick(t, R.rim, 1));
  circleP(ctx, c, PLANET.rimRadius, prog(t, R.rim), 120);
  style(ctx, pal.accent, LOOK.thinWidth, flick(t, R.redThin.span, 2));
  circleP(ctx, c, R.redThin.r, prog(t, R.redThin.span), 200);
  // dashed red ring, slowly rotating
  const pd = prog(t, R.redDash.span);
  if (pd > 0) {
    style(ctx, pal.accent, LOOK.thinWidth * 0.8, 0.55 * flick(t, R.redDash.span, 3));
    const n = R.redDash.dashes;
    const rot = t * R.redDash.degPerSec;
    for (let i = 0; i < Math.floor(n * pd); i++) {
      if (i % 7 === 3) continue; // gaps
      const a0 = rot + (360 / n) * i;
      arcP(ctx, c, R.redDash.r, a0, a0 + (360 / n) * 0.3, 1);
    }
  }
  // dotted ring
  const pdot = prog(t, R.dots.span);
  if (pdot > 0) {
    style(ctx, pal.line, 1, 0.85 * flick(t, R.dots.span, 4));
    const n = Math.floor(R.dots.count * pdot);
    for (let i = 0; i < n; i++) {
      const a = (R.dots.from + ((R.dots.to - R.dots.from) * i) / R.dots.count) * D2R;
      dot(ctx, [c[0] + R.dots.r * Math.cos(a), c[1] + R.dots.r * Math.sin(a)], i % 5 === 0 ? 0.75 : 0.45);
    }
    // a few dots on the right-hand side too
    for (let i = 0; i < Math.floor(24 * pdot); i++) {
      const a = (-55 + i * 3.2) * D2R;
      dot(ctx, [c[0] + (R.dots.r - 4) * Math.cos(a), c[1] + (R.dots.r - 4) * Math.sin(a)], 0.45);
    }
  }
  // outer red arc on the lower left
  style(ctx, pal.accent, LOOK.thinWidth * 0.8, 0.6 * flick(t, R.redDash.span, 5));
  arcP(ctx, c, 146, 112, 210, prog(t, [R.redDash.span[0] + 0.1, R.redDash.span[1] + 0.2]));
  arcP(ctx, c, 124, 290, 345, prog(t, [R.redDash.span[0] + 0.15, R.redDash.span[1] + 0.2]));
  // big cyan arc with end circles
  const pa = prog(t, R.bigArc.span);
  style(ctx, pal.line, LOOK.lineWidth, flick(t, R.bigArc.span, 6));
  arcP(ctx, c, R.bigArc.r, R.bigArc.from, R.bigArc.to, pa);
  if (pa > 0.98) {
    for (const a of [R.bigArc.from, R.bigArc.to]) {
      ctx.beginPath();
      ctx.arc(c[0] + R.bigArc.r * Math.cos(a * D2R), c[1] + R.bigArc.r * Math.sin(a * D2R), 2.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // thin red underline strokes next to the planet label
  const pl = prog(t, [1.95, 2.35]);
  style(ctx, pal.accent, 0.5, pl > 0 ? 0.8 : 0);
  for (let i = 0; i < 3; i++) polyP(ctx, [[325, 192 + i * 4], [368 - i * 6, 192 + i * 4]], pl);
};

const drawDiamond = (ctx: Ctx, t: number, pal: Palette) => {
  const c = DIAMOND.centre;
  style(ctx, pal.line, LOOK.lineWidth * 1.25, flick(t, DIAMOND.ring.span, 10));
  circleP(ctx, c, DIAMOND.ring.r, prog(t, DIAMOND.ring.span), -90);
  style(ctx, pal.lineDim, LOOK.thinWidth * 0.8, 0.6 * flick(t, [0.3, 0.5], 18));
  arcP(ctx, c, 82, -75, -25, prog(t, [0.3, 0.5]));
  style(ctx, pal.accent, LOOK.thinWidth * 1.2, flick(t, DIAMOND.redRing.span, 11));
  arcP(ctx, c, DIAMOND.redRing.r, DIAMOND.redRing.from, DIAMOND.redRing.to, prog(t, DIAMOND.redRing.span));
  // diamond outline (+ partial second outline)
  const h = DIAMOND.halfDiag;
  const po = prog(t, DIAMOND.outline);
  style(ctx, pal.line, LOOK.lineWidth, flick(t, DIAMOND.outline, 12));
  polyP(ctx, [[c[0], c[1] - h], [c[0] + h, c[1]], [c[0], c[1] + h], [c[0] - h, c[1]]], po, true);
  style(ctx, pal.line, LOOK.thinWidth, 0.8 * flick(t, DIAMOND.outline, 13));
  polyP(ctx, [[c[0] - 3, c[1] + h + 2], [c[0] - h - 5, c[1] - 0], [c[0] - 22, c[1] - h + 15]], po);
  // cube: hexagon with spokes
  const pc = prog(t, DIAMOND.cube);
  style(ctx, pal.line, LOOK.thinWidth * 1.2, flick(t, DIAMOND.cube, 14));
  const hex = regular(c, DIAMOND.cubeR, 6, -90);
  polyP(ctx, hex, pc, true);
  for (let i = 0; i < 3; i++) polyP(ctx, [hex[i], hex[i + 3]], pc);
  if (pc > 0.5) dot(ctx, c, 1.3);
  // red dots (pulse gently during the hold)
  const pd = prog(t, DIAMOND.dots.span);
  if (pd > 0) {
    DIAMOND.dots.at.forEach((p, i) => {
      style(ctx, pal.accent, 1, flick(t, DIAMOND.dots.span, 15 + i) * (0.75 + 0.25 * Math.cos(t * 2.1 + i * 2)));
      ctx.fillRect(p[0] - 1.8, p[1] - 1.8, 3.6, 3.6);
    });
  }
  style(ctx, pal.line, LOOK.thinWidth, flick(t, DIAMOND.smallRing.span, 19));
  circleP(ctx, DIAMOND.smallRing.at, DIAMOND.smallRing.r, prog(t, DIAMOND.smallRing.span));
  // tiny cross marks near the dots
  if (pd > 0.5) {
    style(ctx, pal.accent, 0.5, 0.8);
    for (const [x, y] of [[481, 268], [452, 296]] as Vec2[]) {
      polyP(ctx, [[x - 2, y], [x + 2, y]], 1);
      polyP(ctx, [[x, y - 2], [x, y + 2]], 1);
    }
  }
};

const drawBottomCircle = (ctx: Ctx, t: number, pal: Palette) => {
  const c = BOTTOM_CIRCLE.centre;
  style(ctx, pal.line, LOOK.lineWidth * 1.25, flick(t, BOTTOM_CIRCLE.ring.span, 20));
  circleP(ctx, c, BOTTOM_CIRCLE.ring.r, prog(t, BOTTOM_CIRCLE.ring.span), 90);
  style(ctx, pal.accent, LOOK.thinWidth, flick(t, BOTTOM_CIRCLE.redRing.span, 21));
  circleP(ctx, c, BOTTOM_CIRCLE.redRing.r, prog(t, BOTTOM_CIRCLE.redRing.span), 180);
  const pt = prog(t, BOTTOM_CIRCLE.triangle.span);
  if (pt <= 0) return;
  const r = BOTTOM_CIRCLE.triangle.r;
  const tri = regular([c[0], c[1] + 3], r, 3, -90);
  // late in the hold the triangle fills with a soft accent light
  const pf = prog(t, BOTTOM_CIRCLE.triangle.fill);
  if (pf > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3 * pf;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(tri[0][0], tri[0][1]);
    tri.forEach((p) => ctx.lineTo(p[0], p[1]));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  style(ctx, pal.lineDim, LOOK.thinWidth, flick(t, BOTTOM_CIRCLE.triangle.span, 22));
  polyP(ctx, tri, pt, true);
  polyP(ctx, regular([c[0], c[1] + 3], r * 0.78, 3, -90), pt, true);
  // hatch inside the inner triangle
  ctx.save();
  ctx.beginPath();
  const inner = regular([c[0], c[1] + 3], r * 0.7, 3, -90);
  ctx.moveTo(inner[0][0], inner[0][1]);
  inner.forEach((p) => ctx.lineTo(p[0], p[1]));
  ctx.closePath();
  ctx.clip();
  style(ctx, pal.lineDim, 0.45, 0.75 * pt);
  for (let k = -30; k <= 30; k += 2.6) {
    ctx.beginPath();
    ctx.moveTo(c[0] + k - 20, c[1] + 25);
    ctx.lineTo(c[0] + k + 20, c[1] - 20);
    ctx.stroke();
  }
  ctx.restore();
  // small inner circle
  style(ctx, pal.line, LOOK.thinWidth, pt);
  circleP(ctx, [c[0], c[1] + 6], 3.5, pt);
};

const drawGear = (ctx: Ctx, t: number, pal: Palette) => {
  const c = GEAR.centre;
  // disc + teeth
  const pdisc = prog(t, GEAR.disc.span);
  if (pdisc > 0) {
    ctx.globalAlpha = 0.7 * pdisc * flick(t, GEAR.disc.span, 30);
    ctx.fillStyle = pal.gearFill;
    ctx.beginPath();
    ctx.arc(c[0], c[1], GEAR.disc.r, 0, Math.PI * 2);
    ctx.fill();
    style(ctx, pal.lineDim, 0.55, 0.8 * pdisc);
    const rot = t * GEAR.disc.degPerSec;
    for (let i = 0; i < GEAR.disc.teeth; i++) {
      const a = (rot + (360 / GEAR.disc.teeth) * i) * D2R;
      const r0 = GEAR.disc.r - (i % 6 === 0 ? 5 : 3);
      polyP(ctx, [[c[0] + r0 * Math.cos(a), c[1] + r0 * Math.sin(a)], [c[0] + GEAR.disc.r * Math.cos(a), c[1] + GEAR.disc.r * Math.sin(a)]], 1);
    }
  }
  style(ctx, pal.line, LOOK.lineWidth * 1.25, flick(t, GEAR.ring.span, 31));
  circleP(ctx, c, GEAR.ring.r, prog(t, GEAR.ring.span), 0);
  style(ctx, pal.accent, LOOK.thinWidth, flick(t, GEAR.redArc.span, 32));
  arcP(ctx, c, GEAR.redArc.r, GEAR.redArc.from, GEAR.redArc.to, prog(t, GEAR.redArc.span));
  arcP(ctx, c, GEAR.redArc.r, 20, 70, prog(t, GEAR.redArc.span));
  // inner rings, crosshair, small diamond
  const pi = prog(t, GEAR.innerRings.span);
  if (pi > 0) {
    style(ctx, pal.lineDim, LOOK.thinWidth, flick(t, GEAR.innerRings.span, 33));
    circleP(ctx, c, 36, pi);
    circleP(ctx, c, 26, pi, 90);
    style(ctx, pal.accent, LOOK.thinWidth, flick(t, GEAR.innerRings.span, 34));
    polyP(ctx, [[c[0] - 24, c[1]], [c[0] - 8, c[1]]], pi);
    polyP(ctx, [[c[0] + 8, c[1]], [c[0] + 24, c[1]]], pi);
    polyP(ctx, [[c[0], c[1] - 8], [c[0] + 8, c[1]], [c[0], c[1] + 8], [c[0] - 8, c[1]]], pi, true);
    if (pi > 0.6) dot(ctx, c, 1.4);
    style(ctx, pal.accent, 0.4, 0.8 * pi);
    for (let i = 0; i < 6; i++) polyP(ctx, [[c[0] - 7 + i * 2.6, c[1] + 16], [c[0] - 6 + i * 2.6, c[1] + 16]], pi);
  }
};

const drawEmblem = (ctx: Ctx, t: number, pal: Palette) => {
  const c = EMBLEM.centre;
  const po = prog(t, EMBLEM.outer);
  if (po > 0) {
    style(ctx, pal.accent, LOOK.thinWidth, 0.7 * flick(t, EMBLEM.outer, 40));
    circleP(ctx, c, EMBLEM.r, po);
    circleP(ctx, c, EMBLEM.r * 0.82, po, 90);
    const rot = -90 + t * EMBLEM.degPerSec;
    const tri = regular(c, EMBLEM.r * 0.7, 3, rot);
    polyP(ctx, tri, po, true);
    tri.forEach((p) => circleP(ctx, p, 9, po));
    circleP(ctx, c, 13, po, 0);
    circleP(ctx, [c[0] + 8, c[1] - 6], 22, po, 30);
    circleP(ctx, [c[0] - 9, c[1] + 5], 17, po, 200);
    polyP(ctx, [[140, 150], [140, 155]], po);
    style(ctx, pal.accent, 1, po);
    dot(ctx, [140, 158], 2.2);
    dot(ctx, [139, 172], 2.2);
    style(ctx, pal.line, LOOK.thinWidth, po);
    polyP(ctx, [[128, 72], [131, 77], [125, 77]], po, true);
    dot(ctx, [165, 90], 1.6);
  }
  const pi = prog(t, EMBLEM.inner);
  if (pi > 0) {
    style(ctx, pal.line, LOOK.thinWidth * 1.3, flick(t, EMBLEM.inner, 41));
    circleP(ctx, c, 6.5, pi);
    circleP(ctx, c, 19, pi, 45);
  }
};

const drawRightTriangle = (ctx: Ctx, t: number, pal: Palette) => {
  const p = prog(t, RIGHT_TRIANGLE.span);
  if (p <= 0) return;
  const c = RIGHT_TRIANGLE.centre;
  const s = RIGHT_TRIANGLE.size;
  style(ctx, pal.accent, LOOK.lineWidth, flick(t, RIGHT_TRIANGLE.span, 50));
  for (const k of [1, 0.84, 0.7]) {
    const r = (s / Math.sqrt(3)) * k;
    polyP(ctx, regular([c[0], c[1] + 6], r, 3, -90), p, true);
    ctx.lineWidth = LOOK.thinWidth;
  }
  const pf = prog(t, RIGHT_TRIANGLE.fill);
  if (pf > 0) {
    ctx.globalAlpha = 0.12 * pf * LOOK.hudOpacity;
    const tri = regular([c[0], c[1] + 6], (s / Math.sqrt(3)) * 0.84, 3, -90);
    ctx.beginPath();
    tri.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fill();
  }
  // inner label "> < <"
  style(ctx, pal.line, 0.9, p);
  [CHEVRON_R, CHEVRON_L, CHEVRON_L].forEach((g, i) => drawGlyph(ctx, g, c[0] - 10 + i * 7, c[1] + 1, 7));
  // red bars below
  style(ctx, pal.accent, 1, p);
  for (let i = 0; i < 3; i++) ctx.fillRect(735 + i * 3.4, 387, 1.6, 6);
};

const drawMolecule = (ctx: Ctx, t: number, pal: Palette) => {
  const p = prog(t, MOLECULE.span);
  if (p <= 0) return;
  const c = MOLECULE.centre;
  style(ctx, pal.accent, LOOK.lineWidth, flick(t, MOLECULE.span, 60));
  const hex = regular(c, MOLECULE.r, 6, -90 + t * 1.5);
  polyP(ctx, hex, p, true);
  const pin = prog(t, MOLECULE.inner);
  if (pin > 0) {
    ctx.globalAlpha = 0.14 * pin * LOOK.hudOpacity;
    ctx.beginPath();
    hex.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fill();
    style(ctx, pal.accent, LOOK.thinWidth, pin);
    polyP(ctx, regular(c, MOLECULE.r * 0.7, 6, -90 + t * 1.5), pin, true);
  }
  style(ctx, pal.accent, LOOK.thinWidth, p);
  polyP(ctx, [hex[0], [285, 398]], p);
  circleP(ctx, [285, 395], 3, p);
  polyP(ctx, [hex[2], [294, 460]], p);
  circleP(ctx, [297, 463], 3, p);
  // three-armed star
  style(ctx, pal.lineDim, LOOK.thinWidth, p);
  for (let i = 0; i < 3; i++) {
    const a = (-90 + 120 * i + t * 8) * D2R;
    polyP(ctx, [[310, 415], [310 + 6 * Math.cos(a), 415 + 6 * Math.sin(a)]], p);
  }
};

const drawIcons = (ctx: Ctx, t: number, pal: Palette) => {
  ICONS.at.forEach((c, i) => {
    const span: Span = [ICONS.span[0] + i * 0.08, ICONS.span[1] + i * 0.08];
    const p = prog(t, span);
    if (p <= 0) return;
    const h = ICONS.size / 2;
    style(ctx, pal.line, LOOK.thinWidth * 1.2, flick(t, span, 70 + i));
    if (i === 0) {
      const m = prog(t, ICONS.morph);
      if (m < 1) {
        ctx.globalAlpha *= 1 - m;
        circleP(ctx, c, h * 0.8, p);
      }
      if (m > 0) {
        ctx.globalAlpha = LOOK.hudOpacity * m;
        ctx.beginPath();
        ctx.roundRect(c[0] - h, c[1] - h, 2 * h, 2 * h, 5);
        ctx.stroke();
        ctx.fillRect(c[0] - 6, c[1] + h + 3, 12, 1.4);
      }
      circleP(ctx, [c[0] - 2, c[1] + 2], 2.5, p);
    } else if (i === 1) {
      polyP(ctx, [[c[0] - h, c[1] - h + 4], [c[0] - h + 4, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], p, true);
      circleP(ctx, [c[0] + 2, c[1] + 2], 3, p);
    } else {
      polyP(ctx, [[c[0] - h, c[1] - h], [c[0] + h - 5, c[1] - h], [c[0] + h, c[1] - h + 5], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], p, true);
      polyP(ctx, [[c[0] - 3, c[1] + 3], [c[0] + 3, c[1] + 3]], p);
    }
  });
};

const drawPanels = (ctx: Ctx, t: number, pal: Palette) => {
  // top-right panel
  const [x0, y0, x1, y1] = PANEL_TR.box;
  const p = prog(t, PANEL_TR.span);
  if (p > 0) {
    style(ctx, pal.line, LOOK.lineWidth, flick(t, PANEL_TR.span, 80));
    polyP(ctx, [[x0 + 4, y0], [x0 + 85, y0], [x0 + 92, y0 + 7], [x0 + 85, y0 + 14], [x0 + 85, y1 - 18], [x0 + 60, y1 - 18], [x0 + 52, y1 - 10], [x0, y1 - 10], [x0, y0 + 4]], p, true);
    style(ctx, pal.accent, LOOK.thinWidth, flick(t, PANEL_TR.span, 81));
    polyP(ctx, [[x0 + 92, y0 + 4], [x1, y0 + 4], [x1, y1 - 30], [x1 - 10, y1 - 22], [x0 + 92, y1 - 22]], p);
    // inner box
    style(ctx, pal.line, LOOK.thinWidth, p);
    polyP(ctx, [[720, 98], [752, 98], [752, 138], [720, 138]], p, true);
    circleP(ctx, [764, 98], 2.8, p);
    // header bars fill in
    const pb = prog(t, PANEL_TR.bars);
    ctx.globalAlpha = 0.9 * flick(t, PANEL_TR.bars, 82);
    ctx.fillStyle = pal.bar;
    if (pb > 0) {
      ctx.fillRect(640, 76.5, 30 * pb, 3.2);
      ctx.fillRect(720, 76.5, 8 * pb, 3.2);
    }
    // slanted stripes
    const ps = prog(t, [PANEL_TR.bars[0] - 0.3, PANEL_TR.bars[1] - 0.3]);
    for (let i = 0; i < Math.floor(6 * ps); i++) {
      ctx.beginPath();
      const x = 703 + i * 3.8;
      ctx.moveTo(x, 165);
      ctx.lineTo(x + 2, 165);
      ctx.lineTo(x + 5.5, 156);
      ctx.lineTo(x + 3.5, 156);
      ctx.closePath();
      ctx.fill();
    }
  }
  // stack of squares + underline
  const ps = prog(t, [1.9, 2.4]);
  ctx.fillStyle = pal.line;
  for (let i = 0; i < Math.floor(4 * ps + 1e-6); i++) {
    ctx.globalAlpha = 0.9;
    ctx.fillRect(703, 172 + i * 5.2, 10, 3.6);
  }
  style(ctx, pal.line, LOOK.thinWidth, flick(t, [3.5, 3.8], 83));
  polyP(ctx, [[712, 228], [808, 228]], prog(t, [3.5, 3.8]));
  // small square with 4 dots
  const pq = prog(t, [1.9, 2.2]);
  if (pq > 0) {
    style(ctx, pal.accent, LOOK.thinWidth, flick(t, [1.9, 2.2], 84));
    polyP(ctx, [[523, 180], [536, 180], [536, 193], [523, 193]], pq, true);
    for (const [x, y] of [[527, 184], [532, 184], [527, 189], [532, 189]] as Vec2[]) dot(ctx, [x, y], 0.9);
  }
  // bottom panel
  const [bx0, by0, bx1, by1] = PANEL_BOTTOM.box;
  const pb = prog(t, PANEL_BOTTOM.span);
  style(ctx, pal.line, LOOK.lineWidth, flick(t, PANEL_BOTTOM.span, 85));
  polyP(ctx, [[bx0, by0], [bx1 - 7, by0], [bx1, by0 + 7], [bx1, by1], [bx0 + 48, by1], [bx0 + 43, by1 + 5], [bx0 + 12, by1 + 5], [bx0 + 8, by1], [bx0, by1]], pb, true);
  style(ctx, pal.line, LOOK.thinWidth, 0.8 * flick(t, PANEL_BOTTOM.span, 86));
  polyP(ctx, [[bx0 + 4, by1 + 9], [bx0 + 40, by1 + 9]], pb);
};

const drawCurves = (ctx: Ctx, t: number, pal: Palette) => {
  CURVES.forEach((cv, i) => {
    const p = prog(t, cv.span);
    if (p <= 0) return;
    style(ctx, cv.color === "line" ? pal.line : pal.accent, LOOK.thinWidth * 1.1, 0.9 * flick(t, cv.span, 90 + i));
    polyP(ctx, bezierPts(cv.pts), p);
    if (p > 0.99) circleP(ctx, cv.pts[3], 1.6, 1);
  });
};

/** Draw the whole HUD for time t (seconds). ctx must already be scaled to design units. */
export const drawHud = (ctx: Ctx, t: number, pal: Palette) => {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  drawCurves(ctx, t, pal);
  drawPlanetRings(ctx, t, pal);
  drawDiamond(ctx, t, pal);
  drawBottomCircle(ctx, t, pal);
  drawGear(ctx, t, pal);
  drawEmblem(ctx, t, pal);
  drawRightTriangle(ctx, t, pal);
  drawMolecule(ctx, t, pal);
  drawIcons(ctx, t, pal);
  drawPanels(ctx, t, pal);
  for (let i = 0; i < TEXTS.length; i++) drawText(ctx, t, pal, i);
  ctx.globalAlpha = 1;
};
