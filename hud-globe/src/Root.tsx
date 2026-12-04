import React from "react";
import { Composition, Folder } from "remotion";
import { HudGlobe } from "./HudGlobe";
import { COMP_HEIGHT, COMP_WIDTH, DURATION_FRAMES, FPS } from "./config";

// Look-dev moments (seconds): globe alone (start), HUD fully built (peak), late (middle/end)
export const LOOKDEV_TIMES = [0.5, 4.0, 12.0];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-hud-globe" component={HudGlobe} durationInFrames={DURATION_FRAMES} fps={FPS} width={COMP_WIDTH} height={COMP_HEIGHT} defaultProps={{ variant: "v1" as const }} />
      <Composition id="V2-hud-globe" component={HudGlobe} durationInFrames={DURATION_FRAMES} fps={FPS} width={COMP_WIDTH} height={COMP_HEIGHT} defaultProps={{ variant: "v2" as const }} />
      <Folder name="LookDev">
        <Composition id="LookDev-hud-globe" component={HudGlobe} durationInFrames={LOOKDEV_TIMES.length} fps={FPS} width={COMP_WIDTH} height={COMP_HEIGHT} defaultProps={{ variant: "v1" as const, times: LOOKDEV_TIMES }} />
      </Folder>
    </>
  );
};
