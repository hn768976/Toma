import {loadFont} from "@remotion/fonts";
import React, {useLayoutEffect, useRef, useState} from "react";
import {staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from "remotion";
import {CameraState, HudScene} from "./scene";

const fontsReady = Promise.all(
  [300, 400, 500].map((w) =>
    loadFont({family: "Exo2", url: staticFile(`fonts/exo-2-latin-${w}-normal.woff2`), weight: String(w)}),
  ),
);

/**
 * The HUD wall.  The canvas backing store follows the render scale
 * (window.devicePixelRatio = --scale): --scale=1 renders true 4K with a 4K
 * texture, --scale=0.5 renders 1080p pixels directly with the same look.
 */
export const HudDashboard: React.FC<{camera: (frame: number) => CameraState; frameMap?: number[]}> = ({
  camera,
  frameMap,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HudScene | null>(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [pr] = useState(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));
  const [ready, setReady] = useState(false);
  const [fontHandle] = useState(() => delayRender("Loading fonts"));
  const logical = frameMap ? frameMap[Math.min(frame, frameMap.length - 1)] : frame;

  useLayoutEffect(() => {
    fontsReady
      .then(() => {
        setReady(true);
        continueRender(fontHandle);
      })
      .catch((e) => cancelRender(e));
  }, [fontHandle, continueRender, cancelRender]);

  useLayoutEffect(() => {
    if (!ready) return;
    const handle = delayRender(`hud frame ${frame}`);
    try {
      if (!sceneRef.current) sceneRef.current = new HudScene(canvasRef.current!, pr);
      sceneRef.current.render(logical, camera(logical));
      continueRender(handle);
    } catch (e) {
      cancelRender(e as Error);
    }
  }, [ready, frame, logical, camera, pr, delayRender, continueRender, cancelRender]);

  return (
    <canvas
      ref={canvasRef}
      width={Math.round(width * pr)}
      height={Math.round(height * pr)}
      style={{width, height, display: "block", background: "#000"}}
    />
  );
};
