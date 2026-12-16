import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { Stage } from "./engine/Stage";
import { DURATION_IN_FRAMES, FPS, HEIGHT, LOOKDEV_SECONDS, PALETTE_V1, PALETTE_V2, WIDTH } from "./config";
import { makeRackBuilder } from "./scene";
import { makeRackBuilderV2 } from "./v2/scene";
import { LOOK_CRIMSON } from "./v2/look";
import { DURATION_IN_FRAMES as DUR_REV, PALETTE_CRIMSON } from "./v2/config";

const buildV1 = makeRackBuilder(PALETTE_V1);
const buildV2 = makeRackBuilder(PALETTE_V2);

const V1: React.FC = () => <Stage build={buildV1} />;
const V2: React.FC = () => <Stage build={buildV2} />;
// V2 revision (dark metal trays, status/activity LEDs, cable bundle, moodier light): src/v2/
const buildRev = makeRackBuilderV2();
// 02 revision: the same revised rack with the crimson/cyan colour scheme of V2
const buildRevCrimson = makeRackBuilderV2(PALETTE_CRIMSON, LOOK_CRIMSON);
const V2revCrimson: React.FC = () => <Stage build={buildRevCrimson} />;
const V2rev: React.FC = () => <Stage build={buildRev} />;

// Look-dev stills: frame i of this composition shows look-dev moment i of V1.
const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  const f = Math.min(DURATION_IN_FRAMES - 1, Math.round(LOOKDEV_SECONDS[i] * FPS));
  return <Stage build={buildV1} frameOverride={f} />;
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-server-rack" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-server-rack" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2rev-server-rack" component={V2rev} durationInFrames={DUR_REV} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2rev-crimson-server-rack" component={V2revCrimson} durationInFrames={DUR_REV} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-server-rack" component={LookDev} durationInFrames={LOOKDEV_SECONDS.length} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
