import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { continueRender, delayRender, useVideoConfig } from "remotion";

/**
 * Full-frame WebGL 2 fragment-shader canvas.
 *
 * Deterministic by construction: it keeps no state between frames. Every draw
 * is a pure function of the `uniforms` prop (which the caller derives from
 * useCurrentFrame()). The draw happens synchronously in useLayoutEffect, so the
 * frame is complete before Remotion takes its screenshot.
 *
 * The canvas is laid out at the composition size (e.g. 3840x2160 CSS px). Its
 * backing store follows the render scale (window.devicePixelRatio, which
 * Remotion sets from --scale), clamped to <= 1: `--scale=0.5` shades 1920x1080
 * pixels directly and `--scale=1` shades true 4K. Shaders get both sizes, so
 * every size in GLSL is expressed in composition pixels.
 */

export type UniformValue = number | [number, number] | [number, number, number] | [number, number, number, number] | Float32Array;

type Props = {
  fragment: string;
  uniforms: Record<string, UniformValue>;
};

const VERT = `#version 300 es
precision highp float;
const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
void main(){ gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }`;

type GlState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  locs: Map<string, WebGLUniformLocation | null>;
  types: Map<string, number>;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("createShader failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error("Shader compile error: " + log);
  }
  return sh;
};

export const ShaderCanvas: React.FC<Props> = ({ fragment, uniforms }) => {
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<GlState | null>(null);
  const [handle] = useState(() => delayRender("Compiling WebGL 2 shader"));

  const scale = useMemo(() => {
    const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    return Math.min(1, dpr);
  }, []);
  const bw = Math.max(1, Math.round(width * scale));
  const bh = Math.max(1, Math.round(height * scale));

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
    const prog = gl.createProgram();
    if (!prog) throw new Error("createProgram failed");
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
    }
    const locs = new Map<string, WebGLUniformLocation | null>();
    const types = new Map<string, number>();
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(prog, i);
      if (!info) continue;
      const name = info.name.replace(/\[0\]$/, "");
      locs.set(name, gl.getUniformLocation(prog, info.name));
      types.set(name, info.type);
    }
    gl.bindVertexArray(gl.createVertexArray());
    state.current = { gl, prog, locs, types };
    continueRender(handle);
    return () => {
      state.current = null;
    };
  }, [fragment, handle]);

  useLayoutEffect(() => {
    const s = state.current;
    if (!s) return;
    const { gl, prog, locs, types } = s;
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(prog);
    const all: Record<string, UniformValue> = {
      ...uniforms,
      uCompRes: [width, height],
      uBufRes: [bw, bh],
    };
    for (const [name, val] of Object.entries(all)) {
      const loc = locs.get(name);
      if (loc === undefined || loc === null) continue;
      const t = types.get(name);
      if (typeof val === "number") {
        if (t === gl.INT || t === gl.BOOL) gl.uniform1i(loc, val);
        else gl.uniform1f(loc, val);
      } else if (val instanceof Float32Array) {
        if (t === gl.FLOAT_VEC4) gl.uniform4fv(loc, val);
        else if (t === gl.FLOAT_VEC3) gl.uniform3fv(loc, val);
        else if (t === gl.FLOAT_VEC2) gl.uniform2fv(loc, val);
        else gl.uniform1fv(loc, val);
      } else if (val.length === 2) gl.uniform2f(loc, val[0], val[1]);
      else if (val.length === 3) gl.uniform3f(loc, val[0], val[1], val[2]);
      else gl.uniform4f(loc, val[0], val[1], val[2], val[3]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  });

  return (
    <canvas
      ref={ref}
      width={bw}
      height={bh}
      style={{ position: "absolute", inset: 0, width, height, display: "block" }}
    />
  );
};
