/**
 * WebGL 2 renderer for the neon title.
 *
 * Pipeline (all passes are pure functions of the inputs -> deterministic):
 *   1. text layer   Canvas 2D: R = tube outline, G = glass fill, B = hot core (per-letter intensity baked in)
 *   2. emission     full-res half-float: palette colours, reveal mask, outro fade, glass streaks, dust
 *   3. bloom        7-level 13-tap downsample pyramid + tent upsample with per-level weights and tint
 *   4. final        emission + bloom + anamorphic flares + haze, exposure, tone map, sRGB,
 *                   film grain and ±1/255 dither (both faded out in pure black)
 */
import { bindTex, GLSL_NOISE, makeProgram, makeTarget, Program, supportsHalfFloatTargets, Target } from "./gl";
import { LOOK } from "./look";
import { Palette } from "./config";

const EMISSION_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uText;
uniform vec2 uRes;
uniform float uTime;
uniform float uReveal;      // 0 -> nothing, 1 -> fully revealed
uniform float uRevealStep;  // integer step for flickering fragments
uniform float uFill;        // glass fill amount
uniform vec4 uTextBox;      // cx, cy, halfWidth, halfHeight (px)
uniform float uOutroR;      // outro radius, fraction of width from the text centre
uniform float uGain;        // overall text brightness
uniform vec4 uFlareA, uFlareB; // flare x, y (fractions, GL y-up), intensity
uniform float uLightVar;    // amount of uneven light along the word
uniform vec3 uStroke, uCore, uFillCol, uDust;
uniform float uStrokeGain, uCoreGain, uFillGain, uFillStreaks, uDustStrength, uDustDrift;
${GLSL_NOISE}

float dustLayer(vec2 px) {
  // cellular dust: one candidate speck per 150 px cell, ~25% of cells populated
  float cell = 150.0 * uRes.x / 3840.0;
  vec2 drift = vec2(0.35, -1.0) * uDustDrift * uRes.x * uTime;
  vec2 p = (px + drift) / cell;
  vec2 ip = floor(p);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = ip + vec2(i, j);
    float h = hash12(c * 1.7 + 3.1);
    if (h > 0.07) continue;
    vec2 pos = c + vec2(hash12(c + 11.3), hash12(c + 27.9));
    float rad = mix(1.8, 4.5, hash12(c + 5.5)) * uRes.x / 3840.0 / cell;
    float d = length(p - pos) / rad;
    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + 2.0 * hash12(c + 9.1)) + 6.283 * hash12(c));
    acc += exp(-d * d) * tw * mix(0.4, 1.0, hash12(c + 41.0));
  }
  return acc;
}

void main() {
  vec2 px = vUv * uRes;
  vec3 t = texture(uText, vUv).rgb;

  // reveal: vertically stretched noise -> fragments of the outline light up first
  // coarse chunks, so the inner and outer contour of a letter light up together
  vec2 q = vec2(px.x / (0.04 * uRes.x), px.y / (0.07 * uRes.y));
  float n = fbm(q + vec2(uRevealStep * 0.37, uRevealStep * 0.11) * step(uReveal, 0.999));
  float thr = mix(0.86, 0.12, uReveal);
  float m = smoothstep(thr - 0.05, thr + 0.05, n);
  // unlit segments stay dimly visible (a cold tube), never pure black holes
  m = max(m, 0.14 * smoothstep(0.0, 0.25, uReveal));

  // glass interior: uneven, refracted-looking light (isotropic cloudy noise + a few hot patches)
  vec2 gq = px / (0.07 * uRes.x) + vec2(uTime * 0.12, 0.0);
  float gn = fbm(gq + 4.0);
  float glass = mix(1.0, 0.15 + 3.2 * gn * gn, uFillStreaks);
  // glass is brighter close to its outline (light trapped near the edges), darker in the middle
  // smooth proximity to the outline: a blurred (mip-mapped) copy of the stroke channel,
  // averaged over a few jittered taps so no shifted copies of the outline appear
  float er = 0.022 * uRes.y;
  float lod = log2(er) - 0.5;
  float edge = 0.0;
  for (int k = 0; k < 5; k++) {
    float a = float(k) * 1.2566371 + 0.3;
    vec2 off = k == 0 ? vec2(0.0) : vec2(cos(a), sin(a)) * 0.35 * er / uRes;
    edge += textureLod(uText, vUv + off, lod).r;
  }
  edge = min(edge / 5.0 * 2.2, 1.0);
  glass *= 0.35 + 1.3 * edge;

  // outro: fade from both ends towards the centre
  float dx = abs(px.x - uTextBox.x) / uRes.x;
  float fade = 1.0 - smoothstep(uOutroR - 0.2, uOutroR + 0.18, dx);

  vec3 e = uStroke * uStrokeGain * t.r * m
         + uCore * uCoreGain * t.b * m
         + uFillCol * uFillGain * t.g * glass * uFill;
  // uneven light along the word: a slow travelling variation + hot spots near the flares
  float lv = fbm(vec2(px.x / (0.16 * uRes.x) + uTime * 0.05, 3.7));
  float prox = uFlareA.z * exp(-length((px - uFlareA.xy * uRes) / uRes.x) / 0.07)
             + uFlareB.z * exp(-length((px - uFlareB.xy * uRes) / uRes.x) / 0.07);
  float light = mix(1.0, 0.35 + 1.4 * lv, uLightVar) + 1.3 * prox;
  e *= mix(1.0, light, 0.8);
  // hot zones burn out towards white-blue
  e += vec3(0.55, 0.85, 1.0) * t.r * m * max(light - 1.2, 0.0) * 0.9;
  e += uFillCol * uFillGain * t.g * glass * uFill * max(light - 1.0, 0.0) * 0.8;
  e *= fade * uGain;
  e += uDust * uDustStrength * dustLayer(px);
  o = vec4(e, 1.0);
}`;

/** 13-tap downsample (Jimenez 2014), with a soft knee on the first level to keep fireflies down. */
const DOWN_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel; // 1/size of source
void main() {
  vec2 t = uTexel;
  vec3 a = texture(uSrc, vUv + t * vec2(-2, -2)).rgb;
  vec3 b = texture(uSrc, vUv + t * vec2( 0, -2)).rgb;
  vec3 c = texture(uSrc, vUv + t * vec2( 2, -2)).rgb;
  vec3 d = texture(uSrc, vUv + t * vec2(-2,  0)).rgb;
  vec3 e = texture(uSrc, vUv).rgb;
  vec3 f = texture(uSrc, vUv + t * vec2( 2,  0)).rgb;
  vec3 g = texture(uSrc, vUv + t * vec2(-2,  2)).rgb;
  vec3 h = texture(uSrc, vUv + t * vec2( 0,  2)).rgb;
  vec3 i = texture(uSrc, vUv + t * vec2( 2,  2)).rgb;
  vec3 j = texture(uSrc, vUv + t * vec2(-1, -1)).rgb;
  vec3 k = texture(uSrc, vUv + t * vec2( 1, -1)).rgb;
  vec3 l = texture(uSrc, vUv + t * vec2(-1,  1)).rgb;
  vec3 m = texture(uSrc, vUv + t * vec2( 1,  1)).rgb;
  vec3 s = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  o = vec4(s, 1.0);
}`;

/** up_i = level_i * w_i * tint_i + tent9(up_{i+1}) */
const UP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uLevel;
uniform sampler2D uPrev;
uniform float uHasPrev;
uniform vec2 uPrevTexel;
uniform float uWeight;
uniform vec3 uTint;
void main() {
  vec3 acc = texture(uLevel, vUv).rgb * uWeight * uTint;
  if (uHasPrev > 0.5) {
    vec2 t = uPrevTexel;
    vec3 s = texture(uPrev, vUv).rgb * 4.0;
    s += (texture(uPrev, vUv + vec2(-t.x, 0)).rgb + texture(uPrev, vUv + vec2(t.x, 0)).rgb +
          texture(uPrev, vUv + vec2(0, -t.y)).rgb + texture(uPrev, vUv + vec2(0, t.y)).rgb) * 2.0;
    s += texture(uPrev, vUv + vec2(-t.x, -t.y)).rgb + texture(uPrev, vUv + vec2(t.x, -t.y)).rgb +
         texture(uPrev, vUv + vec2(-t.x, t.y)).rgb + texture(uPrev, vUv + vec2(t.x, t.y)).rgb;
    acc += s / 16.0;
  }
  o = vec4(acc, 1.0);
}`;

const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uEmission;
uniform sampler2D uBloom;
uniform sampler2D uSoft;     // a blurred mip, for the outro ghosting
uniform sampler2D uSmoke;    // a wider mip, for the smoky reveal
uniform vec2 uRes;
uniform float uFrame;
uniform vec4 uTextBox;
uniform float uOutroR;
uniform float uRevealGhost;
uniform float uSmokeAmt, uSoften, uTime;
uniform sampler2D uHalf;     // half-res emission, for softening
uniform float uBloomStrength, uExposure, uToneK, uGrain, uDither, uSat;
uniform vec3 uFlareCol, uHazeCol;
uniform vec4 uFlareA;  // x, y (fractions), intensity, unused
uniform vec4 uFlareB;
uniform float uFlareThick, uFlareNear, uFlareFar, uFlareHot;
uniform float uHaze, uHazeSX, uHazeSY, uHazeWide;
${GLSL_NOISE}

vec3 flare(vec2 px, vec4 f) {
  if (f.z <= 0.0) return vec3(0.0);
  vec2 c = f.xy * uRes;
  float s = uRes.x / 3840.0;
  float dy = abs(px.y - c.y) / s;
  float dx = abs(px.x - c.x) / uRes.x;
  float line = exp(-dy / uFlareThick) + 0.3 * exp(-dy / (uFlareThick * 6.0));
  float streak = line * (0.55 * exp(-dx / uFlareNear) + 0.45 * exp(-dx / uFlareFar));
  float r = length(px - c) / uRes.x;
  float hot = uFlareHot * (exp(-pow(r / 0.009, 2.0)) + 0.22 * exp(-r / 0.022) + 0.006 * exp(-r / 0.08));
  return uFlareCol * f.z * (streak + hot);
}

vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec2 px = vUv * uRes;
  vec3 em = texture(uEmission, vUv).rgb;

  // outro ghosting: the fading ends are seen through a blur
  float dx = abs(px.x - uTextBox.x) / uRes.x;
  float ghost = smoothstep(uOutroR - 0.2, uOutroR + 0.18, dx) * (1.0 - smoothstep(uOutroR + 0.1, uOutroR + 0.36, dx));
  em += texture(uSoft, vUv).rgb * ghost * 1.1 * step(uOutroR, 0.5);

  // overall softness (the reference is a slightly soft, compressed video)
  em = mix(em, texture(uHalf, vUv).rgb, uSoften);
  // cloudy, uneven glow ("glowing in haze"): a wide mip modulated by slow noise
  float cloud = fbm(px / (0.06 * uRes.x) + vec2(uTime * 0.07, -uTime * 0.03));
  em += texture(uSmoke, vUv).rgb * uSmokeAmt * (0.15 + 1.6 * cloud * cloud);
  // reveal: blotchy smoke around the letters
  em += texture(uSmoke, vUv).rgb * uRevealGhost * 1.2 * (0.2 + 2.0 * cloud * cloud);
  em += (0.5 * texture(uSoft, vUv).rgb + 0.9 * texture(uSmoke, vUv).rgb) * uRevealGhost;

  vec3 col = em + uBloomStrength * texture(uBloom, vUv).rgb;
  col += flare(px, uFlareA) + flare(px, uFlareB);

  // atmosphere: wide soft haze around the title
  vec2 hp = (px - uTextBox.xy) / uRes;
  col += uHazeCol * uHazeWide * exp(-0.5 * (hp.x * hp.x / 0.49 + hp.y * hp.y / 0.36));
  col += uHazeCol * uHaze * exp(-0.5 * (hp.x * hp.x / (uHazeSX * uHazeSX) + hp.y * hp.y / (uHazeSY * uHazeSY)));

  col *= uExposure;
  col = 1.0 - exp(-col * uToneK);
  col = max(mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, uSat), 0.0);
  col = toSRGB(clamp(col, 0.0, 1.0));

  // grain + dither, faded out where the image is pure black
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.0, 3.0 / 255.0, lum);
  float g = hash13(vec3(px, uFrame)) + hash13(vec3(px + 71.0, uFrame + 13.0)) - 1.0; // triangular
  col += keep * (g * uDither + (hash13(vec3(px * 1.3 + 5.0, uFrame * 1.7)) - 0.5) * 2.0 * uGrain * sqrt(lum));
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export type FrameParams = {
  time: number;
  frame: number;
  reveal: number;
  revealStep: number;
  fill: number;
  textBox: [number, number, number, number];
  outroR: number;
  gain: number;
  revealGhost: number;
  flareA: [number, number, number, number];
  flareB: [number, number, number, number];
  haze: number;
  palette: Palette;
};

const LEVELS = 7;

const luma = (c: [number, number, number]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export class NeonRenderer {
  gl: WebGL2RenderingContext;
  w: number;
  h: number;
  textTex: WebGLTexture;
  emission: Target;
  down: Target[] = [];
  up: Target[] = [];
  pEm: Program;
  pDown: Program;
  pUp: Program;
  pFinal: Program;
  halfFloat: boolean;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
    });
    if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
    this.gl = gl;
    this.w = canvas.width;
    this.h = canvas.height;
    this.halfFloat = supportsHalfFloatTargets(gl);

    this.textTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.emission = makeTarget(gl, this.w, this.h, this.halfFloat);
    let w = this.w, h = this.h;
    for (let i = 0; i < LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      this.down.push(makeTarget(gl, w, h, this.halfFloat));
      this.up.push(makeTarget(gl, w, h, this.halfFloat));
    }

    this.pEm = makeProgram(gl, EMISSION_FS, [
      "uText", "uRes", "uTime", "uReveal", "uRevealStep", "uFill", "uTextBox", "uOutroR", "uGain", "uFlareA", "uFlareB", "uLightVar",
      "uStroke", "uCore", "uFillCol", "uDust", "uStrokeGain", "uCoreGain", "uFillGain", "uFillStreaks",
      "uDustStrength", "uDustDrift",
    ]);
    this.pDown = makeProgram(gl, DOWN_FS, ["uSrc", "uTexel"]);
    this.pUp = makeProgram(gl, UP_FS, ["uLevel", "uPrev", "uHasPrev", "uPrevTexel", "uWeight", "uTint"]);
    this.pFinal = makeProgram(gl, FINAL_FS, [
      "uEmission", "uBloom", "uSoft", "uSmoke", "uHalf", "uSmokeAmt", "uSoften", "uTime", "uRes", "uFrame", "uTextBox", "uOutroR", "uRevealGhost", "uBloomStrength", "uExposure",
      "uToneK", "uGrain", "uDither", "uSat", "uFlareCol", "uHazeCol", "uFlareA", "uFlareB", "uFlareThick", "uFlareNear",
      "uFlareFar", "uFlareHot", "uHaze", "uHazeSX", "uHazeSY", "uHazeWide",
    ]);
    gl.bindVertexArray(gl.createVertexArray());
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  private draw(target: Target | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(textCanvas: HTMLCanvasElement, p: FrameParams, dustDrift: number) {
    const gl = this.gl;
    const pal = p.palette;

    // 1. upload text layer
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);

    // y in GL is bottom-up: convert the text box centre
    const box: [number, number, number, number] = [p.textBox[0], this.h - p.textBox[1], p.textBox[2], p.textBox[3]];

    // 2. emission
    gl.useProgram(this.pEm.prog);
    const u = this.pEm.u;
    bindTex(gl, 0, this.textTex, u.uText);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform1f(u.uTime, p.time);
    gl.uniform1f(u.uReveal, p.reveal);
    gl.uniform1f(u.uRevealStep, p.revealStep);
    gl.uniform1f(u.uFill, p.fill);
    gl.uniform4f(u.uTextBox, ...box);
    gl.uniform1f(u.uOutroR, p.outroR);
    gl.uniform1f(u.uGain, p.gain);
    gl.uniform4f(u.uFlareA, p.flareA[0], 1 - p.flareA[1], p.flareA[2], 0);
    gl.uniform4f(u.uFlareB, p.flareB[0], 1 - p.flareB[1], p.flareB[2], 0);
    gl.uniform1f(u.uLightVar, LOOK.lightVariation);
    gl.uniform3f(u.uStroke, ...pal.stroke);
    gl.uniform3f(u.uCore, ...pal.core);
    gl.uniform3f(u.uFillCol, ...pal.fill);
    gl.uniform3f(u.uDust, ...pal.dust);
    gl.uniform1f(u.uStrokeGain, LOOK.strokeGain);
    gl.uniform1f(u.uCoreGain, LOOK.coreGain);
    gl.uniform1f(u.uFillGain, LOOK.fillGain);
    gl.uniform1f(u.uFillStreaks, LOOK.fillStreaks);
    gl.uniform1f(u.uDustStrength, LOOK.dustStrength * p.haze);
    gl.uniform1f(u.uDustDrift, dustDrift);
    this.draw(this.emission);

    // 3. bloom pyramid
    gl.useProgram(this.pDown.prog);
    let src = this.emission;
    for (let i = 0; i < LEVELS; i++) {
      bindTex(gl, 0, src.tex, this.pDown.u.uSrc);
      gl.uniform2f(this.pDown.u.uTexel, 1 / src.w, 1 / src.h);
      this.draw(this.down[i]);
      src = this.down[i];
    }
    const far = pal.glowFar.map((c, i) => c / Math.max(1e-3, pal.stroke[i])) as [number, number, number];
    const farL = luma(far);
    const near = pal.glowNear.map((c, i) => c / Math.max(1e-3, pal.stroke[i])) as [number, number, number];
    const nearL = luma(near);
    gl.useProgram(this.pUp.prog);
    for (let i = LEVELS - 1; i >= 0; i--) {
      const k = i / (LEVELS - 1);
      const tint = [0, 1, 2].map((c) => (near[c] / nearL) * (1 - k) + (far[c] / farL) * k) as [number, number, number];
      bindTex(gl, 0, this.down[i].tex, this.pUp.u.uLevel);
      if (i < LEVELS - 1) {
        bindTex(gl, 1, this.up[i + 1].tex, this.pUp.u.uPrev);
        gl.uniform2f(this.pUp.u.uPrevTexel, 1 / this.up[i + 1].w, 1 / this.up[i + 1].h);
        gl.uniform1f(this.pUp.u.uHasPrev, 1);
      } else {
        bindTex(gl, 1, this.down[i].tex, this.pUp.u.uPrev);
        gl.uniform1f(this.pUp.u.uHasPrev, 0);
      }
      gl.uniform1f(this.pUp.u.uWeight, LOOK.bloomWeights[i]);
      gl.uniform3f(this.pUp.u.uTint, ...tint);
      this.draw(this.up[i]);
    }

    // 4. final
    gl.useProgram(this.pFinal.prog);
    const f = this.pFinal.u;
    bindTex(gl, 0, this.emission.tex, f.uEmission);
    bindTex(gl, 1, this.up[0].tex, f.uBloom);
    bindTex(gl, 2, this.down[1].tex, f.uSoft);
    // the smoke uses a coarse level: finer mips alias the thin tube strokes into letter-shaped blobs
    bindTex(gl, 3, this.down[4].tex, f.uSmoke);
    bindTex(gl, 4, this.down[0].tex, f.uHalf);
    gl.uniform1f(f.uSmokeAmt, LOOK.smoke);
    gl.uniform1f(f.uSoften, LOOK.soften);
    gl.uniform1f(f.uTime, p.time);
    gl.uniform2f(f.uRes, this.w, this.h);
    gl.uniform1f(f.uFrame, p.frame);
    gl.uniform4f(f.uTextBox, ...box);
    gl.uniform1f(f.uOutroR, p.outroR);
    gl.uniform1f(f.uRevealGhost, p.revealGhost);
    gl.uniform1f(f.uBloomStrength, LOOK.bloomStrength);
    gl.uniform1f(f.uExposure, LOOK.exposure);
    gl.uniform1f(f.uToneK, LOOK.toneK);
    gl.uniform1f(f.uSat, LOOK.saturation);
    gl.uniform1f(f.uGrain, LOOK.grain);
    gl.uniform1f(f.uDither, LOOK.dither);
    gl.uniform3f(f.uFlareCol, ...pal.flare);
    gl.uniform3f(f.uHazeCol, ...pal.haze);
    // flare y given top-down -> flip
    gl.uniform4f(f.uFlareA, p.flareA[0], 1 - p.flareA[1], p.flareA[2] * LOOK.flareStrength, 0);
    gl.uniform4f(f.uFlareB, p.flareB[0], 1 - p.flareB[1], p.flareB[2] * LOOK.flareStrength, 0);
    gl.uniform1f(f.uFlareThick, LOOK.flareThickness);
    gl.uniform1f(f.uFlareNear, LOOK.flareLengthNear);
    gl.uniform1f(f.uFlareFar, LOOK.flareLengthFar);
    gl.uniform1f(f.uFlareHot, LOOK.flareHotspot);
    gl.uniform1f(f.uHaze, LOOK.hazeStrength * p.haze);
    gl.uniform1f(f.uHazeSX, LOOK.hazeSigmaX);
    gl.uniform1f(f.uHazeSY, LOOK.hazeSigmaY);
    gl.uniform1f(f.uHazeWide, LOOK.hazeWide * p.haze);
    this.draw(null);
    gl.finish();
  }
}
