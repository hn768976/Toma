import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { RobotScene } from "./RobotScene";
import { Variant } from "./scene/world";

// Look-development moments: start (pull-back begins), middle, peak (arm on the board)
export const LOOKDEV_FRAMES = [0, 150, 255];

const LookDev: React.FC<{ variant: Variant }> = ({ variant }) => <RobotScene variant={variant} frameMap={LOOKDEV_FRAMES} />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-robot-holotable" component={RobotScene} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as Variant }} />
      <Composition id="V2-robot-holotable" component={RobotScene} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as Variant }} />
      {/* 3 frames = the 3 look-dev moments; render with --frames=0-2 */}
      <Composition id="LookDev-robot-holotable" component={LookDev} fps={FPS} durationInFrames={3} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as Variant }} />
    </>
  );
};
