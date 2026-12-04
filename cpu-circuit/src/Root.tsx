import React from "react";
import { Composition } from "remotion";
import { CpuCircuit } from "./CpuCircuit";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_TIMES, WIDTH } from "./config";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-cpu-circuit"
        component={CpuCircuit}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-cpu-circuit"
        component={CpuCircuit}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Composition
        id="LookDev-cpu-circuit"
        component={CpuCircuit}
        durationInFrames={LOOKDEV_TIMES.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const, lookdev: true }}
      />
    </>
  );
};
