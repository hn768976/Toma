import {Composition, Folder} from 'remotion';
import {DURATION_FRAMES, FPS, HEIGHT, WIDTH} from './config';
import {GlowLineChart} from './GlowLineChart';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-glow-line-chart"
        component={GlowLineChart}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{variant: 'v1' as const}}
      />
      <Composition
        id="V2-glow-line-chart"
        component={GlowLineChart}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{variant: 'v2' as const}}
      />
      <Folder name="LookDev">
        {/* the 3 key moments: start (0 s), mid-rise (3.2 s), full wave (5.0 s) */}
        <Composition
          id="LookDev-glow-line-chart"
          component={GlowLineChart}
          durationInFrames={3}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{variant: 'v1' as const, lookDevFrames: [0, 96, 150]}}
        />
      </Folder>
    </>
  );
};
