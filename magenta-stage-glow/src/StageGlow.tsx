import React, { useCallback } from "react";
import { AbsoluteFill } from "remotion";
import { DURATION_IN_FRAMES, LIGHTS, PALETTE_V1, PALETTE_V2, SPEED } from "./config";
import { LOOK } from "./look";
import { IDENTITY3, paletteMatrix, poolsAt } from "./lightModel";
import { ShaderCanvas, type Uniforms } from "./ShaderCanvas";
import { MAX_POOLS, STAGE_FRAG } from "./shaders/stage";

export type Variant = "v1" | "v2";

// Version 2 only swaps the palette; computed once at module level.
const PAL: Record<Variant, number[]> = {
  v1: IDENTITY3,
  v2: paletteMatrix(PALETTE_V1.keys, PALETTE_V2.keys, PALETTE_V2.keyScale),
};

/**
 * One frame of the stage-glow design. `frameOverride` lets the LookDev composition show
 * arbitrary moments of the loop on consecutive frames.
 */
export const StageGlow: React.FC<{ variant: Variant; frameOverride?: (frame: number) => number }> = ({
  variant,
  frameOverride,
}) => {
  const getUniforms = useCallback(
    (frame: number): Uniforms => {
      const f = (frameOverride ? frameOverride(frame) : frame) * SPEED;
      const pools = poolsAt(LIGHTS, f);
      const padded = pools.concat(new Array(MAX_POOLS * 8 - pools.length).fill(0));
      return {
        // dither/grain seed wraps with the loop so frame N is pixel-identical to frame 0
        uFrame: f % DURATION_IN_FRAMES,
        uPools: padded,
        uPoolCount: LIGHTS.K,
        uBase: LOOK.base,
        uSide: [LOOK.sideDarkening.amount, LOOK.sideDarkening.exponent],
        uTopCore: LOOK.topStrip.core.color,
        uTopCoreSize: LOOK.topStrip.core.size,
        uTopHalo: LOOK.topStrip.halo.color,
        uTopHaloSize: LOOK.topStrip.halo.size,
        uBotCore: LOOK.bottomStrip.core.color,
        uBotCoreSize: LOOK.bottomStrip.core.size,
        uBotHalo: LOOK.bottomStrip.halo.color,
        uBotHaloSize: LOOK.bottomStrip.halo.size,
        uPal: PAL[variant],
        uExposure: LOOK.exposure,
        uDither: LOOK.dither,
        uGrain: LOOK.grain,
      };
    },
    [variant, frameOverride],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ShaderCanvas frag={STAGE_FRAG} getUniforms={getUniforms} />
    </AbsoluteFill>
  );
};
