import React from "react";
import { Composition, Folder } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, WIDTH } from "./config";
import { TickerTable, TickerTableLookDev } from "./TickerTable";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-ticker-table"
        component={TickerTable}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-ticker-table"
        component={TickerTable}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Folder name="LookDev">
        <Composition
          id="LookDev-ticker-table"
          component={TickerTableLookDev}
          durationInFrames={LOOKDEV_SECONDS.length}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ variant: "v1" as const }}
        />
      </Folder>
    </>
  );
};
