import {
  BloomEffect,
  SMAAEffect,
  SMAAPreset,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { staticFile } from "remotion";
import {
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  HalfFloatType,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NoToneMapping,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  CatmullRomCurve3,
  Group,
  WebGLRenderTarget,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  DURATION_IN_FRAMES,
  FPS,
  SPREAD,
  ARROWS,
  CAMERA_KEYS,
  COIN,
  Palette,
  SLAB,
  STACKS,
  TIMING,
} from "./config";
import { GrainDitherEffect } from "./engine/GrainDitherEffect";
import { clamp, easeInOutCubic, easeOutCubic, lerp, mulberry32 } from "./engine/random";
import type { World, WorldFactory } from "./engine/ThreeStage";
import { LOOK } from "./look";

const lin = (hex: string, k = 1) => new Color(hex).multiplyScalar(k); // sRGB hex → linear

// ---------- shaders ----------
const FOG_GLSL = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;
vec3 applyFog(vec3 c, vec3 worldPos) {
  float d = length(worldPos - cameraPosition);
  float f = 1.0 - exp(-pow(uFogDensity * d, 2.0));
  return mix(c, uFogColor, clamp(f, 0.0, 1.0));
}
`;

const skyMaterial = (p: Palette) =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: lin(p.skyTop) },
      uMid: { value: lin(p.skyMid) },
      uHorizon: { value: lin(p.skyHorizon) },
      uGlow: { value: lin(p.horizonGlow, LOOK.horizonGlowStrength) },
      uFloor: { value: lin(p.slabTop, 0.6) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uHorizon, uGlow, uFloor;
      varying vec3 vDir;
      void main() {
        float e = vDir.y;
        vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.07, e));
        c = mix(c, uTop, smoothstep(0.05, 0.24, e));
        // soft back light: a wide glow hugging the horizon behind the platform
        float az = max(0.0, -vDir.z);
        c += uGlow * exp(-pow(max(e, 0.0) / 0.07, 1.3)) * (0.35 + 0.65 * az);
        c = mix(c, uFloor, smoothstep(0.0, -0.08, e));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

const slabTopMaterial = (p: Palette) =>
  new ShaderMaterial({
    uniforms: {
      tRefl: { value: null as Texture | null },
      uTexMatrix: { value: new Matrix4() },
      uTexel: { value: new Vector3(1 / 960, 1 / 540, 0) },
      uBase: { value: lin(p.slabTop) },
      uSheen: { value: lin(p.slabTopSheen) },
      uReflStrength: { value: LOOK.reflectionStrength },
      uBlur: { value: LOOK.reflectionBlur },
      uFront: { value: new Vector3(SLAB.maxX, 0, SLAB.maxZ) },
      uInvSlab: { value: new Matrix4() },
      uFogColor: { value: lin(p.skyMid).lerp(lin(p.skyHorizon), 0.45) },
      uFogDensity: { value: LOOK.fogDensity },
    },
    vertexShader: /* glsl */ `
      uniform mat4 uTexMatrix;
      uniform mat4 uInvSlab;
      varying vec4 vRuv;
      varying vec3 vWorld;
      varying vec3 vLocal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vLocal = (uInvSlab * wp).xyz;
        vRuv = uTexMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tRefl;
      uniform vec3 uTexel, uBase, uSheen, uFront;
      uniform float uReflStrength, uBlur;
      varying vec4 vRuv;
      varying vec3 vWorld;
      varying vec3 vLocal;
      ${FOG_GLSL}
      void main() {
        vec2 uv = vRuv.xy / vRuv.w;
        // soft, glossy reflection: a small Gaussian kernel over a blurred mip level
        vec3 r = vec3(0.0);
        float wsum = 0.0;
        for (int i = -2; i <= 2; i++) {
          for (int j = -2; j <= 2; j++) {
            float w = exp(-float(i * i + j * j) / 4.0);
            r += textureLod(tRefl, uv + vec2(float(i), float(j)) * uTexel.xy * uBlur, 3.5).rgb * w;
            wsum += w;
          }
        }
        r /= wsum;
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = 0.18 + 0.82 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
        // broad sheen hugging the near (front + right) edges, like a soft key from the front
        float dFront = uFront.z - vLocal.z;
        float dRight = uFront.x - vLocal.x;
        float sheen = exp(-dFront / 3.2) * 0.55 + exp(-dRight / 4.5) * 0.9; // broad sheen from the back-right key
        sheen *= 0.55 + 0.45 * smoothstep(0.1, 0.9, 1.0 - V.y);
        vec3 c = uBase * (0.75 + 0.5 * (1.0 - V.y)) + uSheen * sheen * 0.55;
        c += r * uReflStrength * fres;
        gl_FragColor = vec4(applyFog(c, vWorld), 1.0);
      }`,
  });

const slabSideMaterial = (p: Palette, shade: number) =>
  new ShaderMaterial({
    uniforms: {
      uSide: { value: lin(p.slabSide, shade) },
      uEdge: { value: lin(p.edgeLine) },
      uFogColor: { value: lin(p.skyMid).lerp(lin(p.skyHorizon), 0.45) },
      uFogDensity: { value: LOOK.fogDensity },
      uTh: { value: 3.2 }, // shading falloff depth (independent of the slab's real thickness)
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSide, uEdge;
      uniform float uTh;
      varying vec3 vWorld;
      ${FOG_GLSL}
      void main() {
        float y = clamp(-vWorld.y / uTh, 0.0, 1.0); // 0 at the top edge, 1 at the bottom
        // glossy front face: a bright band just under the lit edge, darker towards the bottom
        vec3 c = uSide * mix(1.35, 0.5, pow(y, 0.6));
        c += uEdge * 0.35 * exp(-y * 7.0);
        gl_FragColor = vec4(applyFog(c, vWorld), 1.0);
      }`,
  });

// Flat arrow drawn with a signed-distance field: bright head, shaft fading downward,
// soft round halo (bloom adds the wide glow on top). Local units: arrow width 1.
const arrowMaterial = (p: Palette) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // premultiplied "over": the arrow body occludes the coins behind it (solid, as in the
    // reference) while the halo outside the silhouette (alpha 0) still adds light
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    side: DoubleSide,
    uniforms: {
      uCore: { value: lin(p.arrowCore, LOOK.arrowCoreHDR) },
      uShaft: { value: lin(p.arrowShaft, LOOK.arrowShaftHDR) },
      uHalo: { value: lin(p.arrowHalo) },
      uHaloStrength: { value: LOOK.arrowHaloStrength },
      uHaloWidth: { value: LOOK.arrowHaloWidth },
      uAlpha: { value: 1 },
      uPulse: { value: 1 },
      uRimHDR: { value: LOOK.arrowRimHDR },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCore, uShaft, uHalo;
      uniform float uHaloStrength, uHaloWidth, uAlpha, uPulse, uRimHDR;
      varying vec2 vP;
      // geometry (local): tip at y=0, head base at y=-0.82, head half-width 0.5,
      // shaft half-width 0.17 from y=-0.82 to y=-2.6
      float sdTri(vec2 p) {
        // isosceles triangle, apex (0,0), base y=-0.82, half-width 0.5
        vec2 a = vec2(0.0, 0.0), b = vec2(0.5, -0.82);
        p.x = abs(p.x);
        vec2 e = b - a, w = p - a;
        vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
        float d1 = length(q);
        float d2 = length(vec2(p.x - clamp(p.x, 0.0, 0.5), p.y + 0.82));
        float d = min(d1, d2);
        float inside = (p.y < 0.0 && p.y > -0.82 && p.x < 0.5 * (-p.y / 0.82)) ? -1.0 : 1.0;
        return d * inside;
      }
      float sdBox(vec2 p, vec2 c, vec2 h) {
        vec2 d = abs(p - c) - h;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }
      void main() {
        float shaftLen = 1.78;
        float dHead = sdTri(vP);
        float dShaft = sdBox(vP, vec2(0.0, -0.82 - shaftLen * 0.5 + 0.02), vec2(0.17, shaftLen * 0.5));
        float d = min(dHead, dShaft);
        float aa = fwidth(d) * 1.0;
        float fill = 1.0 - smoothstep(-aa, aa, d);
        float isHead = 1.0 - smoothstep(-0.02, 0.02, dHead);
        // shaft: solid under the head, only the lowest part fades (it stays visible down to the coins)
        float fade = pow(smoothstep(-0.82 - shaftLen, -0.95, vP.y), 1.8); // shaft fades out towards the coins, as in the reference
        // body: light cyan at the tip of the head grading to saturated azure, then the shaft
        float headGrad = smoothstep(-0.82, -0.05, vP.y);
        vec3 headCol = mix(uShaft * 1.15, uCore, headGrad);
        vec3 body = mix(uShaft * fade, headCol, isHead);
        // neon edge: a thin hot rim just inside the silhouette (this is what blooms)
        float rim = exp(-max(-d, 0.0) / 0.028) * fill;
        vec3 c = body * fill + uCore * uRimHDR * rim * mix(fade * 0.45, 1.0, isHead);
        // soft round halo outside the shape (bloom adds the wide part)
        float halo = exp(-max(d, 0.0) / (uHaloWidth * 0.3)) * (1.0 - fill);
        float haloFade = mix(fade, 1.0, isHead);
        c += uHalo * halo * uHaloStrength * haloFade;
        // fade to exactly zero before the quad's edges (no visible rectangle in dark areas)
        float edge = smoothstep(1.4, 0.95, abs(vP.x)) * smoothstep(0.9, 0.45, vP.y) * smoothstep(-3.5, -3.05, vP.y);
        gl_FragColor = vec4(c * uAlpha * uPulse * edge, fill * uAlpha * edge * 0.92);
      }`,
  });

// ---------- camera path ----------
// The reference camera never stops: one continuous, slightly decelerating orbit from
// frame 0 to the end (measured, see review/composition-report.md). Keys are evenly
// spaced in time and joined by a centripetal Catmull-Rom spline, so speed is smooth
// through every key (no jolts) and fov can be keyed too.
const camPosCurve = new CatmullRomCurve3(CAMERA_KEYS.map((k) => new Vector3(...k.pos)), false, "centripetal");
const camTgtCurve = new CatmullRomCurve3(CAMERA_KEYS.map((k) => new Vector3(...k.target)), false, "centripetal");
export const cameraAt = (t: number) => {
  const k = CAMERA_KEYS;
  const last = k.length - 1;
  // map time to the curve parameter piecewise, so keys need not be evenly spaced
  let i = 0;
  while (i < last - 1 && t > k[i + 1].t) i++;
  const u = clamp((t - k[i].t) / (k[i + 1].t - k[i].t));
  const s = (i + u) / last;
  const pos = camPosCurve.getPoint(s);
  const target = camTgtCurve.getPoint(s);
  const fov = lerp(k[i].fov, k[i + 1].fov, u);
  return { pos, target, fov };
};

// ---------- coin timing ----------
// Growth follows the reference: every stack grows at once with an ease-in-out, the
// short ones finishing a little earlier, the centre stack last (~2.5 s).
const MAX_COUNT = Math.max(...STACKS.map((s) => s.count));
const stackStart = (order: number) => TIMING.growStart + order * TIMING.stackStagger;
const stackDur = (count: number) => (TIMING.growEnd - TIMING.growStart) * (0.55 + 0.45 * (count / MAX_COUNT));
const invSmooth = (f: number) => 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3);
// time at which coin k (k >= 1) of a stack has landed
export const coinLandT = (st: { count: number; order: number }, k: number) =>
  stackStart(st.order) + stackDur(st.count) * invSmooth(k / Math.max(1, st.count - 1));
// height of a stack's top (world units) at time t, following its coins as they land
export const stackTopAt = (st: { count: number; order: number }, t: number) => {
  const u = clamp((t - stackStart(st.order)) / stackDur(st.count));
  const f = u * u * (3 - 2 * u);
  return (1 + f * (st.count - 1)) * COIN.thickness;
};

type CoinInst = { x: number; z: number; y: number; landT: number; rot: number; tilt: number; stack: number };

const buildCoins = (): CoinInst[] => {
  const rnd = mulberry32(COIN.seed);
  const coins: CoinInst[] = [];
  const stacks = [...STACKS].sort((a, b) => a.order - b.order);
  stacks.forEach((s, si) => {
    // all stacks grow at the same time (as in the reference), each coin landing on top
    // at a constant rate, so the tallest (centre) stack finishes last
    for (let k = 0; k < s.count; k++) {
      const jx = (rnd() - 0.5) * 2 * COIN.jitter;
      const jz = (rnd() - 0.5) * 2 * COIN.jitter;
      const landT = k === 0 ? -1 : coinLandT(s, k);
      coins.push({
        x: s.x * SPREAD + (k === 0 ? 0 : jx),
        z: s.z * SPREAD + (k === 0 ? 0 : jz),
        y: k * COIN.thickness,
        landT,
        rot: rnd() * Math.PI * 2,
        tilt: (rnd() - 0.5) * 0.035,
        stack: si,
      });
    }
  });
  return coins;
};

// ---------- world ----------
export const makeCoinWorld = (palette: Palette): WorldFactory => async (renderer, { width, height }) => {
  const fps = FPS; // not useVideoConfig().fps: a <Still> reports fps 1
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;

  // coin geometry from the Sculta model
  const gltf = await new GLTFLoader().loadAsync(staticFile("coin.glb"));
  let coinGeom: BufferGeometry | null = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh && !coinGeom) {
      coinGeom = m.geometry.clone();
      coinGeom.applyMatrix4(m.matrixWorld);
    }
  });
  if (!coinGeom) throw new Error("coin.glb has no mesh");
  const geom = coinGeom as BufferGeometry;
  geom.computeBoundingBox();
  const bb = geom.boundingBox!;
  const size = new Vector3();
  bb.getSize(size);
  // make the thin axis Y
  if (size.z < size.y && size.z < size.x) geom.rotateX(-Math.PI / 2);
  else if (size.x < size.y && size.x < size.z) geom.rotateZ(Math.PI / 2);
  geom.computeBoundingBox();
  const b2 = geom.boundingBox!;
  const s2 = new Vector3();
  b2.getSize(s2);
  geom.translate(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
  geom.scale((2 * COIN.radius) / s2.x, COIN.thickness / s2.y, (2 * COIN.radius) / s2.z);
  geom.computeVertexNormals();

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, width / height, 0.1, 400);

  // reflection environment for the metal coins (PMREM of a small procedural studio)
  const envScene = new Scene();
  // neutral grey-blue studio sphere: chrome needs a mid-grey surround, not the navy backdrop
  const envSky = skyMaterial(palette);
  envSky.uniforms.uTop.value = lin(palette.envSkyTop);
  envSky.uniforms.uMid.value = lin(palette.envSkyMid);
  envSky.uniforms.uHorizon.value = lin(palette.envSkyHorizon);
  envSky.uniforms.uGlow.value = new Color(0, 0, 0);
  envSky.uniforms.uFloor.value = lin(palette.envSkyMid);
  envScene.add(new Mesh(new SphereGeometry(50, 64, 32), envSky));
  const card = (color: Color, w: number, h: number, pos: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color, side: DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  // At this low camera angle the coin faces reflect what sits just above the horizon
  // behind them, and the coin edges reflect the ring of light around them.
  // narrow strips with dark gaps between them give chrome its contrast
  [3.5, 8.5, 14].forEach((y, i) =>
    card(lin(palette.envKey, LOOK.keyLight * (1.6 - i * 0.3)), 90, 2.6, [0, y, -42]),
  ); // low strips behind (coin faces)
  card(lin(palette.envTop, LOOK.topLight), 30, 30, [0, 34, 4]); // overhead softbox
  [4, 10].forEach((y) => card(lin(palette.envFill, LOOK.fillLight * 1.4), 90, 2.4, [0, y, 42])); // front strips (coin edges)
  card(lin(palette.envKey, LOOK.keyLight), 5, 60, [-42, 8, -6]); // side strips
  card(lin(palette.envKey, LOOK.keyLight * 0.8), 5, 60, [42, 8, 6]);
  card(lin(palette.slabTop, 0.9), 100, 100, [0, -20, 0]); // slab below (blue bounce on the coin undersides)
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(envScene, 0.035).texture;
  pmrem.dispose();

  // studio backdrop: a screen-space gradient (black at the top of frame, deep blue
  // low down, a soft back light behind the platform). Drawn first, behind everything.
  const backdropMat = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: lin(palette.skyTop) },
      uMid: { value: lin(palette.skyMid) },
      uHorizon: { value: lin(palette.skyHorizon) },
      uGlow: { value: lin(palette.horizonGlow, LOOK.horizonGlowStrength) },
      uAspect: { value: width / height },
      uGlowY: { value: 0.3 },
      uY: { value: new Vector3(LOOK.backdrop.start.horizonY, LOOK.backdrop.start.midY, LOOK.backdrop.start.topY) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uHorizon, uGlow;
      uniform float uAspect, uGlowY;
      uniform vec3 uY; // horizon, mid, top positions of the gradient (0 = bottom of frame)
      varying vec2 vUv;
      void main() {
        float v = vUv.y;
        vec3 c = mix(uHorizon, uMid, smoothstep(uY.x, uY.y, v));
        c = mix(c, uTop, smoothstep(uY.y, uY.z, v));
        // broad, off-centre back light (brighter to the lower right, as in the reference)
        vec2 d = vec2((vUv.x - 0.68) * uAspect, v - uGlowY);
        c += uGlow * exp(-dot(d * vec2(0.7, 1.5), d * vec2(0.7, 1.5)) * 2.2) * 0.8 * mix(0.08, 1.0, smoothstep(uY.z + 0.1, uY.x, v));
        c *= mix(0.82, 1.0, smoothstep(0.0, 0.7, vUv.x + (1.0 - v) * 0.4)); // darker top-left
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const backdrop = new Mesh(new PlaneGeometry(2, 2), backdropMat);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  scene.add(backdrop);

  // slab
  const sx = SLAB.maxX - SLAB.minX;
  const sz = SLAB.maxZ - SLAB.minZ;
  const topMat = slabTopMaterial(palette);
  const slab = new Group();
  slab.rotation.y = SLAB.yaw;
  const cLocal = new Vector3(SLAB.maxX, 0, SLAB.maxZ).applyAxisAngle(new Vector3(0, 1, 0), SLAB.yaw);
  slab.position.set(SLAB.corner[0] - cLocal.x, 0, SLAB.corner[1] - cLocal.z);
  slab.updateMatrixWorld(true);
  topMat.uniforms.uInvSlab.value.copy(slab.matrixWorld).invert();
  scene.add(slab);
  const top = new Mesh(new PlaneGeometry(sx, sz), topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.set((SLAB.minX + SLAB.maxX) / 2, 0, (SLAB.minZ + SLAB.maxZ) / 2);
  slab.add(top);
  const front = new Mesh(new PlaneGeometry(sx, SLAB.thickness), slabSideMaterial(palette, 1.0));
  front.position.set((SLAB.minX + SLAB.maxX) / 2, -SLAB.thickness / 2, SLAB.maxZ);
  slab.add(front);
  const right = new Mesh(new PlaneGeometry(sz, SLAB.thickness), slabSideMaterial(palette, 0.72));
  right.rotation.y = Math.PI / 2;
  right.position.set(SLAB.maxX, -SLAB.thickness / 2, (SLAB.minZ + SLAB.maxZ) / 2);
  slab.add(right);
  // thin glowing edge lines along the top front and right edges (HDR, bloom picks them up)
  const edgeMat = new ShaderMaterial({
    uniforms: {
      uC: { value: lin(palette.edgeLine, LOOK.edgeLineHDR) },
      uFogColor: { value: lin(palette.skyMid).lerp(lin(palette.skyHorizon), 0.45) },
      uFogDensity: { value: LOOK.fogDensity },
    },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vWorld = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 uC; varying vec3 vWorld; ${FOG_GLSL} void main(){ gl_FragColor = vec4(applyFog(uC, vWorld), 1.0); }`,
  });
  const ew = 0.06;
  const edgeFront = new Mesh(new BoxGeometry(sx, ew, ew), edgeMat);
  edgeFront.position.set((SLAB.minX + SLAB.maxX) / 2, -ew / 2, SLAB.maxZ);
  slab.add(edgeFront);
  const edgeRight = new Mesh(new BoxGeometry(ew, ew, sz), edgeMat);
  edgeRight.position.set(SLAB.maxX, -ew / 2, (SLAB.minZ + SLAB.maxZ) / 2);
  const edgeCorner = new Mesh(new BoxGeometry(ew * 0.8, SLAB.thickness, ew * 0.8), edgeMat);
  edgeCorner.position.set(SLAB.maxX, -SLAB.thickness / 2, SLAB.maxZ);
  edgeCorner.scale.set(1, 1, 1);
  // right-front and corner edges carry a dimmer rim (the left-front edge is the bright one)
  const edgeMatDim = edgeMat.clone();
  edgeMatDim.uniforms.uC.value = lin(palette.edgeLine, LOOK.edgeLineHDR * 0.3);
  edgeRight.material = edgeMatDim;
  edgeCorner.material = edgeMatDim;
  slab.add(edgeRight);
  const slabParts: Object3D[] = [slab];

  // lights (the coins are mostly lit by the environment; these add crisp highlights)
  const key = new DirectionalLight(lin(palette.envKey), LOOK.keyDirect);
  key.position.set(-6, 14, -10);
  scene.add(key);
  const fill = new DirectionalLight(lin(palette.envFill), 0.9);
  fill.position.set(6, 4, 14);
  scene.add(fill);

  // coins
  const coins = buildCoins();
  const coinMat = new MeshPhysicalMaterial({
    color: lin(palette.coin),
    metalness: 1.0,
    roughness: palette.coinRoughness,
    envMap: envTex,
    envMapIntensity: LOOK.envIntensity,
    clearcoat: 0.2,
    clearcoatRoughness: 0.2,
  });
  // soft contact shadow under every stack (a dark radial decal just above the slab)
  const shadowMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uStrength: { value: LOOK.contactShadow } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uStrength; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; float a = exp(-r * r * 4.0) * (1.0 - smoothstep(0.85, 1.0, r)); gl_FragColor = vec4(0.0, 0.0, 0.0, a * uStrength); }`,
  });
  const shadowGeom = new PlaneGeometry(COIN.radius * 4.4, COIN.radius * 4.4);
  shadowGeom.rotateX(-Math.PI / 2);
  STACKS.forEach((st) => {
    const sh = new Mesh(shadowGeom, shadowMat);
    sh.position.set(st.x * SPREAD, 0.004, st.z * SPREAD);
    sh.renderOrder = 1;
    scene.add(sh);
  });

  const coinMesh = new InstancedMesh(geom, coinMat, coins.length);
  coinMesh.frustumCulled = false;
  scene.add(coinMesh);

  // arrows
  const arrowGeom = new PlaneGeometry(1 + 2 * 0.9, 2.6 + 2 * 0.9);
  arrowGeom.translate(0, -1.3, 0);
  const arrows = ARROWS.map((a) => {
    const mat = arrowMaterial(palette);
    const mesh = new Mesh(arrowGeom, mat);
    mesh.renderOrder = 10;
    scene.add(mesh);
    // the stack this arrow belongs to: the nearest one
    const stack = [...STACKS].sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0];
    return { cfg: a, mesh, mat, stack };
  });

  // planar reflection target for the slab top

  const rtW = Math.max(2, Math.round(width * renderer.getPixelRatio() * LOOK.reflectionResolution));
  const rtH = Math.max(2, Math.round(height * renderer.getPixelRatio() * LOOK.reflectionResolution));
  const reflRT = new WebGLRenderTarget(rtW, rtH, {
    type: HalfFloatType,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
  });
  const reflCam = new PerspectiveCamera();
  const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  topMat.uniforms.tRefl.value = reflRT.texture;
  // blur radius scales with resolution so 1080p and 4K look the same
  topMat.uniforms.uTexel.value.set((1 / rtW) * (rtW / 960), (1 / rtH) * (rtH / 540), 0);

  // post: HDR half-float → multi-scale bloom → AgX → grain + dither
  const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 4 });
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({
    mipmapBlur: true,
    intensity: LOOK.bloom.intensity,
    luminanceThreshold: LOOK.bloom.threshold,
    luminanceSmoothing: LOOK.bloom.smoothing,
    radius: LOOK.bloom.radius,
    levels: LOOK.bloom.levels,
  });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode[LOOK.toneMapping] });
  renderer.toneMappingExposure = LOOK.exposure;
  const grain = new GrainDitherEffect(LOOK.grain);
  const effects = [bloom, tone, grain] as const;
  const vignette = LOOK.vignette > 0 ? new VignetteEffect({ darkness: LOOK.vignette, offset: 0.3 }) : null;
  composer.addPass(new EffectPass(camera, ...(vignette ? [bloom, vignette, tone, grain] : effects)));
  // edge anti-aliasing after tone mapping (MSAA alone left stair-steps on the coin rims)
  // SMAA loads its lookup images asynchronously: wait for them, or a cold-start frame
  // would render without anti-aliasing and differ from the same frame in a full render.
  const smaa = new SMAAEffect({ preset: SMAAPreset.ULTRA });
  await new Promise<void>((resolve) => {
    const w = smaa as unknown as { weightsMaterial: { searchTexture: unknown; areaTexture: unknown } };
    if (w.weightsMaterial.searchTexture && w.weightsMaterial.areaTexture) resolve();
    else (smaa as unknown as { addEventListener: (t: string, f: () => void) => void }).addEventListener("load", () => resolve());
  });
  composer.addPass(new EffectPass(camera, smaa));

  const dummy = new Object3D();
  const q = new Quaternion();
  const tmpM = new Matrix4();

  const renderFrame = (frame: number) => {
    const t = frame / fps;

    // camera
    const cam = cameraAt(t);
    camera.position.copy(cam.pos);
    camera.fov = cam.fov;
    camera.aspect = width / height;
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // backdrop gradient follows the crane
    {
      const k = easeInOutCubic(clamp(t / (DURATION_IN_FRAMES / fps)));
      const a = LOOK.backdrop.start;
      const b = LOOK.backdrop.end;
      backdropMat.uniforms.uY.value.set(lerp(a.horizonY, b.horizonY, k), lerp(a.midY, b.midY, k), lerp(a.topY, b.topY, k));
    }

    // coins: each drops from above with a small settle bounce
    coins.forEach((c, i) => {
      let y = c.y;
      let visible = true;
      if (c.landT > 0) {
        const u = (t - (c.landT - TIMING.coinDrop)) / TIMING.coinDrop;
        if (u < 0) visible = false;
        else if (u < 1) {
          const fall = 1 - easeOutCubic(u * 1.15);
          const bounce = u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) * 0.06 : 0;
          y = c.y + Math.max(0, fall) * TIMING.dropHeight + bounce;
        }
      }
      dummy.position.set(c.x, y, c.z);
      q.setFromAxisAngle(new Vector3(0, 1, 0), c.rot);
      dummy.quaternion.copy(q);
      dummy.rotation.x += c.tilt;
      dummy.scale.setScalar(visible ? 1 : 0.0001);
      dummy.updateMatrix();
      coinMesh.setMatrixAt(i, dummy.matrix);
    });
    coinMesh.instanceMatrix.needsUpdate = true;

    // arrows: rise from behind their stack, then a gentle pulse
    const sorted = [...arrows].sort((a, b) => a.cfg.order - b.cfg.order);
    sorted.forEach((a, idx) => {
      const start = TIMING.arrowsStart + idx * TIMING.arrowStagger;
      const appear = clamp((t - start) / TIMING.arrowRise);
      const fadeIn = clamp((t - start) / (TIMING.arrowRise * 0.4));
      const grow = appear * appear * (3 - 2 * appear);
      const s = a.cfg.scale * lerp(0.35, 1, grow);
      // the arrow rides on top of its stack while the stack grows
      const st = a.stack;
      const tipY = stackTopAt(st, t) + (a.cfg.tip - st.count * COIN.thickness) * (s / a.cfg.scale);
      a.mesh.position.set(a.cfg.x * SPREAD, tipY, a.cfg.z * SPREAD);
      a.mesh.scale.setScalar(s);
      // billboard around the vertical axis so arrows always read flat to the camera
      a.mesh.rotation.set(0, Math.atan2(camera.position.x - a.cfg.x * SPREAD, camera.position.z - a.cfg.z * SPREAD), 0);
      a.mesh.visible = appear > 0;
      a.mat.uniforms.uAlpha.value = fadeIn;
      const ph = (t - start - TIMING.arrowRise) / TIMING.pulsePeriod;
      a.mat.uniforms.uPulse.value = 1 + (t > start + TIMING.arrowRise ? 0.1 * Math.sin(ph * Math.PI * 2 + idx * 0.9) : 0);
    });

    // planar reflection: mirror the camera in the slab plane (y = 0)
    reflCam.copy(camera);
    reflCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    const tgt = cam.target.clone();
    reflCam.up.set(0, -1, 0);
    reflCam.lookAt(tgt.x, -tgt.y, tgt.z);
    reflCam.updateProjectionMatrix();
    reflCam.updateMatrixWorld();
    tmpM.copy(bias).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
    topMat.uniforms.uTexMatrix.value.copy(tmpM);
    slabParts.forEach((o) => (o.visible = false));
    renderer.setRenderTarget(reflRT);
    renderer.clear();
    renderer.render(scene, reflCam);
    renderer.setRenderTarget(null);
    slabParts.forEach((o) => (o.visible = true));

    grain.setFrame(frame);
    composer.render(0); // explicit delta: no clock inside post-processing
  };

  const dispose = () => {
    composer.dispose();
    reflRT.dispose();
    envTex.dispose();
  };
  const world: World = { renderFrame, dispose };
  return world;
};
