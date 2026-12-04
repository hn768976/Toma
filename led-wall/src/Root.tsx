import React from "react";
import {AbsoluteFill, Composition} from "remotion";
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from "./config";
import {LedWall} from "./LedWall";
import {ICE, WARM} from "./look";
import {sliceFromBrightness} from "./patterns";
import lookdevRef from "./lookdev-ref.json";

// Look-dev stills: the three reference moments (start, middle, peak flash).
// The bulb on/off states are taken from the reference frames so that only the
// LOOK (light, halo, texture) is compared — this data is never used in V1/V2.
export const LOOKDEV_FRAMES = [0, 150, 78];
// the peak moment is a flash cue: the sequencer over-drives bulbs ×1.3 there
const LOOKDEV_SLICES = [
  sliceFromBrightness(lookdevRef.start.b),
  sliceFromBrightness(lookdevRef.middle.b),
  sliceFromBrightness(lookdevRef.peak.b.map((v) => v * 1.3)),
];

const V1: React.FC = () => (
  <AbsoluteFill>
    <LedWall palette={WARM} />
  </AbsoluteFill>
);
// Version 2: identical show, only the colour palette changes.
const V2: React.FC = () => (
  <AbsoluteFill>
    <LedWall palette={ICE} />
  </AbsoluteFill>
);
const LookDev: React.FC = () => (
  <AbsoluteFill>
    <LedWall palette={WARM} frameMap={LOOKDEV_FRAMES} slices={LOOKDEV_SLICES} />
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-led-wall" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-led-wall" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-led-wall" component={LookDev} durationInFrames={LOOKDEV_FRAMES.length} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
