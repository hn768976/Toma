import React, { useCallback } from "react";
import { AbsoluteFill } from "remotion";
import { cameraV1, cameraV2, DURATION_IN_FRAMES, LIGHTS } from "./config";
import { LOOK } from "./look";
import { poolsAt } from "./lightModel";
import { ShaderCanvas, type Uniforms } from "./ShaderCanvas";
import { MAX_POOLS, NEBULA_FRAG } from "./shaders/nebula";

export type Variant = "v1" | "v2";

export const NebulaSmoke: React.FC<{ variant: Variant; frameOverride?: (frame: number) => number }> = ({
  variant,
  frameOverride,
}) => {
  const getUniforms = useCallback(
    (frame: number): Uniforms => {
      const f = frameOverride ? frameOverride(frame) : frame;
      const phase = (f % DURATION_IN_FRAMES) / DURATION_IN_FRAMES;
      const pools = poolsAt(LIGHTS, f);
      const cam = variant === "v2" ? cameraV2(phase) : cameraV1(phase);
      const s = LOOK.smoke;
      const d = LOOK.dust;
      return {
        uPhase: phase,
        // dither/grain seed wraps with the loop so frame N is pixel-identical to frame 0
        uFrame: f % DURATION_IN_FRAMES,
        uPools: pools.concat(new Array(MAX_POOLS * 8 - pools.length).fill(0)),
        uPoolCount: LIGHTS.K,
        uBase: LOOK.base,
        uScale: s.scale,
        uWarp: s.warp,
        uEvolve: s.evolve,
        uDrift: s.drift,
        uContrast: s.contrast,
        uFloor: s.floor,
        uWisp: s.wisp,
        uRough: s.rough,
        uBillow: s.billow,
        uDetailWarp: s.detailWarp,
        uLightGamma: [LOOK.lightGamma.gamma, LOOK.lightGamma.pivot],
        uShadow: [LOOK.shadow.edge, LOOK.shadow.softness, LOOK.shadow.strength, LOOK.shadow.wobble],
        uHotTint: s.hotTint,
        uHotAmount: s.hotAmount,
    uHotExp: LOOK.smoke.hotExponent,
        uShaftColor: LOOK.shaft.color,
        uShaft: [LOOK.shaft.x, LOOK.shaft.width, LOOK.shaft.top, LOOK.shaft.lean],
        uDustCell: d.cell,
        uDustProb: d.probability,
        uDustSize: d.size,
        uDustGain: d.gain,
        uDustAmbient: d.ambient,
        uDustColor: d.color,
        uZoom: cam.zoom,
        uPan: cam.pan,
        uParallax: d.parallax,
        uExposure: LOOK.exposure,
        uHaze: LOOK.haze,
        uDither: LOOK.dither,
        uGrain: LOOK.grain,
      };
    },
    [variant, frameOverride],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ShaderCanvas frag={NEBULA_FRAG} getUniforms={getUniforms} />
    </AbsoluteFill>
  );
};
