import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_MOMENTS, WIDTH } from "./config";
import { LookDevV1, LoopCheckV1, LoopCheckV2, ParticleWaveV1, ParticleWaveV2 } from "./ParticleWave";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-particle-wave"
        component={ParticleWaveV1}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="V2-particle-wave"
        component={ParticleWaveV2}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LookDev-particle-wave"
        component={LookDevV1}
        durationInFrames={LOOKDEV_MOMENTS.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      {/* Verification only: the frame after the last must equal frame 0 */}
      <Composition
        id="LoopCheck-V1-particle-wave"
        component={LoopCheckV1}
        durationInFrames={2}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LoopCheck-V2-particle-wave"
        component={LoopCheckV2}
        durationInFrames={2}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
