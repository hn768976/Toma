import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, LOOKDEV_FRAMES, WIDTH } from "./config";
import { DataHud } from "./DataHud";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-data-hud" component={DataHud} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
      <Composition id="V2-data-hud" component={DataHud} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as const }} />
      {/* Look development: frame i renders reference moment LOOKDEV_FRAMES[i] */}
      <Composition id="LookDev-data-hud" component={DataHud} fps={FPS} durationInFrames={LOOKDEV_FRAMES.length} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, frameMap: LOOKDEV_FRAMES }} />
    </>
  );
};
