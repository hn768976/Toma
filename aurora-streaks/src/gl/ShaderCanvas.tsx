import React, { useLayoutEffect, useRef } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Full-frame WebGL 2 fragment shader, drawn synchronously for the current frame.
 *
 * Determinism: the only input is `uniforms(frame)`. The GL context and compiled
 * program are cached in a ref (resources, not state); nothing animates on its own
 * clock. Every frame is drawn from scratch, so a frame rendered cold matches the
 * same frame inside a full render.
 */
export type UniformValue = number | number[];

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  locs: Map<string, { loc: WebGLUniformLocation; type: number; size: number }>;
};

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) throw new Error("createShader failed");
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
  }
  return s;
}

function init(canvas: HTMLCanvasElement, frag: string): GLState {
  const gl = canvas.getContext("webgl2", {
    preserveDrawingBuffer: true,
    antialias: false,
    premultipliedAlpha: false,
    alpha: false,
  });
  if (!gl) throw new Error("WebGL 2 is not available: render with --gl=angle");
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  // one oversized triangle covers the viewport
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const locs = new Map<string, { loc: WebGLUniformLocation; type: number; size: number }>();
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(prog, i)!;
    const name = info.name.replace(/\[0\]$/, "");
    const loc = gl.getUniformLocation(prog, info.name);
    if (loc) locs.set(name, { loc, type: info.type, size: info.size });
  }
  return { gl, prog, locs };
}

function setUniform(st: GLState, name: string, v: UniformValue) {
  const u = st.locs.get(name);
  if (!u) return; // optimised away
  const { gl } = st;
  const arr = typeof v === "number" ? [v] : v;
  switch (u.type) {
    case gl.FLOAT:
      gl.uniform1fv(u.loc, arr);
      break;
    case gl.FLOAT_VEC2:
      gl.uniform2fv(u.loc, arr);
      break;
    case gl.FLOAT_VEC3:
      gl.uniform3fv(u.loc, arr);
      break;
    case gl.FLOAT_VEC4:
      gl.uniform4fv(u.loc, arr);
      break;
    case gl.INT:
      gl.uniform1iv(u.loc, arr);
      break;
    default:
      throw new Error("Unsupported uniform type for " + name);
  }
}

export const ShaderCanvas: React.FC<{
  frag: string;
  uniforms: (frame: number) => Record<string, UniformValue>;
  /** look-dev only: draw this frame instead of the current one */
  frameOverride?: number;
}> = ({ frag, uniforms, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stRef = useRef<GLState | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender("webgl draw " + frame);
    const canvas = canvasRef.current!;
    if (!stRef.current) stRef.current = init(canvas, frag);
    const st = stRef.current;
    const { gl } = st;
    gl.viewport(0, 0, width, height);
    gl.useProgram(st.prog);
    setUniform(st, "uRes", [width, height]);
    setUniform(st, "uFrame", frame);
    const u = uniforms(frame);
    for (const k of Object.keys(u)) setUniform(st, k, u[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    continueRender(handle);
  }, [frame, frag, uniforms, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width, height, position: "absolute", left: 0, top: 0, display: "block" }}
    />
  );
};
