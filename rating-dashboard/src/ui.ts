import { BADGE, COLORS, COUNTS, FONT, FPS, LAYOUT } from "./config";
import { hash } from "./engine/rng";

const L = LAYOUT;
const E = L.extent;
const PPU = L.pxPerUnit;
export const TEX_W = Math.round((E.x1 - E.x0) * PPU);
export const TEX_H = Math.round((E.y1 - E.y0) * PPU);

/** Region of the plane redrawn every frame (badge + counts). */
export const DYN = { x0: 0.5, x1: 8.4, y0: -4.5, y1: 6.7 };
export const DYN_W = Math.round((DYN.x1 - DYN.x0) * PPU);
export const DYN_H = Math.round((DYN.y1 - DYN.y0) * PPU);

type Ctx = CanvasRenderingContext2D;

const font = (weight: number, sizeUnits: number) => `${weight} ${Math.round(sizeUnits * PPU)}px "${FONT}"`;

/** Draw in plane units: maps (x, y) units to canvas pixels for a canvas whose top-left is (ox, oy). */
const withUnits = (ctx: Ctx, ox: number, oy: number, fn: () => void) => {
  ctx.save();
  ctx.setTransform(PPU, 0, 0, PPU, -ox * PPU, -oy * PPU);
  fn();
  ctx.restore();
};

/** Text is drawn in pixel space (avoids tiny-font hinting), positioned in units. */
const text = (ctx: Ctx, ox: number, oy: number, s: string, x: number, y: number, weight: number, size: number, color: string, align: CanvasTextAlign = "left", baseline: CanvasTextBaseline = "alphabetic") => {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = font(weight, size);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, (x - ox) * PPU, (y - oy) * PPU);
  ctx.restore();
};

const star = (ctx: Ctx, cx: number, cy: number, ro: number, ri: number, color: string) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? ro : ri;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  ctx.lineWidth = ro * 0.06;
  ctx.fill();
  ctx.stroke();
};

const roundRect = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, r);
};

/**
 * Original person pictogram (flat-bottomed bust: suit + shirt V + tie, or bob
 * long hair with a white face + V collar), sized to sit inside the card's white circle of radius r.
 */
const avatar = (ctx: Ctx, cx: number, cy: number, r: number, kind: "man" | "woman") => {
  // flat-bottomed head-and-shoulders silhouette sitting high in the disc
  const c = COLORS.avatar;
  const w = COLORS.cardWhite;
  const P = (x: number, y: number): [number, number] => [cx + x * r, cy + y * r];
  const top = 0.02;
  const bottom = 0.56;
  ctx.fillStyle = c;
  // shoulders
  ctx.beginPath();
  ctx.moveTo(...P(-0.64, bottom));
  ctx.lineTo(...P(-0.62, top + 0.18));
  ctx.quadraticCurveTo(...P(-0.6, top), ...P(-0.36, top));
  ctx.lineTo(...P(0.36, top));
  ctx.quadraticCurveTo(...P(0.6, top), ...P(0.62, top + 0.18));
  ctx.lineTo(...P(0.64, bottom));
  ctx.closePath();
  ctx.fill();
  // white collar V (both): shirt for the man, open blouse for the woman
  ctx.fillStyle = w;
  ctx.beginPath();
  ctx.moveTo(...P(-0.21, top - 0.01));
  ctx.lineTo(...P(0, 0.4));
  ctx.lineTo(...P(0.21, top - 0.01));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c;
  if (kind === "man") {
    // tie
    ctx.beginPath();
    ctx.moveTo(...P(-0.035, top + 0.05));
    ctx.lineTo(...P(0.035, top + 0.05));
    ctx.lineTo(...P(0.055, 0.25));
    ctx.lineTo(...P(0, 0.34));
    ctx.lineTo(...P(-0.055, 0.25));
    ctx.closePath();
    ctx.fill();
    // head (solid), slightly squared on top for short hair
    ctx.beginPath();
    ctx.ellipse(...P(0, -0.3), r * 0.24, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(...P(-0.245, -0.63), r * 0.49, r * 0.26, r * 0.13);
    ctx.fill();
  } else {
    // small blue blouse V inside the white collar
    ctx.beginPath();
    ctx.moveTo(...P(-0.07, top + 0.06));
    ctx.lineTo(...P(0, 0.26));
    ctx.lineTo(...P(0.07, top + 0.06));
    ctx.closePath();
    ctx.fill();
    // long hair: a solid shape from the crown down over the shoulders
    ctx.beginPath();
    ctx.moveTo(...P(-0.44, 0.2));
    ctx.quadraticCurveTo(...P(-0.36, -0.02), ...P(-0.38, -0.3));
    ctx.quadraticCurveTo(...P(-0.38, -0.72), ...P(0, -0.72));
    ctx.quadraticCurveTo(...P(0.38, -0.72), ...P(0.38, -0.3));
    ctx.quadraticCurveTo(...P(0.36, -0.02), ...P(0.44, 0.2));
    ctx.lineTo(...P(0.2, 0.2));
    ctx.lineTo(...P(0.13, 0.0));
    ctx.lineTo(...P(-0.13, 0.0));
    ctx.lineTo(...P(-0.2, 0.2));
    ctx.closePath();
    ctx.fill();
    // face and neck in white (negative space), joining the collar
    ctx.fillStyle = w;
    ctx.beginPath();
    ctx.ellipse(...P(0, -0.25), r * 0.2, r * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(...P(-0.09, -0.1), r * 0.18, r * 0.12);
    // side-swept fringe across the top of the face
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(...P(-0.24, -0.36));
    ctx.quadraticCurveTo(...P(-0.02, -0.4), ...P(0.24, -0.5));
    ctx.lineTo(...P(0.24, -0.62));
    ctx.lineTo(...P(-0.24, -0.62));
    ctx.closePath();
    ctx.fill();
  }
};

const drawStatic = (ctx: Ctx) => {
  const ox = E.x0;
  const oy = E.y0;
  // transparent background: the panel colour (and its light/haze) is added in the shader underneath the UI
  ctx.clearRect(0, 0, TEX_W, TEX_H);
  withUnits(ctx, ox, oy, () => {
    // faint screen texture: very fine diagonal lines over the whole surface
    ctx.save();
    ctx.strokeStyle = COLORS.screenLines;
    ctx.lineWidth = 0.022;
    for (let x = E.x0 - (E.y1 - E.y0); x < E.x1; x += 0.11) {
      ctx.beginPath();
      ctx.moveTo(x, E.y1);
      ctx.lineTo(x + (E.y1 - E.y0), E.y0);
      ctx.stroke();
    }
    ctx.restore();
    // header band: a lighter strip with fine diagonal hatching
    const h = L.header;
    ctx.fillStyle = COLORS.headerBand;
    ctx.fillRect(E.x0, h.bandTop, E.x1 - E.x0, h.bandBottom - h.bandTop);
    ctx.save();
    ctx.beginPath();
    ctx.rect(E.x0, h.bandTop, E.x1 - E.x0, h.bandBottom - h.bandTop);
    ctx.clip();
    ctx.strokeStyle = COLORS.hatch;
    ctx.lineWidth = 0.035;
    for (let x = E.x0 - 4; x < E.x1 + 4; x += 0.16) {
      ctx.beginPath();
      ctx.moveTo(x, h.bandBottom);
      ctx.lineTo(x + (h.bandBottom - h.bandTop), h.bandTop);
      ctx.stroke();
    }
    ctx.restore();
    // vertical rules
    for (const ln of [L.leftLine, L.divider, L.rightLine]) {
      ctx.fillStyle = COLORS.divider;
      ctx.fillRect(ln.x - ln.w / 2, ln.y0, ln.w, ln.y1 - ln.y0);
    }
    // rating star grid
    const s = L.stars;
    COUNTS.forEach((row, ri) => {
      for (let i = 0; i < 5; i++) {
        star(ctx, s.x0 + i * s.dx, s.y0 + ri * s.dy, s.rOuter, s.rInner, i < row.stars ? COLORS.starOn : COLORS.starOff);
      }
    });
    // review cards
    const c = L.cards;
    c.cy.forEach((cy, k) => {
      const py = cy + c.pillDy;
      ctx.fillStyle = COLORS.cardWhite;
      roundRect(ctx, c.pillX0, py - c.pillH / 2, c.pillX1, py + c.pillH / 2, c.pillH / 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.cardBorder;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.05;
      ctx.stroke();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        star(ctx, c.starX0 + i * c.starDx, cy + c.starDy, c.starR, c.starR * 0.43, i < c.stars[k] ? COLORS.starOn : COLORS.starOff);
      }
      ctx.beginPath();
      ctx.arc(c.cx, cy, c.r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.cardWhite;
      ctx.fill();
      ctx.lineWidth = c.border;
      ctx.strokeStyle = COLORS.cardBorder;
      ctx.stroke();
      avatar(ctx, c.cx, cy + c.r * 0.04, c.r, c.avatars[k]);
    });
  });
  // text (pixel space)
  const h = L.header;
  text(ctx, ox, oy, h.text, h.x, h.baseline, 600, h.size, COLORS.headerText);
  const c = L.cards;
  c.cy.forEach((cy) => text(ctx, ox, oy, "Your Review", c.labelX, cy + c.labelDy, 700, c.labelSize, COLORS.reviewLabel, "left", "middle"));
};

/** Badge decimal: holds for 9-12 frames, then re-rolls (pure function of frame). */
export const badgeDigit = (frame: number): number => {
  let start = 0;
  let k = 0;
  let digit = BADGE.firstDigit;
  for (;;) {
    const hold = BADGE.minHold + Math.floor(hash(BADGE.seed, k, 1) * (BADGE.maxHold - BADGE.minHold + 1));
    if (frame < start + hold) return digit;
    start += hold;
    k++;
    let next = BADGE.digits[Math.floor(hash(BADGE.seed, k, 2) * BADGE.digits.length)];
    if (next === digit) next = BADGE.digits[(BADGE.digits.indexOf(next) + 1 + Math.floor(hash(BADGE.seed, k, 3) * 3)) % BADGE.digits.length];
    digit = next;
  }
};

const fmt = new Intl.NumberFormat("en-US");
export const countAt = (row: number, frame: number) => {
  const r = COUNTS[row];
  return Math.floor(r.start + (r.perSecond * frame) / FPS);
};

const drawDynamic = (ctx: Ctx, staticCanvas: HTMLCanvasElement, frame: number) => {
  const sx = Math.round((DYN.x0 - E.x0) * PPU);
  const sy = Math.round((DYN.y0 - E.y0) * PPU);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, DYN_W, DYN_H);
  ctx.drawImage(staticCanvas, sx, sy, DYN_W, DYN_H, 0, 0, DYN_W, DYN_H);
  const ox = E.x0 + sx / PPU;
  const oy = E.y0 + sy / PPU;
  const b = L.badge;
  withUnits(ctx, ox, oy, () => {
    roundRect(ctx, b.x0, b.y0, b.x1, b.y1, b.radius);
    ctx.fillStyle = COLORS.badgeFill;
    ctx.fill();
    ctx.lineWidth = b.border;
    ctx.strokeStyle = COLORS.badgeBorder;
    ctx.stroke();
  });
  text(ctx, ox, oy, `${BADGE.integer}.${badgeDigit(frame)}`, b.cx, b.cy, 700, b.textSize, COLORS.badgeText, "center", "middle");
  COUNTS.forEach((_, ri) => {
    text(ctx, ox, oy, fmt.format(countAt(ri, frame)), L.counts.xRight, L.stars.y0 + ri * L.stars.dy, 600, L.counts.size, COLORS.countText, "right", "middle");
  });
};

export type UiCanvases = { base: HTMLCanvasElement; dyn: HTMLCanvasElement; update: (frame: number) => void; dynRectUv: [number, number, number, number] };

export const createUi = (): UiCanvases => {
  const base = document.createElement("canvas");
  base.width = TEX_W;
  base.height = TEX_H;
  drawStatic(base.getContext("2d")!);
  const dyn = document.createElement("canvas");
  dyn.width = DYN_W;
  dyn.height = DYN_H;
  const dctx = dyn.getContext("2d")!;
  const sx = Math.round((DYN.x0 - E.x0) * PPU);
  const sy = Math.round((DYN.y0 - E.y0) * PPU);
  // UV rect of the dynamic region inside the base texture (v = 0 at the bottom)
  const u0 = sx / TEX_W;
  const u1 = (sx + DYN_W) / TEX_W;
  const v1 = 1 - sy / TEX_H;
  const v0 = 1 - (sy + DYN_H) / TEX_H;
  return { base, dyn, update: (frame) => drawDynamic(dctx, base, frame), dynRectUv: [u0, v0, u1 - u0, v1 - v0] };
};
