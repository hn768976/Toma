import React, { useLayoutEffect } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  CANDLES,
  CANDLE_APPEAR_S,
  CANDLE_BODY_W,
  CANDLE_DX,
  CANDLE_DRIFT_S,
  CANDLE_FLICKER_JUMP,
  CANDLE_FLICKER_ON,
  CANDLE_SETTLE_S,
  CANDLE_FLICKER_S,
  CANDLE_OUTLINE_W,
  CANDLE_STEP_S,
  CANDLE_VANISH_S,
  CANDLE_WICK_W,
  CANDLE_X0,
  DURATION_IN_FRAMES,
  FPS,
  GRID,
  HEIGHT,
  LINES,
  LOOKDEV_TIMES,
  PALETTES,
  REF_SCALE,
  REF_W,
  SEED,
  WIDTH,
  type LineDef,
} from "./config";
import { LOOK } from "./look";
import { hash01 } from "./random";

const REF_H = HEIGHT / REF_SCALE;
const FONT_FAMILY = "ArimoBoldLocal";

// The font is loaded once, behind delayRender, from public/fonts.
let fontPromise: Promise<void> | null = null;
const loadFont = () => {
  if (!fontPromise) {
    const face = new FontFace(FONT_FAMILY, `url(${staticFile("fonts/Arimo-Bold.woff2")}) format("woff2")`, {
      weight: "700",
    });
    fontPromise = face.load().then((f) => {
      document.fonts.add(f);
    });
  }
  return fontPromise;
};

const useFont = () => {
  useLayoutEffect(() => {
    const handle = delayRender("Loading Arimo Bold");
    loadFont()
      .then(() => continueRender(handle))
      .catch((e) => cancelRender(e));
  }, []);
};

// ------------------------------------------------------------------ grid
const cellValue = (c: number, r: number, frame: number) => {
  const periods = GRID.periods;
  const P = periods[Math.floor(hash01(SEED, c + 10, r + 10, 1) * periods.length)];
  const phase = Math.floor(hash01(SEED, c + 10, r + 10, 2) * P);
  const cycles = DURATION_IN_FRAMES / P;
  const idx = ((Math.floor((frame + phase) / P) % cycles) + cycles) % cycles;
  const v = hash01(SEED, c + 10, r + 10, idx + 7) * 100;
  return v.toFixed(3).padStart(6, "0");
};

const Grid: React.FC<{ frame: number; text: string; rule: string }> = ({ frame, text, rule }) => {
  const cells: React.ReactNode[] = [];
  const baseline = GRID.fontSize * 0.358;
  for (let c = GRID.cols[0]; c <= GRID.cols[1]; c++)
    for (let r = GRID.rows[0]; r <= GRID.rows[1]; r++) {
      const cx = GRID.x0 + (c + 0.5) * GRID.dx + GRID.xOffset;
      const cy = GRID.y0 + (r + 0.5) * GRID.dy;
      cells.push(
        <text key={`${c}:${r}`} x={cx} y={cy + baseline} textAnchor="middle">
          {cellValue(c, r, frame)}
        </text>,
      );
    }
  const vLines: React.ReactNode[] = [];
  for (let c = GRID.cols[0] + 1; c <= GRID.cols[1]; c++) {
    const x = GRID.x0 + c * GRID.dx;
    vLines.push(<line key={`v${c}`} x1={x} x2={x} y1={-10} y2={REF_H + 10} />);
  }
  for (let r = GRID.rows[0] + 1; r <= GRID.rows[1] + 1; r++) {
    const y = GRID.y0 + r * GRID.dy;
    vLines.push(<line key={`h${r}`} x1={-10} x2={REF_W + 10} y1={y} y2={y} />);
  }
  return (
    <g>
      <g filter="url(#ruleBlur)" stroke={rule} strokeWidth={LOOK.ruleWidth} opacity={LOOK.ruleGain}>
        {vLines}
      </g>
      <g mask="url(#falloff)">
        <g
          filter="url(#textBlur)"
          fill={text}
          stroke={text}
          strokeWidth={LOOK.textStroke}
          strokeLinejoin="round"
          opacity={LOOK.textGain}
          style={{ fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: GRID.fontSize, letterSpacing: GRID.letterSpacing }}
        >
          {cells}
        </g>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ candles
// Returns the vertical offset of candle k at time t, or null when hidden.
// Before it appears the candle flickers on random frames at random heights;
// it then eases from its settle offset to rest, holds, drifts late in the shot
// and is wiped away left to right.
const easeOut = (u: number) => 1 - Math.pow(1 - u, 1.6);
const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const candleOffset = (
  k: number,
  settle: number,
  drift: number,
  driftStart: number,
  t: number,
  frame: number,
): number | null => {
  const a = CANDLE_APPEAR_S + k * CANDLE_STEP_S;
  const v = CANDLE_VANISH_S + k * CANDLE_STEP_S;
  if (t >= a - CANDLE_FLICKER_S && t < a) {
    if (hash01(SEED, k, frame, 11) >= CANDLE_FLICKER_ON) return null;
    return (hash01(SEED, k, frame, 13) - 0.5) * 2 * CANDLE_FLICKER_JUMP;
  }
  if (t < a || t >= v) return null;
  const s = settle * (1 - easeOut(clamp01((t - a) / CANDLE_SETTLE_S)));
  const d = drift * smooth(clamp01((t - driftStart) / CANDLE_DRIFT_S));
  return s + d;
};

const Candles: React.FC<{ t: number; frame: number; pal: (typeof PALETTES)["v1"] }> = ({ t, frame, pal }) => {
  const out: React.ReactNode[] = [];
  for (const [k, kind, top0, bot0, wt0, wb0, settle, drift, driftStart] of CANDLES) {
    const o = candleOffset(k, settle, drift, driftStart, t, frame);
    if (o === null) continue;
    const [top, bot, wt, wb] = [top0 + o, bot0 + o, wt0 + o, wb0 + o];
    const x = CANDLE_X0 + k * CANDLE_DX;
    const hw = CANDLE_BODY_W / 2;
    if (kind === "w") {
      out.push(
        <g key={k}>
          <line x1={x} x2={x} y1={wt} y2={wb} stroke={pal.candleUpWick} strokeWidth={CANDLE_WICK_W} />
          <rect
            x={x - hw + CANDLE_OUTLINE_W / 2}
            y={top}
            width={CANDLE_BODY_W - CANDLE_OUTLINE_W}
            height={Math.max(1, bot - top)}
            fill={pal.candleUpFill}
            stroke={pal.candleUp}
            strokeWidth={CANDLE_OUTLINE_W}
          />
        </g>,
      );
    } else {
      out.push(
        <g key={k}>
          <line x1={x} x2={x} y1={wt} y2={wb} stroke={pal.candleDownWick} strokeWidth={CANDLE_WICK_W} />
          <rect x={x - hw} y={top} width={CANDLE_BODY_W} height={Math.max(1, bot - top)} fill={pal.candleDown} />
        </g>,
      );
    }
  }
  return <g>{out}</g>;
};

// ------------------------------------------------------------------ lines
const pathLength = (pts: [number, number][]) => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
};

const TrendLine: React.FC<{ def: LineDef; t: number; color: string }> = ({ def, t, color }) => {
  const len = pathLength(def.points);
  const head = Math.min(len, Math.max(0, (t - def.drawStart) * def.drawSpeed));
  const tail = Math.min(len, Math.max(0, (t - def.eraseStart) * def.eraseSpeed));
  if (head - tail <= 0.01) return null;
  const d = def.points.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={def.width}
      strokeLinejoin="miter"
      strokeMiterlimit={6}
      strokeDasharray={`0 ${tail} ${head - tail} ${len * 2}`}
    />
  );
};

// ------------------------------------------------------------------ main
export const StockCandles: React.FC<{ variant: "v1" | "v2"; lookdev?: boolean; frameOffset?: number }> = ({
  variant,
  lookdev,
  frameOffset = 0,
}) => {
  useFont();
  // frameOffset is only used by the loop check (render "frame 300" and compare it with frame 0)
  const frame = useCurrentFrame() + frameOffset;
  // look-dev stills pick their moment from LOOKDEV_TIMES; the time used for
  // every motion is derived from the frame only.
  const t = lookdev ? LOOKDEV_TIMES[frame] : frame / FPS;
  const f = lookdev ? Math.round(LOOKDEV_TIMES[frame] * FPS) : frame;
  const pal = PALETTES[variant];
  const fo = LOOK.falloff;
  const chart = (
    <g>
      <Candles t={t} frame={f} pal={pal} />
      {LINES.map((l) => (
        <TrendLine key={l.id} def={l} t={t} color={l.id === "r" ? pal.lineAccent : pal.lineLight} />
      ))}
    </g>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: pal.background }}>
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${REF_W} ${REF_H}`}
        style={{ position: "absolute", inset: 0 }}
        shapeRendering="geometricPrecision"
        textRendering="geometricPrecision"
      >
        <defs>
          <filter id="textBlur" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={LOOK.textBlur} />
          </filter>
          <filter id="ruleBlur" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={LOOK.ruleBlur} />
          </filter>
          <filter id="chartSoft" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={LOOK.chartSoft.sigma} />
          </filter>
          <filter id="chartGlow" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={LOOK.chartGlow.sigma} />
          </filter>
          <radialGradient
            id="falloffGrad"
            gradientUnits="userSpaceOnUse"
            cx={fo.cx}
            cy={fo.cy}
            r={fo.rx}
            gradientTransform={`translate(${fo.cx} ${fo.cy}) scale(1 ${fo.ry / fo.rx}) translate(${-fo.cx} ${-fo.cy})`}
          >
            {Array.from({ length: 9 }, (_, i) => {
              const u = i / 8;
              const g = 1 - (1 - fo.edge) * u * u; // smooth quadratic falloff
              const v = Math.round(g * 255);
              return <stop key={i} offset={u} stopColor={`rgb(${v},${v},${v})`} />;
            })}
          </radialGradient>
          <mask id="falloff" maskUnits="userSpaceOnUse" x={-20} y={-20} width={REF_W + 40} height={REF_H + 40}>
            <rect x={-20} y={-20} width={REF_W + 40} height={REF_H + 40} fill="url(#falloffGrad)" />
          </mask>
        </defs>
        <Grid frame={f} text={pal.gridText} rule={pal.gridRule} />
        {LOOK.chartGlow.opacity > 0 ? (
          <g filter="url(#chartGlow)" opacity={LOOK.chartGlow.opacity}>
            {chart}
          </g>
        ) : null}
        <g filter="url(#chartSoft)" opacity={LOOK.chartSoft.blurOpacity}>{chart}</g>
        <g opacity={LOOK.chartSoft.sharpOpacity}>{chart}</g>
      </svg>
    </AbsoluteFill>
  );
};
