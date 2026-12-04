import React, { useLayoutEffect, useRef, useState } from "react";
import { useDelayRender, useVideoConfig } from "remotion";
import { TwoPassRenderer, Uniforms } from "./renderer";

/**
 * Full-frame WebGL 2 canvas. The backing store matches the pixels Remotion will
 * actually capture: composition size x devicePixelRatio (0.5 for `--scale=0.5`,
 * 1 for the 4K render), capped at 1. The drawing is redone synchronously for
 * every frame from `scene`/`final` uniforms, so a frame rendered on its own is
 * identical to the same frame inside a full render.
 */
export const GlCanvas: React.FC<{
  sceneFrag: string;
  finalFrag: string;
  scene: Uniforms;
  final: Uniforms;
}> = ({ sceneFrag, finalFrag, scene, final }) => {
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<TwoPassRenderer | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Compiling WebGL shaders"));

  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  const pxW = Math.round(width * dpr);
  const pxH = Math.round(height * dpr);

  useLayoutEffect(() => {
    try {
      if (!rendererRef.current || rendererRef.current.width !== pxW || rendererRef.current.height !== pxH) {
        rendererRef.current = new TwoPassRenderer(ref.current!, sceneFrag, finalFrag);
      }
      rendererRef.current.draw(scene, final);
      continueRender(handle);
    } catch (e) {
      cancelRender(e as Error);
    }
  });

  return (
    <canvas
      ref={ref}
      width={pxW}
      height={pxH}
      style={{ position: "absolute", inset: 0, width, height, display: "block" }}
    />
  );
};
