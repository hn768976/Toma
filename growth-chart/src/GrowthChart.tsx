import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { drawGreenLayer, drawWhiteLayer } from "./chart/drawLayers";
import { Camera, CAMERA_STATIC, cameraV2 } from "./chart/timeline";
import { ChartRenderer } from "./gl/ChartRenderer";

export type GrowthChartProps = {
  /** "v1" = reference framing; "v2" = tracking camera move. */
  variant: "v1" | "v2";
  /** Optional frame remap (used by the LookDev composition). */
  frameMap?: number[];
};

/**
 * Backing-store scale: render at the device resolution Remotion asks for
 * (--scale 0.5 → 1920×1080, --scale 1 → 3840×2160), never above 4K.
 */
const backingScale = () => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);

export const GrowthChart: React.FC<GrowthChartProps> = ({ variant, frameMap }) => {
  const rawFrame = useCurrentFrame();
  const frame = frameMap ? frameMap[Math.min(rawFrame, frameMap.length - 1)] : rawFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ChartRenderer | null>(null);
  const layersRef = useRef<{ white: HTMLCanvasElement; green: HTMLCanvasElement } | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender("Drawing growth chart frame " + frame);
    const canvas = canvasRef.current!;
    const s = backingScale();
    const w = Math.round(width * s);
    const h = Math.round(height * s);
    if (!rendererRef.current) rendererRef.current = new ChartRenderer(canvas);
    if (!layersRef.current || layersRef.current.white.width !== w) {
      const mk = () => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      };
      layersRef.current = { white: mk(), green: mk() };
    }
    const cam: Camera = variant === "v2" ? cameraV2(frame) : CAMERA_STATIC;
    const { white, green } = layersRef.current;
    drawWhiteLayer(white.getContext("2d")!, w, h, frame, cam);
    drawGreenLayer(green.getContext("2d")!, w, h, frame, cam);
    rendererRef.current.render(white, green, frame, cam.zoom);
    continueRender(handle);
  }, [frame, width, height, variant]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
