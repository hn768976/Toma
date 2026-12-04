import { LOOK } from "../look";
import { REF } from "../config";
import { SHADER_SEED } from "../chart/random";
import { GLSL_HASH, program, Program, quad, target, Target } from "./glUtils";

const DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel; // texel of the source
void main() {
  // 2x2 box downsample (4 bilinear taps = 16 texels, smooth)
  vec2 d = uTexel * 0.5;
  o = 0.25 * (texture(uSrc, vUv + vec2(-d.x,-d.y)) + texture(uSrc, vUv + vec2(d.x,-d.y))
            + texture(uSrc, vUv + vec2(-d.x, d.y)) + texture(uSrc, vUv + vec2(d.x, d.y)));
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir; uniform float uSigma;
void main() {
  float s = max(uSigma, 0.3);
  int r = int(ceil(3.0 * s));
  vec4 acc = vec4(0.0); float wsum = 0.0;
  for (int i = -40; i <= 40; i++) {
    if (i < -r || i > r) continue;
    float w = exp(-float(i*i) / (2.0*s*s));
    acc += w * texture(uSrc, vUv + uDir * float(i));
    wsum += w;
  }
  o = acc / wsum;
}`;

const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uWhite, uGreen;
uniform sampler2D uGW0, uGW1, uGW2, uGW3, uGG0, uGG1;
uniform vec4 uWW; uniform vec2 uWG;
uniform vec3 uTintW, uTintG;
uniform vec2 uRes; uniform float uRefPx; // device px per reference px (vertical)
uniform vec3 uBgCentre, uBgFloor; uniform vec4 uBgShape; uniform float uBgPow;
uniform vec4 uTex; // streakAmount, streakRow, streakLength, rowBlend
uniform vec3 uScan; // period, amount (background), amount (over strokes)
uniform float uFrame, uGrain, uDither, uExposure, uSeed;
uniform vec2 uGrainC; // coarse grain: amount (1/255), cell size (reference px)
${GLSL_HASH}
float vnoise1(float x, float row) {
  float i = floor(x); float f = fract(x);
  float a = hash01(uvec3(uint(int(i) + 4096), uint(int(row) + 8192), 17u));
  float b = hash01(uvec3(uint(int(i) + 4097), uint(int(row) + 8192), 17u));
  f = f*f*(3.0-2.0*f);
  return mix(a, b, f);
}
float streaks(vec2 refp) {
  // brushed horizontal streak texture: per-row smooth noise along x, rows blended smoothly
  float rowF = refp.y / uTex.y;
  // rows centred on integers; blend width uTex.w around each row boundary
  float rc = rowF - 0.5;
  float r0 = floor(rc);
  float fr = smoothstep(0.5 - 0.5 * uTex.w, 0.5 + 0.5 * uTex.w, fract(rc));
  float xs = refp.x / (uTex.z * ${REF.width.toFixed(1)});
  float n0 = vnoise1(xs + hash01(uvec3(uint(int(r0)+5000), 3u, 9u)) * 50.0, r0) * 0.7
           + vnoise1(xs * 3.1 + 13.0, r0 + 777.0) * 0.3;
  float n1 = vnoise1(xs + hash01(uvec3(uint(int(r0+1.0)+5000), 3u, 9u)) * 50.0, r0 + 1.0) * 0.7
           + vnoise1(xs * 3.1 + 13.0, r0 + 778.0) * 0.3;
  return mix(n0, n1, fr) * 2.0 - 1.0;
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;           // device px, y down
  vec2 refp = px / uRefPx;                               // reference px (approx. square)
  vec2 uv = (px - 0.5 * uRes) / uRes.y;                  // frame-height units, centred
  // background "screen" light
  float r = length((uv - uBgShape.xy) / uBgShape.zw);
  float e = exp(-pow(r, uBgPow));
  vec3 bg = uBgFloor + uBgCentre * e;
  float tex = 1.0 + uTex.x * streaks(refp) + uScan.y * cos(6.2831853 * refp.y / uScan.x);
  bg *= tex;
  // glows
  vec3 gw = uWW.x * texture(uGW0, vUv).rgb + uWW.y * texture(uGW1, vUv).rgb
          + uWW.z * texture(uGW2, vUv).rgb + uWW.w * texture(uGW3, vUv).rgb;
  vec3 gg = uWG.x * texture(uGG0, vUv).rgb + uWG.y * texture(uGG1, vUv).rgb;
  vec3 col = bg + gw * uTintW + gg * uTintG;
  // crisp layers composited "over"
  vec4 w = texture(uWhite, vUv);
  vec4 g = texture(uGreen, vUv);
  col = col * (1.0 - w.a) + w.rgb + gw * uTintW * w.a * 0.0;
  col = col * (1.0 - g.a) + g.rgb;
  // interlace scanlines also modulate the strokes and glows
  col *= 1.0 + uScan.z * cos(6.2831853 * refp.y / uScan.x);
  col *= uExposure;
  // animated grain (hash of pixel and frame), faded out in pure black
  uvec3 key = uvec3(uvec2(px), uint(uFrame) + uint(uSeed * 10.0));
  float lumv = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float fade = smoothstep(0.0, 0.02, lumv);
  float gn = (hash01(key) - 0.5) * uGrain / 255.0 * fade;
  // coarse, compression-like grain on a reference-px grid (same look at any output size)
  uvec3 ckey = uvec3(uvec2(floor(refp / uGrainC.y) + 4096.0), uint(uFrame) + uint(uSeed * 10.0) + 13u);
  gn += (hash01(ckey) - 0.5) * uGrainC.x / 255.0 * fade;
  // ±1/255 triangular dither, never on pure black / pure white
  float d = (hash01(key + uvec3(0u, 0u, 7919u)) + hash01(key + uvec3(0u, 0u, 104729u)) - 1.0) * uDither / 255.0;
  float keep = step(1.0/1024.0, max(col.r, max(col.g, col.b))) * (1.0 - step(0.9999, min(col.r, min(col.g, col.b))));
  col = col + vec3(gn) + vec3(d) * keep;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

type Chain = Target[];

export class ChartRenderer {
  gl: WebGL2RenderingContext;
  half: boolean;
  w = 0;
  h = 0;
  vao: WebGLVertexArrayObject;
  pDown: Program;
  pBlur: Program;
  pComp: Program;
  texWhite: WebGLTexture;
  texGreen: WebGLTexture;
  chainW: Chain = [];
  chainG: Chain = [];
  glowW: Target[] = [];
  glowG: Target[] = [];
  tmp: Map<string, Target> = new Map();

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
    });
    if (!gl) throw new Error("WebGL2 not available");
    this.gl = gl;
    this.half = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    this.vao = quad(gl);
    this.pDown = program(gl, DOWN);
    this.pBlur = program(gl, BLUR);
    this.pComp = program(gl, COMPOSITE);
    this.texWhite = this.layerTex();
    this.texGreen = this.layerTex();
  }

  private layerTex() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private getTmp(key: string, w: number, h: number) {
    const k = `${key}:${w}x${h}`;
    if (!this.tmp.has(k)) this.tmp.set(k, target(this.gl, w, h, this.half));
    return this.tmp.get(k)!;
  }

  private resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.gl.canvas.width = w;
    this.gl.canvas.height = h;
    const mk = () => {
      const c: Chain = [];
      let cw = w;
      let ch = h;
      for (let i = 0; i < 7; i++) {
        cw = Math.max(1, Math.ceil(cw / 2));
        ch = Math.max(1, Math.ceil(ch / 2));
        c.push(target(this.gl, cw, ch, this.half));
      }
      return c;
    };
    this.chainW = mk();
    this.chainG = mk();
  }

  private pass(p: Program, dst: Target | null, setup: () => void) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
    gl.useProgram(p.prog);
    setup();
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private bindTex(p: Program, name: string, unit: number, tex: WebGLTexture) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(p.u(name), unit);
  }

  private buildChain(src: WebGLTexture, chain: Chain) {
    let prevTex = src;
    let pw = this.w;
    let ph = this.h;
    for (const t of chain) {
      this.pass(this.pDown, t, () => {
        this.bindTex(this.pDown, "uSrc", 0, prevTex);
        this.gl.uniform2f(this.pDown.u("uTexel"), 1 / pw, 1 / ph);
      });
      prevTex = t.tex;
      pw = t.w;
      ph = t.h;
    }
  }

  /** Gaussian glow of sigma (device px) using the mip level where sigma ≈ 2–4 px. */
  private glow(chain: Chain, sigmaPx: number, key: string, aspect = 1): Target {
    let lvl = Math.floor(Math.log2(Math.max(sigmaPx, 1) / 5));
    lvl = Math.max(0, Math.min(chain.length - 1, lvl));
    const src = chain[lvl];
    const s = sigmaPx / Math.pow(2, lvl + 1);
    const a = this.getTmp(key + "a", src.w, src.h);
    const b = this.getTmp(key + "b", src.w, src.h);
    this.pass(this.pBlur, a, () => {
      this.bindTex(this.pBlur, "uSrc", 0, src.tex);
      this.gl.uniform2f(this.pBlur.u("uDir"), 1 / src.w, 0);
      this.gl.uniform1f(this.pBlur.u("uSigma"), s * aspect);
    });
    this.pass(this.pBlur, b, () => {
      this.bindTex(this.pBlur, "uSrc", 0, a.tex);
      this.gl.uniform2f(this.pBlur.u("uDir"), 0, 1 / src.h);
      this.gl.uniform1f(this.pBlur.u("uSigma"), s);
    });
    return b;
  }

  render(white: HTMLCanvasElement, green: HTMLCanvasElement, frame: number, zoom: number) {
    const gl = this.gl;
    const w = white.width;
    const h = white.height;
    this.resize(w, h);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, this.texWhite);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, white);
    gl.bindTexture(gl.TEXTURE_2D, this.texGreen);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, green);

    this.buildChain(this.texWhite, this.chainW);
    this.buildChain(this.texGreen, this.chainG);
    const refPx = h / REF.height;
    const gw = LOOK.glow.sigmas.map((s, i) =>
      this.glow(this.chainW, s * refPx * zoom, "w" + i, i === 0 ? 1 : LOOK.glow.aspect),
    );
    const softW = this.glow(this.chainW, LOOK.softness * refPx * zoom, "sw");
    const softG = this.glow(this.chainG, LOOK.softness * refPx * zoom, "sg");
    const gg = LOOK.lineGlow.sigmas.map((s, i) => this.glow(this.chainG, s * refPx * zoom, "g" + i));

    const p = this.pComp;
    this.pass(p, null, () => {
      this.bindTex(p, "uWhite", 0, LOOK.softness > 0 ? softW.tex : this.texWhite);
      this.bindTex(p, "uGreen", 1, LOOK.softness > 0 ? softG.tex : this.texGreen);
      ["uGW0", "uGW1", "uGW2", "uGW3"].forEach((n, i) => this.bindTex(p, n, 2 + i, gw[i].tex));
      ["uGG0", "uGG1"].forEach((n, i) => this.bindTex(p, n, 6 + i, gg[i].tex));
      const ww = LOOK.glow.weights;
      gl.uniform4f(p.u("uWW"), ww[0], ww[1], ww[2], ww[3]);
      gl.uniform2f(p.u("uWG"), LOOK.lineGlow.weights[0], LOOK.lineGlow.weights[1]);
      gl.uniform3fv(p.u("uTintW"), LOOK.glow.tint);
      gl.uniform3fv(p.u("uTintG"), LOOK.lineGlow.tint);
      gl.uniform2f(p.u("uRes"), w, h);
      gl.uniform1f(p.u("uRefPx"), refPx);
      const bg = LOOK.background;
      gl.uniform3fv(p.u("uBgCentre"), bg.centre);
      gl.uniform3fv(p.u("uBgFloor"), bg.floor);
      gl.uniform4f(p.u("uBgShape"), bg.cx, bg.cy, bg.sx, bg.sy);
      gl.uniform1f(p.u("uBgPow"), bg.power);
      const t = LOOK.texture;
      gl.uniform4f(p.u("uTex"), t.streakAmount, t.streakRow, t.streakLength, Math.max(1e-3, t.rowBlend));
      gl.uniform3f(p.u("uScan"), t.scanPeriod, t.scanAmount, t.scanOverStrokes);
      gl.uniform1f(p.u("uFrame"), frame);
      gl.uniform1f(p.u("uGrain"), LOOK.grainAnimated);
      gl.uniform2f(p.u("uGrainC"), LOOK.grainCoarse, LOOK.grainCell);
      gl.uniform1f(p.u("uDither"), LOOK.dither);
      gl.uniform1f(p.u("uExposure"), LOOK.exposure);
      gl.uniform1f(p.u("uSeed"), SHADER_SEED);
    });
    gl.finish();
  }
}
