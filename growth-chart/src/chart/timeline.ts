import { Easing, interpolate } from "remotion";
import { CAMERA_V2, CHART, TIMING } from "../config";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Measured on the reference bars: almost linear growth with barely softened ends. */
const barEase = (t: number) => 0.92 * t + 0.08 * (t * t * (3 - 2 * t));

export const axisProgress = (f: number) =>
  interpolate(f, [TIMING.axisStart, TIMING.axisEnd], [0, 1], clamp);

export const baselineProgress = (f: number) =>
  interpolate(f, [TIMING.baselineStart, TIMING.baselineEnd], [0, 1], clamp);

export const gridProgress = (f: number, i: number) =>
  interpolate(f, TIMING.gridSweeps[i], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.poly(TIMING.gridEasePower)),
  });

export const barProgress = (f: number, i: number) => {
  const t = interpolate(
    f,
    [TIMING.barStart + i * TIMING.barStagger, TIMING.barStart + i * TIMING.barStagger + TIMING.barDuration],
    [0, 1],
    clamp,
  );
  return barEase(t);
};

/** Line tip x in reference px (or null before the line starts). */
export const lineTipX = (f: number): number | null => {
  const k = TIMING.lineTip;
  if (f < k[0][0]) return null;
  return interpolate(
    f,
    k.map((p) => p[0]),
    k.map((p) => p[1]),
    clamp,
  );
};

export const arrowProgress = (f: number) =>
  interpolate(f, [TIMING.arrowStart, TIMING.arrowStart + TIMING.arrowDuration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.back(1.6)),
  });

/** y of the line centreline at x (reference px), piecewise linear on the dense samples. */
export const lineYAt = (x: number) => {
  const p = CHART.line;
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (x <= p[i][0]) {
      const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
    }
  }
  return p[p.length - 1][1];
};

export type Camera = { cx: number; cy: number; zoom: number };

/** Version 1: the fixed reference framing (centre of the 596 × 336 grid). */
export const CAMERA_STATIC: Camera = { cx: 298, cy: 168, zoom: 1 };

/** Version 2: zoomed tracking camera that follows the line tip, then settles. */
export const cameraV2 = (f: number): Camera => {
  const zk = CAMERA_V2.zoomKeys;
  const zoom = interpolate(
    f,
    zk.map((k) => k[0]),
    zk.map((k) => k[1]),
    { ...clamp, easing: Easing.inOut(Easing.sin) },
  );
  const tip = lineTipX(f) ?? CHART.line[0][0];
  const tipY = lineYAt(tip);
  // Look slightly ahead of (right of) and above the tip.
  const tx = tip + 28;
  const ty = tipY + 18;
  const settle = interpolate(f, [CAMERA_V2.settleStart, CAMERA_V2.settleEnd], [1, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const w = CAMERA_V2.follow * settle;
  return {
    cx: CAMERA_STATIC.cx + (tx - CAMERA_STATIC.cx) * w,
    cy: CAMERA_STATIC.cy + (ty - CAMERA_STATIC.cy) * w,
    zoom,
  };
};
