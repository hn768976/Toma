import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  useVideoConfig,
} from "remotion";

/**
 * Minimal deterministic WebGL 2 full-screen fragment-shader canvas.
 *
 * - Nothing animates on its own: the shader is drawn synchronously whenever the
 *   `uniforms` change (they are computed from useCurrentFrame() by the caller).
 * - The backing store follows the render scale (window.devicePixelRatio, capped
 *   at 1): `--scale=0.5` renders the 3840x2160 composition with a 1920x1080
 *   drawing buffer, `--scale=1` renders true 4K.
 * - preserveDrawingBuffer so Remotion's screenshot always sees the frame.
 */
export type Uniforms = Record<string, number | number[]>;

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

type GlState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  locs: Map<string, WebGLUniformLocation | null>;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(sh));
  }
  return sh;
};

const setUniform = (
  gl: WebGL2RenderingContext,
  loc: WebGLUniformLocation | null,
  v: number | number[],
  name: string,
) => {
  if (loc === null) return;
  if (typeof v === "number") {
    gl.uniform1f(loc, v);
    return;
  }
  // arrays: name suffix decides the vector width ("_v3" -> vec3 array, etc.)
  const f = new Float32Array(v);
  if (name.endsWith("_v4")) gl.uniform4fv(loc, f);
  else if (name.endsWith("_v3")) gl.uniform3fv(loc, f);
  else if (name.endsWith("_v2")) gl.uniform2fv(loc, f);
  else gl.uniform1fv(loc, f);
};

export const GlCanvas: React.FC<{
  fragment: string;
  uniforms: Uniforms;
}> = ({ fragment, uniforms }) => {
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<GlState | null>(null);
  const initHandle = useRef<number | null>(null);
  if (initHandle.current === null) {
    initHandle.current = delayRender("Compiling WebGL 2 shader");
  }

  const dpr =
    typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);

  useLayoutEffect(() => {
    try {
      const canvas = ref.current!;
      if (!state.current) {
        const gl = canvas.getContext("webgl2", {
          preserveDrawingBuffer: true,
          antialias: false,
          premultipliedAlpha: false,
          alpha: false,
          powerPreference: "high-performance",
        });
        if (!gl) throw new Error("WebGL 2 is not available");
        const prog = gl.createProgram()!;
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragment));
        gl.bindAttribLocation(prog, 0, "aPos");
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
        }
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 3, -1, -1, 3]),
          gl.STATIC_DRAW,
        );
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        state.current = { gl, prog, locs: new Map() };
      }
      const { gl, prog, locs } = state.current;
      gl.viewport(0, 0, pw, ph);
      gl.useProgram(prog);
      const all: Uniforms = { ...uniforms, uRes_v2: [pw, ph] };
      for (const [k, v] of Object.entries(all)) {
        if (!locs.has(k)) locs.set(k, gl.getUniformLocation(prog, k));
        setUniform(gl, locs.get(k)!, v, k);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
      if (initHandle.current !== null) {
        continueRender(initHandle.current);
        initHandle.current = -1;
      }
    } catch (e) {
      cancelRender(e);
    }
  }, [fragment, uniforms, pw, ph]);

  return (
    <AbsoluteFill>
      <canvas ref={ref} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};
