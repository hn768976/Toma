import React from "react";
import { useCurrentFrame } from "remotion";
import { Cells } from "./Cells";
import { VARIANTS } from "../config";

/** Look-development stills: frame 0/1/2 of this composition show the three key moments. */
export const LOOKDEV_MOMENTS = [0, 76, 113] as const;

export const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return (
    <Cells camera={VARIANTS.v1.camera} frameOverride={LOOKDEV_MOMENTS[Math.min(i, 2)]} />
  );
};
