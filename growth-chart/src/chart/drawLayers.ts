import { CHART, COLORS, REF } from "../config";
import {
  arrowProgress,
  axisProgress,
  barProgress,
  baselineProgress,
  Camera,
  gridProgress,
  lineTipX,
  lineYAt,
} from "./timeline";

const rgb = (c: readonly number[], a = 1) =>
  `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;

/** Sets a world (reference-px) → device-px transform on the context. */
const applyCamera = (ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera) => {
  const kx = (w / REF.width) * cam.zoom;
  const ky = (h / REF.height) * cam.zoom;
  ctx.setTransform(kx, 0, 0, ky, w / 2 - cam.cx * kx, h / 2 - cam.cy * ky);
  // Geometry was measured as reference pixel indices: shift to pixel centres.
  ctx.translate(0.5, 0.5);
};

/**
 * White layer: axes, gridlines and bars. Everything that glows cyan-white.
 * Drawn in reference units through the camera transform.
 */
export const drawWhiteLayer = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number,
  cam: Camera,
) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  applyCamera(ctx, w, h, cam);

  // Gridlines sweep in left → right (faint).
  CHART.gridY.forEach((y, i) => {
    const p = gridProgress(frame, i);
    if (p <= 0) return;
    const x0 = CHART.gridLeft;
    const x1 = CHART.gridLeft + (CHART.gridRight - CHART.gridLeft) * p;
    const a = CHART.gridAlpha[i];
    // soft fade at both ends of the line
    const fade = Math.min(CHART.gridEndFade / Math.max(x1 - x0, 1e-3), 0.5);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, rgb(COLORS.grid, 0));
    g.addColorStop(fade, rgb(COLORS.grid, a));
    g.addColorStop(1 - fade, rgb(COLORS.grid, a));
    g.addColorStop(1, rgb(COLORS.grid, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x0, y - CHART.gridWidth / 2, x1 - x0, CHART.gridWidth);
  });

  // Bars grow from the baseline.
  for (let i = 0; i < CHART.barCount; i++) {
    const p = barProgress(frame, i);
    if (p <= 0) continue;
    const hgt = CHART.barHeights[i] * p;
    const x = CHART.barFirstLeft + i * CHART.barPitch;
    const top = CHART.baselineY - hgt;
    // Slightly dimmer, greyer cap that brightens down the bar (sampled).
    const grad = ctx.createLinearGradient(0, top, 0, top + CHART.barCapFade);
    grad.addColorStop(0, rgb(COLORS.barTop));
    grad.addColorStop(1, rgb(COLORS.bar));
    ctx.fillStyle = grad;
    // full-strength face plus dimmer 1-px side edges (the reference's edges ramp off)
    const e = CHART.barEdge;
    ctx.fillRect(x + e, top, CHART.barWidth - 2 * e, hgt);
    ctx.globalAlpha = CHART.barEdgeAlpha;
    ctx.fillRect(x, top, e, hgt);
    ctx.fillRect(x + CHART.barWidth - e, top, e, hgt);
    ctx.globalAlpha = 1;
  }

  // Axes (drawn on top of bars so the baseline stays crisp).
  ctx.fillStyle = rgb(COLORS.axis);
  const ap = axisProgress(frame);
  if (ap > 0) {
    const top = CHART.axisBottom - (CHART.axisBottom - CHART.axisTop) * ap;
    ctx.fillRect(CHART.axisX - CHART.axisWidth / 2, top, CHART.axisWidth, CHART.axisBottom - top);
  }
  const bp = baselineProgress(frame);
  if (bp > 0) {
    ctx.fillStyle = rgb(COLORS.axis, CHART.baselineAlpha);
    const right = CHART.baselineLeft + (CHART.baselineRight - CHART.baselineLeft) * bp;
    ctx.fillRect(
      CHART.baselineLeft,
      CHART.baselineY - CHART.baselineWidth / 2,
      right - CHART.baselineLeft,
      CHART.baselineWidth,
    );
  }
};

/** Green layer: the trend line drawing on, and the arrowhead. */
export const drawGreenLayer = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number,
  cam: Camera,
) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const tip = lineTipX(frame);
  if (tip === null) return;
  applyCamera(ctx, w, h, cam);

  const pts = CHART.line;
  ctx.strokeStyle = rgb(COLORS.line);
  ctx.lineWidth = CHART.lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  // Quadratic smoothing through segment midpoints for a soft curve.
  let last: [number, number] = [pts[0][0], pts[0][1]];
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (x > tip) break;
    const mx = (last[0] + x) / 2;
    const my = (last[1] + y) / 2;
    ctx.quadraticCurveTo(last[0], last[1], mx, my);
    last = [x, y];
  }
  const endY = lineYAt(tip);
  ctx.quadraticCurveTo(last[0], last[1], tip, endY);
  if (tip > pts[0][0] + 0.01) ctx.stroke();

  // Arrowhead pops at the end of the line.
  const ap = arrowProgress(frame);
  if (ap > 0) {
    const [tx, ty] = CHART.arrowTip;
    const base = pts[pts.length - 1];
    const dx = tx - base[0];
    const dy = ty - base[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    // Scale in from the line end (base centre) towards the tip.
    const L = CHART.arrowLength * ap;
    const hw = CHART.arrowHalfWidth * ap;
    const baseX = base[0];
    const baseY = base[1];
    const tipX = baseX + ux * L;
    const tipY = baseY + uy * L;
    ctx.fillStyle = rgb(COLORS.line);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX - uy * hw, baseY + ux * hw);
    ctx.lineTo(baseX + uy * hw, baseY - ux * hw);
    ctx.closePath();
    ctx.fill();
  }
};
