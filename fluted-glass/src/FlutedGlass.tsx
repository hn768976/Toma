import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { GlCanvas, Uniforms } from "./gl/GlCanvas";
import { FLUTED_FRAG } from "./shaders/fluted";
import { FLUTES, LIGHT, Palette, TIMING } from "./config";
import { LOOK } from "./look";

export type FlutedGlassProps = {
  palette: Palette;
  /** optional fixed frame (used by the LookDev composition) */
  frameOverride?: number[];
};

const paletteUniforms = (p: Palette): Uniforms => {
  const L = new Array(16).fill(0);
  const C = new Array(48).fill(0);
  p.ramp.forEach((s, i) => {
    L[i] = s[0];
    C[i * 3] = s[1];
    C[i * 3 + 1] = s[2];
    C[i * 3 + 2] = s[3];
  });
  return {
    uRampL: L,
    uRampC_v3: C,
    uRampN: p.ramp.length,
    uEdgeColor_v3: p.edgeColor,
  };
};

const staticUniforms: Uniforms = {
  uPitch: FLUTES.pitch,
  uOffset: FLUTES.offset,
  uMag: FLUTES.magnification,
  uPeriod: LIGHT.period,
  uEdgeContrast: LIGHT.edgeContrast,
  uLagPhase: LIGHT.lagFramesPerHeight / TIMING.loopFrames,
  uStatic: [
    LIGHT.staticProfile.c0,
    LIGHT.staticProfile.c1,
    LIGHT.staticProfile.c2,
    LIGHT.staticProfile.c4,
  ],
  uHarm: LIGHT.harmonics.flat(),
  uVPoly: LIGHT.verticalPoly,
  uExposure: LOOK.exposure,
  uBlackLift: LOOK.blackLift,
  uCorner: LOOK.cornerFalloff,
  uContrast: LOOK.patternContrast,
  uEdgeSigma_v3: LOOK.edgeSigma,
  uEdgeShift: LOOK.edgeShift,
  uEdgeGain: LOOK.edgeGain,
  uCaR: LOOK.caRed,
  uCaB: LOOK.caBlue,
  uStreak: LOOK.streaks,
  uLineVar: LOOK.lineVariation,
  uRing: LOOK.edgeRing,
  uRingEdge: LOOK.edgeRingEdge,
  uCoreKeep: LOOK.coreRedKeep,
  uGlow: LOOK.lineGlow,
  uGlowW: LOOK.lineGlowWidth,
  uCenterLift: LOOK.centerLift,
  uCoreFade_v3: LOOK.coreFade,
  uGrain: LOOK.grain,
  uDither: LOOK.dither,
  uSS: LOOK.supersample,
};

export const FlutedGlass: React.FC<FlutedGlassProps> = ({
  palette,
  frameOverride,
}) => {
  const current = useCurrentFrame();
  const frame = frameOverride ? frameOverride[current] : current;
  const pal = useMemo(() => paletteUniforms(palette), [palette]);
  const uniforms = useMemo<Uniforms>(
    () => ({
      ...staticUniforms,
      ...pal,
      // whole loops only: frame 150 == frame 0, frame 300 == frame 0
      uPhase: (frame % TIMING.loopFrames) / TIMING.loopFrames,
      // grain seed wraps with the video so the frame after the last equals frame 0
      uFrame: frame % TIMING.durationInFrames,
    }),
    [pal, frame],
  );
  return <GlCanvas fragment={FLUTED_FRAG} uniforms={uniforms} />;
};
