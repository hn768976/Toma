import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { CAMERA_V1, CAMERA_V2, COMP, LOOKDEV_MOMENTS, PALETTE_V1 } from "./config";
import { Satin } from "./Satin";

/** LookDev: frame i of this 3-frame composition shows LOOKDEV_MOMENTS[i] (seconds) of V1. */
const LookDev: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Satin
      palette={PALETTE_V1}
      camera={CAMERA_V1}
      timeOverride={LOOKDEV_MOMENTS[Math.min(frame, LOOKDEV_MOMENTS.length - 1)]}
    />
  );
};

const V1: React.FC = () => <Satin palette={PALETTE_V1} camera={CAMERA_V1} />;
// V2: identical fabric, light and palette; only the camera moves.
const V2: React.FC = () => <Satin palette={PALETTE_V1} camera={CAMERA_V2} />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-satin-folds" component={V1} {...COMP} />
      <Composition id="V2-satin-folds" component={V2} {...COMP} />
      <Composition
        id="LookDev-satin-folds"
        component={LookDev}
        width={COMP.width}
        height={COMP.height}
        fps={COMP.fps}
        durationInFrames={LOOKDEV_MOMENTS.length}
      />
    </>
  );
};
