/**
 * Minimal two-pass WebGL 2 renderer.
 *
 *   pass 1 ("scene")  -> RGBA16F half-float render target (HDR light energy)
 *   pass 2 ("final")  -> canvas (tone curve / palette LUT / grain / ±1/255 dither)
 *
 * Nothing here keeps time: every draw is a pure function of the uniforms the
 * caller passes in, which are derived from useCurrentFrame().
 */

export type UniformValue =
  | ["1f", number]
  | ["2f", [number, number]]
  | ["3f", [number, number, number]]
  | ["1i", number]
  | ["1fv", Float32Array | number[]]
  | ["2fv", Float32Array | number[]]
  | ["3fv", Float32Array | number[]]
  | ["4fv", Float32Array | number[]];

export type Uniforms = Record<string, UniformValue>;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error(`Shader compile failed: ${log}\n${src}`);
  }
  return sh;
};

const link = (gl: WebGL2RenderingContext, frag: string) => {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`Program link failed: ${gl.getProgramInfoLog(p)}`);
  }
  return p;
};

export class TwoPassRenderer {
  private gl: WebGL2RenderingContext;
  private scene: WebGLProgram;
  private final: WebGLProgram;
  private fbo: WebGLFramebuffer;
  private tex: WebGLTexture;
  private locCache = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  readonly width: number;
  readonly height: number;

  constructor(canvas: HTMLCanvasElement, sceneFrag: string, finalFrag: string) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true, // Remotion screenshots the canvas after drawing
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) {
      throw new Error("Half-float render targets are not supported by this GL context.");
    }
    this.gl = gl;
    this.width = canvas.width;
    this.height = canvas.height;
    this.scene = link(gl, sceneFrag);
    this.final = link(gl, finalFrag);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.width, this.height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error("Half-float framebuffer incomplete.");
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private loc(p: WebGLProgram, name: string) {
    let m = this.locCache.get(p);
    if (!m) {
      m = new Map();
      this.locCache.set(p, m);
    }
    if (!m.has(name)) m.set(name, this.gl.getUniformLocation(p, name));
    return m.get(name)!;
  }

  private apply(p: WebGLProgram, u: Uniforms) {
    const gl = this.gl;
    for (const [name, [type, v]] of Object.entries(u)) {
      const l = this.loc(p, name);
      if (l === null) continue;
      switch (type) {
        case "1f": gl.uniform1f(l, v as number); break;
        case "1i": gl.uniform1i(l, v as number); break;
        case "2f": gl.uniform2f(l, ...(v as [number, number])); break;
        case "3f": gl.uniform3f(l, ...(v as [number, number, number])); break;
        case "1fv": gl.uniform1fv(l, v as Float32Array); break;
        case "2fv": gl.uniform2fv(l, v as Float32Array); break;
        case "3fv": gl.uniform3fv(l, v as Float32Array); break;
        case "4fv": gl.uniform4fv(l, v as Float32Array); break;
      }
    }
  }

  draw(sceneUniforms: Uniforms, finalUniforms: Uniforms) {
    const gl = this.gl;
    const res: UniformValue = ["2f", [this.width, this.height]];
    gl.viewport(0, 0, this.width, this.height);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.useProgram(this.scene);
    this.apply(this.scene, { uRes: res, ...sceneUniforms });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(this.final);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    this.apply(this.final, { uRes: res, uScene: ["1i", 0], ...finalUniforms });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
}
