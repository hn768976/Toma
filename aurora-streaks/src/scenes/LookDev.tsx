import React from "react";
import { useCurrentFrame } from "remotion";
import { Aurora } from "./Aurora";
import { VARIANTS } from "../config";

/** Look-development stills: frame 0/1/2 of this composition show the three key moments. */
export const LOOKDEV_MOMENTS = [0, 76, 113] as const; // start, middle, peak (brightest band)

export const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return (
    <Aurora palette={VARIANTS.v1.palette} frameOverride={LOOKDEV_MOMENTS[Math.min(i, 2)]} />
  );
};
