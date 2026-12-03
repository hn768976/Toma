import { Composition, Folder, Still } from 'remotion';
import { frameOfHold } from './boil';
import { DURATION_IN_FRAMES, FPS, HEIGHT, PALETTE_V1, PALETTE_V2, WIDTH } from './config';
import { GraphPaper } from './GraphPaper';

// Look-dev moments, chosen to show the same drawing as the reference at
// 0.5 s (start, drawing 2), 5.7 s (middle, drawing 5) and 1.8 s (darkest drawing 9).
export const LOOKDEV_HOLDS = { start: 2, middle: 29, peak: 9 };

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-graph-paper"
        component={GraphPaper}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: PALETTE_V1 }}
      />
      <Composition
        id="V2-graph-paper"
        component={GraphPaper}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ palette: PALETTE_V2 }}
      />
      <Folder name="LookDev">
        {Object.entries(LOOKDEV_HOLDS).map(([name, hold]) => (
          <Still
            key={name}
            id={`LookDev-${name}`}
            component={GraphPaper}
            width={WIDTH}
            height={HEIGHT}
            defaultProps={{ palette: PALETTE_V1, frameOverride: frameOfHold(hold) + 1 }}
          />
        ))}
      </Folder>
    </>
  );
};
