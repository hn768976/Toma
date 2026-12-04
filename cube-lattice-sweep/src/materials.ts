import * as THREE from "three";
import { LATTICE } from "./config";

/** Uniforms shared by every material: the light train and the camera. */
export const makeLightUniforms = () => ({
  uLx0: { value: 0 }, // x of light #0 (colour A) this frame
  uLy: { value: 0 },
  uLz: { value: -1 },
  uSpacing: { value: 16 },
  uRho: { value: 1 },
  uBeta: { value: 1.5 },
  uBetaD: { value: 1.0 }, // falloff exponent for unobstructed (direct) light
  uDirect: { value: 1.0 }, // gain of direct light relative to light through the glass
  uCoreGain: { value: 0 }, // tight hot core of each light (burns the centre to yellow/white)
  uCoreBeta: { value: 3 },
  uLeakGain: { value: 0 }, // light channelled along the gaps (lights up rails far from the source)
  uLeakStretch: { value: 0.15 },
  uLeakBeta: { value: 1.5 },
  uWallBeta: { value: 1.5 },
  uColA: { value: new THREE.Vector3(1, 1, 1) },
  uColB: { value: new THREE.Vector3(1, 0, 0) },
  uCam: { value: new THREE.Vector3() },
  uAmbient: { value: 0.004 },
  uAbsX: { value: 1e6 }, // glass absorption: light crossing n cubes is dimmed by e^(−|dx|/uAbsX − |dy|/uAbsY)
  uAbsY: { value: 1e6 },
  uLeakV: { value: 0 }, // vertical (column) leak relative to the row leak
  uSideStrip: { value: 0 }, // side-block vertical rails glow in the OTHER light colour
  uSideStretch: { value: 0.1 },
  uSideBeta: { value: 1.0 },
  uSideX: { value: 3.5 },
  uSideY: { value: 0.3 },
  uSideH: { value: 0 }, // horizontal side beams, relative to the vertical strips
  uGlint: { value: 0 }, // light skimming along the light row: bright streaks on the vertical rails
  uGlintStretch: { value: 0.1 },
  uGlintBeta: { value: 1.5 },
  uGlintWidth: { value: 0.25 },
  uGlintIrr: { value: 0 }, // 0 = every rail glints equally, 1 = strongly irregular per rail
});
export type LightUniforms = ReturnType<typeof makeLightUniforms>;

const VERT = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
varying vec3 vLocal;
varying vec3 vCenter;
varying vec3 vScale;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vScale = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  vCenter = (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec4 wp = m * vec4(position, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(m) * normal);
  vLocal = position;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const LIGHTING = /* glsl */ `
uniform float uLx0, uLy, uLz, uSpacing, uRho, uBeta, uBetaD, uDirect, uAmbient, uCoreGain, uCoreBeta, uLeakGain, uLeakStretch, uLeakBeta, uWallBeta;
uniform vec3 uColA, uColB, uCam;
uniform float uLeakV, uSideStrip, uSideStretch, uSideBeta, uSideX, uSideY, uSideH;
uniform float uGlint, uGlintStretch, uGlintBeta, uGlintWidth, uGlintIrr, uAbsX, uAbsY;
// Neon-like strips on the side blocks' vertical rails, in the complementary colour:
// red while a teal light passes the window, cyan-white while a red one does.
vec3 sideStrip(vec3 p, float horizontal) {
  vec3 acc = vec3(0.0);
  float base = floor((p.x - uLx0) / uSpacing + 0.5);
  for (int i = -4; i <= 4; i++) {
    float k = base + float(i);
    // vertical rails: the other light's colour; horizontal beams: the light's own colour
    bool a = mod(k, 2.0) < 0.5;
    vec3 col = (horizontal > 0.5) == a ? uColA : uColB;
    vec3 L = vec3(uLx0 + k * uSpacing, uLy, uLz) - p;
    vec2 s = vec2(L.x * uSideStretch, L.y * uSideY * (1.0 - 0.7 * horizontal));
    acc += col * pow(uRho * uRho / (uRho * uRho + dot(s, s)), uSideBeta);
  }
  return acc * uSideStrip * smoothstep(uSideX - 0.1, uSideX + 0.1, abs(p.x));
}
// Light skimming along the row of the train: long in x, narrow in y.
vec3 glintTrain(vec3 p) {
  vec3 acc = vec3(0.0);
  float base = floor((p.x - uLx0) / uSpacing + 0.5);
  for (int i = -4; i <= 4; i++) {
    float k = base + float(i);
    vec3 col = mod(k, 2.0) < 0.5 ? uColB : uColA; // glints carry the other light's colour
    vec3 L = vec3(uLx0 + k * uSpacing, uLy, uLz) - p;
    float sx = L.x * uGlintStretch;
    acc += col * pow(uRho * uRho / (uRho * uRho + sx * sx), uGlintBeta) * exp(-(L.y * L.y) / (uGlintWidth * uGlintWidth));
  }
  // irregular: each rail (and each side of it) catches a different amount (static per rail)
  float r = fract(sin(floor(p.x * 8.0 + 0.5) * 12.9898 + floor(p.z * 4.0) * 78.233) * 43758.5453);
  return acc * uGlint * mix(1.0, 2.2 * r * r, uGlintIrr);
}
// Sums the 7 nearest lights of the infinite train.
//  trans: light arriving at p regardless of facing (what a diffusing glass passes)
//  diff : Lambert-weighted;  spec: Blinn-Phong highlight
void lightTrain(vec3 p, vec3 n, float shininess, out vec3 trans, out vec3 diff, out vec3 spec, out vec3 leak) {
  trans = vec3(0.0); diff = vec3(0.0); spec = vec3(0.0); leak = vec3(0.0);
  vec3 v = normalize(uCam - p);
  float base = floor((p.x - uLx0) / uSpacing + 0.5);
  for (int i = -4; i <= 4; i++) {
    float k = base + float(i);
    vec3 col = mod(k, 2.0) < 0.5 ? uColA : uColB;
    vec3 L = vec3(uLx0 + k * uSpacing, uLy, uLz) - p;
    float d2 = max(dot(L, L), 0.02);
    float att = pow(uRho * uRho / d2, uBeta);      // through the frosted glass (diffuser law)
    float attD = uDirect * pow(uRho * uRho / d2, uBetaD); // straight onto metal / side faces
    vec3 l = L * inversesqrt(d2);
    float absorb = exp(-abs(L.x) / uAbsX - abs(L.y) / uAbsY); // one glass cube after another
    trans += col * (att + uCoreGain * pow(uRho * uRho / d2, uCoreBeta)) * absorb;
    vec3 Ls = vec3(L.x * uLeakStretch, L.y, L.z);
    leak += col * uLeakGain * pow(uRho * uRho / (uRho * uRho + dot(Ls, Ls)), uLeakBeta);
    // the same light escaping up/down the vertical gaps: with the row leak it draws a cross
    vec3 Lv = vec3(L.x, L.y * uLeakStretch, L.z);
    leak += col * uLeakGain * uLeakV * pow(uRho * uRho / (uRho * uRho + dot(Lv, Lv)), uLeakBeta);
    diff += col * attD * max(dot(n, l), 0.0);
    vec3 h = normalize(l + v);
    spec += col * attD * pow(max(dot(n, h), 0.0), shininess);
  }
}
// Light reaching an inner cube wall at p (normal n): channelled light, same stretched falloff as the gap leak.
vec3 directLight(vec3 p, vec3 n) {
  vec3 acc = vec3(0.0);
  float base = floor((p.x - uLx0) / uSpacing + 0.5);
  for (int i = -4; i <= 4; i++) {
    float k = base + float(i);
    vec3 col = mod(k, 2.0) < 0.5 ? uColA : uColB;
    vec3 L = vec3(uLx0 + k * uSpacing, uLy, uLz) - p;
    float d2 = max(dot(L, L), 0.02);
    vec3 Ls = vec3(L.x * uLeakStretch, L.y, L.z);
    acc += col * pow(uRho * uRho / (uRho * uRho + dot(Ls, Ls)), uWallBeta) * max(dot(n, L * inversesqrt(d2)), 0.0);
  }
  return acc;
}
float hash31(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

/** Frosted glass cubes. layer 0 = front wall (light shines through), 1 = back layer (lit from the front). */
export function makeCubeMaterial(shared: LightUniforms, layer: 0 | 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uTrans: { value: 1 },
      uSide: { value: 0.35 },
      uBack: { value: 0.25 },
      uRim: { value: 0.6 },
      uFrostL: { value: 0.06 },
      uFrostF: { value: 0.03 },
      uWall: { value: 1 },
      uWallWidth: { value: 0.4 },
      uDepth: { value: LATTICE.cubeDepth },
    },
    defines: { LAYER: layer, HALF: (LATTICE.cubeSize / 2).toFixed(4) },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
${LIGHTING}
uniform float uTrans, uSide, uBack, uRim, uFrostL, uFrostF, uWall, uDepth, uWallWidth;
varying vec3 vW; varying vec3 vN; varying vec3 vLocal; varying vec3 vCenter;
void main() {
  vec3 n = normalize(vN);
  vec3 trans, diff, spec, leak;
  lightTrain(vW, n, 30.0, trans, diff, spec, leak);
  float front = smoothstep(0.6, 0.95, n.z);
  // frosted surface: large + fine variation (static, from world position)
  float frost = 1.0 + uFrostL * (vnoise(vW * 2.3) - 0.5) * 2.0 + uFrostF * (vnoise(vW * 23.0) - 0.5) * 2.0;
  // bevel/edge proximity on the front face
  vec2 e = abs(vLocal.xy) / HALF;
  float edge = smoothstep(0.88, 1.0, max(e.x, e.y));
  vec3 col;
#if LAYER == 0
  vec3 faceFront = trans * uTrans * frost * (1.0 + uRim * edge);
  // Inner side walls seen through the glass: on the side of the cube away from
  // the camera axis, a band whose width is the wall's parallax.
  vec3 rel = vCenter - uCam;
  vec2 sgn = vec2(rel.x >= 0.0 ? 1.0 : -1.0, rel.y >= 0.0 ? 1.0 : -1.0);
  vec2 bw = uDepth * abs(rel.xy) / max(abs(rel.z), 1e-3) / HALF; // band width in local units
  vec2 u = vLocal.xy / HALF * sgn;
  bw *= uWallWidth;
  vec2 inBand = smoothstep(1.0 - bw - 0.02, vec2(1.0), u) * step(0.005, bw); // ramps up towards the edge
  vec3 wallX = directLight(vec3(vCenter.x + sgn.x * HALF, vW.y, vCenter.z), vec3(sgn.x, 0.0, 0.0));
  vec3 wallY = directLight(vec3(vW.x, vCenter.y + sgn.y * HALF, vCenter.z), vec3(0.0, sgn.y, 0.0));
  faceFront += uWall * (wallX * inBand.x + wallY * inBand.y);
  vec3 faceOther = directLight(vW, n) * uSide + trans * 0.06 + spec * 0.2;
  col = mix(faceOther, faceFront, front);
#else
  col = (diff * uBack * frost + spec * 0.15) ;
#endif
  col += uAmbient;
  gl_FragColor = vec4(clamp(col, 0.0, 4000.0), 1.0); // stays finite in the half-float target
}`,
  });
}

/** Metal truss rails, rungs and depth beams. */
export function makeTrussMaterial(shared: LightUniforms, leaks: boolean) {
  return new THREE.ShaderMaterial({
    defines: { LEAK: leaks ? 1 : 0 },
    uniforms: {
      ...shared,
      uAlbedo: { value: 0.22 },
      uSpec: { value: 0.9 },
      uShine: { value: 40 },
      uLeakMul: { value: leaks ? 1 : 0.5 },
      uGlintMul: { value: leaks ? 1 : 0 },
      uSilhouette: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
${LIGHTING}
uniform float uAlbedo, uSpec, uShine, uLeakMul, uGlintMul, uSilhouette;
varying vec3 vW; varying vec3 vN; varying vec3 vLocal; varying vec3 vCenter; varying vec3 vScale;
void main() {
  vec3 n = normalize(vN);
  vec3 trans, diff, spec, leak;
  lightTrain(vW, n, uShine, trans, diff, spec, leak);
  vec3 col = diff * uAlbedo + spec * uSpec + uAmbient;
  // the light is behind the truss: faces looking at the camera are backlit silhouettes
  col += leak * uLeakMul * (1.0 - uSilhouette * smoothstep(0.5, 0.95, n.z));
  col += glintTrain(vW) * uGlintMul;
  float vertical = step(3.0 * max(vScale.x, vScale.z), vScale.y);   // long in y: a vertical rail
  float horizontal = step(3.0 * max(vScale.y, vScale.z), vScale.x); // long in x: a horizontal rail
  col += sideStrip(vW, 0.0) * uGlintMul * vertical;
  col += sideStrip(vW, 1.0) * uGlintMul * horizontal * uSideH;
  gl_FragColor = vec4(clamp(col, 0.0, 4000.0), 1.0); // stays finite in the half-float target
}`,
  });
}
