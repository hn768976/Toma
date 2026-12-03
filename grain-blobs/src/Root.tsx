import React from "react";
import { Composition, Folder, Still } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, LOOKDEV_MOMENTS, WIDTH } from "./config";
import { LookDevStill, Scene, SceneProps } from "./Scene";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-grain-blobs"
        component={Scene}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v1", frameOffset: 0 } satisfies SceneProps}
      />
      <Composition
        id="V2-grain-blobs"
        component={Scene}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ variant: "v2", frameOffset: 0 } satisfies SceneProps}
      />
      <Folder name="LookDev">
        {LOOKDEV_MOMENTS.map((m) => (
          <Still
            key={m.id}
            id={`LookDev-grain-blobs-${m.id}`}
            component={LookDevStill}
            width={WIDTH}
            height={HEIGHT}
            defaultProps={{ frame: m.frame }}
          />
        ))}
      </Folder>
    </>
  );
};
