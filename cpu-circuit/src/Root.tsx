import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { Stage } from "./engine/Stage";
import { CAMERA_V1, CAMERA_V2, DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, PALETTE, WIDTH } from "./config";
import { makeCircuitBuilder } from "./scene";

// V1 and V2 share palette, board, chip, pulses and look; only the camera path differs.
const buildV1 = makeCircuitBuilder(PALETTE, CAMERA_V1);
const buildV2 = makeCircuitBuilder(PALETTE, CAMERA_V2);

const V1: React.FC = () => <Stage build={buildV1} />;
const V2: React.FC = () => <Stage build={buildV2} />;

// Look-dev stills: frame i of this composition shows look-dev moment i of V1.
const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  const f = Math.min(DURATION_IN_FRAMES - 1, Math.round(LOOKDEV_SECONDS[i] * FPS));
  return <Stage build={buildV1} frameOverride={f} />;
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-cpu-circuit" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-cpu-circuit" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-cpu-circuit" component={LookDev} durationInFrames={LOOKDEV_SECONDS.length} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
