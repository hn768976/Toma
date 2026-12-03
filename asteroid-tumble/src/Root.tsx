import { Composition } from "remotion";
import { AsteroidVideo } from "./AsteroidVideo";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, WIDTH } from "./config";

export const RemotionRoot: React.FC = () => (
  <>
    {/* Version 1: matches the reference (locked-off camera). */}
    <Composition id="V1-asteroid-tumble" component={AsteroidVideo} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
    {/* Version 2: same rock and light; camera dollies from a wide shot into a close-up and back. */}
    <Composition id="V2-asteroid-tumble" component={AsteroidVideo} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as const }} />
    {/* Look development stills: frame i = LOOKDEV_SECONDS[i]. */}
    <Composition id="LookDev-asteroid-tumble" component={AsteroidVideo} durationInFrames={LOOKDEV_SECONDS.length} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, lookDev: true }} />
    {/* Verification only: one frame past the end (time wraps), must equal frame 0. */}
    <Composition id="LoopCheck-asteroid-tumble" component={AsteroidVideo} durationInFrames={DURATION_IN_FRAMES + 1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
    {/* Verification only: time NOT wrapped, so frame DURATION shows the scene one step past the loop (tests the symmetry seam). */}
    <Composition id="SeamCheck-asteroid-tumble" component={AsteroidVideo} durationInFrames={DURATION_IN_FRAMES + 1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, unwrapped: true }} />
  </>
);
