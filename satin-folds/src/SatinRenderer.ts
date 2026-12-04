/**
 * WebGL 2 renderer for the satin folds: a single full-screen fragment shader.
 *
 * A real (pinhole) 3D camera looks at a flat sheet of fabric (z = 0). Each pixel's ray
 * is intersected with the sheet; the sheet is displaced by a height field built from the
 * fitted fold field phi(u, v), and shaded with a wrapped-diffuse + two-lobe satin sheen
 * from a violet key light, a cool blue fill and a travelling point light. Everything is a
 * pure function of the uniforms (time, camera), so any frame renders identically on its own.
 * Output: ACES-like shoulder, sRGB, film grain and ±1/255 dither (both off on pure black).
 */
import { GLSL_NOISE, makeProgram, Program } from "./gl";
import { FOLD_FIELD, FOLDS, Palette } from "./config";
import { LOOK } from "./look";

const N_TERMS = FOLD_FIELD.terms.length;

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uFrame;
uniform vec3 uCamPos, uCamF, uCamR, uCamU;
uniform float uTanHalf;
uniform float uC[${N_TERMS}];
uniform ivec2 uT[${N_TERMS}];
uniform float uPhase, uDepth, uRise, uRiseB, uCrestSharp, uCrestAmt, uWaveAmt, uWaveSpeed, uDrift;
uniform vec3 uBase, uBody, uSheen, uCool, uSweepCol;
uniform vec3 uKeyDir, uCoolDir;
uniform float uKeyI, uKeyLow, uKeyHigh, uCoolI, uWrap, uSheenP, uSheenW, uGlossP, uGlossW, uTrough;
uniform vec4 uSweep;       // x, y, z (fabric space), intensity
uniform float uSweepR, uSweepI;
uniform float uMicro, uExposure, uToneK, uGrain, uDither, uAspect, uPool;
${GLSL_NOISE}

float phiField(vec2 p) {
  float s = 0.0;
  for (int k = 0; k < ${N_TERMS}; k++) {
    s += uC[k] * pow(max(p.x, 1e-4), float(uT[k].x)) * pow(max(p.y, 1e-4), float(uT[k].y));
  }
  return s;
}

// polynomial is only fitted inside the frame: continue it linearly outside so a moving camera stays sane
float phiSafe(vec2 p) {
  vec2 lo = vec2(0.0), hi = vec2(uAspect, 1.0);
  vec2 q = clamp(p, lo, hi);
  float f = phiField(q);
  vec2 d = p - q;
  if (dot(d, d) > 0.0) {
    float e = 0.01;
    vec2 g = vec2(phiField(q + vec2(e, 0.0)) - phiField(q - vec2(e, 0.0)), phiField(q + vec2(0.0, e)) - phiField(q - vec2(0.0, e))) / (2.0 * e);
    f += dot(g, d);
  }
  return f;
}

float foldPhase(vec2 p) {
  float phi = phiSafe(p);
  float t = uTime;
  // slow undulation travelling along the folds, plus a gentle large-scale drift
  float w = sin(6.2831853 * (uWaveSpeed * t) + 0.45 * phi + 2.1 * p.x - 1.3 * p.y);
  float n = fbm(p * 1.4 + vec2(0.03 * t, -0.02 * t)) - 0.5;
  return phi + uWaveAmt * w * (0.65 + 0.7 * n) + 0.2 * n + uDrift * t + uPhase;
}

// returns height (fabric units) and the 0..1 profile value
vec2 heightAt(vec2 p) {
  float s = fract(foldPhase(p));            // 0 = crest
  // steep, edge-like rise at the top-left, broad soft satin flanks towards the bottom-right
  float rise = mix(uRise, uRiseB, smoothstep(0.15, 1.1, 0.5 * p.x / uAspect + 0.55 * p.y));
  float fall = 1.0 - rise;
  float g = s < fall ? s / fall : 1.0 + (s - fall) / rise;
  float prof = 0.5 + 0.5 * cos(3.14159265 * g);
  float dc = min(s, 1.0 - s);
  float ridge = exp(-(dc * dc) / (uCrestSharp * uCrestSharp));
  // uneven drape: some folds are deep, some shallow, varying along their length
  float amp = 0.45 + 1.1 * fbm(p * 1.8 + vec2(0.05 * uTime, 0.02 * uTime) + 9.0);
  return vec2(uDepth * amp * (prof + uCrestAmt * ridge), prof);
}

vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// anisotropic satin: highlights stretch ALONG the fold (tangent T), narrow across it
float anisoSpec(vec3 N, vec3 H, vec3 T, float ax, float ay) {
  vec3 B = normalize(cross(N, T));
  vec3 Tn = cross(B, N);
  float hn = max(dot(H, N), 1e-3);
  float ht = dot(H, Tn) / hn, hb = dot(H, B) / hn;
  return exp(-(ht * ht / (ax * ax) + hb * hb / (ay * ay)));
}
vec3 satin(vec3 N, vec3 V, vec3 L, vec3 T, vec3 body, vec3 sheen) {
  float diff = (max(dot(N, L), 0.0) + uWrap) / (1.0 + uWrap);
  vec3 H = normalize(L + V);
  float spec = uSheenW * anisoSpec(N, H, T, uSheenP, uSheenP * 0.3) + uGlossW * anisoSpec(N, H, T, uGlossP, uGlossP * 0.18);
  return body * diff + sheen * spec;
}

void main() {
  // camera ray -> fabric plane
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 dir = normalize(uCamF + ndc.x * uTanHalf * (uRes.x / uRes.y) * uCamR + ndc.y * uTanHalf * uCamU);
  float tHit = -uCamPos.z / min(dir.z, -1e-4);
  vec3 P = uCamPos + tHit * dir;
  vec2 p = P.xy;

  // height-field normal (central differences)
  float e = 0.0018; // wider normal footprint = softer, satin-like edges
  vec2 h0 = heightAt(p);
  float hx = heightAt(p + vec2(e, 0.0)).x - heightAt(p - vec2(e, 0.0)).x;
  float hy = heightAt(p + vec2(0.0, e)).x - heightAt(p - vec2(0.0, e)).x;
  vec3 N = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
  // micro-roughness of the weave
  N = normalize(N + uMicro * vec3(vnoise(p * 900.0) - 0.5, vnoise(p * 900.0 + 31.0) - 0.5, 0.0));

  vec3 V = normalize(uCamPos - vec3(p, h0.x));
  // fold tangent (along the isolines of the fold phase)
  float pe = 0.002;
  vec2 gphi = vec2(foldPhase(p + vec2(pe, 0.0)) - foldPhase(p - vec2(pe, 0.0)), foldPhase(p + vec2(0.0, pe)) - foldPhase(p - vec2(0.0, pe)));
  vec3 T = normalize(vec3(-gphi.y, gphi.x, 0.0) + vec3(1e-5, 0.0, 0.0));
  // patchy light along the folds
  float patchy = 0.35 + 1.3 * fbm(p * 1.7 + vec2(-0.06 * uTime, 0.03 * uTime) + 3.0);
  // broad soft pools of light on the lower-right flanks (the satin glow between the folds)
  float pool = smoothstep(0.35, 0.8, fbm(p * 1.1 + vec2(0.04 * uTime, -0.02 * uTime) + 17.0)) * smoothstep(0.3, 1.1, 0.8 * p.x / uAspect + 0.5 * p.y);

  // key light: grazing violet light, stronger towards the bottom-right of the sheet
  float kg = mix(uKeyLow, uKeyHigh, smoothstep(0.25, 1.05, 0.8 * p.x / uAspect + 0.35 * p.y));
  float lift = 1.0 + 0.1 * uSweep.w;   // the whole sheet brightens while the light passes
  vec3 col = uKeyI * kg * lift * patchy * satin(N, V, normalize(uKeyDir), T, uBody, uSheen);
  col += uKeyI * kg * pool * uPool * uBody * (0.35 + 0.65 * h0.y);
  // cool fill from the top-left
  float cg = smoothstep(1.0, 0.0, 0.7 * p.x / uAspect + 0.8 * p.y);
  col += uCoolI * cg * satin(N, V, normalize(uCoolDir), T, uCool, uCool * 0.8);
  // travelling light
  if (uSweep.w > 0.0) {
    vec3 S = uSweep.xyz;
    vec3 Ls = normalize(S - vec3(p, 0.0));
    float fall = exp(-dot(p - S.xy, p - S.xy) / (uSweepR * uSweepR));
    float diff = max(dot(N, Ls), 0.0);
    vec3 Hs = normalize(Ls + V);
    col += uSweepI * uSweep.w * fall * (uBody * 0.35 * diff + uSweepCol * (1.1 * anisoSpec(N, Hs, T, 1.0, 0.32) + 0.9 * anisoSpec(N, Hs, T, 0.45, 0.1)));
  }
  // troughs fall back into shadow
  float occ = mix(1.0 - uTrough, 1.0, smoothstep(0.15, 0.6, h0.y));
  // natural falloff: the left edge and the top of the sheet sit darker
  float vig = mix(0.35, 1.0, smoothstep(0.0, 0.5, p.x / uAspect)) * mix(0.7, 1.0, smoothstep(0.0, 0.35, p.y));
  col = uBase + occ * vig * col;

  col *= uExposure;
  col = 1.0 - exp(-col * uToneK);
  col = toSRGB(clamp(col, 0.0, 1.0));

  vec2 px = vUv * uRes;
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float keep = smoothstep(0.0, 3.0 / 255.0, lum) * (1.0 - smoothstep(252.0 / 255.0, 1.0, lum));
  float g = hash13(vec3(px, uFrame)) + hash13(vec3(px + 71.0, uFrame + 13.0)) - 1.0;
  col += keep * (g * uDither + (hash13(vec3(px * 1.3 + 5.0, uFrame * 1.7)) - 0.5) * 2.0 * uGrain);
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export type Vec3 = [number, number, number];

export type Camera = { pos: Vec3; f: Vec3; r: Vec3; u: Vec3; tanHalf: number };

export type FrameParams = {
  time: number;
  frame: number;
  camera: Camera;
  sweep: [number, number, number, number];
  palette: Palette;
};

export const hexToLinear = (hex: string): Vec3 => {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return c as Vec3;
};

export class SatinRenderer {
  gl: WebGL2RenderingContext;
  w: number;
  h: number;
  p: Program;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL 2 is not available. Render with --gl=angle.");
    this.gl = gl;
    this.w = canvas.width;
    this.h = canvas.height;
    const uniforms = [
      "uRes", "uTime", "uFrame", "uCamPos", "uCamF", "uCamR", "uCamU", "uTanHalf", "uC", "uT", "uPhase", "uDepth", "uRise", "uRiseB",
      "uCrestSharp", "uCrestAmt", "uWaveAmt", "uWaveSpeed", "uDrift", "uBase", "uBody", "uSheen", "uCool",
      "uSweepCol", "uKeyDir", "uCoolDir", "uKeyI", "uKeyLow", "uKeyHigh", "uCoolI", "uWrap", "uSheenP", "uSheenW",
      "uGlossP", "uGlossW", "uTrough", "uSweep", "uSweepR", "uSweepI", "uMicro", "uExposure", "uToneK", "uGrain", "uDither",
      "uAspect", "uPool",
    ];
    this.p = makeProgram(gl, FS, uniforms);
    gl.bindVertexArray(gl.createVertexArray());
  }

  render(fp: FrameParams) {
    const gl = this.gl;
    const u = this.p.u;
    gl.useProgram(this.p.prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform1f(u.uTime, fp.time);
    gl.uniform1f(u.uFrame, fp.frame);
    gl.uniform3f(u.uCamPos, ...fp.camera.pos);
    gl.uniform3f(u.uCamF, ...fp.camera.f);
    gl.uniform3f(u.uCamR, ...fp.camera.r);
    gl.uniform3f(u.uCamU, ...fp.camera.u);
    gl.uniform1f(u.uTanHalf, fp.camera.tanHalf);
    gl.uniform1fv(u.uC, FOLD_FIELD.coeffs);
    gl.uniform2iv(u.uT, FOLD_FIELD.terms.flat());
    gl.uniform1f(u.uPhase, FOLDS.phaseOffset);
    gl.uniform1f(u.uDepth, FOLDS.depth);
    gl.uniform1f(u.uRise, FOLDS.riseFraction);
    gl.uniform1f(u.uRiseB, FOLDS.riseFractionBottomRight);
    gl.uniform1f(u.uCrestSharp, FOLDS.crestSharpness);
    gl.uniform1f(u.uCrestAmt, FOLDS.crestAmount);
    gl.uniform1f(u.uWaveAmt, FOLDS.waveAmount);
    gl.uniform1f(u.uWaveSpeed, FOLDS.waveSpeed);
    gl.uniform1f(u.uDrift, FOLDS.drift);
    const pal = fp.palette;
    gl.uniform3f(u.uBase, ...hexToLinear(pal.base));
    gl.uniform3f(u.uBody, ...hexToLinear(pal.body));
    gl.uniform3f(u.uSheen, ...hexToLinear(pal.sheen));
    gl.uniform3f(u.uCool, ...hexToLinear(pal.cool));
    gl.uniform3f(u.uSweepCol, ...hexToLinear(pal.sweep));
    gl.uniform3f(u.uKeyDir, ...LOOK.keyDir);
    gl.uniform3f(u.uCoolDir, ...LOOK.coolDir);
    gl.uniform1f(u.uKeyI, LOOK.keyIntensity);
    gl.uniform1f(u.uKeyLow, LOOK.keyGradientLow);
    gl.uniform1f(u.uKeyHigh, LOOK.keyGradientHigh);
    gl.uniform1f(u.uCoolI, LOOK.coolIntensity);
    gl.uniform1f(u.uWrap, LOOK.wrap);
    gl.uniform1f(u.uSheenP, LOOK.sheenPower);
    gl.uniform1f(u.uSheenW, LOOK.sheenWeight);
    gl.uniform1f(u.uGlossP, LOOK.glossPower);
    gl.uniform1f(u.uGlossW, LOOK.glossWeight);
    gl.uniform1f(u.uTrough, LOOK.troughDarkness);
    gl.uniform4f(u.uSweep, ...fp.sweep);
    gl.uniform1f(u.uSweepR, LOOK.sweepRadius);
    gl.uniform1f(u.uSweepI, LOOK.sweepIntensity);
    gl.uniform1f(u.uMicro, LOOK.microNormal);
    gl.uniform1f(u.uExposure, LOOK.exposure);
    gl.uniform1f(u.uToneK, LOOK.toneK);
    gl.uniform1f(u.uGrain, LOOK.grain);
    gl.uniform1f(u.uDither, LOOK.dither);
    gl.uniform1f(u.uAspect, this.w / this.h);
    gl.uniform1f(u.uPool, LOOK.pool);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
}
