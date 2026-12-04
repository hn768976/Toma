import { useCurrentFrame } from "remotion";
import { NeonChart } from "./chart/NeonChart";

/** The three key moments used for look development (seconds into the V1 timeline). */
export const LOOKDEV_MOMENTS = [
  { name: "start", t: 0.5 },
  { name: "peak", t: 2.4 },
  { name: "middle", t: 5.0 },
];

export const LookDev: React.FC = () => {
  const frame = useCurrentFrame();
  const m = LOOKDEV_MOMENTS[Math.min(frame, LOOKDEV_MOMENTS.length - 1)];
  return <NeonChart variant="v1" timeOverride={m.t} />;
};
