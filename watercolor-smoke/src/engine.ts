import { DURATION_IN_FRAMES, FIELD } from "./config";
import { LOOK, Palette } from "./look";
import { FIELD_FRAG, FINAL_FRAG, FULLSCREEN_VERT } from "./shaders";

// Minimal WebGL 2 renderer: pass 1 writes the pigment field into a half-float texture,
// pass 2 shades it to the canvas. Every value is a pure function of the frame number.

export type Engine = { render: (frame: number) => void; dispose: () => void };

const compile = (gl: WebGL2RenderingContext, vs: string, fs: string, defines = "") => {
  const mk = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, `#version 300 es\n${defines}\n${src}`);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(`Shader compile failed: ${gl.getShaderInfoLog(sh)}`);
    }
    return sh;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(prog, 0, "position");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Program link failed: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
};

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const createEngine = (
  canvas: HTMLCanvasElement,
  bw: number,
  bh: number,
  palette: Palette,
): Engine => {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("WebGL 2 is not available");
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) {
    throw new Error("Half-float render targets are not supported");
  }
  const pxScale = bh / 2160;

  // fullscreen triangle pair
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const fieldProg = compile(gl, FULLSCREEN_VERT, FIELD_FRAG, `#define OCTAVES ${FIELD.octaves}`);
  const finalProg = compile(gl, FULLSCREEN_VERT, FINAL_FRAG);

  // half-float field target
  const fw = Math.max(1, Math.round(bw * FIELD.fieldResolution));
  const fh = Math.max(1, Math.round(bh * FIELD.fieldResolution));
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error("Field framebuffer incomplete");
  }

  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

  // static uniforms
  gl.useProgram(fieldProg);
  gl.uniform1f(u(fieldProg, "uAspect"), bw / bh);
  gl.uniform1f(u(fieldProg, "uScale"), FIELD.scale);
  gl.uniform1f(u(fieldProg, "uLacunarity"), FIELD.lacunarity);
  gl.uniform1f(u(fieldProg, "uGain"), FIELD.gain);
  gl.uniform1f(u(fieldProg, "uWarp1"), FIELD.warp1);
  gl.uniform1f(u(fieldProg, "uWarp2"), FIELD.warp2);
  gl.uniform1f(u(fieldProg, "uTimeRadius"), FIELD.timeRadius);
  gl.uniform2f(u(fieldProg, "uOffset"), ...FIELD.offset);

  gl.useProgram(finalProg);
  gl.uniform1i(u(finalProg, "tField"), 0);
  gl.uniform2f(u(finalProg, "uFieldTexel"), 1 / fw, 1 / fh);
  gl.uniform1f(u(finalProg, "uAspect"), bw / bh);
  gl.uniform3f(u(finalProg, "uPaper"), ...hex(palette.paper));
  gl.uniform3f(u(finalProg, "uWash1"), ...hex(palette.wash1));
  gl.uniform3f(u(finalProg, "uWash2"), ...hex(palette.wash2));
  gl.uniform3f(u(finalProg, "uWash3"), ...hex(palette.wash3));
  gl.uniform3f(u(finalProg, "uAccent"), ...hex(palette.accent));
  gl.uniform1fv(u(finalProg, "uStops"), LOOK.stops);
  gl.uniform1f(u(finalProg, "uContrast"), LOOK.contrast);
  gl.uniform3f(u(finalProg, "uWashT"), ...LOOK.washThresholds);
  gl.uniform1f(u(finalProg, "uEdgeDarken"), LOOK.edgeDarken);
  gl.uniform1f(u(finalProg, "uEdgeRough"), LOOK.edgeRoughness);
  gl.uniform2f(u(finalProg, "uTilt"), ...LOOK.tilt);
  gl.uniform1f(u(finalProg, "uRimWidth"), LOOK.rimWidth);
  gl.uniform1f(u(finalProg, "uGranulation"), LOOK.granulation);
  gl.uniform1f(u(finalProg, "uPaperTooth"), LOOK.paperTooth);
  gl.uniform1f(u(finalProg, "uPaperCell"), Math.max(0.5, LOOK.paperScalePx * pxScale));
  gl.uniform1f(u(finalProg, "uMottle"), LOOK.mottle);
  gl.uniform1f(u(finalProg, "uGrain"), LOOK.grain);
  gl.uniform1f(u(finalProg, "uGrainCell"), Math.max(1, LOOK.grainCellPx * pxScale));
  // softening radius in field texels: softenPx is given in 4K px
  gl.uniform1f(u(finalProg, "uSoften"), LOOK.softenPx * pxScale * FIELD.fieldResolution);
  gl.uniform1f(u(finalProg, "uVignette"), LOOK.vignette);
  gl.uniform2f(u(finalProg, "uBreath"), LOOK.midpointContrast, LOOK.midpointSoftness);
  gl.uniform1f(u(finalProg, "uMidLift"), LOOK.midpointLighten);
  gl.uniform1f(u(finalProg, "uSpecks"), LOOK.specks);

  const render = (frame: number) => {
    const f = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
    // The loop phase is taken from the raw frame: every time term is periodic in it, so frame
    // DURATION_IN_FRAMES reproduces frame 0 (checked by the LoopCheck composition).
    const phase = (2 * Math.PI * frame) / DURATION_IN_FRAMES;
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fw, fh);
    gl.useProgram(fieldProg);
    gl.uniform1f(u(fieldProg, "uPhase"), phase);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(finalProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1f(u(finalProg, "uFrame"), f);
    gl.uniform1f(u(finalProg, "uPhase"), phase);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const dispose = () => {
    gl.deleteTexture(tex);
    gl.deleteFramebuffer(fbo);
    gl.deleteBuffer(vbo);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(fieldProg);
    gl.deleteProgram(finalProg);
  };
  return { render, dispose };
};
