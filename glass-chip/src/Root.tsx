import { Composition } from "remotion";
import { ChipVideo } from "./ChipVideo";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, WIDTH } from "./config";

export const RemotionRoot: React.FC = () => (
  <>
    {/* Version 1: matches the reference (greyscale). */}
    <Composition id="V1-glass-chip" component={ChipVideo} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
    {/* Version 2: same shot, indigo / cyan / amber palette. */}
    <Composition id="V2-glass-chip" component={ChipVideo} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v2" as const }} />
    {/* Look development stills: frame i = LOOKDEV_SECONDS[i] (start, peak swing, middle). */}
    <Composition id="LookDev-glass-chip" component={ChipVideo} durationInFrames={LOOKDEV_SECONDS.length} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, lookDev: true }} />
    {/* Verification only: one frame past the end (time wraps), must equal frame 0. */}
    <Composition id="LoopCheck-glass-chip" component={ChipVideo} durationInFrames={DURATION_IN_FRAMES + 1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const }} />
    {/* Verification only: time NOT wrapped, so frame DURATION shows the scene one step past the loop (tests the symmetry seam). */}
    <Composition id="SeamCheck-glass-chip" component={ChipVideo} durationInFrames={DURATION_IN_FRAMES + 1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "v1" as const, unwrapped: true }} />
  </>
);
