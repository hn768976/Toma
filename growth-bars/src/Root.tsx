import React from "react";
import { Composition, Folder } from "remotion";
import { GrowthBars } from "./GrowthBars";
import { COMP_HEIGHT, COMP_WIDTH, DURATION_FRAMES, FPS } from "./config";

// Look-dev moments (seconds): bars rising, arrow-head arrival (peak), mid hold
export const LOOKDEV_TIMES = [1.2, 2.3, 10.0];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-growth-bars"
        component={GrowthBars}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={COMP_WIDTH}
        height={COMP_HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-growth-bars"
        component={GrowthBars}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={COMP_WIDTH}
        height={COMP_HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Folder name="LookDev">
        <Composition
          id="LookDev-growth-bars"
          component={GrowthBars}
          durationInFrames={LOOKDEV_TIMES.length}
          fps={FPS}
          width={COMP_WIDTH}
          height={COMP_HEIGHT}
          defaultProps={{ variant: "v1" as const, times: LOOKDEV_TIMES }}
        />
      </Folder>
    </>
  );
};
