import { Composition, Still } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, PALETTE_V1, PALETTE_V2, WIDTH } from "./config";
import { LedLookDev, LedWall } from "./LedWall";

const V1 = () => <LedWall palette={PALETTE_V1} />;
const V2 = () => <LedWall palette={PALETTE_V2} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-led-matrix-glow" component={V1} durationInFrames={DURATION_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-led-matrix-glow" component={V2} durationInFrames={DURATION_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    {/* Look-dev: reference key frames 0 (start), 150 (middle), 255 (peak) */}
    <Still id="LookDev-start" component={LedLookDev} defaultProps={{ moment: 0, palette: PALETTE_V1 }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-middle" component={LedLookDev} defaultProps={{ moment: 1, palette: PALETTE_V1 }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-peak" component={LedLookDev} defaultProps={{ moment: 2, palette: PALETTE_V1 }} width={WIDTH} height={HEIGHT} />
    {/* QC: the frame after the last (N) must equal frame 0 */}
    <Still id="LoopCheck-first" component={LedWall} defaultProps={{ palette: PALETTE_V1, frameOverride: 0 }} width={WIDTH} height={HEIGHT} />
    <Still id="LoopCheck-next" component={LedWall} defaultProps={{ palette: PALETTE_V1, frameOverride: DURATION_FRAMES }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-V2" component={LedLookDev} defaultProps={{ moment: 2, palette: PALETTE_V2 }} width={WIDTH} height={HEIGHT} />
  </>
);
