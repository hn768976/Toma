import * as THREE from "three";
import { CAMERA, DURATION_FRAMES, LAYOUT, Palette, PALETTE_V1, PALETTE_V2 } from "./config";
import { LOOK, SURFACE } from "./look";
import { PostPipeline } from "./engine/post";
import type { SceneFactory } from "./engine/Stage";
import {
  CODE, CODE_H, CODE_W, DYN, DYN_H, DYN_W, GLY, GLY_H, GLY_W, TEX_H, TEX_W,
  DOTS, DOTS_H, DOTS_W, alertLevel, codeScroll, drawCode, drawDots, drawDynamic, drawGlyphs, drawStatic, triangleLevel,
} from "./hud";

export type Variant = "v1" | "v2";
export const paletteOf = (v: Variant): Palette => (v === "v1" ? PALETTE_V1 : PALETTE_V2);

const E = LAYOUT.extent;

const vert = /* glsl */ `
out vec2 vPlane; out float vZ;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPlane = vec2(wp.x, -wp.y);                  // plane coords, y down
  vec4 mv = viewMatrix * wp;
  vZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const frag = /* glsl */ `
precision highp float;
in vec2 vPlane; in float vZ; out vec4 outColor;
uniform sampler2D tHud, tDyn, tCode, tGly, tDots;
uniform vec4 uDots; uniform float gDots; uniform vec3 uSmudge;
uniform vec4 uExt, uDyn, uCode, uGly;            // x0, y0, w, h in plane units
uniform float uScroll, uAlert, uTri, uExtrude, uCodeBias;
uniform vec3 cBgL, cBgR, cSpot, cCode, cAlert, cHaze;
uniform vec2 uSpot; uniform vec2 uSpotR;
uniform float gBg, gCode, gHud, gAlert, gDyn, gSpot, gHalo, uHaloLod;
uniform vec4 uStreak; uniform float uTime; uniform vec3 uGrid;
uniform vec2 uRes; uniform float uCodeInPanel; uniform float uBgFall; uniform vec4 uPool; uniform vec2 uHudHalo;

float hash2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.03 + 7.1) + 0.15 * vnoise(p * 4.1 + 3.7); }
// soft glow from a coarse mip without bilinear blockiness: 9 taps spread over one coarse texel, two adjacent mip levels
vec4 softMip(sampler2D t, vec2 uv, float lod){
  vec2 px = exp2(lod) / vec2(textureSize(t, 0));
  vec4 acc = vec4(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j)) * px * 0.75;
    acc += textureLod(t, uv + o, lod) * 0.6 + textureLod(t, uv + o * 1.6, lod + 1.0) * 0.4;
  }
  return acc / 9.0;
}
vec2 rectUv(vec2 p, vec4 r){ return vec2((p.x - r.x) / r.z, 1.0 - (p.y - r.y) / r.w); }
float inside(vec2 uv){ return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }

void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  // background: warm-to-dark gradient across the screen, slightly darker toward the bottom
  float gx = smoothstep(0.0, 1.0, suv.x);
  vec3 bg = mix(cBgL, cBgR, gx) * (1.0 - uBgFall * (1.0 - suv.y)) * gBg;
  // light pool behind the panel: corners (top-left most) sink toward dark
  vec2 pd = (suv - uPool.xy) * vec2(uRes.x / uRes.y, 1.0);
  bg *= uPool.w + (1.0 - uPool.w) * exp(-dot(pd, pd) / (uPool.z * uPool.z));
  // soft horizontal light band in the lower left
  float sy = (suv.y - uStreak.x - uStreak.w * uTime) / uStreak.y;
  bg += cHaze * uStreak.z * exp(-sy * sy) * (1.0 - smoothstep(0.0, 0.7, suv.x));
  // smoky, uneven screen: low-frequency mottling of the background (static, plane space)
  bg *= 1.0 + uSmudge.y * (fbm(vPlane / uSmudge.x) - 0.5) * 2.0 - uSmudge.z;
  // hot spot + halo (plane space)
  vec2 sp = vPlane - uSpot;
  float r2 = dot(sp, sp);
  bg += cSpot * gSpot * (exp(-r2 / (uSpotR.x * uSpotR.x)) + 0.18 * exp(-r2 / (uSpotR.y * uSpotR.y)));
  // scrolling code (repeat-wrapped vertically)
  vec2 cuv = vec2((vPlane.x - uCode.x) / uCode.z, 1.0 - (vPlane.y - uExt.y + uScroll) / uCode.w);
  float cm = step(0.0, cuv.x) * step(cuv.x, 1.0);
  vec4 code = texture(tCode, cuv, uCodeBias); // biased mip: the code sits on a soft, distant layer
  // behind the panel glass the code is held back so the ALERT sits on a calm dark field
  float pan = clamp(texture(tHud, rectUv(vPlane, uExt), 2.0).a / max(${SURFACE.panelShade.toFixed(3)}, 1e-3), 0.0, 1.0);
  cm *= 1.0 - uCodeInPanel * pan;
  vec3 c = bg * (1.0 - code.a * cm) + code.rgb * gCode * cm;
  // faint display mesh on the screen surface (under the emissive HUD layers)
  vec2 gp = abs(fract(vPlane / uGrid.x) - 0.5) * 2.0;
  vec2 fw = fwidth(vPlane / uGrid.x) * 2.0;
  float line = max(1.0 - smoothstep(uGrid.y - fw.x, uGrid.y + fw.x, 1.0 - gp.x), 1.0 - smoothstep(uGrid.y - fw.y, uGrid.y + fw.y, 1.0 - gp.y));
  c *= 1.0 - uGrid.z * line;
  // static HUD (premultiplied: the panel interior darkens, lines emit)
  vec4 hud = texture(tHud, rectUv(vPlane, uExt));
  vec3 hudGlow = softMip(tHud, rectUv(vPlane, uExt), uHudHalo.y).rgb;   // coarse mip = soft glow of the lines
  c = c * (1.0 - hud.a) + hud.rgb * gHud + hudGlow * uHudHalo.x;
  // ALERT + triangle (channel masks), with a dim offset copy for depth
  vec2 guv = rectUv(vPlane, uGly);
  vec3 g = texture(tGly, guv).rgb * inside(guv);
  float glyph = g.r * uAlert + g.g * uTri;
  float depthCopy = g.b * (1.0 - clamp(g.r + g.g, 0.0, 1.0)) * uExtrude * max(uAlert, uTri);
  vec2 halo = softMip(tGly, guv, uHaloLod).rg * inside(guv);   // soft neon halo from a coarse mip
  c += cAlert * gAlert * (glyph + depthCopy) + cAlert * gHalo * (halo.r * uAlert + halo.g * uTri);
  // per-frame layer: readout, bars, dots
  vec2 duv = rectUv(vPlane, uDyn);
  vec4 dyn = texture(tDyn, clamp(duv, 0.0, 1.0)) * inside(duv);
  c = c * (1.0 - dyn.a) + dyn.rgb * gDyn;
  vec2 tuv = rectUv(vPlane, uDots);
  vec4 dots = texture(tDots, clamp(tuv, 0.0, 1.0)) * inside(tuv);
  c += dots.rgb * gDots;
  outColor = vec4(c, vZ);
}`;

const rect = (r: { x0: number; x1: number; y0: number; y1: number }) => new THREE.Vector4(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
const lin = (hex: string) => {
  const c = new THREE.Color(hex); // sRGB hex -> linear working space
  return new THREE.Vector3(c.r, c.g, c.b);
};

/** Camera: right side recedes (yaw), slow push-in and a slight swing across the clip. */
export const cameraPose = (frame: number) => {
  const u = frame / (DURATION_FRAMES - 1);
  const s = u * u * (3 - 2 * u) * 0.35 + u * 0.65; // nearly linear, soft start
  const yaw = THREE.MathUtils.degToRad(CAMERA.yawDeg + CAMERA.swingDeg * (s - 0.5));
  const pitch = THREE.MathUtils.degToRad(CAMERA.pitchDeg);
  const d = CAMERA.distance * (1 - CAMERA.pushIn * s);
  const pos = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
  return { pos, distance: d };
};

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

export const makeFactory = (variant: Variant, frameMap?: (f: number) => number): SceneFactory => ({ renderer, width, height }) => {
  const pal = paletteOf(variant);
  const post = new PostPipeline(renderer, width, height);
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const cvHud = canvas(TEX_W, TEX_H);
  drawStatic(cvHud.getContext("2d")!, pal);
  const cvCode = canvas(CODE_W, CODE_H);
  drawCode(cvCode.getContext("2d")!, pal);
  const cvGly = canvas(GLY_W, GLY_H);
  drawGlyphs(cvGly);
  const cvDyn = canvas(DYN_W, DYN_H);
  const dctx = cvDyn.getContext("2d")!;
  const cvDots = canvas(DOTS_W, DOTS_H);
  const tctx = cvDots.getContext("2d")!;

  const tex = (c: HTMLCanvasElement, color: boolean, repeatY = false) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = aniso;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.premultiplyAlpha = color;
    return t;
  };
  const tHud = tex(cvHud, true);
  const tCode = tex(cvCode, true, true);
  const tGly = tex(cvGly, false);
  const tDyn = tex(cvDyn, true);
  const tDots = tex(cvDots, true);

  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      tHud: { value: tHud },
      tDyn: { value: tDyn },
      tDots: { value: tDots },
      uDots: { value: rect(DOTS) },
      gDots: { value: SURFACE.dotsGain },
      uSmudge: { value: new THREE.Vector3(SURFACE.smudge.scale, SURFACE.smudge.amount, SURFACE.smudge.darken) },
      tCode: { value: tCode },
      tGly: { value: tGly },
      uExt: { value: rect(E) },
      uDyn: { value: rect(DYN) },
      uCode: { value: rect(CODE) },
      uGly: { value: rect(GLY) },
      uScroll: { value: 0 },
      uCodeBias: { value: LAYOUT.code.mipBias },
      uCodeInPanel: { value: SURFACE.codeInPanel },
      uAlert: { value: 1 },
      uTri: { value: 1 },
      uExtrude: { value: LAYOUT.extrude.strength },
      cBgL: { value: lin(pal.bgLeft) },
      cBgR: { value: lin(pal.bgRight) },
      cSpot: { value: lin(pal.spot) },
      cCode: { value: lin(pal.code) },
      cAlert: { value: lin(pal.alert) },
      cHaze: { value: lin(pal.haze) },
      uSpot: { value: new THREE.Vector2(LAYOUT.spot.x, LAYOUT.spot.y) },
      uSpotR: { value: new THREE.Vector2(LAYOUT.spot.r, LAYOUT.spot.halo) },
      gBg: { value: SURFACE.bgGain },
      gCode: { value: SURFACE.codeGain },
      gHud: { value: SURFACE.hudGain },
      gAlert: { value: SURFACE.alertGain },
      gDyn: { value: SURFACE.dynGain },
      gSpot: { value: SURFACE.spotGain },
      gHalo: { value: SURFACE.glyphHalo.gain },
      uHaloLod: { value: SURFACE.glyphHalo.lod },
      uBgFall: { value: SURFACE.bgFalloff },
      uHudHalo: { value: new THREE.Vector2(SURFACE.hudHalo.gain, SURFACE.hudHalo.lod) },
      uPool: { value: new THREE.Vector4(...SURFACE.lightPool) },
      uStreak: { value: new THREE.Vector4(SURFACE.streak.y, SURFACE.streak.width, SURFACE.streak.gain, SURFACE.streak.drift) },
      uTime: { value: 0 },
      uGrid: { value: new THREE.Vector3(SURFACE.screenGrid.period, SURFACE.screenGrid.width, SURFACE.screenGrid.depth) },
      uRes: { value: new THREE.Vector2(width, height) },
    },
  });
  const scene = new THREE.Scene();
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000), material);
  scene.add(plane);
  const camera = new THREE.PerspectiveCamera(CAMERA.vfovDeg, width / height, 10, 10000);
  // lens shift: put the panel centre where it sits in the reference frame
  const unitPx = height / (2 * Math.tan(THREE.MathUtils.degToRad(CAMERA.vfovDeg / 2)) * CAMERA.distance);
  camera.setViewOffset(width, height, -CAMERA.panelScreen[0] * unitPx, CAMERA.panelScreen[1] * unitPx, width, height);
  renderer.setClearColor(new THREE.Color(pal.bgRight), 1);
  const U = material.uniforms;

  return {
    render: (f) => {
      const frame = frameMap ? frameMap(f) : f;
      drawDynamic(dctx, pal, frame);
      tDyn.needsUpdate = true;
      drawDots(tctx, pal, frame);
      tDots.needsUpdate = true;
      U.uScroll.value = codeScroll(frame);
      U.uAlert.value = alertLevel(frame);
      U.uTri.value = triangleLevel(frame);
      U.uTime.value = frame / (DURATION_FRAMES - 1);
      const p = cameraPose(frame);
      camera.position.copy(p.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld(true);
      post.render(scene, camera, { ...LOOK, focusDistance: p.distance }, frame);
    },
    dispose: () => {
      post.dispose();
      [tHud, tCode, tGly, tDyn, tDots].forEach((t) => t.dispose());
      material.dispose();
    },
  };
};
