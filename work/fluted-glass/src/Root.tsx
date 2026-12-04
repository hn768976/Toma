import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { FlutedGlass } from "./glass/FlutedGlass";
import { LookDev, LOOKDEV_MOMENTS } from "./LookDev";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Version 1: matches the reference */}
      <Composition
        id="V1-fluted-glass"
        component={FlutedGlass}
        defaultProps={{ variant: "v1" as const }}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      {/* Version 2: identical except the colour palette (molten magenta → orange → amber) */}
      <Composition
        id="V2-fluted-glass"
        component={FlutedGlass}
        defaultProps={{ variant: "v2" as const }}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LookDev-fluted-glass"
        component={LookDev}
        durationInFrames={LOOKDEV_MOMENTS.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
