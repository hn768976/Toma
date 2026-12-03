import React from "react";
import { Composition, Folder } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_FRAMES, WIDTH } from "./config";
import { GlassOrb } from "./GlassOrb";
import { LookDev } from "./LookDev";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-glass-orb"
        component={GlassOrb}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-glass-orb"
        component={GlassOrb}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Folder name="LookDev">
        <Composition
          id="LookDev-glass-orb"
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
