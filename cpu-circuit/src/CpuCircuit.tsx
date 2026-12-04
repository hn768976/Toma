import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { CAMERA_V1, CAMERA_V2, LOOKDEV_TIMES } from "./config";
import { createEngine, Engine } from "./scene/engine";

export type CpuCircuitProps = {
  variant: "v1" | "v2";
  lookdev?: boolean; // LookDev still: frame i renders the i-th key moment
};

export const CpuCircuit: React.FC<CpuCircuitProps> = ({ variant, lookdev = false }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender(`render frame ${frame}`);
    if (!engineRef.current) {
      engineRef.current = createEngine(canvasRef.current!, width, height, window.devicePixelRatio || 1);
    }
    const t = lookdev ? LOOKDEV_TIMES[Math.min(frame, LOOKDEV_TIMES.length - 1)] : frame / fps;
    const f = lookdev ? Math.round(t * fps) : frame;
    engineRef.current.render(t, f, variant === "v1" ? CAMERA_V1 : CAMERA_V2);
    continueRender(handle);
  }, [frame, fps, width, height, variant, lookdev]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1119" }}>
      <canvas ref={canvasRef} style={{ width, height }} />
    </AbsoluteFill>
  );
};
