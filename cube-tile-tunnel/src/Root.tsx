import React from "react";
import { Composition, Still } from "remotion";
import { cameraV1, cameraV2 } from "./camera-path";
import { COMP, LOOKDEV_MOMENTS } from "./config";
import { TileSphere } from "./TileSphere";

// V1 and V2 share scene, lights and look; they differ ONLY in camera movement.
const V1: React.FC = () => <TileSphere cameraAt={cameraV1} />;
const V2: React.FC = () => <TileSphere cameraAt={cameraV2} />;

// Look-dev / QC still: renders a look-dev moment, or any explicit frame (e.g. the
// frame after the last one, to prove the loop closes).
const LookDev: React.FC<{ moment: number; version: "v1" | "v2"; frame?: number }> = ({
  moment,
  version,
  frame,
}) => (
  <TileSphere
    cameraAt={version === "v2" ? cameraV2 : cameraV1}
    frameOverride={frame ?? LOOKDEV_MOMENTS[moment]}
  />
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-cube-tile-tunnel"
        component={V1}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
      />
      <Composition
        id="V2-cube-tile-tunnel"
        component={V2}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
      />
      <Still
        id="LookDev-cube-tile-tunnel"
        component={LookDev}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ moment: 0, version: "v1" as const }}
      />
    </>
  );
};
