import React from "react";
import { Composition, Folder } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_FRAMES, WIDTH } from "./config";
import { LookDev } from "./LookDev";
import { ReededGlow } from "./ReededGlow";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-reeded-glow"
        component={ReededGlow}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-reeded-glow"
        component={ReededGlow}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Folder name="LookDev">
        <Composition
          id="LookDev-reeded-glow"
          component={LookDev}
          durationInFrames={LOOKDEV_FRAMES.length}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ variant: "v1" as const }}
        />
      </Folder>
    </>
  );
};
