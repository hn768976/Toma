import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { V2_HUES } from "./config";
import { FlareRenderer } from "./gl/FlareRenderer";
import { recolour } from "./palette";
import { flareAt } from "./timeline";

export type LensFlaresProps = {
  /** "v1" = reference colours; "v2" = new palette. */
  variant: "v1" | "v2";
  /** Optional frame remap (used by the LookDev composition). */
  frameMap?: number[];
};

/** Render at the device resolution Remotion asks for (--scale), never above 4K. */
const backingScale = () => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);

export const LensFlares: React.FC<LensFlaresProps> = ({ variant, frameMap }) => {
  const rawFrame = useCurrentFrame();
  const frame = frameMap ? frameMap[Math.min(rawFrame, frameMap.length - 1)] : rawFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FlareRenderer | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender("Drawing lens flare frame " + frame);
    if (!rendererRef.current) rendererRef.current = new FlareRenderer(canvasRef.current!);
    const s = backingScale();
    const st = flareAt(frame);
    const params = st ? (variant === "v2" ? recolour(st.params, V2_HUES[st.index]) : st.params) : null;
    rendererRef.current.render(
      Math.round(width * s),
      Math.round(height * s),
      frame,
      st ? st.intensity : 0,
      params,
      [0, 0],
    );
    continueRender(handle);
  }, [frame, width, height, variant]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
