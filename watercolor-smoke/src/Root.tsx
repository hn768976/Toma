import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_MOMENTS, WIDTH } from "./config";
import { LookDevV1, LoopCheckV1, LoopCheckV2, WatercolorV1, WatercolorV2 } from "./WatercolorSmoke";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-watercolor-smoke"
        component={WatercolorV1}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="V2-watercolor-smoke"
        component={WatercolorV2}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LookDev-watercolor-smoke"
        component={LookDevV1}
        durationInFrames={LOOKDEV_MOMENTS.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      {/* Verification only: the frame after the last must equal frame 0 */}
      <Composition
        id="LoopCheck-V1-watercolor-smoke"
        component={LoopCheckV1}
        durationInFrames={2}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LoopCheck-V2-watercolor-smoke"
        component={LoopCheckV2}
        durationInFrames={2}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
