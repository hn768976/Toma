import React from "react";
import {AbsoluteFill, Composition} from "remotion";
import {cameraV1, cameraV2} from "./cameras";
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from "./config";
import {HudDashboard} from "./HudDashboard";

// Look-dev stills: start, middle and a peak moment of the reference
// (reference 1.0 s, 10.0 s, 16.0 s → frames 30, 300, 480 at 30 fps).
export const LOOKDEV_FRAMES = [30, 300, 480];

const V1: React.FC = () => (
  <AbsoluteFill>
    <HudDashboard camera={cameraV1} />
  </AbsoluteFill>
);
// Version 2: identical wall and look, only the camera movement changes.
const V2: React.FC = () => (
  <AbsoluteFill>
    <HudDashboard camera={cameraV2} />
  </AbsoluteFill>
);
const LookDev: React.FC = () => (
  <AbsoluteFill>
    <HudDashboard camera={cameraV1} frameMap={LOOKDEV_FRAMES} />
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-hud-dashboard" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-hud-dashboard" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-hud-dashboard" component={LookDev} durationInFrames={LOOKDEV_FRAMES.length} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
