// Minimal deterministic WebGL 2 pipeline for the bulb wall:
//   bulb pass (half-float HDR) → 6-level bloom (down / up) → composite
//   (exposure, tone curve, vignette, grain, dither) → canvas.
// No render loop: render() is called once per Remotion frame.
import {BULB_RADIUS, CELL_H, CELL_W, COLS, HEIGHT, ROWS, WIDTH} from "./config";
import {LOOK, Palette} from "./look";
import {BULB_PARAMS} from "./patterns";

const VS = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BULB_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uPr;
uniform sampler2D uData;
uniform sampler2D uParams;
uniform vec3 uLit, uCore, uOffStreak, uOffDisc, uBacking, uGlint;
uniform float uFill, uStreakSharp, uFlashFill, uHaloNear, uHaloFalloff;
uniform vec3 uHaloNearCol;
uniform float uLitRim;
uniform vec3 uRimCol, uDimCol;
uniform float uLitIntensity, uHotspot, uLitStreak, uOffGain, uOffAmb, uEdge, uGlintStrength, uGlintLen, uRadius;
uniform vec2 uCell;
out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPr;   // 4K pixel space, y down
  ivec2 cell = ivec2(floor(p / uCell));
  vec3 col = uBacking;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      ivec2 cc = cell + ivec2(dx, dy);
      if (cc.x < 0 || cc.y < 0 || cc.x >= ${COLS} || cc.y >= ${ROWS}) continue;
      vec4 d = texelFetch(uData, cc, 0);
      vec4 prm = texelFetch(uParams, cc, 0);
      vec2 ctr = (vec2(cc) + 0.5) * uCell;
      vec2 q = (p - ctr) / uRadius;
      float r = length(q);
      float b = d.r;
      // star glint (may reach into neighbouring cells)
      if (d.b > 0.001) {
        float L = uGlintLen;
        float ax = abs(q.x), ay = abs(q.y);
        float star = exp(-ay * 26.0) * exp(-ax * 2.2 / L) + exp(-ax * 26.0) * exp(-ay * 2.2 / L);
        vec2 qd = vec2(q.x + q.y, q.x - q.y) * 0.7071;
        star += 0.35 * (exp(-abs(qd.y) * 30.0) * exp(-abs(qd.x) * 3.5 / L) + exp(-abs(qd.x) * 30.0) * exp(-abs(qd.y) * 3.5 / L));
        col += uGlint * star * d.b * uGlintStrength;
      }
      // near-field halo: warm light spilling into the gaps; small for a lit bulb,
      // floods the gaps when the bulb is over-driven by a flash (b > 1)
      float over = smoothstep(0.9, 1.35, b);
      float haloAmt = uHaloNear * (0.25 * b * b + 2.0 * over);
      col += uHaloNearCol * haloAmt * exp(-pow(max(r - 0.85, 0.0), 2.0) * uHaloFalloff);
      if (r > 1.4) continue;
      vec2 dir = vec2(cos(prm.x), sin(prm.x));
      vec2 nrm = vec2(-dir.y, dir.x);
      float u = dot(q, nrm);
      float v = dot(q, dir);
      float warmS = smoothstep(0.35, 0.9, b);
      // irregular scratch-like streaks: jittered spacing, uneven brightness
      float uu = u * prm.y * 0.5 + prm.z + 0.06 * sin(v * 3.1 + prm.z * 17.0);
      float lineId = floor(uu + 0.5);
      float s = 0.5 + 0.5 * cos(6.28318 * uu);
      float sharp = uStreakSharp * (0.7 + 0.9 * h21(vec2(lineId, prm.z * 9.0)));
      float streak = pow(s, sharp);
      float brk = 0.5 + 0.5 * sin(v * (5.0 + 6.0 * h21(vec2(lineId, prm.z))) + h21(vec2(prm.z, lineId)) * 30.0);
      streak *= mix(0.25, 1.0, brk) * (0.3 + 1.1 * h21(vec2(lineId * 1.7, prm.w)));
      float disc = smoothstep(1.0, 1.0 - uEdge, r);
      // unlit: near-black disc; streaks only catch light from lit neighbours
      vec3 off = uOffDisc * disc + uOffStreak * streak * disc * prm.w * (uOffGain + uOffAmb * d.g * d.g) * (1.0 - 0.3 * r);
      // lit: dim bulbs glow cool silver-lavender along their streaks, bright bulbs
      // turn warm cream with a white-hot clipped core and an amber rim
      float warm = smoothstep(0.35, 0.9, b);
      vec3 face = mix(uDimCol, uLit, warm);
      float discL = smoothstep(uLitRim + 0.15 * over, 1.0 - uEdge * 2.4, r);
      float fill = uFill * smoothstep(0.3, 1.0, b) + uFlashFill * smoothstep(0.75, 1.05, b);
      vec3 lit = face * discL * (streak * uLitStreak + fill);
      lit += uCore * uHotspot * exp(-r * r * 3.0) * discL * smoothstep(0.45, 1.0, b);
      lit += uRimCol * smoothstep(0.55, 0.95, r) * discL * warm * 0.35;
      lit *= uLitIntensity * b * (0.82 + 0.3 * h21(vec2(prm.w, prm.z)));
      float on = smoothstep(0.08, 0.6, b);
      col += off * (1.0 - on) + lit;
    }
  }
  o = vec4(col, 1.0);
}`;

const DOWN_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDstRes;
uniform float uThresh, uKnee;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uDstRes;
  vec2 t = 1.0 / uDstRes;
  vec3 a = texture(uSrc, uv + t * vec2(-1.0, 1.0)).rgb;
  vec3 b = texture(uSrc, uv + t * vec2(0.0, 1.0)).rgb;
  vec3 c = texture(uSrc, uv + t * vec2(1.0, 1.0)).rgb;
  vec3 d = texture(uSrc, uv + t * vec2(-1.0, 0.0)).rgb;
  vec3 e = texture(uSrc, uv).rgb;
  vec3 f = texture(uSrc, uv + t * vec2(1.0, 0.0)).rgb;
  vec3 g = texture(uSrc, uv + t * vec2(-1.0, -1.0)).rgb;
  vec3 h = texture(uSrc, uv + t * vec2(0.0, -1.0)).rgb;
  vec3 i = texture(uSrc, uv + t * vec2(1.0, -1.0)).rgb;
  vec3 j = texture(uSrc, uv + t * vec2(-0.5, 0.5)).rgb;
  vec3 k = texture(uSrc, uv + t * vec2(0.5, 0.5)).rgb;
  vec3 l = texture(uSrc, uv + t * vec2(-0.5, -0.5)).rgb;
  vec3 m = texture(uSrc, uv + t * vec2(0.5, -0.5)).rgb;
  vec3 r = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  // soft threshold (first level only): only bright light blooms
  if (uThresh >= 0.0) {
  float br = max(r.r, max(r.g, r.b));
  float soft = clamp(br - uThresh + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  r *= max(soft, br - uThresh) / max(br, 1e-4);
  }
  o = vec4(r, 1.0);
}`;

const UP_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDstRes;
uniform vec2 uSrcRes;
uniform float uScale;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uDstRes;
  vec2 t = 1.0 / uSrcRes;
  vec3 r = texture(uSrc, uv).rgb * 4.0;
  r += (texture(uSrc, uv + t * vec2(1, 0)).rgb + texture(uSrc, uv + t * vec2(-1, 0)).rgb + texture(uSrc, uv + t * vec2(0, 1)).rgb + texture(uSrc, uv + t * vec2(0, -1)).rgb) * 2.0;
  r += texture(uSrc, uv + t * vec2(1, 1)).rgb + texture(uSrc, uv + t * vec2(-1, 1)).rgb + texture(uSrc, uv + t * vec2(1, -1)).rgb + texture(uSrc, uv + t * vec2(-1, -1)).rgb;
  o = vec4(r / 16.0 * uScale, 1.0);
}`;

const COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uHdr;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uPr;
uniform float uExposure, uBloomStrength, uVignette, uGrain, uFrame;
uniform vec3 uHaloMul;
out vec4 o;
float hash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 toSrgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uHdr, uv).rgb + uBloomStrength * texture(uBloom, uv).rgb * uHaloMul;
  c *= uExposure;
  c = 1.0 - exp(-c);                     // soft exponential shoulder (light-like)
  vec2 v = (uv - 0.5) * vec2(1.0, 0.82);
  c *= 1.0 - uVignette * smoothstep(0.18, 0.62, length(v));
  vec3 s = toSrgb(clamp(c, 0.0, 1.0));
  // film grain on a 2-px (4K) cell, faded out in pure black
  vec2 p4 = floor(vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPr / 2.0);
  float g1 = hash(vec3(p4, uFrame)), g2 = hash(vec3(p4 + 17.0, uFrame + 3.0));
  float gauss = sqrt(-2.0 * log(max(g1, 1e-4))) * cos(6.28318 * g2);
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s += gauss * uGrain / 255.0 * smoothstep(0.0, 0.04, lum);
  // ±1/255 triangular dither against banding
  float d = hash(vec3(gl_FragCoord.xy, uFrame + 7.0)) + hash(vec3(gl_FragCoord.yx + 3.0, uFrame + 11.0)) - 1.0;
  s += d / 255.0;
  o = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

function hexToLinear(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
}

type RT = {fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number};

export class LedRenderer {
  gl: WebGL2RenderingContext;
  progs: Record<string, WebGLProgram> = {};
  hdr!: RT;
  bloom: RT[] = [];
  dataTex: WebGLTexture;
  paramTex: WebGLTexture;
  w: number;
  h: number;
  pr: number;

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
    });
    if (!gl) throw new Error("WebGL 2 not available");
    this.gl = gl;
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("EXT_color_buffer_float missing");
    this.w = canvas.width;
    this.h = canvas.height;
    this.pr = this.w / WIDTH;
    this.progs.bulb = this.program(BULB_FS);
    this.progs.down = this.program(DOWN_FS);
    this.progs.up = this.program(UP_FS);
    this.progs.comp = this.program(COMP_FS);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.hdr = this.rt(this.w, this.h);
    // bloom chain at fixed absolute sizes → identical bloom radius at any render scale
    let bw = WIDTH / 2;
    let bh = HEIGHT / 2;
    for (let i = 0; i < 6; i++) {
      this.bloom.push(this.rt(Math.round(bw), Math.round(bh)));
      bw /= 2;
      bh /= 2;
    }
    this.dataTex = this.floatTex(COLS, ROWS, null);
    this.paramTex = this.floatTex(COLS, ROWS, BULB_PARAMS);
  }

  program(fs: string) {
    const gl = this.gl;
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    return p;
  }

  rt(w: number, h: number): RT {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return {fb, tex, w, h};
  }

  floatTex(w: number, h: number, data: Float32Array | null) {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return tex;
  }

  draw(prog: WebGLProgram, target: RT | null, uniforms: (set: Setter) => void) {
    const gl = this.gl;
    gl.useProgram(prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let unit = 0;
    const set: Setter = (name, v) => {
      const loc = gl.getUniformLocation(prog, name);
      if (loc === null) return;
      if (v instanceof WebGLTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(loc, unit++);
      } else if (typeof v === "number") gl.uniform1f(loc, v);
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else gl.uniform3f(loc, v[0], v[1], v[2]);
    };
    uniforms(set);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(data: Float32Array, palette: Palette, frame: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.dataTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.FLOAT, data);
    gl.disable(gl.BLEND);
    const P = {
      lit: hexToLinear(palette.lit),
      core: hexToLinear(palette.core),
      offStreak: hexToLinear(palette.offStreak),
      offDisc: hexToLinear(palette.offDisc),
      backing: hexToLinear(palette.backing),
      glint: hexToLinear(palette.glint),
      halo: hexToLinear(palette.halo),
    };
    this.draw(this.progs.bulb, this.hdr, (s) => {
      s("uRes", [this.w, this.h]);
      s("uPr", this.pr);
      s("uData", this.dataTex);
      s("uParams", this.paramTex);
      s("uLit", P.lit);
      s("uCore", P.core);
      s("uOffStreak", P.offStreak);
      s("uOffDisc", P.offDisc);
      s("uBacking", P.backing);
      s("uGlint", P.glint);
      s("uLitIntensity", LOOK.litIntensity);
      s("uHotspot", LOOK.hotspot);
      s("uFill", LOOK.litFill);
      s("uLitRim", LOOK.litRim);
      s("uRimCol", hexToLinear(palette.rim));
      s("uDimCol", hexToLinear(palette.dim));
      s("uHaloNear", LOOK.haloNear);
      s("uHaloFalloff", LOOK.haloFalloff);
      s("uHaloNearCol", P.halo);
      s("uFlashFill", LOOK.flashFill);
      s("uStreakSharp", LOOK.streakSharpness);
      s("uLitStreak", LOOK.litStreakContrast);
      s("uOffGain", LOOK.offStreakGain);
      s("uOffAmb", LOOK.offAmbientGain);
      s("uEdge", LOOK.edgeSoftness);
      s("uGlintStrength", LOOK.glintStrength);
      s("uGlintLen", LOOK.glintLength);
      s("uRadius", BULB_RADIUS);
      s("uCell", [CELL_W, CELL_H]);
    });
    // bloom: downsample chain
    let src: RT = this.hdr;
    let first = true;
    for (const dst of this.bloom) {
      this.draw(this.progs.down, dst, (s) => {
        s("uSrc", src.tex);
        s("uDstRes", [dst.w, dst.h]);
        s("uThresh", first ? LOOK.bloomThreshold : -1);
        s("uKnee", first ? LOOK.bloomKnee : 0.5);
      });
      first = false;
      src = dst;
    }
    // upsample chain: level_i = w_i * level_i + tent(level_{i+1}); the coarsest level is
    // weighted on its first read, so the result is sum_i w_i * level_i
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    for (let i = this.bloom.length - 2; i >= 0; i--) {
      const dst = this.bloom[i];
      const from = this.bloom[i + 1];
      gl.blendColor(0, 0, 0, LOOK.bloomWeights[i]);
      gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA);
      this.draw(this.progs.up, dst, (s) => {
        s("uSrc", from.tex);
        s("uDstRes", [dst.w, dst.h]);
        s("uSrcRes", [from.w, from.h]);
        s("uScale", i === this.bloom.length - 2 ? LOOK.bloomWeights[i + 1] : 1);
      });
    }
    gl.disable(gl.BLEND);
    const haloMul = P.halo.map((v, i) => v / Math.max(P.lit[i], 1e-4)) as [number, number, number];
    this.draw(this.progs.comp, null, (s) => {
      s("uHdr", this.hdr.tex);
      s("uBloom", this.bloom[0].tex);
      s("uRes", [this.w, this.h]);
      s("uPr", this.pr);
      s("uExposure", LOOK.exposure);
      s("uBloomStrength", LOOK.bloomStrength);
      s("uVignette", LOOK.vignette);
      s("uGrain", LOOK.grain);
      s("uFrame", frame);
      s("uHaloMul", haloMul);
    });
    gl.finish();
  }
}

type Setter = (name: string, v: number | number[] | WebGLTexture) => void;
