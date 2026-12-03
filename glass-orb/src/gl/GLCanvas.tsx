import { useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { resetQuadCache } from "./webgl";

type Size = { w: number; h: number };

type Props<S> = {
  /** Composition size in CSS pixels (e.g. 3840x2160). */
  width: number;
  height: number;
  /** Create programs and targets once. */
  init: (gl: WebGL2RenderingContext, size: Size) => S;
  /** Draw the current frame. Must be a pure function of its inputs. */
  draw: (gl: WebGL2RenderingContext, state: S, size: Size) => void;
  /** Redraw whenever this changes (the frame number plus props). */
  drawKey: string;
};

/**
 * A WebGL 2 canvas that draws exactly once per Remotion frame.
 *
 * The backing store is the composition size times the device pixel ratio,
 * capped at 1, so `--scale=0.5` shades 1920x1080 pixels instead of shading
 * 4K and downsampling. Shaders work in normalised coordinates, so the image
 * is the same at any scale. The first frame is held behind delayRender until
 * the shaders compile and the first draw completes.
 */
export function GLCanvas<S>({ width, height, init, draw, drawKey }: Props<S>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{ gl: WebGL2RenderingContext; s: S; size: Size } | null>(null);
  const [handle] = useState(() => delayRender("Compiling WebGL shaders"));
  const handleDone = useRef(false);

  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (!stateRef.current) {
        const gl = canvas.getContext("webgl2", {
          preserveDrawingBuffer: true,
          antialias: false,
          premultipliedAlpha: false,
          alpha: false,
          depth: false,
          stencil: false,
          powerPreference: "high-performance",
        });
        if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
        if (!gl.getExtension("EXT_color_buffer_float")) {
          throw new Error("EXT_color_buffer_float is required for half-float targets.");
        }
        resetQuadCache();
        const size = { w: bw, h: bh };
        stateRef.current = { gl, s: init(gl, size), size };
      }
      const st = stateRef.current;
      draw(st.gl, st.s, st.size);
      st.gl.finish();
      if (!handleDone.current) {
        handleDone.current = true;
        continueRender(handle);
      }
    } catch (e) {
      cancelRender(e as Error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey]);

  return (
    <canvas
      ref={canvasRef}
      width={bw}
      height={bh}
      style={{ position: "absolute", left: 0, top: 0, width, height, display: "block" }}
    />
  );
}
