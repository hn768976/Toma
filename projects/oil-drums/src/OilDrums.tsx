import { loadFont } from "@remotion/fonts";
import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import * as THREE from "three";
import { COLORS, Variant } from "./config";
import { BarrelScene } from "./scene/Barrels";

const fontPromise = loadFont({ family: "Oswald", url: staticFile("fonts/oswald-latin-500-normal.woff2"), weight: "500" });

/** Loading gate: waits (delayRender) until the label font is ready, then mounts the scene. */
const useFontsReady = () => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fontPromise
      .then(() => document.fonts.load('500 64px "Oswald"'))
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle, continueRender, cancelRender]);
  return ready;
};

export const OilDrums: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ready = useFontsReady();
  const sceneFrame = frameMap ? frameMap[Math.min(frame, frameMap.length - 1)] : frame;
  // render at the output pixel ratio (0.5 for the 1080p finals, 1 for 4K)
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      {ready ? (
        <ThreeCanvas
          width={width}
          height={height}
          dpr={dpr}
          shadows="soft"
          gl={{ antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
          flat
        >
          <BarrelScene frame={sceneFrame} variant={variant} aspect={width / height} />
        </ThreeCanvas>
      ) : null}
    </AbsoluteFill>
  );
};
