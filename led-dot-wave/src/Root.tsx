import React from "react";
import { Composition, Still } from "remotion";
import { COMP, LOOKDEV_MOMENTS, PALETTES } from "./config";
import { LedWall } from "./LedWall";

// V1 and V2 differ ONLY in palette.
const V1: React.FC = () => <LedWall palette={PALETTES.blue} />;
const V2: React.FC = () => <LedWall palette={PALETTES.amber} />;

// Look-dev / QC still: renders a look-dev moment, or any explicit frame (e.g. the
// frame after the last one, to prove the loop closes).
const LookDev: React.FC<{ moment: number; palette: "blue" | "amber"; frame?: number }> = ({
  moment,
  palette,
  frame,
}) => <LedWall palette={PALETTES[palette]} frameOverride={frame ?? LOOKDEV_MOMENTS[moment]} />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-led-dot-wave"
        component={V1}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
      />
      <Composition
        id="V2-led-dot-wave"
        component={V2}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
      />
      <Still
        id="LookDev-led-dot-wave"
        component={LookDev}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ moment: 0, palette: "blue" as const }}
      />
    </>
  );
};
