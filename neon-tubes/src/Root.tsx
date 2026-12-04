import React from "react";
import { Composition } from "remotion";
import { VIDEO } from "./config";
import { NeonTubes } from "./NeonTubes";

// Look-development moments: empty room (0), all tubes lit (150), flicker with magenta+cyan off (66).
export const LOOKDEV_FRAMES = [0, 150, 66];

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="V1-neon-tubes"
      component={NeonTubes}
      durationInFrames={VIDEO.durationInFrames}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ cameraMove: false }}
    />
    <Composition
      id="V2-neon-tubes"
      component={NeonTubes}
      durationInFrames={VIDEO.durationInFrames}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ cameraMove: true }}
    />
    <Composition
      id="LookDev-neon-tubes"
      component={NeonTubes}
      durationInFrames={LOOKDEV_FRAMES.length}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ cameraMove: false, frameOverride: LOOKDEV_FRAMES }}
    />
    {/* LoopCheck: frame 0 renders loop frame 0, frame 1 renders frame durationInFrames (the frame after the last). */}
    <Composition
      id="LoopCheck-neon-tubes"
      component={NeonTubes}
      durationInFrames={2}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ cameraMove: true, frameOverride: [0, VIDEO.durationInFrames] }}
    />
  </>
);
