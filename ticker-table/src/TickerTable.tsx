import { loadFont } from "@remotion/fonts";
import React, { useMemo } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { CAMERAS, FPS, LOOKDEV_SECONDS } from "./config";
import { ThreeStage, type StageFactory } from "./lib/ThreeStage";
import { createTableScene } from "./scene/tableScene";
import { FONT_FAMILY } from "./scene/tableTexture";

export type TickerTableProps = {
  /** v1 = reference camera, v2 = the alternative camera angle */
  variant: "v1" | "v2";
};

/** the font is loaded (behind the stage's delayRender) before the scene is built */
const useFactory = (variant: "v1" | "v2"): StageFactory =>
  useMemo(() => {
    const inner = createTableScene(CAMERAS[variant]);
    return async (args) => {
      await loadFont({ family: FONT_FAMILY, url: staticFile("fonts/LiberationSans-Regular.ttf"), weight: "400" });
      await document.fonts.ready;
      return inner(args);
    };
  }, [variant]);

export const TickerTable: React.FC<TickerTableProps> = ({ variant }) => {
  const factory = useFactory(variant);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeStage factory={factory} />
    </AbsoluteFill>
  );
};

/** 3-frame LookDev composition: frame i shows key moment LOOKDEV_SECONDS[i]. */
export const TickerTableLookDev: React.FC<TickerTableProps> = ({ variant }) => {
  const frame = useCurrentFrame();
  const factory = useFactory(variant);
  const mapped = Math.round(LOOKDEV_SECONDS[Math.min(frame, LOOKDEV_SECONDS.length - 1)] * FPS);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeStage factory={factory} frameOverride={mapped} />
    </AbsoluteFill>
  );
};
