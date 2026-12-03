// WebGL2 finish pass: canvas -> soften -> glow pyramid -> light/vignette ->
// grain + dither. Half-float intermediate targets avoid banding in glows.
import {LOOK} from './look';

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; uniform float uThresh; out vec4 o;
vec3 tap(vec2 uv){ vec3 c = texture(uTex, uv).rgb; return max(c - uThresh, 0.0); }
void main(){
  vec3 c = tap(vUv) * 0.2270270;
  c += tap(vUv + uDir * 1.3846154) * 0.3162162; c += tap(vUv - uDir * 1.3846154) * 0.3162162;
  c += tap(vUv + uDir * 3.2307692) * 0.0702703; c += tap(vUv - uDir * 3.2307692) * 0.0702703;
  o = vec4(c, 1.0);
}`;

const FINAL = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc; uniform sampler2D uSoft; uniform sampler2D uB1; uniform sampler2D uB2; uniform sampler2D uB3; uniform sampler2D uB4; uniform vec3 uHaze;
uniform vec3 uBloom; uniform float uSoftAmt; uniform float uVig; uniform float uExposure;
uniform float uGrain; uniform float uDither; uniform float uFrame; uniform vec2 uRes;
uniform vec2 uCenter; uniform float uBottom; uniform float uShoulder; uniform float uLed; uniform float uLedPitch;
out vec4 o;
float hash(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 c = mix(texture(uSrc, vUv).rgb, texture(uSoft, vUv).rgb, uSoftAmt);
  c += texture(uB1, vUv).rgb * uBloom.x + texture(uB2, vUv).rgb * uBloom.y + texture(uB3, vUv).rgb * uBloom.z;
  // haze: the widest glow, tinted, spills past the grid onto the black
  c += texture(uB4, vUv).rgb * uHaze;
  // LED screen texture: a fine dot mask (each lit pixel reads as beaded LEDs)
  vec2 lp = fract(gl_FragCoord.xy / uLedPitch) - 0.5;
  float lumIn = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float led = 1.0 - uLed * (0.6 + 2.0 * lumIn) * smoothstep(0.18, 0.5, length(lp)); // dots show most in bright strokes
  c *= led;
  // light: soft hotspot slightly above centre, darker edges and bottom
  vec2 q = (vUv - uCenter) * vec2(uRes.x / uRes.y, 0.75); // gentler top/bottom
  float fall = 1.0 - uVig * smoothstep(0.15, 1.05, length(q));
  fall *= 1.0 - uBottom * smoothstep(0.55, 0.0, vUv.y); // vUv.y = 0 at the bottom
  c *= uExposure * fall;
  // highlight shoulder: keeps glyph cores from clipping to white
  vec3 k = vec3(uShoulder);
  c = mix(c, k + (1.0 - k) * (1.0 - exp(-(c - k) / (1.0 - k))), step(k, c));
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float live = smoothstep(0.0, 0.004, lum); // pure black stays pure black
  vec3 tint = c / max(max(c.r, max(c.g, c.b)), 1e-4);
  vec2 px = floor(vUv * uRes);
  c += tint * (hash(vec3(px, uFrame)) - 0.5) * 2.0 * uGrain * live;
  c += tint * (hash(vec3(px + 17.0, uFrame + 3.0)) - 0.5) * 2.0 * uDither * live;
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type Target = {fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number};

export class Finisher {
  gl: WebGL2RenderingContext;
  w: number;
  h: number;
  srcTex: WebGLTexture;
  progBlur: WebGLProgram;
  progFinal: WebGLProgram;
  soft: [Target, Target];
  levels: [Target, Target][];
  vao: WebGLVertexArrayObject;
  pxScale: number;

  constructor(canvas: HTMLCanvasElement, w: number, h: number, pxScale: number) {
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
    });
    if (!gl) throw new Error('WebGL2 not available');
    if (!gl.getExtension('EXT_color_buffer_float')) {
      throw new Error('EXT_color_buffer_float not available');
    }
    this.gl = gl;
    this.w = w;
    this.h = h;
    this.pxScale = pxScale;
    this.progBlur = this.program(VERT, BLUR);
    this.progFinal = this.program(VERT, FINAL);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.srcTex = this.texture(w, h, false);
    this.soft = [this.target(w, h), this.target(w, h)];
    this.levels = [2, 4, 8, 16].map((d) => [
      this.target(Math.ceil(w / d), Math.ceil(h / d)),
      this.target(Math.ceil(w / d), Math.ceil(h / d)),
    ]) as [Target, Target][];
  }

  private program(vs: string, fs: string) {
    const gl = this.gl;
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    return p;
  }

  private texture(w: number, h: number, half: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = this.texture(w, h, true);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return {fb, tex, w, h};
  }

  private blur(src: WebGLTexture, dst: Target, dx: number, dy: number, thresh: number) {
    const gl = this.gl;
    gl.useProgram(this.progBlur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform1i(gl.getUniformLocation(this.progBlur, 'uTex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progBlur, 'uDir'), dx, dy);
    gl.uniform1f(gl.getUniformLocation(this.progBlur, 'uThresh'), thresh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(source: HTMLCanvasElement, frame: number) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);

    // soften (separable, radius in px)
    const sr = (LOOK.softRadius * this.pxScale) / 2.2;
    this.blur(this.srcTex, this.soft[1], sr / this.w, 0, 0);
    this.blur(this.soft[1].tex, this.soft[0], 0, sr / this.h, 0);

    // glow pyramid (thresholded at the first level)
    let src = this.srcTex;
    let first = true;
    for (const [a, b] of this.levels) {
      this.blur(src, b, 1 / a.w, 0, first ? LOOK.bloomThreshold : 0);
      this.blur(b.tex, a, 0, 1 / a.h, 0);
      src = a.tex;
      first = false;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    const p = this.progFinal;
    gl.useProgram(p);
    const texs: [string, WebGLTexture][] = [
      ['uSrc', this.srcTex],
      ['uSoft', this.soft[0].tex],
      ['uB1', this.levels[0][0].tex],
      ['uB2', this.levels[1][0].tex],
      ['uB3', this.levels[2][0].tex],
      ['uB4', this.levels[3][0].tex],
    ];
    texs.forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(gl.getUniformLocation(p, name), i);
    });
    const u = (n: string) => gl.getUniformLocation(p, n);
    gl.uniform3f(u('uBloom'), LOOK.bloomCore, LOOK.bloomMid, LOOK.bloomWide);
    gl.uniform3f(u('uHaze'), LOOK.haze[0], LOOK.haze[1], LOOK.haze[2]);
    gl.uniform1f(u('uSoftAmt'), LOOK.softAmount);
    gl.uniform1f(u('uVig'), LOOK.vignette);
    gl.uniform1f(u('uExposure'), LOOK.exposure);
    gl.uniform1f(u('uGrain'), LOOK.grain);
    gl.uniform1f(u('uDither'), LOOK.dither);
    gl.uniform1f(u('uFrame'), frame);
    gl.uniform2f(u('uRes'), this.w, this.h);
    gl.uniform2f(u('uCenter'), LOOK.lightCenter[0], LOOK.lightCenter[1]);
    gl.uniform1f(u('uBottom'), LOOK.bottomFalloff);
    gl.uniform1f(u('uShoulder'), LOOK.shoulder);
    gl.uniform1f(u('uLed'), LOOK.ledMask);
    gl.uniform1f(u('uLedPitch'), Math.max(2, LOOK.ledPitch * this.pxScale));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
}
