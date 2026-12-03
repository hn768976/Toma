import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { StageLights, StageLookDev, type StageLightsProps } from "./StageLights";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-stage-light-beams"
        component={StageLights}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "locked" } satisfies StageLightsProps}
      />
      <Composition
        id="V2-stage-light-beams"
        component={StageLights}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ camera: "crane" } satisfies StageLightsProps}
      />
      <Composition
        id="LookDev-stage-light-beams"
        component={StageLookDev}
        durationInFrames={3}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
