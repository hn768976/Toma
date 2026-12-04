import React from "react";
import { Composition, Folder, Still } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_MOMENTS, WIDTH } from "./config";
import { HeartBokeh } from "./HeartBokeh";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-heart-bokeh"
        component={HeartBokeh}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: "red" as const }}
      />
      <Composition
        id="V2-heart-bokeh"
        component={HeartBokeh}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: "gold" as const }}
      />
      <Folder name="LookDev">
        <Still id="LookDev-start" component={HeartBokeh} width={WIDTH} height={HEIGHT}
          defaultProps={{ palette: "red" as const, stillAtSeconds: LOOKDEV_MOMENTS[0] }} />
        <Still id="LookDev-middle" component={HeartBokeh} width={WIDTH} height={HEIGHT}
          defaultProps={{ palette: "red" as const, stillAtSeconds: LOOKDEV_MOMENTS[1] }} />
        <Still id="LookDev-peak" component={HeartBokeh} width={WIDTH} height={HEIGHT}
          defaultProps={{ palette: "red" as const, stillAtSeconds: LOOKDEV_MOMENTS[2] }} />
      </Folder>
    </>
  );
};
