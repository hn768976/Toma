import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { mist, Palette, sparkles as sparkleCfg } from "./config";
import { MIST_GUIDE, MIST_GUIDE_H, MIST_GUIDE_STEP_S, MIST_GUIDE_W } from "./mist-guide";
import { ICE_FRAG, MAIN_FRAG, MAX_SPARKLES, VERT } from "./gl/shaders";
import { look } from "./look";
import { mulberry32 } from "./random";

// ---------------------------------------------------------------------------
// Sparkle schedule: pre-generated once at module level from a seeded PRNG.
// Each slot twinkles with its own period; on every new cycle it moves to a new
// pre-generated position. Everything is a pure function of the frame number.
// ---------------------------------------------------------------------------
type Slot = { period: number; phase: number; cycles: { x: number; y: number; size: number; peak: number }[] };
const MAX_CYCLES = 64;
const slots: Slot[] = (() => {
  const rnd = mulberry32(sparkleCfg.seed);
  const out: Slot[] = [];
  for (let i = 0; i < sparkleCfg.slots; i++) {
    const period = sparkleCfg.periodMin + rnd() * (sparkleCfg.periodMax - sparkleCfg.periodMin);
    const phase = rnd() * period;
    const cycles = [];
    for (let c = 0; c < MAX_CYCLES; c++) {
      cycles.push({
        // more sparkles toward the left and the bottom, as in the reference
        x: Math.pow(rnd(), sparkleCfg.biasLeft),
        y: Math.pow(rnd(), sparkleCfg.biasBottom),
        size: sparkleCfg.sizeMin + Math.pow(rnd(), 1.6) * (sparkleCfg.sizeMax - sparkleCfg.sizeMin),
        peak: 0.55 + 0.45 * rnd(),
      });
    }
    out.push({ period, phase, cycles });
  }
  return out;
})();

export const sparkleUniforms = (t: number): Float32Array => {
  const arr = new Float32Array(MAX_SPARKLES * 4);
  slots.forEach((s, i) => {
    const local = t + s.phase;
    const c = Math.floor(local / s.period);
    const f = local / s.period - c; // 0..1 within cycle
    const cyc = s.cycles[((c % MAX_CYCLES) + MAX_CYCLES) % MAX_CYCLES];
    const d = sparkleCfg.duty;
    const env = f < d ? Math.pow(Math.sin((Math.PI * f) / d), 2) : 0;
    // arms grow slightly while the sparkle brightens
    arr.set([cyc.x, cyc.y, cyc.size * (0.65 + 0.35 * env), env * cyc.peak], i * 4);
  });
  return arr;
};

/** Mist guide at time t: smooth interpolation between the 0.5 s keys, rows flipped for GL. */
export const mistGuideAt = (t: number): Uint8Array => {
  const n = MIST_GUIDE.length;
  const x = Math.max(0, Math.min(n - 1, t / MIST_GUIDE_STEP_S));
  const i = Math.min(n - 2, Math.floor(x));
  const f = x - i;
  const k = f * f * (3 - 2 * f);
  const a = MIST_GUIDE[i];
  const b = MIST_GUIDE[i + 1];
  const out = new Uint8Array(MIST_GUIDE_W * MIST_GUIDE_H);
  for (let y = 0; y < MIST_GUIDE_H; y++) {
    for (let xx = 0; xx < MIST_GUIDE_W; xx++) {
      const src = y * MIST_GUIDE_W + xx;
      const dst = (MIST_GUIDE_H - 1 - y) * MIST_GUIDE_W + xx;
      out[dst] = Math.round(a[src] * (1 - k) + b[src] * k);
    }
  }
  return out;
};

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

// ---------------------------------------------------------------------------
// Minimal WebGL 2 runner
// ---------------------------------------------------------------------------
type GLState = {
  gl: WebGL2RenderingContext;
  main: WebGLProgram;
  ice: WebGLTexture;
  guide: WebGLTexture;
  key: string;
};

const compile = (gl: WebGL2RenderingContext, vs: string, fs: string) => {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
};

const setU = (gl: WebGL2RenderingContext, p: WebGLProgram, name: string, v: number | number[] | Float32Array, int = false) => {
  const loc = gl.getUniformLocation(p, name);
  if (loc === null) return;
  if (typeof v === "number") (int ? gl.uniform1i(loc, v) : gl.uniform1f(loc, v));
  else if (v.length === 2) gl.uniform2fv(loc, v);
  else if (v.length === 3) gl.uniform3fv(loc, v);
  else gl.uniform4fv(loc, v);
};

const init = (canvas: HTMLCanvasElement, palette: Palette, key: string): GLState => {
  const gl = canvas.getContext("webgl2", {
    preserveDrawingBuffer: true,
    antialias: false,
    premultipliedAlpha: false,
    alpha: false,
  });
  if (!gl) throw new Error("WebGL 2 not available — render with --gl=angle");
  const half = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const W = canvas.width;
  const H = canvas.height;
  // static ice -> half-float texture (rendered once)
  const ice = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, ice);
  if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ice, 0);

  const iceProg = compile(gl, VERT, ICE_FRAG);
  gl.useProgram(iceProg);
  gl.viewport(0, 0, W, H);
  setU(gl, iceProg, "uRes", [W, H]);
  setU(gl, iceProg, "uScale", look.iceScale);
  setU(gl, iceProg, "uWarp", look.warp);
  setU(gl, iceProg, "uSharp", look.ridgeSharpness);
  setU(gl, iceProg, "uFine", look.fineDetail);
  setU(gl, iceProg, "uLayout", look.layoutStrength);
  setU(gl, iceProg, "uLayoutNoise", look.layoutNoise);
  setU(gl, iceProg, "uDiffuse", look.diffuse);
  setU(gl, iceProg, "uSpec", look.specular);
  setU(gl, iceProg, "uSpecPow", look.specularPower);
  setU(gl, iceProg, "uRelief", look.reliefScale);
  setU(gl, iceProg, "uFrost", look.frostPatches);
  setU(gl, iceProg, "uPool", look.lightPoolRadius);
  setU(gl, iceProg, "uCreaseLines", look.creaseLines);
  setU(gl, iceProg, "uDirectional", look.directionalLight);
  setU(gl, iceProg, "uRipple", look.ripples);
  setU(gl, iceProg, "uFlecks", look.flecks);
  setU(gl, iceProg, "uEdge", look.edgeDarkening);
  setU(gl, iceProg, "uPoolAmount", look.lightPoolAmount);
  setU(gl, iceProg, "uLight", look.lightDir);
  setU(gl, iceProg, "uLightCol", hex(look.lightColor));
  setU(gl, iceProg, "uDeep", hex(palette.deep));
  setU(gl, iceProg, "uMid", hex(palette.mid));
  setU(gl, iceProg, "uPale", hex(palette.pale));
  setU(gl, iceProg, "uRidge", hex(palette.ridge));
  setU(gl, iceProg, "uVeins", look.veins);
  setU(gl, iceProg, "uVeinWidth", look.veinWidthPx);
  setU(gl, iceProg, "uAniso", look.grainStretch);
  setU(gl, iceProg, "uAngle", (look.grainAngleDeg * Math.PI) / 180);
  setU(gl, iceProg, "uStreaks", look.streaks);
  setU(gl, iceProg, "uCrinkle", look.crinkle);
  setU(gl, iceProg, "uCrinkleScale", look.crinkleScale);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const main = compile(gl, VERT, MAIN_FRAG);
  const guide = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, guide);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MIST_GUIDE_W, MIST_GUIDE_H, 0, gl.RED, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { gl, main, ice, guide, key };
};

export const FrostMist: React.FC<{ palette: Palette; frameOverride?: number; iceOnly?: boolean }> = ({ palette, frameOverride, iceOnly = false }) => {
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ?? currentFrame;
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<GLState | null>(null);

  // Backing store follows the render scale (--scale=0.5 -> devicePixelRatio 0.5),
  // so the 4K composition renders natively at 1080p or 4K. Capped at 1.
  const dpr = typeof window === "undefined" ? 1 : Math.min(1, window.devicePixelRatio || 1);
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    const handle = delayRender(`frost-mist frame ${frame}`);
    const canvas = canvasRef.current!;
    const key = `${bw}x${bh}:${JSON.stringify(palette)}`;
    if (!glRef.current || glRef.current.key !== key) glRef.current = init(canvas, palette, key);
    const { gl, main, ice, guide } = glRef.current;
    const t = frame / fps;

    gl.useProgram(main);
    gl.viewport(0, 0, bw, bh);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ice);
    setU(gl, main, "uIce", 0, true);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, guide);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MIST_GUIDE_W, MIST_GUIDE_H, gl.RED, gl.UNSIGNED_BYTE, mistGuideAt(frame / fps));
    setU(gl, main, "uGuide", 1, true);
    setU(gl, main, "uGuideSize", [MIST_GUIDE_W, MIST_GUIDE_H]);
    setU(gl, main, "uRes", [bw, bh]);
    setU(gl, main, "uFrame", frame);
    setU(gl, main, "uIceOnly", iceOnly ? 1 : 0, true);
    setU(gl, main, "uTime", t);
    setU(gl, main, "uCompW", width);
    // mist
    setU(gl, main, "uMistScale", look.mistScale);
    setU(gl, main, "uMistGuide", look.mistGuideStrength);
    setU(gl, main, "uMistThreshold", look.mistThreshold);
    setU(gl, main, "uMistSoft", look.mistSoftness);
    setU(gl, main, "uMistOpacity", look.mistOpacity);
    setU(gl, main, "uMistAdd", look.mistAdditive);
    setU(gl, main, "uVeil", look.veil);
    setU(gl, main, "uSoften", look.soften);
    setU(gl, main, "uMistDetail", look.mistDetail);
    setU(gl, main, "uMistZ", t * mist.evolveSpeed * 10);
    setU(gl, main, "uMistDrift", [mist.drift[0] * t * look.mistScale * 10, mist.drift[1] * t * look.mistScale * 10]);
    setU(gl, main, "uMist", hex(palette.mist));
    // sparkles
    setU(gl, main, "uSpark", sparkleUniforms(t));
    setU(gl, main, "uSparkCount", slots.length, true);
    setU(gl, main, "uSparkCol", hex(palette.sparkle));
    setU(gl, main, "uArmW", look.sparkleArmWidth);
    setU(gl, main, "uCore", look.sparkleCore);
    setU(gl, main, "uHalo", look.sparkleHalo);
    setU(gl, main, "uHaloSize", look.sparkleHaloSize);
    setU(gl, main, "uSparkOpacity", look.sparkleOpacity);
    // tone / lens / texture
    setU(gl, main, "uExposure", look.exposure);
    setU(gl, main, "uBlack", look.blackPoint);
    setU(gl, main, "uWhite", look.whitePoint);
    setU(gl, main, "uContrast", look.contrast);
    setU(gl, main, "uShoulder", look.highlightShoulder);
    setU(gl, main, "uVignette", look.vignette);
    setU(gl, main, "uGrain", look.grain);
    setU(gl, main, "uGrainCell", look.grainCellPx);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    continueRender(handle);
  }, [frame, fps, bw, bh, width, palette, iceOnly]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
