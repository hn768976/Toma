import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { DiagonalLight } from "./DiagonalLight";

/** Look-dev moments (reference seconds -> frames @ 30 fps): start, middle, brightest peak. */
export const LOOKDEV_MOMENTS = { start: 0, middle: 150, peak: 60 } as const;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-diagonal-light"
        component={DiagonalLight}
        defaultProps={{ palette: "ultramarine" as const }}
        {...VIDEO}
      />
      <Composition
        id="V2-diagonal-light"
        component={DiagonalLight}
        defaultProps={{ palette: "magenta" as const }}
        {...VIDEO}
      />
      {Object.entries(LOOKDEV_MOMENTS).map(([name, f]) => (
        <Still
          key={name}
          id={`LookDev-${name}`}
          component={DiagonalLight}
          defaultProps={{ palette: "ultramarine" as const, frameOverride: f }}
          width={VIDEO.width}
          height={VIDEO.height}
        />
      ))}
    </>
  );
};
