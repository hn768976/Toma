// A frame-driven three.js stage for Remotion.
//
// Why not <ThreeCanvas>: it renders through React-Three-Fiber's `advance()`, and driving a
// pmndrs post-processing chain there needs `useFrame`, which this project forbids. Here the
// scene is built once (synchronously, behind delayRender) and every Remotion frame does exactly
// one `update(frame)` + one composer render. No clock, no rAF, no state carried between frames:
// a frame rendered cold is byte-identical to the same frame inside a sequential render.
import React, { useLayoutEffect, useRef } from "react";
import { continueRender, delayRender, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { createPost, Post, PostLook } from "./post";

export type BuildContext = { renderer: THREE.WebGLRenderer; pxW: number; pxH: number };
export type BuiltScene = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  look: PostLook;
  // Set every animated value from the frame number only.
  update: (frame: number, post: Post) => void;
};
export type Builder = (ctx: BuildContext) => BuiltScene;

type Runtime = { renderer: THREE.WebGLRenderer; built: BuiltScene; post: Post };

export const Stage: React.FC<{ build: Builder; studioScale?: number; multisampling?: number; frameOverride?: number }> = ({
  build,
  studioScale = 0.35,
  multisampling = 4,
  frameOverride,
}) => {
  // frameOverride lets the LookDev composition show chosen moments; it is still a pure function
  // of the current frame of that composition.
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ?? currentFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rt = useRef<Runtime | null>(null);

  // Pixel size of the drawing buffer: the composition is 3840x2160; `--scale=0.5` renders with
  // devicePixelRatio 0.5, so the canvas is 1920x1080 and maps 1:1 to the output pixels.
  const env = getRemotionEnvironment();
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const scale = env.isRendering ? Math.min(dpr, 1) : studioScale;
  const pxW = Math.round(width * scale);
  const pxH = Math.round(height * scale);

  useLayoutEffect(() => {
    const handle = delayRender(`three frame ${frame}`);
    try {
      if (!rt.current) {
        const canvas = canvasRef.current!;
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: false,
          depth: true,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(1);
        renderer.setSize(pxW, pxH, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens after bloom, in post
        const built = build({ renderer, pxW, pxH });
        built.camera.aspect = pxW / pxH;
        built.camera.updateProjectionMatrix();
        const post = createPost(renderer, built.scene, built.camera, built.look, pxW, pxH, multisampling);
        rt.current = { renderer, built, post };
      }
      const { built, post, renderer } = rt.current;
      built.update(frame, post);
      post.apply(built.look, frame);
      post.render();
      renderer.getContext().finish();
      continueRender(handle);
    } catch (e) {
      console.error(e);
      throw e;
    }
  }, [frame, build, pxW, pxH, multisampling]);

  return <canvas ref={canvasRef} width={pxW} height={pxH} style={{ width, height, display: "block" }} />;
};
