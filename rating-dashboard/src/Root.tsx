import React from "react";
import { Composition } from "remotion";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./config";
import { Stage } from "./engine/Stage";
import { makeFactory } from "./scene";

/** Look-dev moments (frames of the 13 s timeline): start, middle, end (cards fully in view). */
export const LOOKDEV_FRAMES = [0, 195, 387];

const factoryV1 = makeFactory("v1");
const factoryV2 = makeFactory("v2");
const factoryLook = makeFactory("v1", (f) => LOOKDEV_FRAMES[Math.min(f, LOOKDEV_FRAMES.length - 1)]);

const V1: React.FC = () => <Stage factory={factoryV1} />;
const V2: React.FC = () => <Stage factory={factoryV2} />;
const LookDev: React.FC = () => <Stage factory={factoryLook} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V1-rating-dashboard" component={V1} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} />
    <Composition id="V2-rating-dashboard" component={V2} fps={FPS} durationInFrames={DURATION_FRAMES} width={WIDTH} height={HEIGHT} />
    <Composition id="LookDev-rating-dashboard" component={LookDev} fps={FPS} durationInFrames={LOOKDEV_FRAMES.length} width={WIDTH} height={HEIGHT} />
  </>
);
