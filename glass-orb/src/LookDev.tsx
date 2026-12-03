import React from "react";
import { useCurrentFrame } from "remotion";
import { LOOKDEV_FRAMES, type Variant } from "./config";
import { GlassOrb } from "./GlassOrb";

/**
 * Look-development stills: frame i of this composition shows the key
 * moment LOOKDEV_FRAMES[i] of the main animation.
 */
export const LookDev: React.FC<{ variant: Variant }> = ({ variant }) => {
  const i = useCurrentFrame();
  return <GlassOrb variant={variant} frameOverride={LOOKDEV_FRAMES[i % LOOKDEV_FRAMES.length]} />;
};
