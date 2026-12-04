import React from "react";
import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { MotorAssemblyLookDev, MotorAssemblyV1, MotorAssemblyV2, LOOKDEV_MOMENTS } from "./MotorAssembly";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-motor-assembly" component={MotorAssemblyV1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-motor-assembly" component={MotorAssemblyV2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-motor-assembly" component={MotorAssemblyLookDev} durationInFrames={LOOKDEV_MOMENTS.length} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
