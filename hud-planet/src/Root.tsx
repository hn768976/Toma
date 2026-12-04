import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { HudPlanet } from "./Scene";

// Look-development moments: flare (0.13 s), intro build (1.5 s), settled HUD (8.0 s)
export const LOOKDEV_FRAMES = [4, 45, 240];

const V1: React.FC = () => <HudPlanet variant="v1" />;
const V2: React.FC = () => <HudPlanet variant="v2" />;
const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return <HudPlanet variant="v1" frameOverride={LOOKDEV_FRAMES[Math.min(i, 2)]} />;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-hud-planet" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="V2-hud-planet" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="LookDev-hud-planet" component={LookDev} durationInFrames={3} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
