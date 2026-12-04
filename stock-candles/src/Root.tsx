import React from "react";
import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_TIMES, WIDTH } from "./config";
import { StockCandles } from "./StockCandles";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-stock-candles"
        component={StockCandles}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-stock-candles"
        component={StockCandles}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      {/* look-dev stills: one frame per moment in LOOKDEV_TIMES */}
      <Composition
        id="LookDev-stock-candles"
        component={StockCandles}
        durationInFrames={LOOKDEV_TIMES.length}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const, lookdev: true }}
      />
    </>
  );
};
