import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { NeonChart } from "./chart/NeonChart";
import { LookDev, LOOKDEV_MOMENTS } from "./LookDev";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="V1-neon-line-chart"
      component={NeonChart}
      defaultProps={{ variant: "v1" as const }}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="V2-neon-line-chart"
      component={NeonChart}
      defaultProps={{ variant: "v2" as const }}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    {/* Look development: frame i renders key moment i (see LookDev.tsx) */}
    <Composition
      id="LookDev-neon-line-chart"
      component={LookDev}
      durationInFrames={LOOKDEV_MOMENTS.length}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
