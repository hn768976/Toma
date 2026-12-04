import React, { useEffect, useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";

/**
 * Imperative three.js stage driven ONLY by useCurrentFrame().
 *
 * Why not React Three Fiber: R3F post-processing needs useFrame() to take over
 * the render loop, which is forbidden here. Instead we build the scene once and
 * on every Remotion frame call controller.render(frame) synchronously, inside a
 * delayRender/continueRender pair. Nothing reads a clock, nothing accumulates
 * state between frames, so any frame rendered cold equals the same frame
 * rendered in sequence.
 */
export interface SceneController {
  render: (frame: number) => void;
  dispose: () => void;
}

export type SceneFactory = (ctx: {
  renderer: THREE.WebGLRenderer;
  width: number; // composition size (CSS px)
  height: number;
  pixelRatio: number;
}) => Promise<SceneController> | SceneController;

export const ThreeStage: React.FC<{ create: SceneFactory }> = ({ create }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<SceneController | null>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;

  useLayoutEffect(() => {
    const handle = delayRender("Building three.js scene", { timeoutInMilliseconds: 120000 });
    let disposed = false;
    // Remotion's --scale sets devicePixelRatio, so --scale=0.5 draws the 4K
    // composition at 1920x1080 internally and --scale=1 draws full 4K.
    // Capped at 1 so the Studio preview does not allocate 8K buffers.
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1);
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current!,
      antialias: false,
      alpha: false,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping; // done in the post chain

    Promise.resolve(create({ renderer, width, height, pixelRatio }))
      .then((ctrl) => {
        if (disposed) {
          ctrl.dispose();
          return;
        }
        ctrlRef.current = ctrl;
        ctrl.render(frameRef.current);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));

    return () => {
      disposed = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
      renderer.dispose();
    };
    // create is stable per composition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl) return; // first frame is rendered when the scene is ready
    const handle = delayRender(`three.js frame ${frame}`);
    try {
      ctrl.render(frame);
      continueRender(handle);
    } catch (e) {
      cancelRender(e as Error);
    }
  }, [frame]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
