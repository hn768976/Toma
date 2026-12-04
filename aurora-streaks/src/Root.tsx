import React from "react";
import { Composition } from "remotion";
import { Aurora } from "./scenes/Aurora";
import { DURATION_IN_FRAMES, FPS, HEIGHT, VARIANTS, WIDTH } from "./config";
import { LookDev } from "./scenes/LookDev";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-aurora-streaks"
        component={Aurora}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: VARIANTS.v1.palette }}
      />
      <Composition
        id="V2-aurora-streaks"
        component={Aurora}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: VARIANTS.v2.palette }}
      />
      {/* Look development: the three key moments as stills */}
      <Composition
        id="LookDev"
        component={LookDev}
        durationInFrames={3}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
