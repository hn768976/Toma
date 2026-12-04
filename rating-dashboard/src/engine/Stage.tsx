import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { fontsReady } from "./fonts";

export type StageContext = {
  renderer: THREE.WebGLRenderer;
  /** drawing-buffer size in device pixels */
  width: number;
  height: number;
  /** device pixels per composition pixel (0.5 when rendered with --scale=0.5) */
  pixelRatio: number;
};

export type StageScene = {
  render: (frame: number) => void;
  dispose: () => void;
};

export type SceneFactory = (ctx: StageContext) => StageScene;

/**
 * A WebGL 2 canvas rendered with three.js. Nothing animates on its own clock:
 * each Remotion frame calls scene.render(frame) synchronously inside a layout
 * effect, so a frame rendered cold matches the same frame in a full render.
 */
export const Stage: React.FC<{ factory: SceneFactory; frameOverride?: number }> = ({ factory, frameOverride }) => {
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ?? currentFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<StageScene | null>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;

  useLayoutEffect(() => {
    const handle = delayRender("Initialising WebGL stage");
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    fontsReady
      .then(() => {
        if (disposed) return;
        const canvas = canvasRef.current!;
        const dpr = window.devicePixelRatio || 1;
        const pw = Math.round(width * dpr);
        const ph = Math.round(height * dpr);
        canvas.width = pw;
        canvas.height = ph;
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(1);
        renderer.setSize(pw, ph, false);
        renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;
        renderer.autoClear = false;
        sceneRef.current = factory({ renderer, width: pw, height: ph, pixelRatio: dpr });
        sceneRef.current.render(frameRef.current);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      renderer?.dispose();
    };
  }, [factory, width, height]);

  useLayoutEffect(() => {
    if (sceneRef.current) sceneRef.current.render(frame);
  }, [frame]);

  return <canvas ref={canvasRef} style={{ width, height, display: "block" }} />;
};
