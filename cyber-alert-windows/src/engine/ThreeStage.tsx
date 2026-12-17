import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { WebGLRenderer } from "three";

// A world is plain three.js: created once (async, behind delayRender), then asked to
// draw a given frame. Nothing in it may depend on wall-clock time.
export type World = {
  renderFrame: (frame: number) => void;
  dispose: () => void;
};

export type WorldFactory = (
  renderer: WebGLRenderer,
  size: { width: number; height: number; fps: number },
) => Promise<World>;

// Renders a three.js world into a canvas, driven only by useCurrentFrame().
// The drawing buffer follows window.devicePixelRatio, so `--scale=0.5` on a
// 3840×2160 composition really renders 1920×1080 pixels (and --scale=1 renders 4K).
export const ThreeStage: React.FC<{ factory: WorldFactory; id: string; frameOverride?: number }> = ({
  factory,
  id,
  frameOverride,
}) => {
  const currentFrame = useCurrentFrame();
  // LookDev stills pass a fixed timeline frame; videos use the current frame.
  const frame = frameOverride ?? currentFrame;
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;

  useLayoutEffect(() => {
    const handle = delayRender(`init ${id}`);
    let disposed = false;
    const canvas = canvasRef.current!;
    const renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
      stencil: false,
    });
    renderer.setPixelRatio(typeof window === "undefined" ? 1 : window.devicePixelRatio);
    renderer.setSize(width, height, false);
    factory(renderer, { width, height, fps })
      .then((w) => {
        if (disposed) {
          w.dispose();
          return;
        }
        worldRef.current = w;
        w.renderFrame(frameRef.current);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
    return () => {
      disposed = true;
      worldRef.current?.dispose();
      worldRef.current = null;
      renderer.dispose();
    };
    // the world is created once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    worldRef.current?.renderFrame(frame);
  }, [frame]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};
