import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/**
 * Full-frame WebGL 2 fragment-shader layer.
 *
 * - Every uniform comes from `getUniforms(frame)`: no clocks, no rAF, no state driving visuals.
 * - The canvas backing store follows the render scale (devicePixelRatio, capped at 1), so the
 *   4K composition renders 3840x2160 at --scale=1 and 1920x1080 at --scale=0.5.
 * - The shader receives `uRes` (backing-store pixels) and `uCompRes` (composition pixels).
 * - Drawing happens synchronously inside a layout effect, behind delayRender, followed by
 *   gl.finish(), so the screenshot always contains the finished frame.
 */
export type UniformValue = number | readonly number[];
export type Uniforms = Record<string, UniformValue>;

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(s) + "\n" + src.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n"));
  }
  return s;
}

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  locs: Map<string, WebGLUniformLocation | null>;
};

export const ShaderCanvas: React.FC<{
  frag: string;
  getUniforms: (frame: number) => Uniforms;
}> = ({ frag, getUniforms }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<GLState | null>(null);
  const [handle] = useState(() => delayRender("WebGL2 shader init"));
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1);
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);
  const uniforms = useMemo(() => getUniforms(frame), [getUniforms, frame]);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    if (!glRef.current) {
      const gl = canvas.getContext("webgl2", {
        preserveDrawingBuffer: true,
        antialias: false,
        premultipliedAlpha: false,
        alpha: false,
        powerPreference: "high-performance",
      });
      if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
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
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      glRef.current = { gl, prog, locs: new Map() };
    }
    const { gl, prog, locs } = glRef.current;
    const handleFrame = delayRender("WebGL2 draw frame " + frame);
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(prog);
    const set = (name: string, v: UniformValue) => {
      if (!locs.has(name)) locs.set(name, gl.getUniformLocation(prog, name));
      const loc = locs.get(name)!;
      if (loc === null) return;
      if (typeof v === "number") gl.uniform1f(loc, v);
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
      else if (v.length === 4) gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
      else gl.uniform1fv(loc, new Float32Array(v));
    };
    set("uRes", [bw, bh]);
    set("uCompRes", [width, height]);
    set("uFrame", frame);
    for (const [k, v] of Object.entries(uniforms)) set(k, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    continueRender(handleFrame);
    continueRender(handle);
  }, [frame, uniforms, bw, bh, width, height, frag, handle]);

  return (
    <AbsoluteFill>
      <canvas ref={ref} width={bw} height={bh} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
