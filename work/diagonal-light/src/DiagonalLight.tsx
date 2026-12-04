import { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { HOT, LIGHT, PALETTES, PaletteName, STRIPS, VIDEO } from "./config";
import { LOOK } from "./look";
import { FRAG, VERT } from "./shader";
import { LIGHTFIELD } from "./lightfield";

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  tex: WebGLTexture;
  uni: Record<string, WebGLUniformLocation | null>;
};

const hexToRgb = (h: string): number[] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Light-field grid for loop phase `phase` (0..1): Fourier series per cell. Pure function of the frame. */
export const lightFieldAt = (phase: number): Float32Array => {
  const { gw, gh, coef } = LIGHTFIELD;
  const K = Math.min(LIGHT.harmonics, LIGHTFIELD.harmonics);
  const out = new Float32Array(gw * gh);
  const cs: number[] = [];
  for (let h = 1; h <= K; h++) {
    cs.push(Math.cos(2 * Math.PI * h * phase), Math.sin(2 * Math.PI * h * phase));
  }
  for (let c = 0; c < gw * gh; c++) {
    const a = coef[c];
    let v = a[0];
    for (let i = 0; i < 2 * K; i++) v += a[1 + i] * cs[i];
    out[c] = v;
  }
  return out;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) ?? "shader compile failed");
  }
  return s;
};

const UNIFORMS = [
  "uRes", "uField", "uGrid", "uRamp", "uFrame", "uAngle", "uStripW", "uJitter", "uQuant", "uSlide",
  "uGainVar", "uSeed", "uExposure", "uOffset", "uGamma", "uEdgeAmt", "uEdgeW", "uEdgeSoft",
  "uVignette", "uDither", "uGrain", "uHot", "uHotStart", "uHaze",
];

export const DiagonalLight: React.FC<{ palette: PaletteName; frameOverride?: number }> = ({
  palette,
  frameOverride,
}) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height, durationInFrames } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef<GLState | null>(null);
  // Drawing buffer follows the render scale (--scale=0.5 -> 1920x1080, --scale=1 -> 3840x2160).
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);
  // Loop period: the composition length (V1/V2) — LookDev stills pass the loop length explicitly.
  const period = frameOverride !== undefined ? VIDEO.durationInFrames : durationInFrames;
  const ramp = useMemo(() => new Float32Array(PALETTES[palette].flatMap(hexToRgb)), [palette]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
    });
    if (!gl) throw new Error("WebGL 2 not available");
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link failed");
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const uni: GLState["uni"] = {};
    for (const u of UNIFORMS) uni[u] = gl.getUniformLocation(prog, u);
    state.current = { gl, prog, tex, uni };
    return () => {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      state.current = null;
    };
  }, []);

  // Draw synchronously for every frame: all inputs are pure functions of `frame`.
  useLayoutEffect(() => {
    const s = state.current;
    if (!s) return;
    const { gl, uni, tex } = s;
    gl.viewport(0, 0, bw, bh);
    const phase = (((frame % period) + period) % period) / period;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, LIGHTFIELD.gw, LIGHTFIELD.gh, 0, gl.RED, gl.FLOAT, lightFieldAt(phase));
    gl.uniform1i(uni.uField, 0);
    gl.uniform2i(uni.uGrid, LIGHTFIELD.gw, LIGHTFIELD.gh);
    gl.uniform2f(uni.uRes, bw, bh);
    gl.uniform3fv(uni.uRamp, ramp);
    gl.uniform3fv(uni.uHot, new Float32Array(hexToRgb(HOT[palette])));
    gl.uniform1f(uni.uHotStart, LOOK.hotStart);
    gl.uniform1f(uni.uHaze, LOOK.haze);
    // grain is seeded by the frame within the loop, so the frame after the last equals frame 0
    gl.uniform1f(uni.uFrame, ((frame % period) + period) % period);
    gl.uniform1f(uni.uAngle, (STRIPS.angleDeg * Math.PI) / 180);
    gl.uniform1f(uni.uStripW, STRIPS.width);
    gl.uniform1f(uni.uJitter, STRIPS.jitter);
    gl.uniform1f(uni.uQuant, STRIPS.quantize);
    gl.uniform1f(uni.uSlide, STRIPS.slideAmount);
    gl.uniform1f(uni.uGainVar, STRIPS.gainVariation);
    gl.uniform1f(uni.uSeed, STRIPS.seed);
    gl.uniform1f(uni.uExposure, LOOK.exposure);
    gl.uniform1f(uni.uOffset, LOOK.offset);
    gl.uniform1f(uni.uGamma, LOOK.gamma);
    gl.uniform1f(uni.uEdgeAmt, LOOK.edgeAmount);
    gl.uniform1f(uni.uEdgeW, LOOK.edgeWidth);
    gl.uniform1f(uni.uEdgeSoft, LOOK.edgeSoftness);
    gl.uniform1f(uni.uVignette, LOOK.vignette);
    gl.uniform1f(uni.uDither, LOOK.dither);
    gl.uniform1f(uni.uGrain, LOOK.grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }, [frame, bw, bh, period, ramp]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
