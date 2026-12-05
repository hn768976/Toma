import React from "react";
import { Composition, useCurrentFrame } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, lookDevFrames, palettes, WIDTH } from "./config";
import { FrostMist } from "./FrostMist";

const V1: React.FC = () => <FrostMist palette={palettes.v1} />;
const V2: React.FC = () => <FrostMist palette={palettes.v2} />;

/** LookDev: frame i of this 3-frame composition renders LookDev moment i of V1. */
const LookDev: React.FC = () => {
  const i = useCurrentFrame();
  return <FrostMist palette={palettes.v1} frameOverride={lookDevFrames[i]} />;
};

/** LookDev of the static ice layer alone (no mist, no sparkles). */
const LookDevIce: React.FC = () => <FrostMist palette={palettes.v1} iceOnly />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-frost-mist" component={V1} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-frost-mist" component={V2} durationInFrames={DURATION_IN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-frost-mist" component={LookDev} durationInFrames={lookDevFrames.length} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-frost-mist-ice" component={LookDevIce} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
