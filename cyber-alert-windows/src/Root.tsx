import React, { useMemo } from "react";
import { Composition, Still } from "remotion";
import { CAMERA_V1, CAMERA_V2, CamKey, DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { makeCyberWorld } from "./CyberWorld";
import { ThreeStage } from "./engine/ThreeStage";
import { V2Compositions } from "./v2/compositions";

const CyberAlert: React.FC<{ cameraKeys: CamKey[]; name: string; frameOverride?: number }> = ({
  cameraKeys,
  name,
  frameOverride,
}) => {
  const factory = useMemo(() => makeCyberWorld(cameraKeys), [cameraKeys]);
  return <ThreeStage factory={factory} id={`cyber-${name}`} frameOverride={frameOverride} />;
};

const V1: React.FC = () => <CyberAlert cameraKeys={CAMERA_V1} name="v1" />;
const V2: React.FC = () => <CyberAlert cameraKeys={CAMERA_V2} name="v2" />;
const LookDev: React.FC<{ atFrame: number }> = ({ atFrame }) => (
  <CyberAlert cameraKeys={CAMERA_V1} name="lookdev" frameOverride={atFrame} />
);

// The three key moments of the reference used for look development (start, settle, end).
export const LOOKDEV_FRAMES = { start: 15, mid: 75, end: 357 } as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-cyber-alert-windows" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-cyber-alert-windows" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    {Object.entries(LOOKDEV_FRAMES).map(([name, f]) => (
      <Still key={name} id={`LookDev-cyber-${name}`} component={LookDev} defaultProps={{ atFrame: f }} width={WIDTH} height={HEIGHT} />
    ))}
    <V2Compositions />
  </>
);
