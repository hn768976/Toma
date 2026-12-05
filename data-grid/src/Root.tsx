import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { cameras, DURATION_IN_FRAMES, FPS, HEIGHT, lookDevFrames, WIDTH } from "./config";
import { GridScene } from "./GridScene";

const V1: React.FC = () => <GridScene camera={cameras.v1} />;
const V2: React.FC = () => <GridScene camera={cameras.v2} />;

/** LookDev: frame i of this 3-frame composition renders LookDev moment i of V1. */
/** Loop check: renders the frame after the last one (should equal frame 0). */
const LoopCheck: React.FC = () => <GridScene camera={cameras.v1} frameOverride={DURATION_IN_FRAMES} />;

const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return <GridScene camera={cameras.v1} frameOverride={lookDevFrames[i]} />;
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-data-grid" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-data-grid" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-data-grid" component={LookDev} durationInFrames={lookDevFrames.length} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LoopCheck-data-grid" component={LoopCheck} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
