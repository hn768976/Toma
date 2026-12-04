import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";

/**
 * A scene the stage can drive. `render(frame)` must draw synchronously and must
 * depend ONLY on `frame` (no clocks, no accumulated state), so any frame can be
 * rendered cold and still be byte-identical to the same frame in a full render.
 */
export type StageScene = {
  render: (frame: number) => void;
  dispose: () => void;
};

export type StageFactory = (args: {
  canvas: HTMLCanvasElement;
  width: number; // composition size in CSS px (3840 x 2160)
  height: number;
  pixelRatio: number; // = render --scale (0.5 -> 1080p, 1 -> 4K)
}) => Promise<StageScene>;

/**
 * Raw three.js host. We do not use R3F's <ThreeCanvas> here because the
 * post-processing chain (DOF, bloom, grain) has to be rendered explicitly; with
 * R3F that is only possible through useFrame(), which is not allowed.
 * Each frame is rendered inside a layout effect behind delayRender().
 */
export const ThreeStage: React.FC<{ factory: StageFactory; frameOverride?: number }> = ({
  factory,
  frameOverride,
}) => {
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ?? currentFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<StageScene | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [initHandle] = useState(() => delayRender("Building three.js scene"));

  useEffect(() => {
    let alive = true;
    let built: StageScene | null = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Remotion sets devicePixelRatio to the render --scale, so the canvas is
    // allocated at the OUTPUT resolution (no 4K work when rendering 1080p).
    const pixelRatio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    factory({ canvas, width, height, pixelRatio })
      .then((s) => {
        built = s;
        if (alive) setScene(s);
        else s.dispose();
      })
      .catch((e) => cancelRender(e));
    return () => {
      alive = false;
      built?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [factory, width, height]);

  useLayoutEffect(() => {
    if (!scene) return;
    const h = delayRender(`Rendering frame ${frame}`);
    try {
      scene.render(frame);
    } catch (e) {
      cancelRender(e as Error);
    }
    continueRender(h);
  }, [scene, frame, delayRender, continueRender, cancelRender]);

  useEffect(() => {
    if (scene) continueRender(initHandle);
  }, [scene, initHandle, continueRender]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};
