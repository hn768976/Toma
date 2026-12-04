import React, { useCallback } from "react";
import { ThreeStage, SceneFactory } from "./engine/ThreeStage";
import { createPost } from "./engine/post";
import { loadFont } from "./engine/fonts";
import { CAMERA_V1, CAMERA_V2, DURATION_IN_FRAMES } from "./config";
import { LOOK } from "./look";
import { buildHologramScene } from "./scene/hologram";
import { SliceDofPass } from "./scene/dofPass";

export type Variant = "v1" | "v2";

/** Shared by V1, V2 and LookDev: V1 and V2 differ only in the camera path. */
export const CodeHologramStage: React.FC<{ variant: Variant; frameMap?: (f: number) => number }> = ({ variant, frameMap }) => {
  const create: SceneFactory = useCallback(
    async ({ renderer, width, height }) => {
      await loadFont("CodeMono", "fonts/jetbrains-mono-latin-400-normal.woff2");
      const path = variant === "v1" ? CAMERA_V1 : CAMERA_V2;
      const { scene, camera, background, update, dof } = buildHologramScene(width, height, {
        path,
        fontFamily: "CodeMono",
        duration: DURATION_IN_FRAMES,
      });
      const dofPass = new SliceDofPass(scene, camera, background, dof);
      const post = createPost(renderer, scene, camera, LOOK.post, { multisampling: 0, headPass: dofPass });
      return {
        render: (frame) => {
          const f = frameMap ? frameMap(frame) : frame;
          dofPass.focus = update(f);
          // V2: blur scales with the focus distance, like stopping the lens
          // down while pulling focus closer, so the depth of field reads the
          // same throughout the push-in.
          if (path.stopDown) dofPass.cocScale = dof.cocScale * (dofPass.focus / path.focusFrom);
          post.render(f);
        },
        dispose: () => post.dispose(),
      };
    },
    [variant, frameMap],
  );
  return <ThreeStage create={create} />;
};

export const CodeHologramV1: React.FC = () => <CodeHologramStage variant="v1" />;
export const CodeHologramV2: React.FC = () => <CodeHologramStage variant="v2" />;

/** LookDev: 3 frames = start, middle and end of the move. */
export const LOOKDEV_MOMENTS = [0, 120, 237];
const lookdevMap = (f: number) => LOOKDEV_MOMENTS[Math.min(LOOKDEV_MOMENTS.length - 1, Math.round(f))];
export const CodeHologramLookDev: React.FC = () => <CodeHologramStage variant="v1" frameMap={lookdevMap} />;
