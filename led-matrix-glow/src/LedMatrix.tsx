import { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_FRAMES, Palette } from "./config";
import { Look } from "./look";
import { FRAG, VERT } from "./shader";

type GLState = { gl: WebGL2RenderingContext; prog: WebGLProgram; loc: Record<string, WebGLUniformLocation | null> };

const UNIFORMS = ["uRes", "uLev", "uGlow", "uR0", "uR1", "uEdge", "uCI", "uCP", "uAH", "uSH", "uHP", "uAF", "uSF", "uAF2", "uSF2", "uFP", "uWin", "uExposure", "uGamma", "uFrame", "uDither", "uCoreTint", "uBleed", "uBleedK", "uCoreDim", "uCell", "uGate", "uSA", "uSR", "uST", "uSP"];

function init(canvas: HTMLCanvasElement): GLState {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: false });
  if (!gl) throw new Error("WebGL 2 is not available");
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link error");
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const loc: GLState["loc"] = {};
  for (const u of UNIFORMS) loc[u] = gl.getUniformLocation(prog, u);
  return { gl, prog, loc };
}

/** Draws the LED wall for the given per-LED levels. Pure function of its props. */
export const LedMatrix: React.FC<{ levels: Float32Array; palette: Palette; look: Look; frame?: number }> = ({ levels, palette, look, frame: frameProp }) => {
  const current = useCurrentFrame();
  const frame = frameProp ?? current;
  const { width, height } = useVideoConfig();
  // Render at the device resolution: 4K at --scale=1, 1080p at --scale=0.5.
  const dpr = useMemo(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1), []);
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<GLState | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender(`LED matrix frame ${frame}`);
    try {
      if (!state.current) state.current = init(canvas.current!);
      const { gl, prog, loc } = state.current;
      gl.viewport(0, 0, bw, bh);
      gl.useProgram(prog);
      gl.uniform2f(loc.uRes, bw, bh);
      gl.uniform1fv(loc.uLev, levels);
      gl.uniform3f(loc.uGlow, palette.glowR, palette.glowG, palette.glowB);
      gl.uniform1f(loc.uR0, look.coreR0);
      gl.uniform1f(loc.uR1, look.coreR1);
      gl.uniform1f(loc.uEdge, look.coreEdge);
      gl.uniform1f(loc.uCI, look.coreIntensity);
      gl.uniform1f(loc.uCP, look.corePower);
      gl.uniform1f(loc.uAH, look.haloAmp);
      gl.uniform1f(loc.uSH, look.haloScale);
      gl.uniform1f(loc.uHP, look.haloPower);
      gl.uniform1f(loc.uAF, look.fogAmp);
      gl.uniform1f(loc.uSF, look.fogSigma);
      gl.uniform1f(loc.uAF2, look.fog2Amp);
      gl.uniform1f(loc.uSF2, look.fog2Sigma);
      gl.uniform1f(loc.uFP, look.fogPower);
      gl.uniform1f(loc.uWin, look.window);
      gl.uniform1f(loc.uExposure, look.exposure);
      gl.uniform1f(loc.uGamma, look.gamma);
      gl.uniform1f(loc.uFrame, frame % DURATION_FRAMES); // grain seed wraps with the loop
      gl.uniform1f(loc.uDither, look.dither);
      gl.uniform1f(loc.uCoreTint, look.coreTint);
      gl.uniform1f(loc.uBleed, look.bleed);
      gl.uniform1f(loc.uBleedK, look.bleedPower);
      gl.uniform1f(loc.uCoreDim, look.coreDimTint);
      gl.uniform1f(loc.uCell, look.cellTexture);
      gl.uniform1f(loc.uGate, look.coreGate);
      gl.uniform1f(loc.uSA, look.slabAmp);
      gl.uniform1f(loc.uSR, look.slabRadius);
      gl.uniform1f(loc.uST, look.slabThreshold);
      gl.uniform1f(loc.uSP, look.slabPower);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
      continueRender(handle);
    } catch (e) {
      cancelRender(e);
    }
  }, [frame, levels, palette, look, bw, bh]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvas} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
