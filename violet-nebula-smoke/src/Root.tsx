import React from "react";
import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_FRAMES, WIDTH } from "./config";
import { NebulaSmoke } from "./NebulaSmoke";

const lookDevFrame = (frame: number) => LOOKDEV_FRAMES[Math.min(frame, LOOKDEV_FRAMES.length - 1)];

// Loop check: frame 0 shows loop frame N (the frame after the last), frame 1 shows frame 0.
const loopCheckFrame = (frame: number) => (frame === 0 ? DURATION_IN_FRAMES : 0);
const V1: React.FC = () => <NebulaSmoke variant="v1" />;
const V2: React.FC = () => <NebulaSmoke variant="v2" />;
const LookDev: React.FC = () => <NebulaSmoke variant="v1" frameOverride={lookDevFrame} />;
const LoopCheckV1: React.FC = () => <NebulaSmoke variant="v1" frameOverride={loopCheckFrame} />;
const LoopCheckV2: React.FC = () => <NebulaSmoke variant="v2" frameOverride={loopCheckFrame} />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-violet-nebula-smoke" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="V2-violet-nebula-smoke" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      {/* Look development: frame i shows loop moment LOOKDEV_FRAMES[i] (start, middle, peak). */}
      <Composition id="LookDev" component={LookDev} durationInFrames={LOOKDEV_FRAMES.length} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="LoopCheck-V1" component={LoopCheckV1} durationInFrames={2} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="LoopCheck-V2" component={LoopCheckV2} durationInFrames={2} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
