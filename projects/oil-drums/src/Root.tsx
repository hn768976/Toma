import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, LOOKDEV_FRAMES, WIDTH } from "./config";
import { OilDrums } from "./OilDrums";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-oil-drums" component={OilDrums} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
      <Composition id="V2-oil-drums" component={OilDrums} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as const }} />
      {/* Look development: frame i renders reference moment LOOKDEV_FRAMES[i] */}
      <Composition id="LookDev-oil-drums" component={OilDrums} fps={FPS} durationInFrames={LOOKDEV_FRAMES.length} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, frameMap: LOOKDEV_FRAMES }} />
      {/* Loop check: 511 frames, the last one is "frame 510" which must equal frame 0 */}
      <Composition id="LoopCheck-oil-drums" component={OilDrums} fps={FPS} durationInFrames={DURATION_FRAMES + 1} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
    </>
  );
};
