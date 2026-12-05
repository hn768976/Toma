import React from "react";
import { Composition } from "remotion";
import { Bubble, BubbleProps } from "./Bubble";
import { FPS, HEIGHT, TIMING, WIDTH } from "./config";

/** LookDev: three key moments of the reference - start (0 s), middle (7 s), flash peak (12 s) */
export const LOOKDEV_FRAMES = [0, 210, 360];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-iridescent-bubble"
        component={Bubble}
        durationInFrames={TIMING.durationInFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "v1" } satisfies BubbleProps}
      />
      <Composition
        id="V2-iridescent-bubble"
        component={Bubble}
        durationInFrames={TIMING.durationInFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "v2" } satisfies BubbleProps}
      />
      <Composition
        id="LookDev-iridescent-bubble"
        component={Bubble}
        durationInFrames={LOOKDEV_FRAMES.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={
          { camera: "v1", frameOverride: LOOKDEV_FRAMES } satisfies BubbleProps
        }
      />
    </>
  );
};
