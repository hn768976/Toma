import React, { useEffect, useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { createNeonScene, NeonScene } from "./scene";

type Props = {
  /** V2: slow orbit + dolly (returns to the V1 pose at the loop point). */
  cameraMove: boolean;
  /** Optional: render these frames instead (LookDev). */
  frameOverride?: number[];
};

export const NeonTubes: React.FC<Props> = ({ cameraMove, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ? frameOverride[Math.min(current, frameOverride.length - 1)] : current;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<NeonScene | null>(null);
  // --scale sets the device pixel ratio: 0.5 -> 1920x1080 drawing buffer, 1 -> 3840x2160
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    const handle = delayRender("neon-tubes frame " + frame);
    if (!sceneRef.current) sceneRef.current = createNeonScene(canvasRef.current!, bw, bh);
    sceneRef.current.render(frame, cameraMove);
    continueRender(handle);
  }, [frame, cameraMove, bw, bh]);

  useEffect(() => () => sceneRef.current?.dispose(), []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
