import { FRAG, VERT } from "./shaders";

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile failed: " + gl.getShaderInfoLog(sh));
  }
  return sh;
};

export type FieldUniforms = Record<string, number | number[]>;

/** Minimal WebGL2 full-screen renderer. Keeps no clock: draws what it's given. */
export class FieldRenderer {
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private locs = new Map<string, WebGLUniformLocation | null>();

  constructor(canvas: HTMLCanvasElement, blobCount: number, stopCount: number) {
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL2 is not available (render with --gl=angle)");
    this.gl = gl;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG(blobCount, stopCount)));
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("Link failed: " + gl.getProgramInfoLog(prog));
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  private loc(name: string) {
    if (!this.locs.has(name)) this.locs.set(name, this.gl.getUniformLocation(this.prog, name));
    return this.locs.get(name)!;
  }

  // Uniform naming convention: arrays end in [0]; vec sizes come from `kind`.
  render(width: number, height: number, u: { f1: Record<string, number>; f1v: Record<string, number[]>; f2v: Record<string, number[]>; f3v: Record<string, number[]>; f4v: Record<string, number[]> }) {
    const gl = this.gl;
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.prog);
    for (const [k, v] of Object.entries(u.f1)) gl.uniform1f(this.loc(k), v);
    for (const [k, v] of Object.entries(u.f1v)) gl.uniform1fv(this.loc(k), v);
    for (const [k, v] of Object.entries(u.f2v)) gl.uniform2fv(this.loc(k), v);
    for (const [k, v] of Object.entries(u.f3v)) gl.uniform3fv(this.loc(k), v);
    for (const [k, v] of Object.entries(u.f4v)) gl.uniform4fv(this.loc(k), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
}
