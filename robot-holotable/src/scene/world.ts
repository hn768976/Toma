import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  BloomEffect,
  ChromaticAberrationEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { CAMERA, FPS, GESTURES, ICONS, PALETTE, ROBOTS, SCREEN, SEED, TABLE, Vec3 } from "../config";
import { LOOK } from "../look";
import { mulberry32 } from "../rng";
import { ArmPose, restArm, Robot } from "./robot";
import { makeDashboard, makeHudRing, makeIcon, makeTableHud } from "./textures";

export type Variant = "v1" | "v2";

// ---------------------------------------------------------------------------
// helpers (pure functions of time: every value is derived from the frame)
// ---------------------------------------------------------------------------
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const win = (inK: number[], outK: number[] | null, t: number) =>
  smooth(inK[0], inK[1], t) * (outK ? 1 - smooth(outK[0], outK[1], t) : 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const easeOutCubic = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const easeInOut = (x: number) => {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2;
};
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Final grain + dither effect (frame-seeded; no clock)
// ---------------------------------------------------------------------------
class GrainDitherEffect extends Effect {
  constructor() {
    super(
      "GrainDitherEffect",
      /* glsl */ `
      uniform float uFrame;
      uniform float uGrain;
      uniform float uSat;
      float h3(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p, p.yzx+19.19); return fract((p.x+p.y)*p.z); }
      vec3 toS(vec3 c){ return mix(12.92*c, 1.055*pow(max(c,vec3(0.0)), vec3(1.0/2.4))-0.055, step(vec3(0.0031308), c)); }
      vec3 toL(vec3 c){ return mix(c/12.92, pow((max(c,vec3(0.0))+0.055)/1.055, vec3(2.4)), step(vec3(0.04045), c)); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 lc = clamp(inputColor.rgb, 0.0, 1.0);
        float y = dot(lc, vec3(0.2126, 0.7152, 0.0722));
        lc = clamp(mix(vec3(y), lc, uSat), 0.0, 1.0);
        vec3 s = toS(lc);
        vec2 px = floor(gl_FragCoord.xy);
        float g = (h3(vec3(px, uFrame)) + h3(vec3(px + 17.0, uFrame + 3.0)) - 1.0) * 1.7320508;
        float d = h3(vec3(px * 1.37, uFrame * 0.73 + 11.0)) - h3(vec3(px * 0.71 + 5.0, uFrame * 1.31));
        float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float keep = smoothstep(0.0, 0.02, lum); // grain fades out in pure black
        s += (g * uGrain * keep + d * step(0.002, lum)) / 255.0;
        outputColor = vec4(toL(clamp(s, 0.0, 1.0)), inputColor.a);
      }`,
      {
        uniforms: new Map<string, THREE.Uniform>([
          ["uFrame", new THREE.Uniform(0)],
          ["uGrain", new THREE.Uniform(LOOK.grain)],
          ["uSat", new THREE.Uniform(LOOK.saturation)],
        ]),
      },
    );
  }
}

class ExposureEffect extends Effect {
  constructor() {
    super(
      "ExposureEffect",
      /* glsl */ `
      uniform float uExposure;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        outputColor = vec4(inputColor.rgb * uExposure, inputColor.a);
      }`,
      { uniforms: new Map<string, THREE.Uniform>([["uExposure", new THREE.Uniform(LOOK.exposure)]]) },
    );
  }
}

// ---------------------------------------------------------------------------
// Floor: planar reflection + glossy tiles + light pool + contact shadows
// ---------------------------------------------------------------------------
const FloorShader = {
  name: "HoloFloor",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uBase: { value: new THREE.Color(PALETTE.floor) },
    uGrid: { value: new THREE.Color(PALETTE.floorGrid) },
    uRing: { value: new THREE.Color(PALETTE.ring) },
    uReflect: { value: LOOK.floorReflect },
    uRough: { value: LOOK.floorRoughness },
    uFogColor: { value: new THREE.Color(LOOK.fogColor) },
    uFogDensity: { value: LOOK.fogDensity },
    uFeet: { value: [] as THREE.Vector3[] },
    uCamPos: { value: new THREE.Vector3() },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUvR;
    varying vec3 vWorld;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      vUvR = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uBase; uniform vec3 uGrid; uniform vec3 uRing; uniform vec3 uFogColor;
    uniform float uReflect; uniform float uRough; uniform float uFogDensity;
    uniform vec3 uFeet[8];
    uniform vec3 uCamPos;
    varying vec4 vUvR;
    varying vec3 vWorld;
    float gridLine(vec2 p, float w){ vec2 g = abs(fract(p) - 0.5); vec2 fw = fwidth(p); vec2 l = smoothstep(vec2(0.5 - w) - fw, vec2(0.5 - w), g); return max(l.x, l.y); }
    void main() {
      vec2 p = vWorld.xz;
      float r = length(p);
      // base: dark blue glossy tiles lit by a soft pool under the table + front wash
      vec3 col = uBase * (0.95 + 0.85 * exp(-r * r * 0.09) + 0.55 * smoothstep(-1.0, 6.0, vWorld.z));
      // tile seams (1 m tiles) and a finer sub-grid
      float seams = gridLine(p / 1.0, 0.012);
      float sub = gridLine(p / 0.5, 0.006) * 0.35;
      col += uGrid * seams * 0.09 * exp(-r * 0.22);
      // per-tile tonal variation (large-scale texture)
      vec2 cell = floor(p);
      float tv = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
      col *= 0.9 + 0.2 * tv;
      // cyan spill from the pedestal ring
      float ringD = abs(r - ${TABLE.baseRadius.toFixed(3)});
      col += uRing * (exp(-ringD * 18.0) * 0.08 + exp(-ringD * 70.0) * 0.5);
      // blurred reflection (glossy): 5 taps, offset grows with roughness
      vec2 ruv = vUvR.xy / vUvR.w;
      float o = uRough * 0.006;
      vec3 refl = texture2D(tDiffuse, ruv).rgb * 0.4;
      refl += texture2D(tDiffuse, ruv + vec2(o, 0.0)).rgb * 0.15;
      refl += texture2D(tDiffuse, ruv - vec2(o, 0.0)).rgb * 0.15;
      refl += texture2D(tDiffuse, ruv + vec2(0.0, o * 1.8)).rgb * 0.15;
      refl += texture2D(tDiffuse, ruv - vec2(0.0, o * 1.8)).rgb * 0.15;
      vec3 V = normalize(uCamPos - vWorld);
      float fres = 0.35 + 0.65 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
      col += refl * uReflect * fres * (1.0 - 0.5 * seams);
      // contact shadows under the feet
      float sh = 0.0;
      for (int i = 0; i < 8; i++) { vec2 d = p - uFeet[i].xz; sh += exp(-dot(d, d) / (uFeet[i].y * uFeet[i].y)); }
      col *= 1.0 - 0.6 * clamp(sh, 0.0, 1.0);
      // distance fog
      float dist = length(uCamPos - vWorld);
      float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
      col = mix(col, uFogColor, f);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// ---------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------
export class RobotWorld {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(CAMERA.fov, 16 / 9, 0.05, 80);
  composer: EffectComposer;
  grain: GrainDitherEffect;
  robots: Robot[] = [];
  icons: THREE.Mesh[] = [];
  hazeCards: THREE.Mesh[] = [];
  screen: THREE.Mesh;
  hud: THREE.Mesh;
  floor: Reflector;
  variant: Variant;
  size = new THREE.Vector2();

  constructor(renderer: THREE.WebGLRenderer, variant: Variant) {
    this.renderer = renderer;
    this.variant = variant;
    renderer.toneMapping = THREE.NoToneMapping; // AgX is applied after bloom in the composer
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.autoClear = false;
    const s = this.scene;
    s.fog = new THREE.FogExp2(LOOK.fogColor, LOOK.fogDensity);

    // --- environment for reflections: three.js RoomEnvironment (walls tinted navy so the
    // chrome reads blue, its softbox lights kept bright) plus bright strip lights.
    const envScene = new RoomEnvironment();
    envScene.traverse((o) => {
      const mm = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (mm && mm instanceof THREE.MeshStandardMaterial) mm.color.set(LOOK.envRoomTint);
      if (mm && mm instanceof THREE.MeshBasicMaterial) mm.color.multiplyScalar(LOOK.envSoftbox);
    });
    const strip = (w: number, h: number, pos: Vec3, color: string, k: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.lookAt(0, 1, 0);
      envScene.add(m);
    };
    strip(6, 0.6, [0, 7, 2], "#d8e0ff", 1.9);
    strip(0.35, 6, [-5, 3, 3], "#cfe0ff", 2.2);
    strip(0.35, 6, [5, 3, 3], "#cfe0ff", 2.2);
    strip(0.3, 6, [-3, 3, -5], "#5f7fff", 4);
    strip(0.3, 6, [3, 3, -5], "#5f7fff", 4);
    strip(0.8, 5, [-6, 3, 2], "#c8d6ff", 3.0);
    strip(0.8, 5, [6, 3, -1], "#c8d6ff", 3.0);
    strip(4, 1.2, [0, 2, -7], "#3a5cff", 2);
    strip(8, 0.3, [0, 0.4, 6], "#5a7cff", 0.6);
    strip(1.2, 4, [0.6, 1.2, 7], "#d8dcff", 2.2);
    strip(0.6, 4, [-3.5, 1.2, 6], "#9fb4ff", 2.0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    s.environment = pmrem.fromScene(envScene, 0.03).texture;
    s.environmentIntensity = LOOK.envIntensity;
    pmrem.dispose();

    // --- background: deep navy room with a soft back light behind the table
    const bg = new THREE.Mesh(
      new THREE.SphereGeometry(40, 64, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
        uniforms: {
          uFogC: { value: new THREE.Color(LOOK.fogColor) },
          uDeep: { value: new THREE.Color(PALETTE.bgDeep) },
          uNavy: { value: new THREE.Color(PALETTE.bgNavy) },
          uGlow: { value: new THREE.Color(PALETTE.backLight).multiplyScalar(LOOK.backGlow) },
          uHaze: { value: new THREE.Color(PALETTE.hazeLight).multiplyScalar(LOOK.topHaze) },
        },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uFogC; uniform vec3 uDeep; uniform vec3 uNavy; uniform vec3 uGlow; uniform vec3 uHaze; varying vec3 vP;
          void main(){
            vec3 c = mix(uNavy, uDeep, smoothstep(-0.03, 0.14, vP.y));
            c = mix(uFogC, c, smoothstep(-0.02, 0.22, vP.y));
            c = mix(uFogC, c, smoothstep(-0.3, -0.02, -vP.y) * 0.0 + 1.0);
            // soft back light: wide halo + tighter core, behind/above the table
            vec3 d = normalize(vec3(0.0, 0.18, -1.0));
            float a = max(dot(vP, d), 0.0);
            c += uGlow * (0.35 * pow(a, 14.0) + 0.35 * pow(a, 60.0));
            // soft blue light haze from the top-left and top-centre
            c += uHaze * (1.0 * pow(max(dot(vP, normalize(vec3(-0.42, 0.3, -0.86))), 0.0), 12.0)
                        + 0.8 * pow(max(dot(vP, normalize(vec3(0.05, 0.3, -0.95))), 0.0), 14.0));
            // side washes left/right (light spilling on the far walls)
            c += uGlow * 0.18 * pow(max(dot(vP, normalize(vec3(-1.0, 0.25, -0.6))), 0.0), 8.0);
            c += uGlow * 0.18 * pow(max(dot(vP, normalize(vec3(1.0, 0.25, -0.6))), 0.0), 8.0);
            // faint vertical light streaks / wall panels
            float az = atan(vP.x, -vP.z);
            float streak = pow(max(cos(az * 22.0), 0.0), 60.0) * smoothstep(-0.02, 0.2, vP.y) * (1.0 - smoothstep(0.2, 0.6, vP.y));
            c += uGlow * 0.05 * streak * smoothstep(0.15, 0.9, abs(az));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    bg.renderOrder = -10;
    s.add(bg);

    // --- materials
    const rand = mulberry32(SEED);
    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = noiseCanvas.height = 256;
    const nctx = noiseCanvas.getContext("2d")!;
    const img = nctx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const v = 150 + Math.floor(rand() * 70);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    nctx.putImageData(img, 0, 0);
    const roughTex = new THREE.CanvasTexture(noiseCanvas);
    roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(3, 3);
    const shell = new THREE.MeshPhysicalMaterial({
      color: PALETTE.robotShell,
      metalness: 0.88,
      roughness: 0.42,
      roughnessMap: roughTex,
      clearcoat: 0.35,
      clearcoatRoughness: 0.12,
    });
    const joint = new THREE.MeshPhysicalMaterial({ color: PALETTE.robotJoint, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 });
    const visor = new THREE.MeshPhysicalMaterial({ color: PALETTE.visor, metalness: 0.3, roughness: 0.06, clearcoat: 1 });

    // --- robots
    for (const spec of ROBOTS) {
      const r = new Robot({ shell, joint, visor, eye: new THREE.MeshBasicMaterial({ color: new THREE.Color("#8fe6ff").multiplyScalar(LOOK.eyeEmissive) }) });
      r.root.position.set(...spec.pos);
      r.root.rotation.y = (spec.yaw * Math.PI) / 180;
      r.root.scale.set(spec.scale * 0.9, spec.scale, spec.scale * 0.9); // slimmer silhouette
      s.add(r.root);
      this.robots.push(r);
      // blue rim light from behind (away from camera) on every robot
      const rimR = new THREE.SpotLight(PALETTE.rimLight, LOOK.robotRimIntensity, 0, 0.42, 0.6, 2);
      rimR.position.set(spec.pos[0] * 1.25 + 0.0, 2.9, spec.pos[2] - 2.4);
      rimR.target.position.set(spec.pos[0], 1.15, spec.pos[2]);
      s.add(rimR, rimR.target);
    }

    // --- table
    const steel = new THREE.MeshPhysicalMaterial({ color: PALETTE.pedestal, metalness: 0.72, roughness: 0.3, roughnessMap: roughTex, clearcoat: 0.5 });
    const dark = new THREE.MeshPhysicalMaterial({ color: PALETTE.tableTop, metalness: 0.6, roughness: 0.2, clearcoat: 1 });
    const glow = (hex: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: true });
    const table = new THREE.Group();
    const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
      const o = new THREE.Mesh(g, m);
      o.position.y = y;
      table.add(o);
      return o;
    };
    add(new THREE.CylinderGeometry(TABLE.baseRadius, TABLE.baseRadius + 0.03, 0.07, 96), steel, 0.035);
    add(new THREE.TorusGeometry(TABLE.baseRadius + 0.012, 0.012, 16, 160), glow(PALETTE.ring, LOOK.ringEmissive), 0.07).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(TABLE.pedestalRadius, TABLE.pedestalRadius * 1.05, 0.82, 96, 1), steel, 0.48);
    for (const y of [0.18, 0.36, 0.62]) add(new THREE.TorusGeometry(TABLE.pedestalRadius + 0.004, 0.012, 12, 96), joint, y).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(TABLE.pedestalRadius * 1.25, TABLE.pedestalRadius, 0.08, 96), steel, 0.86);
    add(new THREE.CylinderGeometry(TABLE.topRadius, TABLE.topRadius * 0.96, 0.075, 128), steel, TABLE.topY);
    add(new THREE.TorusGeometry(TABLE.topRadius - 0.01, 0.03, 20, 160), steel, TABLE.topY + 0.035).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(TABLE.topRadius - 0.05, TABLE.topRadius - 0.05, 0.02, 128), dark, TABLE.topY + 0.035);
    add(new THREE.TorusGeometry(TABLE.topRadius + 0.015, 0.022, 16, 160), steel, TABLE.topY - 0.03).rotation.x = Math.PI / 2; // lower tier
    const hudMat = new THREE.MeshBasicMaterial({
      map: makeTableHud(),
      color: new THREE.Color(PALETTE.holo).multiplyScalar(LOOK.holoEmissive),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hudOuter = add(new THREE.CircleGeometry(TABLE.topRadius - 0.04, 128), hudMat, TABLE.topY + 0.072); // floats just above the rim
    hudOuter.rotation.x = -Math.PI / 2;
    // slowly turning inner ring (rotated per frame from useCurrentFrame time)
    this.hud = add(
      new THREE.CircleGeometry(TABLE.topRadius * 0.55, 128),
      new THREE.MeshBasicMaterial({
        map: makeHudRing(),
        color: new THREE.Color(PALETTE.holo).multiplyScalar(LOOK.holoEmissive * 1.1),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      TABLE.topY + 0.076,
    );
    this.hud.rotation.x = -Math.PI / 2;
    // glowing light band at the hologram's edge so the HUD reads even from the low camera
    const band = add(
      new THREE.CylinderGeometry(TABLE.topRadius - 0.045, TABLE.topRadius - 0.045, 0.09, 160, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uC: { value: new THREE.Color(PALETTE.holo).multiplyScalar(LOOK.hudBand) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uC; varying vec2 vUv;
          void main(){ float f = pow(1.0 - vUv.y, 2.2); float ticks = 0.75 + 0.25 * step(0.5, fract(vUv.x * 96.0)); gl_FragColor = vec4(uC * f * ticks, 1.0); }`,
      }),
      TABLE.topY + 0.115,
    );
    band.renderOrder = 7;
    // bright nodes on the table rim
    const nodeMat = glow(PALETTE.accentCyan, LOOK.nodeEmissive);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + 0.11;
      const n = add(new THREE.SphereGeometry(0.01, 12, 8), nodeMat, TABLE.topY + 0.05);
      n.position.x = Math.cos(a) * (TABLE.topRadius - 0.09);
      n.position.z = Math.sin(a) * (TABLE.topRadius - 0.09);
    }
    s.add(table);
    // floor glow disc around the base (soft additive halo)
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(TABLE.baseRadius - 0.05, TABLE.baseRadius + 0.5, 128),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uC: { value: new THREE.Color(PALETTE.ring).multiplyScalar(0.05) }, uR: { value: TABLE.baseRadius } },
        vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uC; uniform float uR; varying vec3 vP; void main(){ float d = abs(length(vP.xy) - uR); gl_FragColor = vec4(uC * exp(-d * 18.0), 1.0);} `,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.003;
    s.add(halo);

    // --- atmosphere: a soft volumetric wash around the hologram and faint light shafts
    const hazeMat = (k: number, soft: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uC: { value: new THREE.Color(PALETTE.holoDeep).multiplyScalar(k * LOOK.hazeStrength) }, uSoft: { value: soft } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uC; uniform float uSoft; varying vec2 vUv;
          void main(){ vec2 d = vUv - 0.5; float r = length(d * vec2(1.0, uSoft)); gl_FragColor = vec4(uC * exp(-r * r * 16.0), 1.0);} `,
      });
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), hazeMat(1.0, 1.0));
    wash.position.set(0, 1.35, -0.6);
    s.add(wash);
    this.hazeCards.push(wash);
    for (const [x, rot] of [] as [number, number][]) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4), hazeMat(0.55, 0.12));
      shaft.position.set(x, 2.3, -1.2);
      shaft.rotation.z = rot;
      s.add(shaft);
    }

    // --- hologram dashboard
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN.width, SCREEN.height),
      new THREE.MeshBasicMaterial({
        map: makeDashboard(),
        color: new THREE.Color(1, 1, 1).multiplyScalar(LOOK.screenEmissive),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.screen.position.set(...SCREEN.center);
    this.screen.rotation.set((SCREEN.tiltDeg * Math.PI) / 180, (SCREEN.yawDeg * Math.PI) / 180, 0, "YXZ");
    this.screen.renderOrder = 5;
    s.add(this.screen);
    // faint glass edge: a thin bright bevel with a slight RGB split (refraction look)
    const edge = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN.width * 1.035, SCREEN.height * 1.06),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uK: { value: LOOK.glassEdge }, uAspect: { value: SCREEN.width / SCREEN.height } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform float uK; uniform float uAspect; varying vec2 vUv;
          float box(vec2 uv, float inset){ vec2 p = abs(uv - 0.5) * vec2(uAspect, 1.0); vec2 h = vec2(0.5 * uAspect, 0.5) - inset;
            vec2 q = p - h + 0.03; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.03; }
          void main(){
            float r = exp(-abs(box(vUv, 0.0115)) * 260.0);
            float g = exp(-abs(box(vUv, 0.0130)) * 260.0);
            float b = exp(-abs(box(vUv, 0.0145)) * 260.0);
            float halo = exp(-abs(box(vUv, 0.013)) * 45.0) * 0.25;
            vec3 c = vec3(r * 0.7, g * 0.95, b * 1.2) + vec3(0.35, 0.75, 1.0) * halo;
            gl_FragColor = vec4(c * uK, 1.0);
          }`,
      }),
    );
    edge.position.z = 0.003;
    edge.renderOrder = 6;
    this.screen.add(edge);

    // --- icon tiles (billboards)
    for (const ic of ICONS) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(ic.size, ic.size),
        new THREE.MeshBasicMaterial({
          map: makeIcon(ic.glyph),
          color: new THREE.Color(PALETTE.iconCore).multiplyScalar(LOOK.iconEmissive),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      m.position.set(...ic.pos);
      m.renderOrder = 6;
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(ic.size * 0.86, ic.size * 0.86),
        new THREE.MeshBasicMaterial({ color: "#16418a", transparent: true, opacity: 0.6, depthWrite: false }),
      );
      plate.position.z = -0.002;
      plate.renderOrder = 5;
      m.add(plate);
      // Only the outline + symbol are emissive; the bloom makes the core halo. The extra wide
      // halo is a CIRCULAR radial-gradient sprite (Gaussian falloff that reaches exactly 0
      // inside the circle, so the quad's square border never shows). Kept below the bloom
      // threshold so it adds soft blue light, not blown pixels.
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(ic.size * LOOK.iconHaloScale, ic.size * LOOK.iconHaloScale),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: new THREE.Color(PALETTE.iconHalo).multiplyScalar(LOOK.iconHaloGain) } },
          vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
          fragmentShader: `uniform vec3 uColor; varying vec2 vUv;
            void main(){
              float r = length(vUv - 0.5) * 2.0;           // 0 centre .. 1 circle edge
              float g = exp(-r * r * 5.0);                  // soft Gaussian falloff
              g *= 1.0 - smoothstep(0.55, 0.98, r);         // fades to exactly 0 before r = 1
              gl_FragColor = vec4(uColor * g, 1.0);
            }`,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.z = -0.004;
      halo.renderOrder = 4;
      m.add(halo);

      s.add(m);
      this.icons.push(m);
    }

    // --- lights (coloured; no pure white)
    const key = new THREE.SpotLight(PALETTE.keyLight, LOOK.keyIntensity, 0, 0.75, 0.8, 2);
    key.position.set(...LOOK.keyPos);
    key.target.position.set(0, 1, 0);
    s.add(key, key.target);
    const rim = new THREE.SpotLight(PALETTE.rimLight, LOOK.rimIntensity, 0, 0.9, 0.7, 2);
    rim.position.set(...LOOK.rimPos);
    rim.target.position.set(0, 1, 0.5);
    s.add(rim, rim.target);
    const front = new THREE.SpotLight(PALETTE.frontLight, LOOK.frontIntensity, 0, 0.5, 0.9, 2);
    front.position.set(...LOOK.frontPos);
    front.target.position.set(0, 0.8, 0);
    s.add(front, front.target);
    const fill = new THREE.PointLight(PALETTE.fillLight, LOOK.fillIntensity, 6, 2);
    fill.position.set(0, 1.4, 0.1);
    s.add(fill);
    const tableLight = new THREE.PointLight(PALETTE.holo, LOOK.fillIntensity * 0.3, 3.0, 2);
    tableLight.position.set(0, TABLE.topY + 0.25, 0);
    s.add(tableLight);
    s.add(new THREE.HemisphereLight("#3f8cff", "#0a142a", LOOK.hemiIntensity));

    // --- floor (planar reflection)
    const feet: THREE.Vector3[] = [];
    for (const spec of ROBOTS) {
      feet.push(new THREE.Vector3(spec.pos[0] + 0.1, 0.26, spec.pos[2]));
      feet.push(new THREE.Vector3(spec.pos[0] - 0.1, 0.26, spec.pos[2]));
    }
    FloorShader.uniforms.uFeet.value = feet;
    this.floor = new Reflector(new THREE.PlaneGeometry(60, 60), {
      clipBias: 0.003,
      textureWidth: 960,
      textureHeight: 540,
      shader: FloorShader,
      multisample: 4,
    });
    this.floor.rotation.x = -Math.PI / 2;
    s.add(this.floor);

    // --- post: HDR half-float, multi-scale bloom, then AgX, lens, grain
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    this.composer.addPass(new RenderPass(s, this.camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      levels: 8,
      luminanceThreshold: LOOK.bloomThreshold,
      luminanceSmoothing: LOOK.bloomSmoothing,
      intensity: LOOK.bloomIntensity,
      radius: LOOK.bloomRadius,
    });
    this.composer.addPass(new EffectPass(this.camera, new ExposureEffect(), bloom));
    // icon halo: the multi-scale mipmap bloom above. Only the icon outline + symbol are
    // emissive (white strokes x iconEmissive), so their halo is round and soft with no
    // geometry edges; tiles are a dim non-glowing blue plate.
    this.grain = new GrainDitherEffect();
    this.composer.addPass(
      new EffectPass(
        this.camera,
        new ChromaticAberrationEffect({ offset: new THREE.Vector2(LOOK.chromaticAberration, LOOK.chromaticAberration), radialModulation: true, modulationOffset: 0.35 }),
        new ToneMappingEffect({ mode: LOOK.toneMapping === "aces" ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.AGX }),
        new VignetteEffect({ offset: 0.3, darkness: LOOK.vignette }),
        this.grain,
      ),
    );
  }

  cameraAt(t: number): { pos: Vec3; target: Vec3; fov: number } {
    if (this.variant === "v1") {
      const c = CAMERA.v1;
      const k = easeOutCubic(t / c.pullSeconds);
      const pos = lerp3(c.startPos, c.endPos, k);
      const tgt = lerp3(c.startTarget, c.endTarget, k);
      const rest = clamp01((t - c.pullSeconds) / (10 - c.pullSeconds));
      const drift = easeInOut(rest);
      return { pos: [pos[0] + c.settleDrift[0] * drift, pos[1] + c.settleDrift[1] * drift, pos[2] + c.settleDrift[2] * drift], target: tgt, fov: lerp(c.startFov, CAMERA.fov, k) };
    }
    const c = CAMERA.v2;
    const k = easeInOut(t / 10);
    const az = (lerp(c.azimuthFrom, c.azimuthTo, k) * Math.PI) / 180;
    const d = lerp(c.distanceFrom, c.distanceTo, easeOutCubic(t / 4));
    const h = lerp(c.heightFrom, c.heightTo, k);
    return { pos: [Math.sin(az) * d, h, Math.cos(az) * d], target: c.target, fov: CAMERA.fov };
  }

  poseRobots(t: number) {
    const idle = (phase: number, amp = 1) => ({
      bob: 0.004 * Math.sin(TAU * (t / 3.2 + phase)) * amp,
      spineBend: 0.03 * Math.sin(TAU * (t / 4.1 + phase)) * amp,
      spineTwist: 0.04 * Math.sin(TAU * (t / 5.3 + phase * 1.7)) * amp,
      legShift: 0.02 * Math.sin(TAU * (t / 6.0 + phase)) * amp,
    });
    const arm = (o: Partial<ArmPose>): ArmPose => ({ ...restArm(), ...o });
    // front-left: reaches toward the table with the camera-side arm, then lowers it
    {
      const g = GESTURES.frontLeft;
      const k = Math.max(win(g.reachIn, g.reachOut, t), smooth(g.reachAgain[0], g.reachAgain[1], t) * 0.85);
      this.robots[0].pose({
        ...idle(0.1),
        headYaw: -0.12 + 0.1 * Math.sin(TAU * t / 5.5),
        headPitch: 0.3 + 0.12 * k,
        left: arm({ raise: 0.1, elbow: -0.35 }),
        right: arm({ raise: lerp(0.08, 1.05, k), out: lerp(0.12, -0.08, k), elbow: lerp(-0.3, -0.75, k), wrist: -0.3 * k }),
      });
    }
    // back-left: works on the table with both hands, small taps
    {
      const g = GESTURES.backLeft;
      const k = win(g.tapIn, g.tapOut, t);
      const tap = 0.08 * Math.max(0, Math.sin(TAU * t / 0.9)) * k;
      this.robots[1].pose({
        ...idle(0.4),
        headYaw: 0.35 + 0.15 * Math.sin(TAU * t / 6.2),
        headPitch: 0.32,
        left: arm({ raise: lerp(0.1, 0.75, k) - tap, out: 0.05, elbow: lerp(-0.3, -0.95, k) }),
        right: arm({ raise: lerp(0.1, 0.6, k), out: 0.05, elbow: lerp(-0.3, -0.85, k) }),
      });
    }
    // back-right: raises the screen-side arm and swipes across the hologram
    {
      const g = GESTURES.backRight;
      const k = win(g.raiseIn, null, t);
      const sw = win([g.swipe[0], g.swipe[0] + 0.6], [g.swipe[1] - 0.6, g.swipe[1]], t);
      const swipe = Math.sin(TAU * (t - g.swipe[0]) / 2.6) * sw;
      this.robots[2].pose({
        ...idle(0.7),
        headYaw: 0.25 + 0.1 * swipe,
        headPitch: 0.25 - 0.3 * k,
        left: arm({ raise: 0.08, elbow: -0.3 }),
        right: arm({ raise: lerp(0.08, 1.75, k), out: lerp(0.12, 0.05, k) + 0.22 * swipe, twist: 0.3 * k, elbow: lerp(-0.25, -0.45, k), wrist: 0.2 * swipe }),
      });
    }
    // front-right (back to camera): turns its head and gestures toward the board
    {
      const g = GESTURES.frontRight;
      const k = win(g.gestureIn, g.gestureOut, t);
      this.robots[3].pose({
        ...idle(0.25),
        headYaw: -0.15 + 0.3 * k,
        headPitch: 0.25,
        left: arm({ raise: lerp(0.08, 1.2, k), out: lerp(0.12, 0.25, k), elbow: lerp(-0.3, -0.9, k), wrist: -0.2 * k }),
        right: arm({ raise: 0.1, elbow: -0.35 }),
      });
    }
  }

  render(frame: number) {
    const t = frame / FPS;
    this.renderer.getSize(this.size);
    const pr = this.renderer.getPixelRatio();
    const key = `${this.size.x}x${this.size.y}@${pr}`;
    if ((this as unknown as { _k?: string })._k !== key) {
      (this as unknown as { _k?: string })._k = key;
      this.composer.setSize(this.size.x, this.size.y, false);
      const db = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.floor.getRenderTarget().setSize(Math.round(db.x / 2), Math.round(db.y / 2));
    }
    const { pos, target, fov } = this.cameraAt(t);
    this.camera.fov = fov;
    this.camera.aspect = this.size.x / this.size.y;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(...pos);
    this.camera.lookAt(...target);
    this.camera.updateMatrixWorld();
    this.poseRobots(t);
    // icons: gentle bob, always facing the camera
    this.icons.forEach((m, i) => {
      const ic = ICONS[i];
      m.position.set(ic.pos[0], ic.pos[1] + 0.025 * Math.sin(TAU * (t / 3.0 + i * 0.27)), ic.pos[2]);
      m.quaternion.copy(this.camera.quaternion);
    });
    // hologram shimmer (frame-driven)
    const shimmer = 1 + 0.04 * Math.sin(TAU * t * 1.3) + 0.02 * Math.sin(TAU * t * 3.7);
    (this.screen.material as THREE.MeshBasicMaterial).color.setScalar(LOOK.screenEmissive * shimmer);
    this.hud.rotation.z = t * LOOK.hudSpin;
    (FloorShader.uniforms.uCamPos.value as THREE.Vector3).copy(this.camera.position);
    ((this.floor.material as THREE.ShaderMaterial).uniforms.uCamPos.value as THREE.Vector3).copy(this.camera.position);
    this.grain.uniforms.get("uFrame")!.value = frame;
    this.composer.render(0);
  }
}
