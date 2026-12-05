import React from "react";
import { Composition } from "remotion";
import { FlutedGlass, FlutedGlassProps } from "./FlutedGlass";
import { FPS, HEIGHT, PALETTE_V1, PALETTE_V2, TIMING, WIDTH } from "./config";

/** LookDev: three key moments of the reference (start, middle, peak) as 3 frames */
export const LOOKDEV_FRAMES = [0, 75, 120];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-fluted-glass"
        component={FlutedGlass}
        durationInFrames={TIMING.durationInFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: PALETTE_V1 } satisfies FlutedGlassProps}
      />
      <Composition
        id="V2-fluted-glass"
        component={FlutedGlass}
        durationInFrames={TIMING.durationInFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: PALETTE_V2 } satisfies FlutedGlassProps}
      />
      <Composition
        id="LookDev-fluted-glass"
        component={FlutedGlass}
        durationInFrames={LOOKDEV_FRAMES.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={
          {
            palette: PALETTE_V1,
            frameOverride: LOOKDEV_FRAMES,
          } satisfies FlutedGlassProps
        }
      />
      {/* QA: frame 300 (one past the end) must equal frame 0 pixel for pixel */}
      <Composition
        id="LoopCheck-fluted-glass"
        component={FlutedGlass}
        durationInFrames={2}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={
          {
            palette: PALETTE_V1,
            frameOverride: [0, TIMING.durationInFrames],
          } satisfies FlutedGlassProps
        }
      />
    </>
  );
};
