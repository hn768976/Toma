import React, { useCallback, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_IN_FRAMES, FIELD, FLUTE_COUNT, VARIANTS, type Variant } from "./config";
import { GLCanvas } from "./gl/GLCanvas";
import { createProgram, drawPass, hexToRgb, type Program, type Uniforms } from "./gl/webgl";
import { EDGE_SHIFT, EDGE_SHIFT_D, EDGE_SHIFT_Q, PHASE_CORRECTION } from "./data/measured";
import { LOOK } from "./look";
import { REEDED_FS } from "./shaders/reeded";

export type ReededGlowProps = {
  variant: Variant;
  /** Optional: show this frame instead of the current one (used by LookDev). */
  frameOverride?: number;
};

export const ReededGlow: React.FC<ReededGlowProps> = ({ variant, frameOverride }) => {
  const current = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const frame = frameOverride ?? current;
  const v = VARIANTS[variant];

  const uniforms = useMemo((): Uniforms => {
    const stops = new Float32Array(33 * 3);
    v.palette.forEach((hex, i) => stops.set(hexToRgb(hex), i * 3));
    const mul = (a: number[], b: number[]) => a.map((x, i) => x * b[i]) as [number, number, number];
    // Loop phase: frame / loop length. Every motion term is periodic in tau.
    const tau = (((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES) / DURATION_IN_FRAMES;
    return {
      // Dither seed wraps with the loop, so frame 300 is exactly frame 0.
      uFrame: { t: "1f", v: Math.round(tau * DURATION_IN_FRAMES) },
      uTau: { t: "1f", v: tau },
      uFlutes: { t: "1f", v: FLUTE_COUNT },
      uK: { t: "1f", v: FIELD.bandsPerHeight },
      uP0: { t: "1f", v: FIELD.phaseOffset },
      uCycles: { t: "1f", v: FIELD.cyclesPerLoop },
      uTravel: { t: "1f", v: FIELD.archTravelFlutesPerLoop },
      uArchStart: { t: "1f", v: FIELD.archStart },
      uArchCos: { t: "3f", v: FIELD.archCos },
      uArchSin: { t: "3f", v: FIELD.archSin },
      uSway: { t: "4f", v: FIELD.sway },
      uEdge: { t: "4f", v: FIELD.edgeTerms },
      uCrest: { t: "1f", v: FIELD.crestOffset },
      uCrestWiden: { t: "1f", v: FIELD.crestWiden },
      uCrestNarrow: { t: "1f", v: FIELD.crestNarrow },
      uLensSpread: { t: "1f", v: FIELD.lensSpread },
      uStops: { t: "3fv", v: stops },
      uExposure: { t: "1f", v: LOOK.exposure },
      uBlackLift: { t: "1f", v: LOOK.blackLift },
      uCorr: { t: "1fv", v: PHASE_CORRECTION.flat() },
      uCorrAmount: { t: "1f", v: FIELD.phaseCorrectionAmount },
      uShift: { t: "1fv", v: EDGE_SHIFT.flat() },
      uShiftQ: { t: "1fv", v: EDGE_SHIFT_Q },
      uShiftD: { t: "1fv", v: EDGE_SHIFT_D },
      uShiftAmount: { t: "1f", v: LOOK.edgeShiftAmount },
      uSeamAdd: { t: "3f", v: mul(LOOK.seam.add, v.seamTint) },
      uSeamSigma: { t: "1f", v: LOOK.seam.sigma },
      uSeamOffset: { t: "1f", v: LOOK.seam.offset },
      uSeamHaloAdd: { t: "3f", v: mul(LOOK.seam.haloAdd, v.seamTint) },
      uSeamHaloSigma: { t: "1f", v: LOOK.seam.haloSigma },
      uSeamFade: { t: "3f", v: [LOOK.seam.fadeFrom, LOOK.seam.fadeTo, LOOK.seam.fade] },
      uSeamEdgeFade: { t: "1f", v: LOOK.seam.edgeFade },
      uSeamShadow: { t: "3f", v: [LOOK.seam.shadow, LOOK.seam.shadowOffset, LOOK.seam.shadowSigma] },
      uStreaks: { t: "2f", v: [LOOK.streaks, LOOK.streakDensity] },
      uGrain: { t: "1f", v: LOOK.grain },
      uDither: { t: "1f", v: LOOK.dither },
      uSupersamples: { t: "1i", v: LOOK.supersamples },
    };
  }, [frame, v]);

  const init = useCallback((gl: WebGL2RenderingContext) => ({ prog: createProgram(gl, REEDED_FS) }), []);
  const draw = useCallback(
    (gl: WebGL2RenderingContext, s: { prog: Program }, size: { w: number; h: number }) => {
      drawPass(gl, s.prog, null, size, uniforms);
    },
    [uniforms],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <GLCanvas width={width} height={height} init={init} draw={draw} drawKey={`${variant}-${frame}`} />
    </AbsoluteFill>
  );
};
