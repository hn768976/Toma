import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { LOOP_FRAMES, PALETTES, type PaletteName } from "./config";
import { FieldRenderer } from "./gl/FieldRenderer";
import { LOOK as LOOK_BASE } from "./look";
import { BLOB_COUNT, fieldAt } from "./motion";

export type GradientFlowProps = {
  palette: PaletteName;
  frameOverride?: number; // look-dev only
  look?: Partial<typeof LOOK_BASE>; // optional overrides of look.ts (for --props experiments)
};

const hexToRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

export const GradientFlow: React.FC<GradientFlowProps> = ({ palette, frameOverride, look }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  // --scale=0.5 -> devicePixelRatio 0.5 -> the 4K composition draws a 1080p
  // canvas; --scale=1 draws full 4K. Capped at 1 for HiDPI Studio previews.
  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FieldRenderer | null>(null);
  const pal = PALETTES[palette];

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!rendererRef.current) rendererRef.current = new FieldRenderer(canvas, BLOB_COUNT, pal.ramp.length);
    const L = { ...LOOK_BASE, ...look };
    const { base, blobs } = fieldAt(frame);
    // the loop repeats exactly: frame LOOP_FRAMES draws the same as frame 0
    const wrapped = ((frame % LOOP_FRAMES) + LOOP_FRAMES) % LOOP_FRAMES;
    rendererRef.current.render(pw, ph, {
      f1: {
        uFrame: wrapped,
        uPhase: (2 * Math.PI * wrapped) / LOOP_FRAMES,
        uEdgeVar: L.lineVariation,
        uBase: base,
        uGain: L.fieldGain,
        uOffset: L.fieldOffset,
        uCorePx: L.lineCorePx,
        uCoreS: L.lineCoreStrength,
        uCoreSoft: L.lineCoreSoftPx,
        uGlowPx: L.lineGlowPx,
        uGlowS: L.lineGlowStrength,
        uHazePx: L.lineHazePx,
        uHazeS: L.lineHazeStrength,
        uEndFade: L.lineEndFade,
        uEndLevel: L.lineEndLevel,
        uDither: L.ditherAmount,
        uDitherCell: Math.max(1, Math.round(L.ditherCellPx * (ph / 1080))),
        uGrain: L.grain,
        uHotRoll: L.hotRolloff,
      },
      f1v: { "uStopAt[0]": pal.ramp.map((s) => s.at) },
      f2v: { uRes: [pw, ph], "uBlobB[0]": blobs.flatMap((b) => [b.theta, b.amp]) },
      f3v: {
        "uStopCol[0]": pal.ramp.flatMap((s) => hexToRgb(s.color)),
        uToe: [L.toeAmount, L.toeStart, L.toeEnd],
        uLift: L.milkyLift,
        uLineCore: hexToRgb(pal.lineCore).map(srgbToLinear),
        uLineGlow: hexToRgb(pal.lineGlow).map(srgbToLinear),
      },
      f4v: { "uBlobA[0]": blobs.flatMap((b) => [b.cx, b.cy, b.sx, b.sy]) },
    });
  }, [frame, pw, ph, pal, look]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};

// Look development: three key moments of the loop as a 3-frame composition.
export const LOOKDEV_MOMENTS = [0, 120, 180];
export const GradientLookDev: React.FC<{ look?: Partial<typeof LOOK_BASE> }> = ({ look }) => {
  const frame = useCurrentFrame();
  return <GradientFlow palette="v1" frameOverride={LOOKDEV_MOMENTS[frame % 3]} look={look} />;
};
