import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CAMERA_V2, GRID, LED_VARIATION } from "./config";
import { hexToRgb, LAMP_RAMP, LOOK } from "./look";
import { ledIntensities } from "./waves";

// ---- seeded randomness (module level, deterministic) ----------------------
const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const N = GRID.cols * GRID.rows;
const rand = mulberry32(LED_VARIATION.seed);
const LENS_ROT = new Float32Array(N);
const LED_GAIN = new Float32Array(N);
const LED_HOT = new Float32Array(N);
for (let i = 0; i < N; i++) {
  LENS_ROT[i] = rand() * Math.PI;
  LED_GAIN[i] = 1 - LED_VARIATION.gainJitter + 2 * LED_VARIATION.gainJitter * rand();
}
{
  // separate stream so the existing per-lamp variation stays unchanged
  const r2 = mulberry32(LED_VARIATION.seed + 1);
  for (let i = 0; i < N; i++) LED_HOT[i] = r2() < LED_VARIATION.hotShare ? 1 : 0;
}

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lin = (hex: string) => hexToRgb(hex).map(srgbToLinear) as [number, number, number];

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
#define COLS ${GRID.cols}
#define ROWS ${GRID.rows}
uniform vec2 uRes;
uniform float uI[${N}];
uniform float uRot[${N}];
uniform float uGain[${N}];
uniform float uHotL[${N}];
uniform vec3 uFlare; // energy boost, burst radius, burst amount
uniform vec4 uRamp[16];
uniform int uRampN;
uniform float uCoreFall, uSpill;
uniform vec2 uGrating; // lines across the lamp, depth
uniform float uRimRing;
uniform float uDie;
uniform float uExposure, uOff, uAmbient, uLampR, uLampEdge, uHot, uLensFreq, uLensAmt, uLensRing, uRagged, uRimLevel;
uniform vec3 uHaloCol, uHaloColW, uBg;
uniform vec2 uHaloT, uHaloW;
uniform float uGrain, uDither, uVignette, uFrame, uVeil;
uniform vec3 uVeilCol;
uniform int uMode;
uniform vec3 uCamPos, uCamRight, uCamUp, uCamFwd;
uniform float uTanHalf, uAspect;
out vec4 outColor;

const float SY = ${(2160 / GRID.rows / (3840 / GRID.cols)).toFixed(6)}; // cell height / width

vec3 ramp(float e){
  e = clamp(e, 0.0, uRamp[uRampN-1].x);
  vec3 c = uRamp[0].yzw;
  for (int i = 1; i < 16; i++){
    if (i >= uRampN) break;
    vec4 a = uRamp[i-1]; vec4 b = uRamp[i];
    if (e >= a.x && e <= b.x){ c = mix(a.yzw, b.yzw, (e - a.x) / max(b.x - a.x, 1e-5)); }
  }
  return c;
}
float hash(vec3 p){
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 7.0)), b = hash(vec3(i + vec2(1.0, 0.0), 7.0));
  float c = hash(vec3(i + vec2(0.0, 1.0), 7.0)), d = hash(vec3(i + vec2(1.0, 1.0), 7.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
vec3 toSrgb(vec3 c){
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 g; // wall coords in cells: x 0..COLS (left->right), y 0..ROWS (top->bottom)
  float valid = 1.0;
  if (uMode == 0){
    g = vec2(fc.x / uRes.x * float(COLS), (1.0 - fc.y / uRes.y) * float(ROWS));
  } else {
    vec2 ndc = fc / uRes * 2.0 - 1.0;
    vec3 dir = normalize(uCamFwd + ndc.x * uTanHalf * uAspect * uCamRight + ndc.y * uTanHalf * uCamUp);
    float t = -uCamPos.z / dir.z;
    vec3 P = uCamPos + t * dir;
    // wall: x in [-COLS/2, COLS/2], y in [-ROWS*SY/2, ROWS*SY/2]
    g = vec2(P.x + float(COLS) * 0.5, (float(ROWS) * SY * 0.5 - P.y) / SY);
    if (t <= 0.0) valid = 0.0;
  }
  vec2 fw = fwidth(g);
  float aa = max(fw.x, fw.y * SY);
  float aaRef = float(COLS) / uRes.x;          // cells per pixel in the front view
  float kSoft = clamp(aaRef / max(aa, 1e-6), 0.1, 1.0);
  vec2 hT = vec2(uHaloT.x * kSoft, uHaloT.y), hW = vec2(uHaloW.x * kSoft, uHaloW.y);
  float lampEdge = uLampEdge * kSoft;
  ivec2 cell = ivec2(floor(g));
  float halo = 0.0, haloW = 0.0, burst = 0.0;
  for (int dj = -2; dj <= 2; dj++){
    for (int di = -2; di <= 2; di++){
      ivec2 c = cell + ivec2(di, dj);
      if (c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS) continue;
      int idx = c.y * COLS + c.x;
      vec2 d = (g - (vec2(c) + 0.5)) * vec2(1.0, SY);
      float r2 = dot(d, d);
      float I = uI[idx] * uExposure * uGain[idx];
      halo += I * hT.y * exp(-r2 / (hT.x * hT.x));
      haloW += I * hW.y * exp(-r2 / (hW.x * hW.x));
      burst += uHotL[idx] * smoothstep(0.5, 0.95, uI[idx]) * uFlare.z * exp(-r2 / (uFlare.y * uFlare.y));
    }
  }
  // lamp faces: each lamp is evaluated in its own cell and its 8 neighbours, so
  // the soft round edge is never clipped to the square cell
  vec3 col = uBg + (uHaloCol * halo + uHaloColW * haloW);
  for (int dj = -1; dj <= 1; dj++){
    for (int di = -1; di <= 1; di++){
      ivec2 c = cell + ivec2(di, dj);
      if (c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS) continue;
      int idx = c.y * COLS + c.x;
      vec2 d = (g - (vec2(c) + 0.5)) * vec2(1.0, SY);
      float r2 = dot(d, d);
      if (r2 > 0.81) continue;
      float r = sqrt(r2);
      float I = uI[idx] * uExposure * uGain[idx] * (1.0 + uFlare.x * uHotL[idx]);
      float a = uRot[idx];
      vec2 lp = d / uLampR; // lamp-local coords, |lp| = 1 at the rim
      vec2 seedOff = vec2(a * 13.1, a * 7.7);
      float ang = atan(lp.y, lp.x);
      float rag = vnoise(vec2(ang * 2.2 + a * 5.0, a * 3.0)) - 0.5;
      float rr = uLampR * (1.0 + uRagged * rag);
      float m = 1.0 - smoothstep(rr - lampEdge - aa, rr + lampEdge + aa, r);
      // irregular lens texture: fine speckle + streaks along a random direction
      vec2 dirv = vec2(cos(a), sin(a));
      vec2 sp = vec2(dot(lp, dirv), dot(lp, vec2(-dirv.y, dirv.x)));
      float texFine = vnoise(lp * uLensFreq + seedOff) * 0.6 + vnoise(lp * uLensFreq * 2.3 + seedOff * 1.7) * 0.4;
      float streak = vnoise(vec2(sp.x * uLensFreq * 1.6, sp.y * uLensFreq * 0.35) + seedOff.yx);
      float texVis = clamp(1.5 - aa * uLensFreq / (2.0 * uLampR) * 2.0, 0.0, 1.0);
      // filament lines: two warped gratings per lamp (irregular, crossing, varying pitch)
      float warp = vnoise(lp * 1.7 + seedOff) - 0.5;
      float pitch = uGrating.x * (0.8 + 0.5 * fract(a * 3.7));
      // bold streaks: a sharpened, slightly warped grating whose strength varies along each line
      float lines = smoothstep(0.1, 0.9, 0.5 + 0.5 * sin((sp.y + 0.08 * warp) * pitch * 6.2832 + a * 11.0));
      float along = 0.6 + 0.8 * vnoise(vec2(sp.x * 2.5, sp.y * pitch) + seedOff);
      float lens = 1.0 + uLensAmt * texVis * ((texFine - 0.5) * 1.4 + uLensRing * (streak - 0.5) * 2.0)
                 + uGrating.y * texVis * (lines - 0.5) * 2.0 * along;
      // radial energy: small blown core, amber body, pink rim
      float q = clamp(r2 / (rr * rr), 0.0, 1.0);
      float hot = mix(uRimLevel, 1.0 + uHot, pow(1.0 - q, uCoreFall));
      // unlit lamps pick up the spill of lit neighbours, so their faces stay visible
      float Ion = max(I, uOff * (0.55 + 0.9 * vnoise(lp * 3.0 + seedOff * 0.5))) + uSpill * halo;
      // a defined bright rim just inside the lamp edge (reads as a crisp lamp at any magnification)
      float rq = sqrt(q);
      float rimRing = smoothstep(0.62, 0.8, rq) * (1.0 - smoothstep(0.86, 1.0, rq));
      float e = (Ion + uAmbient) * (hot + uRimRing * rimRing) * lens;
      // the LED die: a small hot point at the lamp centre, seen in part-lit lamps
      e += uDie * exp(-dot(lp, lp) / 0.012) * smoothstep(0.04, 0.3, I) * texVis;
      vec3 face = ramp(e);
      col = mix(col, max(col, face), m);
    }
  }
  col += vec3(1.0, 0.93, 0.85) * burst;
  col += uVeilCol * uVeil;
  col *= valid;
  // vignette (none in the reference, kept as a control)
  vec2 uv = fc / uRes - 0.5;
  col *= 1.0 - uVignette * dot(uv, uv) * 2.0;
  vec3 s = toSrgb(col);
  // film grain: hash of pixel + frame, faded out in black
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float n = (hash(vec3(fc, uFrame)) + hash(vec3(fc + 17.0, uFrame + 3.0)) - 1.0);
  s += n * uGrain * smoothstep(0.01, 0.12, l);
  // ±1/255 triangular dither, never on pure black
  float dth = (hash(vec3(fc * 1.37, uFrame * 0.71 + 5.0)) - hash(vec3(fc * 0.91 + 3.0, uFrame + 11.0))) * uDither;
  s += dth * step(0.6 / 255.0, max(max(s.r, s.g), s.b));
  outColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

type GLState = {
  gl: WebGL2RenderingContext;
  loc: (n: string) => WebGLUniformLocation | null;
};

const initGL = (canvas: HTMLCanvasElement): GLState => {
  const gl = canvas.getContext("webgl2", {
    preserveDrawingBuffer: true,
    antialias: false,
    premultipliedAlpha: false,
    alpha: false,
  });
  if (!gl) throw new Error("WebGL2 not available");
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "link");
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const cache = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n));
    return cache.get(n)!;
  };
  // static uniforms
  gl.uniform1fv(loc("uRot"), LENS_ROT);
  gl.uniform1fv(loc("uGain"), LED_GAIN);
  gl.uniform1fv(loc("uHotL"), LED_HOT);
  gl.uniform3f(loc("uFlare"), LOOK.hotLamps.boost, LOOK.hotLamps.burstRadius, LOOK.hotLamps.burst);
  gl.uniform1f(loc("uCoreFall"), LOOK.coreFalloff);
  gl.uniform1f(loc("uSpill"), LOOK.spill);
  gl.uniform2f(loc("uGrating"), LOOK.grating.lines, LOOK.grating.depth);
  gl.uniform1f(loc("uRimRing"), LOOK.rimRing);
  gl.uniform1f(loc("uDie"), LOOK.die);
  const rampData = new Float32Array(16 * 4);
  LAMP_RAMP.forEach(([e, hex], i) => {
    const c = lin(hex);
    rampData.set([e, c[0], c[1], c[2]], i * 4);
  });
  gl.uniform4fv(loc("uRamp"), rampData);
  gl.uniform1i(loc("uRampN"), LAMP_RAMP.length);
  gl.uniform1f(loc("uExposure"), LOOK.exposure);
  gl.uniform1f(loc("uOff"), LOOK.offEmission);
  gl.uniform1f(loc("uAmbient"), LOOK.ambient);
  gl.uniform1f(loc("uLampR"), LOOK.lampRadius);
  gl.uniform1f(loc("uLampEdge"), LOOK.lampEdge);
  gl.uniform1f(loc("uHot"), LOOK.centreHot);
  gl.uniform1f(loc("uLensFreq"), LOOK.lensFreq);
  gl.uniform1f(loc("uLensAmt"), LOOK.lensAmount);
  gl.uniform1f(loc("uLensRing"), LOOK.lensRing);
  gl.uniform1f(loc("uRagged"), LOOK.ragged);
  gl.uniform1f(loc("uRimLevel"), LOOK.rimLevel);
  gl.uniform3fv(loc("uHaloCol"), lin(LOOK.haloColor));
  gl.uniform3fv(loc("uHaloColW"), lin(LOOK.haloColorWide));
  gl.uniform3fv(loc("uBg"), lin(LOOK.background));
  gl.uniform2f(loc("uHaloT"), LOOK.haloTight.sigma, LOOK.haloTight.amount);
  gl.uniform2f(loc("uHaloW"), LOOK.haloWide.sigma, LOOK.haloWide.amount);
  gl.uniform1f(loc("uGrain"), LOOK.grain);
  gl.uniform1f(loc("uDither"), LOOK.dither);
  gl.uniform1f(loc("uVignette"), LOOK.vignette);
  gl.uniform3fv(loc("uVeilCol"), lin(LOOK.veil.color));
  return { gl, loc };
};

const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
const norm = (a: number[]) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};
const cross = (a: number[], b: number[]) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const LedWall: React.FC<{ variant: "v1" | "v2"; frameOverride?: number }> = ({
  variant,
  frameOverride,
}) => {
  const frame = useCurrentFrame();
  const f = frameOverride ?? frame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GLState | null>(null);
  // render at the output pixel density (--scale sets devicePixelRatio)
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);
  const intensities = useMemo(() => ledIntensities(f), [f]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    if (!stateRef.current) stateRef.current = initGL(canvas);
    const { gl, loc } = stateRef.current;
    gl.viewport(0, 0, bw, bh);
    gl.uniform2f(loc("uRes"), bw, bh);
    gl.uniform1fv(loc("uI"), intensities);
    gl.uniform1f(loc("uFrame"), f);
    let mean = 0;
    for (let i = 0; i < N; i++) mean += intensities[i];
    gl.uniform1f(loc("uVeil"), (mean / N) * LOOK.veil.amount);
    gl.uniform1i(loc("uMode"), variant === "v1" ? 0 : 1);
    if (variant === "v2") {
      const pos = CAMERA_V2.position;
      const fwd = norm(sub(CAMERA_V2.target, pos));
      const right = norm(cross(fwd, [0, 1, 0]));
      const up = cross(right, fwd);
      gl.uniform3fv(loc("uCamPos"), pos);
      gl.uniform3fv(loc("uCamFwd"), fwd);
      gl.uniform3fv(loc("uCamRight"), right);
      gl.uniform3fv(loc("uCamUp"), up);
      gl.uniform1f(loc("uTanHalf"), Math.tan(((CAMERA_V2.fovYDeg / 2) * Math.PI) / 180));
      gl.uniform1f(loc("uAspect"), width / height);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }, [intensities, f, variant, bw, bh, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
