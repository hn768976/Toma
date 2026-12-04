import React, { useCallback } from "react";
import { ThreeStage, SceneFactory } from "./engine/ThreeStage";
import { createPost } from "./engine/post";
import { loadFont } from "./engine/fonts";
import { PALETTE_V1, PALETTE_V2 } from "./config";
import { LOOK } from "./look";
import { buildMotorScene } from "./scene/motor";

export type Variant = "v1" | "v2";

/** Shared by V1, V2 and LookDev. `frameMap` lets LookDev show chosen moments. */
export const MotorAssemblyStage: React.FC<{ variant: Variant; frameMap?: (f: number) => number }> = ({
  variant,
  frameMap,
}) => {
  const create: SceneFactory = useCallback(
    async ({ renderer, width, height }) => {
      await loadFont("HudMono", "fonts/share-tech-mono-latin-400-normal.woff2");
      const palette = variant === "v1" ? PALETTE_V1 : PALETTE_V2;
      const { scene, camera, update, focusDistance } = await buildMotorScene(renderer, width, height, { palette });
      const post = createPost(renderer, scene, camera, LOOK.post, { multisampling: 4 });
      return {
        render: (frame) => {
          const f = frameMap ? frameMap(frame) : frame;
          update(f);
          if (post.dof) post.dof.cocMaterial.focusDistance = focusDistance();
          post.render(f);
        },
        dispose: () => post.dispose(),
      };
    },
    [variant, frameMap],
  );
  return <ThreeStage create={create} />;
};

export const MotorAssemblyV1: React.FC = () => <MotorAssemblyStage variant="v1" />;
export const MotorAssemblyV2: React.FC = () => <MotorAssemblyStage variant="v2" />;

/** LookDev: 3 frames = the 3 key moments (start, middle, peak/end). */
export const LOOKDEV_MOMENTS = [0, 180, 357];
const lookdevMap = (f: number) => LOOKDEV_MOMENTS[Math.min(LOOKDEV_MOMENTS.length - 1, Math.round(f))];
export const MotorAssemblyLookDev: React.FC = () => <MotorAssemblyStage variant="v1" frameMap={lookdevMap} />;
