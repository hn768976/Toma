import React from "react";
import { Composition, Still } from "remotion";
import { CAMERA_V1, CAMERA_V2, DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "../config";
import { PathtraceCyber } from "./Pathtrace";
import { CyberV2, LookOverrides } from "./SceneV2";

const V1v2: React.FC = () => <CyberV2 cameraKeys={CAMERA_V1} />;
const V2v2: React.FC = () => <CyberV2 cameraKeys={CAMERA_V2} />;
// look-development still: any frame of V1_v2 with optional look overrides (tone curve, HDRI)
const LookV2: React.FC<{ atFrame: number } & LookOverrides> = ({ atFrame, ...look }) => (
  <CyberV2 cameraKeys={CAMERA_V1} frameOverride={atFrame} look={look} />
);

export const V2Compositions: React.FC = () => (
  <>
    <Composition id="V1-cyber-alert-windows-v2" component={V1v2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-cyber-alert-windows-v2" component={V2v2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    {/* path-traced ground truth of V1-cyber-alert-windows-v2 frame 240 (render with a big --timeout) */}
    <Still id="Pathtrace-cyber" component={PathtraceCyber} defaultProps={{ samples: 512, budgetMinutes: 55 }} width={960} height={540} />
    <Still id="LookDev-cyber-v2" component={LookV2} defaultProps={{ atFrame: 270 }} width={WIDTH} height={HEIGHT} />
  </>
);
