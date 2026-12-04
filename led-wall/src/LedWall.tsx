import React, {useLayoutEffect, useRef, useState} from "react";
import {useCurrentFrame, useDelayRender, useVideoConfig} from "remotion";
import {Palette} from "./look";
import {frameSlice} from "./patterns";
import {LedRenderer} from "./renderer";

/**
 * The bulb wall.  The canvas backing store follows the render scale
 * (window.devicePixelRatio = --scale), so `--scale=1` renders true 4K and
 * `--scale=0.5` renders 1080p pixels directly, with identical look.
 */
export const LedWall: React.FC<{palette: Palette; frameMap?: number[]; slices?: Float32Array[]}> = ({
  palette,
  frameMap,
  slices,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<LedRenderer | null>(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [pr] = useState(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));
  const logicalFrame = frameMap ? frameMap[Math.min(frame, frameMap.length - 1)] : frame;

  useLayoutEffect(() => {
    const handle = delayRender(`led-wall frame ${frame}`);
    try {
      if (!renderer.current) renderer.current = new LedRenderer(canvasRef.current!);
      const data = slices ? slices[Math.min(frame, slices.length - 1)] : frameSlice(logicalFrame);
      renderer.current.render(data, palette, logicalFrame);
      continueRender(handle);
    } catch (e) {
      cancelRender(e as Error);
    }
  }, [frame, logicalFrame, palette, slices, delayRender, continueRender, cancelRender]);

  return (
    <canvas
      ref={canvasRef}
      width={Math.round(width * pr)}
      height={Math.round(height * pr)}
      style={{width, height, display: "block", background: "#000"}}
    />
  );
};
