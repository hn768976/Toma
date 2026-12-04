import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FPS, LOOKDEV_SECONDS } from "./config";
import { ThreeStage } from "./lib/ThreeStage";
import { PALETTES } from "./look";
import { createTunnelScene } from "./scene/tunnelScene";

export type HudTunnelProps = {
  /** v1 = reference palette, v2 = the palette change */
  variant: "v1" | "v2";
};

export const HudTunnel: React.FC<HudTunnelProps> = ({ variant }) => {
  const factory = useMemo(() => createTunnelScene({ palette: PALETTES[variant] }), [variant]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeStage factory={factory} />
    </AbsoluteFill>
  );
};

/**
 * LookDev: a 3-frame composition; frame i shows the reference's key moment i
 * (LOOKDEV_SECONDS), so the stills can be compared 1:1 with the reference frames.
 */
export const HudTunnelLookDev: React.FC<HudTunnelProps> = ({ variant }) => {
  const frame = useCurrentFrame();
  const factory = useMemo(() => createTunnelScene({ palette: PALETTES[variant] }), [variant]);
  const mapped = Math.round(LOOKDEV_SECONDS[Math.min(frame, LOOKDEV_SECONDS.length - 1)] * FPS);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeStage factory={factory} frameOverride={mapped} />
    </AbsoluteFill>
  );
};
