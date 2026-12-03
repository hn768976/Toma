import { useLayoutEffect, useRef } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_IN_FRAMES, LOOKDEV_SECONDS, PALETTES } from "./config";
import { ChipEngine } from "./engine/scene";

/** unwrapped: time keeps running past the loop end (LoopCheck only, to measure the symmetric seam honestly). */
export type ChipProps = { variant: "v1" | "v2"; lookDev?: boolean; unwrapped?: boolean };

/**
 * Renders one frame of the three.js scene per Remotion frame.
 * Time comes only from useCurrentFrame(); the WebGL canvas is drawn synchronously
 * inside a delayRender() window, so every frame is complete before capture.
 * The canvas backing store follows the render scale (devicePixelRatio), so a
 * 3840x2160 composition rendered with --scale=0.5 draws natively at 1920x1080.
 */
export const ChipVideo: React.FC<ChipProps> = ({ variant, lookDev, unwrapped }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ChipEngine | null>(null);
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const pxW = Math.round(width * dpr);
  const pxH = Math.round(height * dpr);

  useLayoutEffect(() => {
    const handle = delayRender("Building three.js scene");
    engineRef.current = new ChipEngine(canvasRef.current!, pxW, pxH, PALETTES[variant]);
    continueRender(handle);
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [pxW, pxH, variant]);

  useLayoutEffect(() => {
    const handle = delayRender(`Rendering frame ${frame}`);
    const t = lookDev ? LOOKDEV_SECONDS[Math.min(frame, LOOKDEV_SECONDS.length - 1)] : (unwrapped ? frame : ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES) / fps;
    const f = lookDev ? Math.round(t * fps) : frame;
    engineRef.current?.render(t, f);
    continueRender(handle);
  }, [frame, fps, lookDev, pxW, pxH, variant, unwrapped]);

  return <canvas ref={canvasRef} width={pxW} height={pxH} style={{ width, height, display: "block" }} />;
};
