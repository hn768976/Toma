import { COL_GAP, COL_KINDS, COLS, ROW_GAP, ROWS, TEXT_SIZE, TICKER_COL, TICKER_GAP, type CellState } from "../config";
import { PALETTE } from "../look";

export const FONT_FAMILY = "TickerSans";

/** table size in table units (1 = row pitch) */
export const tableWidthUnits = () => COLS.reduce((a, b) => a + b, 0) + COL_GAP * (COLS.length - 1) + TICKER_GAP;
export const tableHeightUnits = () => ROWS;

/** left edge (table units) of every column */
export const colLefts = () => {
  const out: number[] = [];
  let x = 0;
  COLS.forEach((w, i) => {
    if (i === TICKER_COL) x += TICKER_GAP;
    out.push(x);
    x += w + COL_GAP;
  });
  return out;
};

/**
 * Paints the whole table (tiles, bevels, text) into a 2D canvas.
 * Row 0 is the nearest row and is painted at the BOTTOM of the canvas.
 */
export const paintTable = (ctx: CanvasRenderingContext2D, px: number, state: CellState[][]) => {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = PALETTE.gap;
  ctx.fillRect(0, 0, W, H);
  const lefts = colLefts();
  // the wider channel before the ticker column reads as a softer, mid-dark groove
  const tl = lefts[TICKER_COL];
  ctx.fillStyle = PALETTE.groove;
  ctx.fillRect((tl - TICKER_GAP - COL_GAP) * px, 0, (TICKER_GAP + COL_GAP) * px, H);
  // column seams are thin light-silver bevels (rows keep the dark gap as their shadow line)
  ctx.fillStyle = PALETTE.seam;
  lefts.forEach((l, c) => {
    if (c === 0) return;
    const gap = c === TICKER_COL ? TICKER_GAP + COL_GAP : COL_GAP;
    ctx.fillRect((l - gap) * px, 0, gap * px, H);
  });
  for (let row = 0; row < ROWS; row++) {
    const light = row % 2 === 0;
    const yTop = H - (row + 1) * px + (ROW_GAP * px) / 2;
    const h = px - ROW_GAP * px;
    for (let c = 0; c < COLS.length; c++) {
      const x = lefts[c] * px;
      const w = COLS[c] * px;
      // tile with a vertical gradient
      const g = ctx.createLinearGradient(0, yTop, 0, yTop + h);
      g.addColorStop(0, light ? PALETTE.lightTop : PALETTE.blueTop);
      g.addColorStop(1, light ? PALETTE.lightBottom : PALETTE.blueBottom);
      ctx.fillStyle = g;
      ctx.fillRect(x, yTop, w, h);
      // bevel: bright upper edge, soft lower shadow, faint left edge
      const bev = Math.max(1, h * 0.05);
      const gb = ctx.createLinearGradient(0, yTop, 0, yTop + bev * 2.2);
      gb.addColorStop(0, light ? "rgba(250,252,255,1.0)" : "rgba(190,212,238,0.8)");
      gb.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gb;
      ctx.fillRect(x, yTop, w, bev * 2.2);
      const gs = ctx.createLinearGradient(0, yTop + h - bev * 1.6, 0, yTop + h);
      gs.addColorStop(0, "rgba(10,18,30,0)");
      gs.addColorStop(1, "rgba(6,10,18,0.35)");
      ctx.fillStyle = gs;
      ctx.fillRect(x, yTop + h - bev * 1.6, w, bev * 1.6);
      ctx.fillStyle = light ? "rgba(235,242,250,0.55)" : "rgba(170,195,225,0.45)";
      ctx.fillRect(x, yTop, Math.max(1, bev * 0.5), h);

      // text
      const cell = state[row][c];
      const fs = TEXT_SIZE[c] * px;
      ctx.font = `${fs}px ${FONT_FAMILY}`;
      ctx.textBaseline = "middle";
      ctx.fillStyle = light ? PALETTE.text : PALETTE.textOnBlue;
      const cy = yTop + h * 0.54;
      const kind = COL_KINDS[c];
      if (kind === "price3") {
        ctx.textAlign = "left";
        ctx.fillText("$", x + w * 0.12, cy);
        ctx.textAlign = "center";
        ctx.fillText(cell.text, x + w * 0.56, cy);
      } else if (kind === "ticker") {
        // arrow
        const ax = x + w * 0.1;
        const s = fs * 0.24;
        ctx.fillStyle = light ? PALETTE.arrowOnLight : PALETTE.arrowOnBlue;
        ctx.beginPath();
        if (cell.arrow >= 0) {
          ctx.moveTo(ax - s, cy + s * 0.6);
          ctx.lineTo(ax + s, cy + s * 0.6);
          ctx.lineTo(ax, cy - s * 0.9);
        } else {
          ctx.moveTo(ax - s, cy - s * 0.6);
          ctx.lineTo(ax + s, cy - s * 0.6);
          ctx.lineTo(ax, cy + s * 0.9);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = light ? PALETTE.text : PALETTE.textOnBlue;
        ctx.textAlign = "right";
        ctx.fillText(cell.text, x + w * 0.6, cy);
      } else {
        ctx.textAlign = "center";
        ctx.fillText(cell.text, x + w * 0.52, cy);
        // a little extra weight (medium instead of regular) so the text stays dark when minified
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = fs * (kind === "id" || kind === "price4" ? 0.045 : 0.03);
        ctx.strokeText(cell.text, x + w * 0.52, cy);
      }
    }
  }
};
