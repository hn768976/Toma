import React from "react";
import { Composition, Folder, Still } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_MOMENTS, WIDTH } from "./config";
import { NeonArc } from "./NeonArc";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-neon-arc"
        component={NeonArc}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "front" as const }}
      />
      <Composition
        id="V2-neon-arc"
        component={NeonArc}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "tilt" as const }}
      />
      <Folder name="LookDev">
        <Still id="LookDev-start" component={NeonArc} width={WIDTH} height={HEIGHT}
          defaultProps={{ camera: "front" as const, stillAtSeconds: LOOKDEV_MOMENTS[0] }} />
        <Still id="LookDev-middle" component={NeonArc} width={WIDTH} height={HEIGHT}
          defaultProps={{ camera: "front" as const, stillAtSeconds: LOOKDEV_MOMENTS[1] }} />
        <Still id="LookDev-peak" component={NeonArc} width={WIDTH} height={HEIGHT}
          defaultProps={{ camera: "front" as const, stillAtSeconds: LOOKDEV_MOMENTS[2] }} />
      </Folder>
    </>
  );
};
