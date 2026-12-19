import React, { useMemo } from "react";
import { Composition, Still } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, PALETTE_V1, PALETTE_V2, Palette, WIDTH } from "./config";
import { makeCoinWorld } from "./CoinWorld";
import { ThreeStage } from "./engine/ThreeStage";
import { CoinGrowthV2, LookOverride } from "./v2/CoinSceneV2";
import { RIG_V1, RIG_V2, RigPalette } from "./v2/config";
import { PathtraceCoin } from "./v2/Pathtrace";

const CoinGrowth: React.FC<{ palette: Palette; frameOverride?: number }> = ({ palette, frameOverride }) => {
  const factory = useMemo(() => makeCoinWorld(palette), [palette]);
  return <ThreeStage factory={factory} id={`coin-${palette.name}`} frameOverride={frameOverride} />;
};

const V1: React.FC = () => <CoinGrowth palette={PALETTE_V1} />;
const V2: React.FC = () => <CoinGrowth palette={PALETTE_V2} />;
const LookDevV2: React.FC<{ atFrame: number }> = ({ atFrame }) => (
  <CoinGrowth palette={PALETTE_V2} frameOverride={atFrame} />
);
const LookDev: React.FC<{ atFrame: number }> = ({ atFrame }) => (
  <CoinGrowth palette={PALETTE_V1} frameOverride={atFrame} />
);

type V2Props = { look?: LookOverride; rig?: Partial<RigPalette> };
const V1v2: React.FC<V2Props> = (p) => <CoinGrowthV2 palette={RIG_V1} {...p} />;
const V2v2: React.FC<V2Props> = (p) => <CoinGrowthV2 palette={RIG_V2} {...p} />;

// The three key moments of the reference used for look development (start, peak, end).
export const LOOKDEV_FRAMES = { start: 15, mid: 120, end: 297 } as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-coin-growth-arrows" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-coin-growth-arrows" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    {Object.entries(LOOKDEV_FRAMES).map(([name, f]) => (
      <Still key={name} id={`LookDev-coin-${name}`} component={LookDev} defaultProps={{ atFrame: f }} width={WIDTH} height={HEIGHT} />
    ))}
    <Still id="LookDev-coin-v2-mid" component={LookDevV2} defaultProps={{ atFrame: 120 }} width={WIDTH} height={HEIGHT} />
    {/* fix round (v2): new studio rig, materials and post; same layout, timing and camera */}
    <Composition id="V1-coin-growth-arrows-v2" component={V1v2} defaultProps={{}} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-coin-growth-arrows-v2" component={V2v2} defaultProps={{}} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    {/* ground truth: frame 240 of V1 v2, path traced (render small, e.g. with --timeout=3600000) */}
    <Still id="Pathtrace-coin" component={PathtraceCoin} defaultProps={{ samples: 512 }} width={960} height={540} />
  </>
);
