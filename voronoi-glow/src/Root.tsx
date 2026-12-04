import React from "react";
import { Composition } from "remotion";
import { Cells } from "./scenes/Cells";
import { LookDev } from "./scenes/LookDev";
import { DURATION_IN_FRAMES, FPS, HEIGHT, VARIANTS, WIDTH } from "./config";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-voronoi-glow"
        component={Cells}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: VARIANTS.v1.camera }}
      />
      <Composition
        id="V2-voronoi-glow"
        component={Cells}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: VARIANTS.v2.camera }}
      />
      {/* Look development: the three key moments as stills */}
      <Composition id="LookDev" component={LookDev} durationInFrames={3} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
