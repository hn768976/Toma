import React from "react";
import { Composition } from "remotion";
import { COMP } from "./config";
import { GrowthChart } from "./GrowthChart";

/** Look-development moments (reference frames): start, middle, peak/end. */
export const LOOKDEV_FRAMES = [30, 105, 209];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-growth-chart"
        component={GrowthChart}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-growth-chart"
        component={GrowthChart}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v2" as const }}
      />
      <Composition
        id="LookDev-growth-chart"
        component={GrowthChart}
        durationInFrames={LOOKDEV_FRAMES.length}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v1" as const, frameMap: LOOKDEV_FRAMES }}
      />
    </>
  );
};
