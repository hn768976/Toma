import { Composition, Folder, Still } from 'remotion';
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from './config';
import { PlexusWave } from './PlexusWave';

// Look-dev moments (seconds into the loop): start, middle, peak.
export const LOOKDEV_MOMENTS = { start: 0.5, middle: 6.5, peak: 9.0 };

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="V1-plexus-wave"
        component={PlexusWave}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ flyover: false }}
      />
      <Composition
        id="V2-plexus-wave"
        component={PlexusWave}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ flyover: true }}
      />
      <Folder name="LookDev">
        {Object.entries(LOOKDEV_MOMENTS).map(([name, t]) => (
          <Still
            key={name}
            id={`LookDev-${name}`}
            component={PlexusWave}
            width={WIDTH}
            height={HEIGHT}
            defaultProps={{ flyover: false, frameOverride: Math.round(t * FPS) }}
          />
        ))}
      </Folder>
    </>
  );
};
