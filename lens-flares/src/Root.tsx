import React from "react";
import { Composition } from "remotion";
import { COMP } from "./config";
import { LensFlares } from "./LensFlares";

/** Look-development moments (reference frames): warm flare peak, lavender peak, green mid-fade. */
export const LOOKDEV_FRAMES = [6, 134, 225];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-lens-flares"
        component={LensFlares}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-lens-flares"
        component={LensFlares}
        durationInFrames={COMP.durationInFrames}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v2" as const }}
      />
      <Composition
        id="LookDev-lens-flares"
        component={LensFlares}
        durationInFrames={LOOKDEV_FRAMES.length}
        fps={COMP.fps}
        width={COMP.width}
        height={COMP.height}
        defaultProps={{ variant: "v1" as const, frameMap: LOOKDEV_FRAMES }}
      />
    </>
  );
};
