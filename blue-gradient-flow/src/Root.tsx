import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { GradientFlow, GradientLookDev, type GradientFlowProps } from "./GradientFlow";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-blue-gradient-flow"
        component={GradientFlow}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: "v1" } satisfies GradientFlowProps}
      />
      <Composition
        id="V2-blue-gradient-flow"
        component={GradientFlow}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: "v2" } satisfies GradientFlowProps}
      />
      <Composition
        id="LookDev-blue-gradient-flow"
        component={GradientLookDev}
        durationInFrames={3}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
