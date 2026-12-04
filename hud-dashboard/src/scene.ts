// three.js scene + pmndrs post chain for the HUD wall.  No render loop: the
// Remotion component calls render(frame) once per frame, and every value used
// here is a pure function of that frame number.
import {
  BlendFunction,
  BloomEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import * as THREE from "three";
import {CameraKey, DENSITY_4K, FPS, HEIGHT, TILE, WALL_PITCH, WALL_ROLL, WALL_YAW, WIDTH} from "./config";
import {Dashboard} from "./dashboard";
import {LOOK} from "./look";

// ------------------------------------------------------------ grade + grain
// Screen-space atmosphere (top-right haze, left-edge shade, black lift) and a
// frame-seeded film grain + ±1/255 dither.  Runs last, before sRGB encode.
const GRADE_FS = /* glsl */ `
uniform vec3 uHaze;
uniform vec2 uHazeCenter;
uniform float uHazeRadius, uHazeStrength, uLeftShade, uGrain, uFrame, uPr;
uniform vec3 uLift;
uniform float uSat;
float hash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec2 d = (uv - vec2(uHazeCenter.x, 1.0 - uHazeCenter.y)) * vec2(aspect, 1.0);
  float h = exp(-dot(d, d) / (uHazeRadius * uHazeRadius));
  c += uHaze * uHazeStrength * h;
  c *= 1.0 - uLeftShade * smoothstep(0.35, 0.0, uv.x);
  // desaturate the shadows only: highlights keep their full, emissive colour
  float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l0), c, mix(uSat, 1.0, smoothstep(0.08, 0.45, l0)));
  c = c + uLift * (1.0 - c);
  // grain on a 2-px (4K) cell, faded out in black; then triangular dither
  vec2 px = floor(gl_FragCoord.xy / uPr / 2.0);
  float g1 = hash(vec3(px, uFrame)), g2 = hash(vec3(px + 17.0, uFrame + 3.0));
  float gauss = sqrt(-2.0 * log(max(g1, 1e-4))) * cos(6.28318 * g2);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += gauss * uGrain / 255.0 * smoothstep(0.0, 0.01, lum);
  float dt = hash(vec3(gl_FragCoord.xy, uFrame + 7.0)) + hash(vec3(gl_FragCoord.yx + 3.0, uFrame + 11.0)) - 1.0;
  c += dt / 255.0 * 0.25;  // linear space: ~1/255 after sRGB encoding in the darks
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`;

class GradeEffect extends Effect {
  constructor(pr: number) {
    super("GradeEffect", GRADE_FS, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uHaze", new THREE.Uniform(new THREE.Color(LOOK.hazeColor))],
        ["uHazeCenter", new THREE.Uniform(new THREE.Vector2(...LOOK.hazeCenter))],
        ["uHazeRadius", new THREE.Uniform(LOOK.hazeRadius)],
        ["uHazeStrength", new THREE.Uniform(LOOK.hazeStrength)],
        ["uLeftShade", new THREE.Uniform(LOOK.leftShade)],
        ["uLift", new THREE.Uniform(new THREE.Color(LOOK.blackLift))],
        ["uGrain", new THREE.Uniform(LOOK.grain)],
        ["uSat", new THREE.Uniform(LOOK.saturation)],
        ["uFrame", new THREE.Uniform(0)],
        ["uPr", new THREE.Uniform(pr)],
      ]),
    });
  }
}

/** linear exposure applied before the tone curve */
class ExposureEffect extends Effect {
  constructor() {
    super("ExposureEffect", `uniform float uExposure;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  outputColor = vec4(inputColor.rgb * uExposure, inputColor.a);
}`, {blendFunction: BlendFunction.NORMAL, uniforms: new Map([["uExposure", new THREE.Uniform(LOOK.exposure)]])});
  }
}

export type CameraState = {target: [number, number]; offset: [number, number, number]; fov: number};

export class HudScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  wall = new THREE.Group();
  dashboard: Dashboard;
  texture: THREE.CanvasTexture;
  composer: EffectComposer;
  dof: DepthOfFieldEffect;
  grade: GradeEffect;
  pr: number;

  constructor(canvas: HTMLCanvasElement, pr: number) {
    this.pr = pr;
    const w = Math.round(WIDTH * pr);
    const h = Math.round(HEIGHT * pr);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping; // done in the post chain

    this.scene.background = new THREE.Color(LOOK.fogColor);
    this.scene.fog = new THREE.FogExp2(new THREE.Color(LOOK.fogColor), LOOK.fogDensity);

    // the wall: one huge plane, the dashboard tile repeats across it
    this.dashboard = new Dashboard(DENSITY_4K * pr);
    this.texture = new THREE.CanvasTexture(this.dashboard.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.wrapS = this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    const SIZE = 192;
    this.texture.repeat.set(SIZE / TILE, SIZE / TILE);
    const mat = new THREE.MeshBasicMaterial({map: this.texture, color: new THREE.Color(LOOK.widgetGain, LOOK.widgetGain, LOOK.widgetGain), fog: true});
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mat);
    this.wall.add(plane);
    this.wall.rotation.order = "YXZ";
    this.wall.rotation.set(THREE.MathUtils.degToRad(WALL_PITCH), THREE.MathUtils.degToRad(WALL_YAW), THREE.MathUtils.degToRad(WALL_ROLL));
    this.scene.add(this.wall);
    this.wall.updateMatrixWorld(true);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 400);

    // post chain: render → depth of field → bloom → tone map → grade/grain → vignette
    this.composer = new EffectComposer(this.renderer, {frameBufferType: THREE.HalfFloatType, multisampling: 0});
    this.composer.setSize(w, h, false);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.dof = new DepthOfFieldEffect(this.camera, {
      focusDistance: 10,
      focusRange: LOOK.focusRange,
      bokehScale: LOOK.bokehScale * (pr / 0.5),
      resolutionScale: 0.5,
    });
    const bloom = new BloomEffect({
      luminanceThreshold: LOOK.bloomThreshold,
      luminanceSmoothing: LOOK.bloomSmoothing,
      intensity: LOOK.bloomIntensity,
      radius: LOOK.bloomRadius,
      mipmapBlur: true,
      levels: 8,
    });
    const tone = new ToneMappingEffect({mode: ToneMappingMode.ACES_FILMIC});
    this.grade = new GradeEffect(pr);
    const vignette = new VignetteEffect({offset: LOOK.vignetteOffset, darkness: LOOK.vignetteDarkness});
    this.composer.addPass(new EffectPass(this.camera, this.dof));
    this.composer.addPass(new EffectPass(this.camera, bloom));
    this.composer.addPass(new EffectPass(this.camera, new ExposureEffect(), tone, vignette, this.grade));
  }

  /** place the camera from wall coordinates (keeps its angle to the wall) */
  setCamera(cs: CameraState) {
    const target = new THREE.Vector3(cs.target[0], cs.target[1], 0).applyMatrix4(this.wall.matrixWorld);
    const pos = new THREE.Vector3(cs.target[0] + cs.offset[0], cs.target[1] + cs.offset[1], cs.offset[2]).applyMatrix4(
      this.wall.matrixWorld,
    );
    this.camera.position.copy(pos);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(target);
    this.camera.fov = cs.fov;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    this.dof.cocMaterial.focusDistance = pos.distanceTo(target) + LOOK.focusOffset;
    this.dof.cocMaterial.focusRange = LOOK.focusRange;
  }

  render(frame: number, cs: CameraState) {
    const t = frame / FPS;
    this.dashboard.drawFrame(t);
    this.texture.needsUpdate = true;
    this.setCamera(cs);
    (this.grade.uniforms.get("uFrame") as THREE.Uniform).value = frame;
    this.composer.render(1 / FPS);
    this.renderer.getContext().finish();
  }
}

export function lerpKey(a: CameraKey, b: CameraKey, k: number): CameraState {
  const l = (x: number, y: number) => x + (y - x) * k;
  return {
    target: [l(a.target[0], b.target[0]), l(a.target[1], b.target[1])],
    offset: [l(a.offset[0], b.offset[0]), l(a.offset[1], b.offset[1]), l(a.offset[2], b.offset[2])],
    fov: l(a.fov, b.fov),
  };
}
