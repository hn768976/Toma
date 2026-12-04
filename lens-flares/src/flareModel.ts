/**
 * Parametric lens-flare model (fitted to the reference with least squares).
 *
 * display = clip( intensity × Σ components )
 * Components (coordinates in frame-height units, centred on the frame):
 *  wash  – large soft super-ellipse of coloured light filling the frame
 *  glow  – medium elliptical halo around the source
 *  core  – hot elliptical centre (clips to white)
 *  disc  – optional large soft-edged lens disc (lavender flare)
 *  a / b – primary and secondary streaks (thin gaussian line + exponential halo)
 *  bars  – symmetric anamorphic bars just above/below the axis
 *  xbars – two asymmetric anamorphic bars (blue flare)
 *  floor – flat lift of the whole frame
 */
export type FlareParams = {
  w: [number, number, number]; wcx: number; wcy: number; wsx: number; wsy: number; wp: number;
  g: [number, number, number]; gs: number; gasp: number; gp: number;
  ca: number; c: [number, number, number]; cs: number; casp: number; cp: number;
  d: [number, number, number]; dsx: number; dsy: number; dedge: number;
  f: [number, number, number];
  s: [number, number, number];
  aa: number; aang: number; aw: number; alen: number; ahw: number; aha: number; atap: number; atapl: number;
  ba: number; bang: number; bw: number; blen: number; bhw: number; bha: number;
  ra: number; rdy: number; rlen: number; rw: number;
  /** Extra asymmetric bars: amplitude, y offsets (2), length, width. */
  xa: number; xdy1: number; xdy2: number; xlen: number; xw: number;
  /** Core irregularity: radial wobble amount (0 = smooth) and its seed. */
  lump?: number; lumpSeed?: number;
  /** Core outline: 0 = ellipse, 1 = diamond (pointed where the streaks join). */
  cdia?: number;
  /** Share of the diamond outline also applied to the wash and glow (0–1). */
  wdia?: number;
  /** How much of the core wobble also shapes the glow (lumpy secondary halo). */
  glump?: number;
};

export const FLARE_GLSL = `
uniform vec3 uW; uniform vec4 uWShape; uniform float uWP;
uniform vec3 uG; uniform vec3 uGShape;
uniform float uCA; uniform vec3 uC; uniform vec3 uCShape;
uniform vec2 uLump;                   // core irregularity: amount, seed
uniform vec2 uCore2;                  // core diamond blend, glow wobble share
uniform float uCore3;                 // share of the diamond blend applied to wash and glow
uniform vec3 uD; uniform vec3 uDShape;
uniform vec3 uF; uniform vec3 uS;
uniform vec4 uA1; uniform vec4 uA2;   // a: amp, ang, w, len | hw, ha, tap, tapl
uniform vec4 uB1; uniform vec2 uB2;   // b: amp, ang, w, len | hw, ha
uniform vec4 uR;                      // bars: amp, dy, len, w
uniform vec4 uX1; uniform float uX2;  // xbars: amp, dy1, dy2, len | w

float ell(vec2 p, vec2 c, vec2 s, float pw) {
  float r = length((p - c) / s);
  return exp(-pow(max(r, 1e-6), pw));
}
// as ell, with the outline blended toward a diamond (|x| + |y|) by dia
float ellD(vec2 p, vec2 c, vec2 s, float pw, float dia) {
  vec2 q = (p - c) / s;
  float r = mix(length(q), abs(q.x) + abs(q.y), dia);
  return exp(-pow(max(r, 1e-6), pw));
}
float streakF(vec2 p, float ang, float w, float len, float hw, float ha, float tap, float tapl) {
  float ca = cos(ang), sa = sin(ang);
  float al = p.x * ca + p.y * sa;
  float pe = -p.x * sa + p.y * ca;
  float k = 1.0 + tap * exp(-abs(al) / tapl);
  float ww = w * k, hh = hw * k;
  return exp(-abs(al) / len) * (exp(-(pe / ww) * (pe / ww)) + ha * exp(-abs(pe) / hh));
}
vec3 flare(vec2 p) {
  float wash = ellD(p, uWShape.xy, uWShape.zw, uWP, uCore2.x * uCore3);

  // irregular (lumpy) core outline: a few low angular harmonics with seeded phases
  float th = atan(p.y, p.x), sd = uLump.y;
  float wob = 0.5 * sin(3.0 * th + sd) + 0.35 * sin(5.0 * th + 2.3 * sd) + 0.25 * sin(7.0 * th + 4.1 * sd) + 0.3 * sin(2.0 * th + 1.7 * sd);
  float glow = ellD(p * (1.0 - uCore2.y * uLump.x * wob), vec2(0.0), vec2(uGShape.x * uGShape.y, uGShape.x), uGShape.z, uCore2.x * uCore3);
  vec2 cq = p * (1.0 - uLump.x * wob) / vec2(uCShape.x * uCShape.y, uCShape.x);
  float cr = mix(length(cq), abs(cq.x) + abs(cq.y), uCore2.x);
  float core = exp(-pow(max(cr, 1e-6), uCShape.z));
  float rd = length(p / uDShape.xy);
  float disc = 1.0 / (1.0 + exp((rd - 1.0) / max(uDShape.z, 1e-3)));
  float sa = streakF(p, uA1.y, uA1.z, uA1.w, uA2.x, uA2.y, uA2.z, uA2.w);
  float sb = streakF(p, uB1.y, uB1.z, uB1.w, uB2.x, uB2.y, 0.0, 0.1);
  float bars = (exp(-pow((p.y - uR.y) / uR.w, 2.0)) + exp(-pow((p.y + uR.y) / uR.w, 2.0))) * exp(-pow(p.x / uR.z, 2.0));
  float xb = (exp(-pow((p.y - uX1.y) / uX2, 2.0)) + exp(-pow((p.y - uX1.z) / uX2, 2.0))) * exp(-pow(p.x / uX1.w, 2.0));
  return uW * wash + uG * glow + uCA * uC * core + uD * disc
       + uS * (uA1.x * sa + uB1.x * sb + uR.x * bars + uX1.x * xb) + uF;
}
`;

export const setFlareUniforms = (
  gl: WebGL2RenderingContext,
  u: (n: string) => WebGLUniformLocation | null,
  p: FlareParams,
) => {
  gl.uniform3fv(u("uW"), p.w);
  gl.uniform4f(u("uWShape"), p.wcx, p.wcy, p.wsx, p.wsy);
  gl.uniform1f(u("uWP"), p.wp);
  gl.uniform3fv(u("uG"), p.g);
  gl.uniform3f(u("uGShape"), p.gs, p.gasp, p.gp);
  gl.uniform1f(u("uCA"), p.ca);
  gl.uniform3fv(u("uC"), p.c);
  gl.uniform3f(u("uCShape"), p.cs, p.casp, p.cp);
  gl.uniform2f(u("uLump"), p.lump ?? 0, p.lumpSeed ?? 0);
  gl.uniform2f(u("uCore2"), p.cdia ?? 0, p.glump ?? 0);
  gl.uniform1f(u("uCore3"), p.wdia ?? 0);
  gl.uniform3fv(u("uD"), p.d);
  gl.uniform3f(u("uDShape"), p.dsx, p.dsy, p.dedge);
  gl.uniform3fv(u("uF"), p.f);
  gl.uniform3fv(u("uS"), p.s);
  gl.uniform4f(u("uA1"), p.aa, p.aang, p.aw, p.alen);
  gl.uniform4f(u("uA2"), p.ahw, p.aha, p.atap, p.atapl);
  gl.uniform4f(u("uB1"), p.ba, p.bang, p.bw, p.blen);
  gl.uniform2f(u("uB2"), p.bhw, p.bha);
  gl.uniform4f(u("uR"), p.ra, p.rdy, p.rlen, p.rw);
  gl.uniform4f(u("uX1"), p.xa, p.xdy1, p.xdy2, p.xlen);
  gl.uniform1f(u("uX2"), p.xw);
};
