import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { DESIGN, DIAMOND, FLARE, FPS, GLOW_POOLS, NEBULA_BLOBS, Palette, PALETTE_V1, PALETTE_V2, PLANET, Span } from "./config";
import { drawHud } from "./hud";
import { lin, LOOK } from "./look";

const NB = NEBULA_BLOBS.length;

// small ink wisps around the planet (design units): [x, y, radius, seed]
const WISPS: [number, number, number, number][] = [
  [300, 25, 7, 3.1],
  [157, 240, 8, 5.7],
  [176, 338, 5, 8.3],
  [282, 293, 7, 2.2],
  [306, 302, 5, 9.4],
  [392, 140, 5, 4.4],
];

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
#define NB ${NB}
#define NW ${WISPS.length}
uniform vec2 uRes;      // backing pixels
uniform float uS;       // pixels per design unit
uniform float uOy;      // vertical offset in pixels (aspect fit)
uniform float uT, uFrame;
uniform vec4 uBlobA[NB];
uniform vec3 uBlobC[NB];
uniform vec4 uMask; uniform float uMaskSoft;
uniform vec3 uNeb; // noise amount, scale, drift
// planet
uniform vec2 uPC; uniform float uPR, uPAlpha, uPLit, uSplash, uSpin;
uniform vec2 uSC; uniform float uSR; uniform vec2 uCC; uniform float uCR;
uniform vec3 uPDeep, uPBase, uPLight, uPSplash, uPCore, uLight;
uniform vec4 uPlanetLook; // ambient, expDark, expLit, surfaceScale
uniform vec2 uPlanetLook2; // rimGlow, fibre
uniform vec4 uWisps[NW];
// diamond splash
uniform vec2 uDC; uniform float uDH, uDGrow, uDFill; uniform vec3 uDCol; uniform vec3 uDLook; // reach, fibre, alpha
// flare
uniform vec2 uFC; uniform float uFlare; uniform vec3 uFCore, uFHalo; uniform vec3 uFSize, uFGain;
// HUD
uniform sampler2D uHud, uGlow1, uGlow2; uniform vec2 uGlowAmt;
uniform float uGrain, uDither;
uniform vec3 uBlackLift;
uniform vec2 uAtmo; // planet atmosphere glow: amount, width
uniform float uLimb;
uniform vec4 uPools[${GLOW_POOLS.length}];   // x, y, radius, strength (already faded in)
uniform vec3 uPoolCol[${GLOW_POOLS.length}];
out vec4 outColor;

float hash(vec3 p){
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 1.0)), b = hash(vec3(i + vec2(1, 0), 1.0));
  float c = hash(vec3(i + vec2(0, 1), 1.0)), d = hash(vec3(i + vec2(1, 1), 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float vnoise3(vec3 p){
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i), n100 = hash(i + vec3(1,0,0)), n010 = hash(i + vec3(0,1,0)), n110 = hash(i + vec3(1,1,0));
  float n001 = hash(i + vec3(0,0,1)), n101 = hash(i + vec3(1,0,1)), n011 = hash(i + vec3(0,1,1)), n111 = hash(i + vec3(1,1,1));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.97; }
float fbm3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vnoise3(p); p = p * 2.07 + 11.3; a *= 0.5; } return s / 0.97; }
vec3 toSrgb(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
vec3 lin3(vec3 c){ return c; }
vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }

// ink splash: a 2D noise field thresholded into rounded cloud-like lobes, with
// short radial fibres in a soft fringe. q local (design units), R radius, g growth, s seed.
float ink(vec2 q, float R, float g, float s, float aa, out float fib){
  vec2 w = q / R;
  float r = length(w) + 1e-4;
  float ang = atan(w.y, w.x);
  float n1 = fbm(w * 1.25 + s * 3.7 + vec2(uT * 0.012, uT * 0.007));
  float n2 = fbm(w * 3.1 + s * 1.3 + vec2(0.0, uT * 0.02));
  float spike = vnoise(vec2(ang * 22.0 + s * 5.0, 0.5)) * 0.6 + vnoise(vec2(ang * 47.0 - s, 1.5)) * 0.4;
  float field = (g * 0.7 - r) + 2.6 * (n1 - 0.5) + 0.3 * (n2 - 0.5) + 0.16 * r * (spike - 0.45);
  float streak = vnoise(vec2(ang * 70.0 + s * 9.0, r * 2.0)) * 0.65 + vnoise(vec2(ang * 140.0, r * 4.0 + s)) * 0.35;
  float px = aa / R;
  float core = smoothstep(-px - 0.24, px + 0.08, field); // feathered edge
  float fr = smoothstep(-0.16, 0.0, field + 0.06 * (streak - 0.5)) * mix(0.3, 0.8, streak);
  fib = vnoise(vec2(ang * 34.0 + s, r * 6.0)) * 0.5 + fbm(w * 4.0 + s) * 0.5;
  return max(core, fr * 0.72) * step(0.001, g);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 top = vec2(fc.x, uRes.y - fc.y);      // y down, pixels
  vec2 p = (top - vec2(0.0, uOy)) / uS;     // design units
  float aa = 0.8 / uS;                        // one pixel in design units

  // ---- nebula -------------------------------------------------------------
  vec3 neb = vec3(0.0);
  for (int i = 0; i < NB; i++){
    vec2 d = (p - uBlobA[i].xy) / uBlobA[i].zw;
    neb += uBlobC[i] * exp(-0.5 * dot(d, d));
  }
  float cl = fbm(p * uNeb.y + vec2(uT * uNeb.z * uNeb.y, 0.0));
  neb *= 1.0 + uNeb.x * (cl - 0.5) * 2.0;
  vec2 m = (p - uMask.xy) / uMask.zw;
  neb *= 1.0 - smoothstep(1.0 - uMaskSoft, 1.0, length(m));
  vec3 col = neb + uBlackLift;

  // ---- glow pools behind HUD elements ---------------------------------------
  for (int i = 0; i < ${GLOW_POOLS.length}; i++){
    vec2 d = (p - uPools[i].xy) / uPools[i].z;
    col += uPoolCol[i] * uPools[i].w * exp(-dot(d, d));
  }

  // ---- planet ---------------------------------------------------------------
  vec2 dq = (p - uPC) / uPR;
  float pr = length(dq);
  float disc = (1.0 - smoothstep(1.0 - aa / uPR, 1.0 + aa / uPR, pr)) * uPAlpha;
  if (disc > 0.0){
    float z = sqrt(max(0.0, 1.0 - pr * pr));
    vec3 n = vec3(dq.x, -dq.y, z);
    float cs = cos(uSpin), sn = sin(uSpin);
    vec3 ns = vec3(cs * n.x + sn * n.z, n.y, -sn * n.x + cs * n.z);
    float surf = fbm3(ns * uPlanetLook.w);
    float surf2 = fbm3(ns * uPlanetLook.w * 2.7 + 5.0);
    // wrapped light: the lit side covers most of the disc, the terminator sits on the left
    float shade = uPlanetLook.x + pow(clamp((dot(n, normalize(uLight)) + 0.15) / 1.15, 0.0, 1.0), 1.7);
    vec3 pc = mix(uPDeep, uPBase, smoothstep(0.05, 0.45, surf) * 0.6 + 0.4);
    pc = mix(pc, uPLight, smoothstep(0.5, 0.85, surf2 * 0.6 + surf * 0.5) * clamp(shade, 0.0, 1.0));
    pc *= shade * mix(uPlanetLook.y, uPlanetLook.z, uPLit);
    pc *= mix(vec3(0.8, 0.72, 1.25), vec3(1.0), uPLit);   // before the light-up: royal blue, leaning violet
    pc += uPLight * 0.25 * smoothstep(0.66, 0.85, fbm3(ns * uPlanetLook.w * 4.0 + 2.0)) * clamp(shade - 0.2, 0.0, 1.0); // bright streaks
    pc *= mix(uLimb, 1.0, sqrt(z));                     // limb darkening (3D read)
    pc += uPLight * pow(1.0 - z, 4.0) * uPlanetLook2.x * clamp(shade, 0.2, 1.0);
    // ink splash and dark core (screen-space decal)
    if (uSplash > 0.0){
      float fib, fib2;
      float a = ink(p - uSC, uSR, uSplash, 1.0, aa, fib);
      vec3 sc = mix(uPSplash, mix(uPSplash, uPSplash * 1.6, 0.5), uPlanetLook2.y * fib);
      pc = mix(pc, sc, a * 0.96);
      float c = ink(p - uCC, uCR, smoothstep(0.15, 0.8, uSplash), 7.0, aa * 6.0, fib2);
      pc = mix(pc, uPCore, c);
    }
    col = mix(col, pc, disc);
  }
  {
    float ad = max(0.0, length(p - uPC) - uPR);
    col += lin3(uPLight) * uAtmo.x * uPAlpha * (0.4 + 0.6 * uPLit) * exp(-ad / uAtmo.y) * (1.0 - step(length(p - uPC), uPR) * 0.0) * step(uPR, length(p - uPC));
  }
  // wisps outside the planet
  if (uSplash > 0.0){
    for (int i = 0; i < NW; i++){
      float fib;
      float a = ink(p - uWisps[i].xy, uWisps[i].z, uSplash, uWisps[i].w, aa * 14.0, fib);
      col = mix(col, uPSplash * (0.75 + 0.45 * fib), a * 0.55);
    }
  }

  // ---- diamond ink -----------------------------------------------------------
  if (uDGrow > 0.0){
    vec2 q = p - uDC;
    float r = length(q) + 1e-4;
    float dd = abs(q.x) + abs(q.y);
    float e = (dd - uDH) / uDLook.x;              // 0 on the outline, 1 at full reach
    float ang = atan(q.y, q.x);
    float n1 = fbm(q * 0.045 + 4.0 + vec2(uT * 0.025, uT * 0.012));
    float n2 = fbm(q * 0.13 + 9.0);
    float side = 0.35 * uDGrow * smoothstep(8.0, -24.0, q.y) - 1.3 * smoothstep(-6.0, 14.0, q.y) * smoothstep(6.0, -14.0, q.x);
    float field = uDGrow * (0.3 + 6.0 * (n1 - 0.5)) - e + (0.3 + 0.5 * (1.0 - uDGrow)) * (n2 - 0.5) - 0.3 * (1.0 - uDGrow) + side;
    float streak = vnoise(vec2(ang * 60.0, dd * 0.06)) * 0.65 + vnoise(vec2(ang * 130.0, 2.0)) * 0.35;
    float px = 0.8 / uS / uDLook.x;
    float a = smoothstep(-px - 0.06, px + 0.02, field);
    a = max(a, smoothstep(-0.1, 0.0, field + 0.08 * (streak - 0.5)) * mix(0.5, 0.9, streak));
    a *= mix(smoothstep(uDH - 4.0, uDH - 1.5, dd), 1.0, uDFill * smoothstep(0.0, 0.6, n1 + 0.15)); // inside fills in later, patchily
    a *= 1.0 - smoothstep(60.0, 64.0, r);
    float fib = vnoise(vec2(ang * 30.0, dd * 0.15)) * 0.7 + 0.3 * vnoise(q * 0.3);
    vec3 dc = uDCol * (1.0 - uDLook.y * 0.5 + uDLook.y * fib);
    col = mix(col, dc, a * uDLook.z);
  }

  // ---- flare -----------------------------------------------------------------
  if (uFlare > 0.0){
    float r2 = dot(p - uFC, p - uFC);
    vec2 fq = p - uFC;
    float fa = atan(fq.y, fq.x);
    float star = 1.0 + 0.12 * (vnoise(vec2(fa * 7.0, 1.0)) - 0.5);
    col += uFCore * uFGain.x * uFlare * exp(-r2 / (uFSize.x * uFSize.x * star * star));
    // a few cyan specks drifting out of the burst
    for (int i = 0; i < 7; i++){
      float fi = float(i);
      vec2 sp = uFC + vec2(-9.0, 12.0) + vec2(cos(fi * 2.4 + 1.1), sin(fi * 2.4 + 1.1)) * (6.0 + 12.0 * fract(fi * 0.618));
      float sd = dot(p - sp, p - sp);
      col += vec3(0.05, 0.4, 0.85) * min(1.0, uFlare * 2.0) * 1.6 * exp(-sd / 1.6);
    }
    col += uFHalo * uFGain.y * uFlare * exp(-r2 / (uFSize.y * uFSize.y));
    col += uFHalo * uFGain.z * uFlare * exp(-r2 / (uFSize.z * uFSize.z));
  }

  // ---- HUD (premultiplied, sRGB) + glow ---------------------------------------
  vec2 uv = fc / uRes;
  vec4 h = texture(uHud, uv);
  if (h.a > 0.0){
    vec3 hl = toLin(h.rgb / h.a);
    col = col * (1.0 - h.a) + hl * h.a;
  }
  vec4 g1 = texture(uGlow1, uv);
  vec4 g2 = texture(uGlow2, uv);
  col += toLin(g1.rgb) * uGlowAmt.x + toLin(g2.rgb) * uGlowAmt.y;

  vec3 s = toSrgb(col);
  float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float gn = hash(vec3(fc, uFrame)) + hash(vec3(fc + 17.0, uFrame + 3.0)) - 1.0;
  s += gn * uGrain * smoothstep(0.01, 0.1, l);
  float dth = (hash(vec3(fc * 1.37, uFrame * 0.71 + 5.0)) - hash(vec3(fc * 0.91 + 3.0, uFrame + 11.0))) * uDither;
  s += dth * step(0.6 / 255.0, max(max(s.r, s.g), s.b));
  outColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

type GLState = {
  gl: WebGL2RenderingContext;
  loc: (n: string) => WebGLUniformLocation | null;
  tex: WebGLTexture[];
};

const initGL = (canvas: HTMLCanvasElement): GLState => {
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false, alpha: false });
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
  const tex = [0, 1, 2].map((i) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  });
  gl.uniform1i(loc("uHud"), 0);
  gl.uniform1i(loc("uGlow1"), 1);
  gl.uniform1i(loc("uGlow2"), 2);
  return { gl, loc, tex };
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (t: number, s: Span) => clamp01((t - s[0]) / (s[1] - s[0]));
const smooth = (x: number) => x * x * (3 - 2 * x);

/** flare envelope: fast rise to the peak, slower fall */
const flareEnv = (t: number) => {
  const [a, b] = FLARE.span;
  if (t <= a || t >= b) return 0;
  if (t < FLARE.peak) return smooth((t - a) / (FLARE.peak - a));
  return Math.pow(1 - (t - FLARE.peak) / (b - FLARE.peak), 2);
};

const mat3 = (m: number[], c: number[]) => [
  Math.max(0, m[0] * c[0] + m[1] * c[1] + m[2] * c[2]),
  Math.max(0, m[3] * c[0] + m[4] * c[1] + m[5] * c[2]),
  Math.max(0, m[6] * c[0] + m[7] * c[1] + m[8] * c[2]),
];

export const HudPlanet: React.FC<{ variant: "v1" | "v2"; frameOverride?: number }> = ({ variant, frameOverride }) => {
  const frame = useCurrentFrame();
  const f = frameOverride ?? frame;
  const t = f / FPS;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GLState | null>(null);
  const layersRef = useRef<HTMLCanvasElement[] | null>(null);
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);
  const pal: Palette = variant === "v1" ? PALETTE_V1 : PALETTE_V2;

  useLayoutEffect(() => {
    const S = bw / DESIGN.w;
    const oy = (bh - DESIGN.h * S) / 2;
    // ---- HUD layers (Canvas2D, offscreen) ----
    if (!layersRef.current) {
      layersRef.current = [0, 1, 2, 3].map(() => document.createElement("canvas"));
    }
    const [crisp, hud, g1, g2] = layersRef.current;
    crisp.width = bw;
    crisp.height = bh;
    const cctx = crisp.getContext("2d")!;
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, bw, bh);
    cctx.setTransform(S, 0, 0, S, 0, oy);
    drawHud(cctx, t, pal);
    // lens softness: the reference HUD is slightly soft
    hud.width = bw;
    hud.height = bh;
    const hctx = hud.getContext("2d")!;
    hctx.clearRect(0, 0, bw, bh);
    hctx.filter = `blur(${(LOOK.hudSoft * S).toFixed(3)}px)`;
    hctx.drawImage(crisp, 0, 0);
    hctx.filter = "none";
    // blend a little of the crisp layer back in (fine control of sharpness)
    hctx.globalAlpha = LOOK.hudCrisp;
    hctx.drawImage(crisp, 0, 0);
    hctx.globalAlpha = 1;
    const glow = (c: HTMLCanvasElement, div: number, blurUnits: number) => {
      c.width = Math.round(bw / div);
      c.height = Math.round(bh / div);
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.filter = `blur(${((blurUnits * S) / div).toFixed(3)}px)`;
      ctx.drawImage(hud, 0, 0, c.width, c.height);
      ctx.filter = "none";
    };
    glow(g1, 2, LOOK.glowTight.blur);
    glow(g2, 4, LOOK.glowWide.blur);

    // ---- GL ----
    const canvas = canvasRef.current!;
    if (!stateRef.current) stateRef.current = initGL(canvas);
    const { gl, loc, tex } = stateRef.current;
    gl.viewport(0, 0, bw, bh);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [hud, g1, g2].forEach((c, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    });
    gl.uniform2f(loc("uRes"), bw, bh);
    gl.uniform1f(loc("uS"), S);
    gl.uniform1f(loc("uOy"), oy);
    gl.uniform1f(loc("uT"), t);
    gl.uniform1f(loc("uFrame"), f);
    // nebula
    const A = new Float32Array(NB * 4);
    const C = new Float32Array(NB * 3);
    NEBULA_BLOBS.forEach((b, i) => {
      A.set([b[0], b[1], b[2], b[3]], i * 4);
      C.set(mat3(pal.nebulaMatrix, [b[4], b[5], b[6]]).map((v) => v * LOOK.nebulaGain), i * 3);
    });
    gl.uniform4fv(loc("uBlobA"), A);
    gl.uniform3fv(loc("uBlobC"), C);
    gl.uniform4f(loc("uMask"), LOOK.mask.cx, LOOK.mask.cy, LOOK.mask.rx, LOOK.mask.ry);
    gl.uniform1f(loc("uMaskSoft"), LOOK.mask.soft);
    gl.uniform3f(loc("uNeb"), LOOK.nebulaNoise, LOOK.nebulaNoiseScale, LOOK.nebulaDrift);
    // planet
    gl.uniform2fv(loc("uPC"), PLANET.centre);
    gl.uniform1f(loc("uPR"), PLANET.radius);
    gl.uniform1f(loc("uPAlpha"), smooth(ramp(t, PLANET.darkIn)));
    gl.uniform1f(loc("uPLit"), smooth(ramp(t, PLANET.lightUp)));
    gl.uniform1f(loc("uSplash"), 1 - Math.pow(1 - ramp(t, PLANET.lightUp), 3) + (t > PLANET.lightUp[1] ? 0.04 * Math.min(1, (t - PLANET.lightUp[1]) / 12) : 0));
    gl.uniform1f(loc("uSpin"), (t * PLANET.spinDegPerSec * Math.PI) / 180);
    gl.uniform2fv(loc("uSC"), PLANET.splashCentre);
    gl.uniform1f(loc("uSR"), PLANET.splashRadius);
    gl.uniform2fv(loc("uCC"), PLANET.coreCentre);
    gl.uniform1f(loc("uCR"), PLANET.coreRadius);
    gl.uniform3fv(loc("uPDeep"), lin(pal.planetDeep));
    gl.uniform3fv(loc("uPBase"), lin(pal.planetBase));
    gl.uniform3fv(loc("uPLight"), lin(pal.planetLight));
    gl.uniform3fv(loc("uPSplash"), lin(pal.planetSplash));
    gl.uniform3fv(loc("uPCore"), lin(pal.planetCore));
    gl.uniform3fv(loc("uLight"), LOOK.planet.light);
    gl.uniform4f(loc("uPlanetLook"), LOOK.planet.ambient, LOOK.planet.exposureDark, LOOK.planet.exposureLit, LOOK.planet.surfaceScale);
    gl.uniform2f(loc("uPlanetLook2"), LOOK.planet.rimGlow, LOOK.planet.splashFibre);
    gl.uniform4fv(loc("uWisps"), new Float32Array(WISPS.flat()));
    // diamond
    gl.uniform2fv(loc("uDC"), DIAMOND.centre);
    gl.uniform1f(loc("uDH"), DIAMOND.halfDiag);
    gl.uniform1f(loc("uDGrow"), Math.pow(ramp(t, DIAMOND.splash), 1.6));
    gl.uniform1f(loc("uDFill"), ramp(t, DIAMOND.fill));
    gl.uniform3fv(loc("uDCol"), lin(pal.diamondSplash));
    gl.uniform3f(loc("uDLook"), LOOK.diamondSplash.reach, LOOK.diamondSplash.fibre, LOOK.diamondSplash.alpha);
    // flare
    gl.uniform2fv(loc("uFC"), FLARE.centre);
    gl.uniform1f(loc("uFlare"), flareEnv(t));
    gl.uniform3fv(loc("uFCore"), lin(pal.flareCore));
    gl.uniform3fv(loc("uFHalo"), lin(pal.flareHalo));
    gl.uniform3f(loc("uFSize"), LOOK.flare.core, LOOK.flare.halo, LOOK.flare.wide);
    gl.uniform3f(loc("uFGain"), LOOK.flare.coreGain, LOOK.flare.haloGain, LOOK.flare.wideGain);
    gl.uniform2f(loc("uGlowAmt"), LOOK.glowTight.amount, LOOK.glowWide.amount);
    gl.uniform1f(loc("uGrain"), LOOK.grain);
    gl.uniform3fv(loc("uBlackLift"), LOOK.blackLift);
    gl.uniform1f(loc("uLimb"), LOOK.planet.limb);
    const pools = new Float32Array(GLOW_POOLS.length * 4);
    const poolCol = new Float32Array(GLOW_POOLS.length * 3);
    GLOW_POOLS.forEach((g, i) => {
      pools.set([g.at[0], g.at[1], g.r, g.amount * LOOK.poolGain * smooth(ramp(t, g.span))], i * 4);
      poolCol.set(lin(g.color === "accent" ? pal.accent : g.color === "line" ? pal.line : pal.diamondSplash), i * 3);
    });
    gl.uniform4fv(loc("uPools"), pools);
    gl.uniform3fv(loc("uPoolCol"), poolCol);
    gl.uniform2f(loc("uAtmo"), LOOK.planet.atmosphere, LOOK.planet.atmosphereWidth);
    gl.uniform1f(loc("uDither"), LOOK.dither);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }, [t, f, bw, bh, pal]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
