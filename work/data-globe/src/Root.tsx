import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { DataGlobe } from "./DataGlobe";

/** Look-dev moments (frames @ 30 fps): start, middle, ring peak. */
export const LOOKDEV_MOMENTS = { start: 0, middle: 161, peak: 240, probe: 60, end: 300 } as const;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="V1-data-globe" component={DataGlobe} defaultProps={{ camera: "v1" as const }} {...VIDEO} />
      <Composition id="V2-data-globe" component={DataGlobe} defaultProps={{ camera: "v2" as const }} {...VIDEO} />
      {Object.entries(LOOKDEV_MOMENTS).map(([name, f]) => (
        <Still
          key={name}
          id={`LookDev-${name}`}
          component={DataGlobe}
          defaultProps={{ camera: "v1" as const, frameOverride: f }}
          width={VIDEO.width}
          height={VIDEO.height}
        />
      ))}
    </>
  );
};
