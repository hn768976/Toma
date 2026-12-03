import {Composition, Folder} from 'remotion';
import {DURATION_FRAMES, FPS, HEIGHT, WIDTH} from './config';
import {TickerGrid} from './TickerGrid';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-ticker-grid"
        component={TickerGrid}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{variant: 'v1' as const}}
      />
      <Composition
        id="V2-ticker-grid"
        component={TickerGrid}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{variant: 'v2' as const}}
      />
      <Folder name="LookDev">
        {/* the 3 key moments: start (0 s), middle (5.0 s), last table (9.6 s) */}
        <Composition
          id="LookDev-ticker-grid"
          component={TickerGrid}
          durationInFrames={3}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{variant: 'v1' as const, lookDevFrames: [0, 150, 288]}}
        />
      </Folder>
    </>
  );
};
