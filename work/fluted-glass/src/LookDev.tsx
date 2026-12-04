import React from "react";
import { useCurrentFrame } from "remotion";
import { FlutedGlass } from "./glass/FlutedGlass";

/** Look-development stills: frame i shows moment i of Version 1 (seconds). */
export const LOOKDEV_MOMENTS = [
  { name: "start", time: 0.5 },
  { name: "peak", time: 2.5 },
  { name: "middle", time: 5.0 },
];

export const LookDev: React.FC = () => {
  const frame = useCurrentFrame();
  const m = LOOKDEV_MOMENTS[Math.min(frame, LOOKDEV_MOMENTS.length - 1)];
  return <FlutedGlass variant="v1" timeOverride={m.time} />;
};
