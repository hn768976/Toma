import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { MicrobeScene, Variant } from "./MicrobeScene";

// Look-development moments (frames of the 211-frame shot): start, middle, peak.
export const LOOKDEV_FRAMES = [0, 105, 180];

const LookDev: React.FC<{ variant: Variant }> = ({ variant }) => (
  <MicrobeScene variant={variant} frameMap={LOOKDEV_FRAMES} />
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-microbe-drift" component={MicrobeScene} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as Variant }} />
      <Composition id="V2-microbe-drift" component={MicrobeScene} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as Variant }} />
      {/* 3 frames = the 3 look-dev moments; render with --frames=0-2 */}
      <Composition id="LookDev-microbe-drift" component={LookDev} fps={FPS} durationInFrames={3} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as Variant }} />
    </>
  );
};
