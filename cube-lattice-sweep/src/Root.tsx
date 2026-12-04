import { Composition, Still } from "remotion";
import { CAMERA_V1, CAMERA_V2, DURATION_FRAMES, FPS, HEIGHT, PALETTE, WIDTH } from "./config";
import { CubeLattice } from "./CubeLattice";
import { LOOK } from "./look";

const V1 = () => <CubeLattice cameraSetup={CAMERA_V1} palette={PALETTE} look={LOOK} />;
const V2 = () => <CubeLattice cameraSetup={CAMERA_V2} palette={PALETTE} look={LOOK} />;
/** Look-dev: the three key moments of the reference as stills. */
const LookDev = ({ moment }: { moment: number }) => <CubeLattice cameraSetup={CAMERA_V1} palette={PALETTE} look={LOOK} frameOverride={moment} />;
const LookDevV2 = ({ moment }: { moment: number }) => <CubeLattice cameraSetup={CAMERA_V2} palette={PALETTE} look={LOOK} frameOverride={moment} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-cube-lattice-sweep" component={V1} durationInFrames={DURATION_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-cube-lattice-sweep" component={V2} durationInFrames={DURATION_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-start" component={LookDev} defaultProps={{ moment: 0 }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-middle" component={LookDev} defaultProps={{ moment: 15 }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-peak" component={LookDev} defaultProps={{ moment: 30 }} width={WIDTH} height={HEIGHT} />
    {/* QC: the frame after the last (N) must equal frame 0 */}
    <Still id="LoopCheck-first" component={LookDev} defaultProps={{ moment: 0 }} width={WIDTH} height={HEIGHT} />
    <Still id="LoopCheck-next" component={LookDev} defaultProps={{ moment: DURATION_FRAMES }} width={WIDTH} height={HEIGHT} />
    <Still id="LookDev-V2" component={LookDevV2} defaultProps={{ moment: 30 }} width={WIDTH} height={HEIGHT} />
  </>
);
