/**
 * Minimal WebGL 2 helpers: programs, half-float render targets, full-screen
 * passes. No animation clock of any kind: callers draw exactly once per
 * Remotion frame, with every value derived from useCurrentFrame().
 */

export type UniformValue =
  | { t: "1f"; v: number }
  | { t: "2f"; v: [number, number] }
  | { t: "3f"; v: [number, number, number] }
  | { t: "4f"; v: [number, number, number, number] }
  | { t: "1i"; v: number }
  | { t: "3fv"; v: Float32Array | number[] }
  | { t: "1fv"; v: Float32Array | number[] }
  | { t: "2fv"; v: Float32Array | number[] }
  | { t: "4fv"; v: Float32Array | number[] };

export type Uniforms = Record<string, UniformValue>;

export const FULLSCREEN_VS = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export type Program = {
  program: WebGLProgram;
  locations: Map<string, WebGLUniformLocation | null>;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("createShader failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error(`Shader compile error:\n${log}\n${src.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n")}`);
  }
  return sh;
};

export const createProgram = (gl: WebGL2RenderingContext, fs: string, vs = FULLSCREEN_VS): Program => {
  const p = gl.createProgram();
  if (!p) throw new Error("createProgram failed");
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
  }
  return { program: p, locations: new Map() };
};

let quadBuffers = new WeakMap<WebGL2RenderingContext, WebGLVertexArrayObject>();

/** A single triangle that covers the viewport. */
const getQuad = (gl: WebGL2RenderingContext) => {
  const existing = quadBuffers.get(gl);
  if (existing) return existing;
  const vao = gl.createVertexArray();
  if (!vao) throw new Error("createVertexArray failed");
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  quadBuffers.set(gl, vao);
  return vao;
};

export const resetQuadCache = () => {
  quadBuffers = new WeakMap();
};

const loc = (gl: WebGL2RenderingContext, prog: Program, name: string) => {
  if (!prog.locations.has(name)) {
    prog.locations.set(name, gl.getUniformLocation(prog.program, name));
  }
  return prog.locations.get(name) ?? null;
};

export const setUniforms = (gl: WebGL2RenderingContext, prog: Program, uniforms: Uniforms) => {
  for (const [name, u] of Object.entries(uniforms)) {
    const l = loc(gl, prog, name);
    if (l === null) continue;
    switch (u.t) {
      case "1f": gl.uniform1f(l, u.v); break;
      case "2f": gl.uniform2f(l, u.v[0], u.v[1]); break;
      case "3f": gl.uniform3f(l, u.v[0], u.v[1], u.v[2]); break;
      case "4f": gl.uniform4f(l, u.v[0], u.v[1], u.v[2], u.v[3]); break;
      case "1i": gl.uniform1i(l, u.v); break;
      case "1fv": gl.uniform1fv(l, u.v); break;
      case "2fv": gl.uniform2fv(l, u.v); break;
      case "3fv": gl.uniform3fv(l, u.v); break;
      case "4fv": gl.uniform4fv(l, u.v); break;
    }
  }
};

export type Target = {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
};

/** RGBA16F render target with linear filtering and clamp-to-edge. */
export const createTarget = (gl: WebGL2RenderingContext, w: number, h: number): Target => {
  const tex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!tex || !fbo) throw new Error("createTarget failed");
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error(`Half-float framebuffer incomplete (0x${status.toString(16)})`);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h };
};

/** Float RGBA data texture (stored as RGBA16F), linear filtering; S repeats. */
export const createDataTexture = (gl: WebGL2RenderingContext, w: number, h: number): WebGLTexture => {
  const tex = gl.createTexture();
  if (!tex) throw new Error("createDataTexture failed");
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
};

export const uploadDataTexture = (gl: WebGL2RenderingContext, tex: WebGLTexture, w: number, h: number, data: Float32Array) => {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data);
};

/**
 * Draw one full-screen pass. `inputs` maps sampler uniform names to
 * textures (bound to units 0..n). `target` null = the canvas.
 */
export const drawPass = (
  gl: WebGL2RenderingContext,
  prog: Program,
  target: Target | null,
  canvasSize: { w: number; h: number },
  uniforms: Uniforms,
  inputs: Record<string, WebGLTexture> = {},
) => {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
  const w = target ? target.w : canvasSize.w;
  const h = target ? target.h : canvasSize.h;
  gl.viewport(0, 0, w, h);
  gl.useProgram(prog.program);
  let unit = 0;
  for (const [name, tex] of Object.entries(inputs)) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const l = loc(gl, prog, name);
    if (l !== null) gl.uniform1i(l, unit);
    unit++;
  }
  setUniforms(gl, prog, { ...uniforms, uTargetSize: { t: "2f", v: [w, h] } });
  gl.bindVertexArray(getQuad(gl));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

/** "#rrggbb" -> [r,g,b] in 0..1 */
export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
};

/** Shared GLSL: deterministic hash-based dither / grain (no Math.random). */
export const GLSL_HASH = /* glsl */ `
// PCG-style integer hash -> [0,1). Seeded by pixel and frame only.
uint pcgHash(uint v) {
  uint state = v * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}
float hash13(uvec3 p) {
  return float(pcgHash(p.x + pcgHash(p.y + pcgHash(p.z)))) / 4294967296.0;
}
// Triangular-PDF noise in [-1, 1].
float tpdf(uvec3 p) {
  return hash13(p) + hash13(p + uvec3(1013u, 7919u, 104729u)) - 1.0;
}
`;
