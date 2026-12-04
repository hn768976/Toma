import React from "react";
import { Composition, Folder } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, WIDTH } from "./config";
import { HudTunnel, HudTunnelLookDev } from "./HudTunnel";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-hud-tunnel"
        component={HudTunnel}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1" as const }}
      />
      <Composition
        id="V2-hud-tunnel"
        component={HudTunnel}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2" as const }}
      />
      <Folder name="LookDev">
        <Composition
          id="LookDev-hud-tunnel"
          component={HudTunnelLookDev}
          durationInFrames={LOOKDEV_SECONDS.length}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ variant: "v1" as const }}
        />
      </Folder>
      <Folder name="QC">
        {(["v1", "v2"] as const).map((variant) => (
          <Composition
            key={variant}
            id={`QC-${variant.toUpperCase()}-hud-tunnel-loop`}
            component={HudTunnel}
            durationInFrames={DURATION_IN_FRAMES + 1}
            fps={FPS}
            width={WIDTH}
            height={HEIGHT}
            defaultProps={{ variant }}
          />
        ))}
      </Folder>
    </>
  );
};
