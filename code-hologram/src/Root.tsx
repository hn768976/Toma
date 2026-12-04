import React from "react";
import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { CodeHologramLookDev, CodeHologramV1, CodeHologramV2, LOOKDEV_MOMENTS } from "./CodeHologram";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-code-hologram" component={CodeHologramV1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="V2-code-hologram" component={CodeHologramV2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="LookDev-code-hologram" component={CodeHologramLookDev} durationInFrames={LOOKDEV_MOMENTS.length} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
