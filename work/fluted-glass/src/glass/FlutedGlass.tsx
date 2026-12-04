import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_FRAMES, FLUTES, FPS, GLINT_COLORS, PALETTES } from "../config";
import { FLUTE_LAYOUT, lightsAt } from "./layout";
import { FINISH_FRAG, RAMP_STOPS, SCENE_FRAG, VERT } from "./shaders";

type GL = WebGL2RenderingContext;

const compile = (gl: GL, type: number, src: string) => {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
  return s;
};
const program = (gl: GL, frag: string) => {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
};
const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

type Built = {
  gl: GL;
  scene: WebGLProgram;
  finish: WebGLProgram;
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
  dispose: () => void;
};

const build = (canvas: HTMLCanvasElement, variant: "v1" | "v2"): Built => {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    preserveDrawingBuffer: true,
    premultipliedAlpha: false,
    alpha: false,
  });
  if (!gl) throw new Error("WebGL 2 is required (render with --gl=angle)");
  if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("EXT_color_buffer_float missing");
  const w = canvas.width;
  const h = canvas.height;
  // full-screen triangle
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // half-float scene target (no banding before the ramp)
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const scene = program(gl, SCENE_FRAG);
  const finish = program(gl, FINISH_FRAG);

  // static uniforms: flute layout and colour ramp
  gl.useProgram(scene);
  const flutes = new Float32Array(FLUTES.maxCount * 4);
  FLUTE_LAYOUT.edges.forEach((e, i) => {
    flutes.set([e, FLUTE_LAYOUT.offset[i] ?? 0, FLUTE_LAYOUT.gain[i] ?? 1, FLUTE_LAYOUT.yOffset[i] ?? 0], i * 4);
  });
  gl.uniform4fv(gl.getUniformLocation(scene, "uFlute"), flutes);
  gl.uniform1i(gl.getUniformLocation(scene, "uEdgeCount"), FLUTE_LAYOUT.edges.length);

  gl.useProgram(finish);
  const ramp = PALETTES[variant];
  if (ramp.length !== RAMP_STOPS) throw new Error(`Colour ramp must have ${RAMP_STOPS} stops`);
  gl.uniform1fv(gl.getUniformLocation(finish, "uRampPos"), new Float32Array(ramp.map((r) => r[0])));
  gl.uniform3fv(gl.getUniformLocation(finish, "uRampCol"), new Float32Array(ramp.flatMap((r) => hexToRgb(r[1]))));
  gl.uniform3fv(gl.getUniformLocation(finish, "uGlintCol"), new Float32Array(hexToRgb(GLINT_COLORS[variant])));
  gl.uniform1i(gl.getUniformLocation(finish, "uScene"), 0);

  return {
    gl,
    scene,
    finish,
    fbo,
    tex,
    w,
    h,
    dispose: () => {
      gl.deleteProgram(scene);
      gl.deleteProgram(finish);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      gl.deleteBuffer(vbo);
    },
  };
};

const draw = (b: Built, t: number, frame: number, duration: number) => {
  const { gl } = b;
  const { shape, extra } = lightsAt(t, duration);
  gl.viewport(0, 0, b.w, b.h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo);
  gl.useProgram(b.scene);
  gl.uniform4fv(gl.getUniformLocation(b.scene, "uLight"), shape);
  gl.uniform4fv(gl.getUniformLocation(b.scene, "uLightB"), extra);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(b.finish);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, b.tex);
  gl.uniform1f(gl.getUniformLocation(b.finish, "uFrame"), frame % DURATION_FRAMES);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.finish();
};

/** Soft blue light behind ribbed glass. Every pixel is a pure function of the frame number. */
export const FlutedGlass: React.FC<{ variant: "v1" | "v2"; timeOverride?: number }> = ({ variant, timeOverride }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const builtRef = useRef<Built | null>(null);
  // render at the output resolution: 1920×1080 with --scale=0.5, 3840×2160 with --scale=1
  const pr = useMemo(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1), []);

  useEffect(
    () => () => {
      builtRef.current?.dispose();
      builtRef.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    const handle = delayRender(`Rendering glass frame ${frame}`);
    if (!builtRef.current) builtRef.current = build(canvasRef.current, variant);
    const t = timeOverride ?? frame / fps;
    // loop length is always the full piece (also for the 3-frame LookDev composition)
    draw(builtRef.current, t, frame, DURATION_FRAMES / FPS);
    continueRender(handle);
  });

  return (
    <canvas
      ref={canvasRef}
      width={Math.round(width * pr)}
      height={Math.round(height * pr)}
      style={{ width, height, display: "block" }}
    />
  );
};
