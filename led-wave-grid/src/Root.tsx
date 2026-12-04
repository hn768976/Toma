import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { LedWall } from "./LedWall";

// Look-development moments (reference frames): start, middle (X pattern), peak brightness
export const LOOKDEV_FRAMES = [60, 186, 549];

const V1: React.FC = () => <LedWall variant="v1" />;
const V2: React.FC = () => <LedWall variant="v2" />;
const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return <LedWall variant="v1" frameOverride={LOOKDEV_FRAMES[Math.min(i, 2)]} />;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-led-wave-grid" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="V2-led-wave-grid" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="LookDev-led-wave-grid" component={LookDev} durationInFrames={3} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
