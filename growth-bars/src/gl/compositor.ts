// WebGL 2 compositor: analytic background + Canvas2D scene layer + half-float
// bloom pyramid + soft clip + vignette + ±1/255 dither. Fully deterministic:
// no clocks, all inputs come from the caller.

import { look as defaultLook, Look } from "../look";

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const VS = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.,1.); }`;

const PREFILTER = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
void main(){
  // 4 bilinear taps = 16-texel box while halving
  vec4 c = 0.25*(texture(uSrc, vUv+uTexel*vec2(-1.,-1.))+texture(uSrc, vUv+uTexel*vec2(1.,-1.))
               +texture(uSrc, vUv+uTexel*vec2(-1.,1.))+texture(uSrc, vUv+uTexel*vec2(1.,1.)));
  float l = dot(c.rgb, vec3(0.2126,0.7152,0.0722));
  float soft = clamp((l - uThreshold + uKnee)/(2.*uKnee), 0., 1.);
  soft = soft*soft;
  float w = max(soft, step(uThreshold, l));
  o = vec4(c.rgb*w, 1.);
}`;

const DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel;
void main(){
  o = 0.25*(texture(uSrc, vUv+uTexel*vec2(-1.,-1.))+texture(uSrc, vUv+uTexel*vec2(1.,-1.))
          +texture(uSrc, vUv+uTexel*vec2(-1.,1.))+texture(uSrc, vUv+uTexel*vec2(1.,1.)));
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir;
void main(){
  // 9-tap gaussian (sigma ~ 2.6 texels) with linear-sampling offsets
  vec4 c = texture(uSrc, vUv)*0.2270270270;
  c += texture(uSrc, vUv+uDir*1.3846153846)*0.3162162162;
  c += texture(uSrc, vUv-uDir*1.3846153846)*0.3162162162;
  c += texture(uSrc, vUv+uDir*3.2307692308)*0.0702702703;
  c += texture(uSrc, vUv-uDir*3.2307692308)*0.0702702703;
  o = c;
}`;

const FINAL = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene; uniform sampler2D uSoft; uniform float uSoftness;
uniform sampler2D uB0; uniform sampler2D uB1; uniform sampler2D uB2; uniform sampler2D uB3; uniform sampler2D uB4;
uniform float uW[5];
uniform vec2 uRes; uniform float uSeed;
uniform vec3 cEdge, cTopEdge, cTopGlow, cHaze, cFloorC, cFloorE, cStreak, cTint;
uniform vec2 uTopC, uTopR, uHazeC, uHazeR;
uniform float uHazeS, uFloorTop, uFloorW;
uniform vec4 uStreak; // y, thickness, halo, haloStrength
uniform vec3 uStreak2; // centerX, width, intensity
uniform float uHot;
uniform vec2 uLayerScale, uLayerOffset; // screen uv -> bars-layer uv
uniform float uTintMix, uBloomStrength, uExposure, uKnee;
uniform vec3 uVig; // strength radius softness
uniform float uDither, uGrain, uAspect;

float hash(vec2 p){ p = fract(p*vec2(443.897,441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }

vec3 background(vec2 uv){
  // uv: x right, y down, 0..1
  vec3 col = mix(cTopEdge, cEdge, smoothstep(0.0, 0.55, uv.y));
  vec2 d = (uv - uTopC)/uTopR;
  col = mix(col, cTopGlow, exp(-dot(d,d)*1.6));
  vec2 h = (uv - uHazeC)/uHazeR;
  col = mix(col, cHaze, uHazeS*exp(-dot(h,h)*1.8));
  // floor band + streak live on the bars layer (V2 camera moves them)
  vec2 lu = (uv - uLayerOffset)/uLayerScale;
  float fx = (lu.x-0.5)/uFloorW;
  vec3 floorCol = mix(cFloorE, cFloorC, exp(-fx*fx));
  float below = smoothstep(uFloorTop, uFloorTop+0.006, lu.y);
  col = mix(col, floorCol*(1.0-0.08*smoothstep(uFloorTop, 1.05, lu.y)), below);
  float sx = (lu.x-uStreak2.x)/uStreak2.y;
  float gx = exp(-sx*sx);
  float sy = (lu.y-uStreak.x)/uStreak.y;
  float hy = (lu.y-uStreak.x)/uStreak.z;
  float core = exp(-sy*sy*0.5);
  float halo = exp(-hy*hy*0.5)*uStreak.w;
  col += cStreak*(core*gx + halo*pow(gx,0.6))*uStreak2.z;
  col += vec3(0.85,0.97,1.0)*core*core*pow(gx,2.0)*uHot*uStreak2.z; // hot white centre
  return col;
}

void main(){
  vec2 uv = vec2(vUv.x, 1.0-vUv.y);
  vec3 col = background(uv);
  vec4 s = mix(texture(uScene, vUv), texture(uSoft, vUv), uSoftness);
  col = col*(1.0-s.a) + s.rgb;
  vec3 b = texture(uB0,vUv).rgb*uW[0] + texture(uB1,vUv).rgb*uW[1] + texture(uB2,vUv).rgb*uW[2]
         + texture(uB3,vUv).rgb*uW[3] + texture(uB4,vUv).rgb*uW[4];
  float bl = dot(b, vec3(0.2126,0.7152,0.0722));
  b = mix(b, cTint*bl/max(dot(cTint,vec3(0.2126,0.7152,0.0722)),1e-3), uTintMix);
  col += b*uBloomStrength;
  col *= uExposure;
  // soft clip above the knee
  vec3 over = max(col-uKnee, 0.0);
  col = min(col, vec3(uKnee)) + (1.0-uKnee)*(1.0-exp(-over/(1.0-uKnee)));
  // vignette
  float r = length((uv-0.5)*vec2(1.0, 1.0/uAspect)*1.414);
  col *= 1.0 - uVig.x*smoothstep(uVig.y-uVig.z, uVig.y+uVig.z, r);
  // grain (optional) + triangular dither, both seeded by pixel + frame
  vec2 px = gl_FragCoord.xy;
  float n1 = hash(px + uSeed*17.13);
  float n2 = hash(px.yx + uSeed*31.71 + 7.0);
  col += (n1+n2-1.0)*uGrain;
  col += (n1+n2-1.0)*uDither;
  o = vec4(clamp(col,0.0,1.0), 1.0);
}`;

type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };

export class Compositor {
  gl: WebGL2RenderingContext;
  progs: Record<string, WebGLProgram> = {};
  sceneTex: WebGLTexture;
  levels: { a: Target; b: Target }[] = [];
  soft: { a: Target; b: Target } | null = null;
  w = 0;
  h = 0;
  halfFloat = false;
  vao: WebGLVertexArrayObject;

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
    });
    if (!gl) throw new Error("WebGL2 not available");
    this.gl = gl;
    this.halfFloat = !!gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    const mk = (fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, VS],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      return p;
    };
    this.progs = { pre: mk(PREFILTER), down: mk(DOWN), blur: mk(BLUR), final: mk(FINAL) };
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.sceneTex = this.makeTex(1, 1, false);
  }

  makeTex(w: number, h: number, float: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  makeTarget(w: number, h: number): Target {
    const gl = this.gl;
    const tex = this.makeTex(w, h, this.halfFloat);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.levels = [];
    const sw = Math.max(1, Math.round(w / 2)),
      sh = Math.max(1, Math.round(h / 2));
    this.soft = { a: this.makeTarget(sw, sh), b: this.makeTarget(sw, sh) };
    let lw = w,
      lh = h;
    for (let i = 0; i < 5; i++) {
      lw = Math.max(1, Math.round(lw / 2));
      lh = Math.max(1, Math.round(lh / 2));
      this.levels.push({ a: this.makeTarget(lw, lh), b: this.makeTarget(lw, lh) });
    }
  }

  pass(prog: WebGLProgram, target: Target | null, setup: (u: (n: string) => WebGLUniformLocation | null) => void) {
    const gl = this.gl;
    gl.useProgram(prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h);
    setup((n) => gl.getUniformLocation(prog, n));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  bindTex(unit: number, tex: WebGLTexture) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }

  render(
    scene: HTMLCanvasElement,
    opts: { frame: number; layerScale: [number, number]; layerOffset: [number, number]; look?: Look },
  ) {
    const L = opts.look ?? defaultLook;
    const gl = this.gl;
    this.resize(scene.width, scene.height);
    gl.bindVertexArray(this.vao);
    // upload scene (premultiplied)
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

    // bloom pyramid
    const lv = this.levels;
    this.pass(this.progs.pre, lv[0].a, (u) => {
      this.bindTex(0, this.sceneTex);
      gl.uniform1i(u("uSrc"), 0);
      gl.uniform2f(u("uTexel"), 0.5 / this.w, 0.5 / this.h);
      gl.uniform1f(u("uThreshold"), L.bloom.threshold);
      gl.uniform1f(u("uKnee"), L.bloom.knee * L.bloom.threshold + 1e-4);
    });
    for (let i = 0; i < lv.length; i++) {
      if (i > 0) {
        this.pass(this.progs.down, lv[i].a, (u) => {
          this.bindTex(0, lv[i - 1].a.tex);
          gl.uniform1i(u("uSrc"), 0);
          gl.uniform2f(u("uTexel"), 0.5 / lv[i - 1].a.w, 0.5 / lv[i - 1].a.h);
        });
      }
      this.pass(this.progs.blur, lv[i].b, (u) => {
        this.bindTex(0, lv[i].a.tex);
        gl.uniform1i(u("uSrc"), 0);
        gl.uniform2f(u("uDir"), 1 / lv[i].a.w, 0);
      });
      this.pass(this.progs.blur, lv[i].a, (u) => {
        this.bindTex(0, lv[i].b.tex);
        gl.uniform1i(u("uSrc"), 0);
        gl.uniform2f(u("uDir"), 0, 1 / lv[i].a.h);
      });
    }

    // softened copy of the scene (lens softness), half resolution, no threshold
    const sf = this.soft!;
    this.pass(this.progs.down, sf.a, (u) => {
      this.bindTex(0, this.sceneTex);
      gl.uniform1i(u("uSrc"), 0);
      gl.uniform2f(u("uTexel"), 0.5 / this.w, 0.5 / this.h);
    });
    this.pass(this.progs.blur, sf.b, (u) => {
      this.bindTex(0, sf.a.tex);
      gl.uniform1i(u("uSrc"), 0);
      gl.uniform2f(u("uDir"), 0.35 / sf.a.w, 0);
    });
    this.pass(this.progs.blur, sf.a, (u) => {
      this.bindTex(0, sf.b.tex);
      gl.uniform1i(u("uSrc"), 0);
      gl.uniform2f(u("uDir"), 0, 0.35 / sf.a.h);
    });

    // final composite
    const bg = L.bg;
    const st = L.streak;
    this.pass(this.progs.final, null, (u) => {
      this.bindTex(0, this.sceneTex);
      gl.uniform1i(u("uScene"), 0);
      this.bindTex(6, sf.a.tex);
      gl.uniform1i(u("uSoft"), 6);
      gl.uniform1f(u("uSoftness"), L.lensSoftness);
      for (let i = 0; i < 5; i++) {
        this.bindTex(1 + i, lv[i].a.tex);
        gl.uniform1i(u("uB" + i), 1 + i);
      }
      gl.uniform1fv(u("uW"), L.bloom.weights);
      gl.uniform2f(u("uRes"), this.w, this.h);
      gl.uniform1f(u("uSeed"), (opts.frame % 64) + 1);
      gl.uniform3fv(u("cEdge"), hex(bg.edge));
      gl.uniform3fv(u("cTopEdge"), hex(bg.topEdge));
      gl.uniform3fv(u("cTopGlow"), hex(bg.topGlow));
      gl.uniform3fv(u("cHaze"), hex(bg.centerHaze));
      gl.uniform3fv(u("cFloorC"), hex(bg.floorCenter));
      gl.uniform3fv(u("cFloorE"), hex(bg.floorEdge));
      gl.uniform3fv(u("cStreak"), hex(st.color));
      gl.uniform3fv(u("cTint"), hex(L.bloom.tint));
      gl.uniform2fv(u("uTopC"), bg.topGlowCenter);
      gl.uniform2fv(u("uTopR"), bg.topGlowRadius);
      gl.uniform2fv(u("uHazeC"), bg.centerHazeCenter);
      gl.uniform2fv(u("uHazeR"), bg.centerHazeRadius);
      gl.uniform1f(u("uHazeS"), bg.centerHazeStrength);
      gl.uniform1f(u("uFloorTop"), bg.floorTop);
      gl.uniform1f(u("uFloorW"), bg.floorWidth);
      gl.uniform4f(u("uStreak"), st.y, st.thickness, st.halo, st.haloStrength);
      gl.uniform3f(u("uStreak2"), st.centerX, st.width, st.intensity);
      gl.uniform1f(u("uHot"), st.hot);
      gl.uniform2fv(u("uLayerScale"), opts.layerScale);
      gl.uniform2fv(u("uLayerOffset"), opts.layerOffset);
      gl.uniform1f(u("uTintMix"), L.bloom.tintMix);
      gl.uniform1f(u("uBloomStrength"), L.bloom.strength);
      gl.uniform1f(u("uExposure"), L.exposure);
      gl.uniform1f(u("uKnee"), L.softClipKnee);
      gl.uniform3f(u("uVig"), L.vignette.strength, L.vignette.radius, L.vignette.softness);
      gl.uniform1f(u("uDither"), L.dither);
      gl.uniform1f(u("uGrain"), L.grain);
      gl.uniform1f(u("uAspect"), this.w / this.h);
    });
    gl.finish();
  }
}
