import React from "react";
import { Composition, Still, useCurrentFrame } from "remotion";
import { COMP, LOOKDEV_MOMENTS, PALETTE_V1, PALETTE_V2 } from "./config";
import { NeonTitle } from "./NeonTitle";

/** LookDev: frame i of this 3-frame composition shows LOOKDEV_MOMENTS[i] (seconds) of V1. */
const LookDev: React.FC = () => {
  const frame = useCurrentFrame();
  return <NeonTitle palette={PALETTE_V1} timeOverride={LOOKDEV_MOMENTS[Math.min(frame, LOOKDEV_MOMENTS.length - 1)]} />;
};

const V1: React.FC = () => <NeonTitle palette={PALETTE_V1} />;
const V2: React.FC = () => <NeonTitle palette={PALETTE_V2} />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-neon-coming-soon" component={V1} {...COMP} />
      <Composition id="V2-neon-coming-soon" component={V2} {...COMP} />
      <Composition
        id="LookDev-neon-coming-soon"
        component={LookDev}
        width={COMP.width}
        height={COMP.height}
        fps={COMP.fps}
        durationInFrames={LOOKDEV_MOMENTS.length}
      />
      <Still id="LookDev-still-neon-coming-soon" component={LookDev} width={COMP.width} height={COMP.height} />
    </>
  );
};
