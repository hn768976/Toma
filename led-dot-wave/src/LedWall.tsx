import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COMP, GRID, Palette, REF } from "./config";
import { computeField, fieldDims } from "./field";
import { LOOK } from "./look";

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uField;
uniform vec2 uRes;          // canvas size in device px
uniform vec2 uRef;          // reference frame size (898, 506)
uniform vec2 uFieldOrigin;  // ref px of texel 0
uniform float uFieldStep;
uniform ivec2 uFieldSize;
uniform vec4 uGrid;         // colPitch, colOffset, rowPitch, rowOffset
uniform vec3 uRampC[6];
uniform float uRampP[6];
uniform vec3 uCore;
uniform vec3 uHalo;
uniform vec3 uFringe;
uniform vec4 uDot;          // coreSigmaX, coreSigmaY, haloSigma, coreFlatness
uniform vec4 uGain;         // coreGain, haloGain, bgGain, exposure
uniform vec4 uLit;          // litLow, litHigh, bloomGain, bloomBias
uniform vec4 uTex;          // grain, vignette, dither, frame
uniform vec4 uExtra;        // haloSigmaY, columnVariation, veil, -
uniform vec4 uDot2;         // coreSigmaXMin, coreSigmaYMin, columnJitterY, bgMax
out vec4 outColor;

float texel(int x, int y) {
  x = clamp(x, 0, uFieldSize.x - 1);
  y = clamp(y, 0, uFieldSize.y - 1);
  return texelFetch(uField, ivec2(x, y), 0).r;
}
float texelG(int x, int y) {
  x = clamp(x, 0, uFieldSize.x - 1);
  y = clamp(y, 0, uFieldSize.y - 1);
  return texelFetch(uField, ivec2(x, y), 0).g;
}

// bilinear sample at ref px
float fieldLin(vec2 p) {
  vec2 g = (p - uFieldOrigin) / uFieldStep;
  vec2 i = floor(g);
  vec2 f = g - i;
  int x = int(i.x), y = int(i.y);
  float a = mix(texel(x, y), texel(x + 1, y), f.x);
  float b = mix(texel(x, y + 1), texel(x + 1, y + 1), f.x);
  return mix(a, b, f.y);
}

// cubic B-spline sample at ref px (C2-smooth: no creases in soft glows)
vec4 bspline(float t) {
  float t2 = t * t, t3 = t2 * t;
  return vec4((1.0 - t) * (1.0 - t) * (1.0 - t), 3.0 * t3 - 6.0 * t2 + 4.0,
              -3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0, t3) / 6.0;
}
float bloomSmooth(vec2 p) {
  vec2 g = (p - uFieldOrigin) / uFieldStep;
  vec2 i = floor(g);
  vec2 f = g - i;
  vec4 wx = bspline(f.x), wy = bspline(f.y);
  int x = int(i.x), y = int(i.y);
  float s = 0.0;
  for (int jy = 0; jy < 4; jy++) {
    float r = 0.0;
    for (int jx = 0; jx < 4; jx++) r += wx[jx] * texelG(x + jx - 1, y + jy - 1);
    s += wy[jy] * r;
  }
  return s;
}

vec3 ramp(float v) {
  v = clamp(v, 0.0, 1.0);
  vec3 c = uRampC[0];
  for (int k = 1; k < 6; k++) {
    float t = clamp((v - uRampP[k - 1]) / (uRampP[k] - uRampP[k - 1]), 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    c = mix(c, uRampC[k], t);
  }
  return c;
}

float hash(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toDisplay(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = frag / uRes * uRef; // ref px, y down

  // background glow
  float bl = bloomSmooth(p);
  // LED glow behind the dots is capped (gaps between bright bars stay coloured); the
  // veiling glare of a mostly lit wall goes on top of the cap and lifts the dark pools
  vec3 bg = toLinear(ramp(min(min(uLit.w + uLit.z * bl, uDot2.w) + uExtra.z, 0.75))) * uGain.z;

  // LEDs: nearest columns / rows
  float colPitch = uGrid.x, colOff = uGrid.y, rowPitch = uGrid.z, rowOff = uGrid.w;
  float c0 = floor((p.x - colOff) / colPitch + 0.5);
  float r0 = floor((p.y - rowOff) / rowPitch + 0.5);
  vec3 coreC = vec3(0.0);
  float halo = 0.0;
  for (int dc = -1; dc <= 1; dc++) {
    for (int dr = -2; dr <= 2; dr++) {
      vec2 ctr = vec2(colOff + (c0 + float(dc)) * colPitch, rowOff + (r0 + float(dr)) * rowPitch);
      float colId = c0 + float(dc);
      float colGain = 1.0 + uExtra.y * (hash(vec3(colId, 7.0, 3.0)) - 0.5);
      float colShift = uDot2.z * (hash(vec3(colId, 11.0, 5.0)) - 0.5);
      float lv = smoothstep(uLit.x, uLit.y, fieldLin(ctr + vec2(0.0, colShift)));
      float lit = lv * colGain;
      float sx = mix(uDot2.x, uDot.x, lv), sy = mix(uDot2.y, uDot.y, lv);
      vec2 d = p - ctr;
      float e = d.x * d.x / (sx * sx) + d.y * d.y / (sy * sy);
      // super-Gaussian, flat-topped LED; dim LEDs are blue, bright ones burn white
      coreC += lit * exp(-0.5 * pow(e, uDot.w)) * mix(toLinear(uFringe), toLinear(uCore), pow(lv, 0.7));
      halo += lit * exp(-0.5 * (d.x * d.x / (uDot.z * uDot.z) + d.y * d.y / (uExtra.x * uExtra.x)));
    }
  }
  vec3 col = bg + coreC * uGain.x + toLinear(uHalo) * halo * uGain.y;

  // exposure with a soft shoulder
  col = 1.0 - exp(-uGain.w * col);

  // vignette
  vec2 q = frag / uRes - 0.5;
  col *= 1.0 - uTex.y * dot(q, q) * 2.0;

  vec3 outc = toDisplay(col);
  // film grain (faded out in pure black) + dither, both fixed per pixel+frame
  float lum = dot(outc, vec3(0.2126, 0.7152, 0.0722));
  float g = hash(vec3(frag, uTex.w)) - 0.5;
  float g2 = hash(vec3(frag + 17.0, uTex.w + 3.0)) - 0.5;
  outc += g * uTex.x * smoothstep(0.0, 0.05, lum) + g2 * uTex.z;
  outColor = vec4(clamp(outc, 0.0, 1.0), 1.0);
}`;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  tex: WebGLTexture;
  field: Float32Array;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
  }
  return s;
};

const initGL = (canvas: HTMLCanvasElement): GLState => {
  const gl = canvas.getContext("webgl2", {
    preserveDrawingBuffer: true,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!gl) throw new Error("WebGL2 not available - render with --gl=angle");
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
  }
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
  const { w, h } = fieldDims();
  return { gl, prog, tex, field: new Float32Array(w * h * 2) };
};

export const LedWall: React.FC<{ palette: Palette; frameOverride?: number }> = ({
  palette,
  frameOverride,
}) => {
  const currentFrame = useCurrentFrame();
  // wrap into the loop once, so frame N renders bit-identically to frame 0
  const L = COMP.durationInFrames;
  const frame = (((frameOverride ?? currentFrame) % L) + L) % L;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<GLState | null>(null);

  // Device-pixel size: with --scale=0.5 the page's devicePixelRatio is 0.5, so a
  // 3840x2160 composition renders a true 1920x1080 canvas (never above 1x).
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);

  const rampC = useMemo(() => palette.ramp.flatMap((r) => hexToRgb(r.color)), [palette]);
  const rampP = useMemo(() => palette.ramp.map((r) => r.pos), [palette]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    if (!glRef.current) glRef.current = initGL(canvas);
    const { gl, prog, tex, field } = glRef.current;
    const fg = computeField(frame, field);
    gl.viewport(0, 0, pw, ph);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, fg.w, fg.h, 0, gl.RG, gl.FLOAT, fg.data);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("uField"), 0);
    gl.uniform2f(u("uRes"), pw, ph);
    gl.uniform2f(u("uRef"), REF.width, REF.height);
    gl.uniform2f(u("uFieldOrigin"), fg.originX, fg.originY);
    gl.uniform1f(u("uFieldStep"), fg.step);
    gl.uniform2i(u("uFieldSize"), fg.w, fg.h);
    gl.uniform4f(u("uGrid"), GRID.columnPitch, GRID.columnOffset, GRID.rowPitch, GRID.rowOffset);
    gl.uniform3fv(u("uRampC"), rampC);
    gl.uniform1fv(u("uRampP"), rampP);
    gl.uniform3fv(u("uCore"), hexToRgb(palette.core));
    gl.uniform3fv(u("uHalo"), hexToRgb(palette.halo));
    gl.uniform3fv(u("uFringe"), hexToRgb(palette.fringe));
    gl.uniform4f(u("uDot"), LOOK.coreSigmaX, LOOK.coreSigmaY, LOOK.haloSigma, LOOK.coreFlatness);
    gl.uniform4f(u("uGain"), LOOK.coreGain, LOOK.haloGain, LOOK.bgGain, LOOK.exposure);
    gl.uniform4f(u("uLit"), LOOK.litLow, LOOK.litHigh, LOOK.bloomGain, LOOK.bloomBias);
    gl.uniform4f(u("uDot2"), LOOK.coreSigmaXMin, LOOK.coreSigmaYMin, LOOK.columnJitterY, LOOK.bgMax);
    gl.uniform4f(u("uExtra"), LOOK.haloSigmaY, LOOK.columnVariation, LOOK.veilGain * Math.max(0, fg.meanLit - LOOK.veilStart), 0);
    gl.uniform4f(u("uTex"), LOOK.grain, LOOK.vignette, LOOK.dither, frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }, [frame, pw, ph, palette, rampC, rampP]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};
