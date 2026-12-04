import React from "react";
import { Composition } from "remotion";
import { PALETTE_V1, PALETTE_V2, VIDEO } from "./config";
import { RibbedCurtain } from "./RibbedCurtain";

// Look-development moments (reference frame indices): start, mid-cycle, darkest point of the cycle.
export const LOOKDEV_FRAMES = [0, 50, 104];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-ribbed-curtain"
        component={RibbedCurtain}
        durationInFrames={VIDEO.durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        defaultProps={{ palette: PALETTE_V1 }}
      />
      <Composition
        id="V2-ribbed-curtain"
        component={RibbedCurtain}
        durationInFrames={VIDEO.durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        defaultProps={{ palette: PALETTE_V2 }}
      />
      {/* LookDev: frame k renders reference moment LOOKDEV_FRAMES[k] */}
      <Composition
        id="LookDev-ribbed-curtain"
        component={RibbedCurtain}
        durationInFrames={LOOKDEV_FRAMES.length}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        defaultProps={{ palette: PALETTE_V1, frameOverride: LOOKDEV_FRAMES }}
      />
      {/* LoopCheck: frame 0 renders loop frame 0, frame 1 renders frame {durationInFrames} (the frame after the last). */}
      <Composition
        id="LoopCheck-ribbed-curtain"
        component={RibbedCurtain}
        durationInFrames={2}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        defaultProps={{ palette: PALETTE_V1, frameOverride: [0, VIDEO.durationInFrames] }}
      />
    </>
  );
};
