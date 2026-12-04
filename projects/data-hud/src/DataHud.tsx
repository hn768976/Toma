import { loadFont } from "@remotion/fonts";
import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import * as THREE from "three";
import { PALETTES, Variant } from "./config";
import { BoardScene } from "./scene/Board";

const fontPromise = loadFont({ family: "IBM Plex Mono", url: staticFile("fonts/ibm-plex-mono-latin-500-normal.woff2"), weight: "500" });

/** Loading gate: waits (delayRender) until the HUD font is ready, then mounts the scene. */
const useFontsReady = () => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fontPromise
      .then(() => document.fonts.load('500 64px "IBM Plex Mono"'))
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle, continueRender, cancelRender]);
  return ready;
};

export const DataHud: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ready = useFontsReady();
  const sceneFrame = frameMap ? frameMap[Math.min(frame, frameMap.length - 1)] : frame;
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTES[variant].background }}>
      {ready ? (
        <ThreeCanvas
          width={width}
          height={height}
          dpr={dpr}
          gl={{ antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
          flat
        >
          <BoardScene frame={sceneFrame} variant={variant} aspect={width / height} />
        </ThreeCanvas>
      ) : null}
    </AbsoluteFill>
  );
};
