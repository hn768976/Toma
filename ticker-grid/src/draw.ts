// Draws the table with Canvas 2D (cells, dotted gaps, digits).
import {HEIGHT, LAYOUT, Palette, WIDTH} from './config';
import {LOOK} from './look';
import {TableState} from './table';

export const FONT_FAMILY = 'ArimoTicker';

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number, gain = 1, sat = 1) => {
  const A = hex(a);
  const B = hex(b);
  const c = A.map((v, i) => (v + (B[i] - v) * t) * gain);
  const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const d = c.map((v) => Math.round(Math.max(0, Math.min(255, l + (v - l) * sat))));
  return `rgb(${d[0]},${d[1]},${d[2]})`;
};

export const drawTable = (
  ctx: CanvasRenderingContext2D,
  state: TableState,
  pal: Palette,
  s: number, // backing px per composition px
) => {
  const W = WIDTH * s;
  const H = HEIGHT * s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(s, 0, 0, s, 0, 0);

  const {colEdges, top, rowH, rows, gap} = LAYOUT;
  const left = colEdges[0];
  const right = colEdges[colEdges.length - 1];
  const bottom = top + rows * rowH;

  // table body = gap colour; cells are drawn inset on top of it
  ctx.fillStyle = pal.gap;
  ctx.fillRect(left, top, right - left, bottom - top);

  // dotted texture along the gaps (the screen mesh seen between cells)
  ctx.fillStyle = pal.gapDots;
  const step = LOOK.gapDotStep;
  const dot = LOOK.gapDotSize;
  for (let r = 0; r <= rows; r++) {
    const y = top + r * rowH - dot / 2;
    for (let x = left; x < right; x += step) ctx.fillRect(x, y, dot, dot);
  }
  for (const xe of colEdges) {
    for (let y = top; y < bottom; y += step) ctx.fillRect(xe - dot / 2, y, dot, dot);
  }

  // cells
  for (let c = 0; c < colEdges.length - 1; c++) {
    const x0 = colEdges[c] + gap / 2;
    const x1 = colEdges[c + 1] - gap / 2;
    const light = LAYOUT.colLight[c];
    for (let r = 0; r < rows; r++) {
      const cell = state.cells[c][r];
      const y0 = top + r * rowH + gap / 2;
      const y1 = top + (r + 1) * rowH - gap / 2;
      // backlit cell: brightest across the middle, falling off to top/bottom
      const fill = (g: number) =>
        cell.neg
          ? mix(pal.negCell, pal.negCellLit, cell.lit, light * g)
          : mix(pal.cellDim, pal.cellLit, cell.lit, light * g, LAYOUT.colSat[c]);
      const grad = ctx.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, fill(1 - LOOK.cellGradient));
      grad.addColorStop(0.5, fill(1));
      grad.addColorStop(1, fill(1 - LOOK.cellGradient));
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }

  // digits
  ctx.font = `400 ${LAYOUT.fontPx}px ${FONT_FAMILY}`;
  ctx.letterSpacing = `${LAYOUT.letterSpacing}px`;
  ctx.textBaseline = 'alphabetic';
  const capH = LAYOUT.fontPx * 0.716;
  for (let c = 0; c < colEdges.length - 1; c++) {
    const x0 = colEdges[c];
    const x1 = colEdges[c + 1];
    const light = LAYOUT.colLight[c];
    const textGain = 0.92 + 0.08 * light; // digits stay bright even in the dim outer columns
    for (let r = 0; r < rows; r++) {
      const cell = state.cells[c][r];
      const y = top + (r + 0.5) * rowH + capH / 2;
      ctx.fillStyle = cell.neg ? pal.textNeg : mix(pal.textDim, pal.textLit, cell.lit, textGain, LAYOUT.colSat[c]);
      // emissive digits: a coloured halo around each glyph
      ctx.shadowColor = cell.neg ? pal.textNegGlow : pal.textGlow;
      ctx.shadowBlur = LOOK.textGlowRadius * s;
      const cellFill = cell.neg
        ? mix(pal.negCell, pal.negCellLit, cell.lit, light)
        : mix(pal.cellDim, pal.cellLit, cell.lit, light, LAYOUT.colSat[c]);
      const textFill = ctx.fillStyle;
      const glow = ctx.shadowColor;
      // fill (with glow), then trace the outline in the cell colour to thin the strokes
      const put = (str: string, x: number) => {
        ctx.fillStyle = textFill;
        ctx.shadowColor = glow;
        ctx.shadowBlur = LOOK.textGlowRadius * s;
        ctx.fillText(str, x, y);
        if (LOOK.textThin > 0) {
          ctx.shadowBlur = 0;
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = cellFill;
          ctx.lineWidth = LOOK.textThin;
          ctx.strokeText(str, x, y);
        }
      };
      if (LAYOUT.align[c] === 'c') {
        ctx.textAlign = 'center';
        put(cell.text, (x0 + x1) / 2);
      } else {
        ctx.textAlign = 'right';
        const xr = x1 - LAYOUT.padRight;
        if (cell.neg) {
          // the reference sets the minus sign apart from the digits
          const body = cell.text.slice(1);
          put(body, xr);
          const w = ctx.measureText(body).width;
          put('-', xr - w - LAYOUT.fontPx * LAYOUT.minusGap);
        } else {
          put(cell.text, xr);
        }
      }
    }
  }
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
};
