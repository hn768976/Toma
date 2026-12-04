import * as THREE from "three";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { CAMERA_MOVE, GROUP_COLOURS, ROOM, TUBES, VIDEO } from "./config";
import { LOOK } from "./look";
import { NUM_TUBES, SURFACE_FRAG, SURFACE_VERT, TUBE_FRAG, TUBE_VERT } from "./shaders";
import { brightness, growth } from "./timeline";

const lin = (hex: string) => new THREE.Color(hex); // THREE.Color parses sRGB hex into linear working space

/** ±1/255 triangular dither in sRGB space, applied last (skips pure black / white). */
class DitherEffect extends Effect {
  constructor() {
    super(
      "DitherEffect",
      /* glsl */ `
      uniform float uFrame;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 toS(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      vec3 toL(vec3 c) { c = max(c, 0.0); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 s = toS(inputColor.rgb);
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float d = h(gl_FragCoord.xy + uFrame * 7.13) + h(gl_FragCoord.yx * 1.31 + 17.0 + uFrame) - 1.0;
        s += d / 255.0 * step(0.002, l) * step(l, 0.998);
        outputColor = vec4(toL(s), inputColor.a);
      }`,
      { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["uFrame", new THREE.Uniform(0)]]) },
    );
  }
}

export type NeonScene = {
  render: (frame: number, cameraMove: boolean) => void;
  dispose: () => void;
};

export const createNeonScene = (canvas: HTMLCanvasElement, bw: number, bh: number): NeonScene => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(bw, bh, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const aspect = VIDEO.width / VIDEO.height;
  const camera = new THREE.PerspectiveCamera(ROOM.fovDeg, aspect, 0.05, 100);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);

  const tanHalf = Math.tan(THREE.MathUtils.degToRad(ROOM.fovDeg / 2));
  const tubeX = TUBES.map(
    (t) => (t.screenX * 2 - 1) * tanHalf * aspect * (ROOM.cameraDistance - ROOM.tubeZ),
  );

  // --- room surfaces
  const surfUniforms = () => ({
    uTube: { value: Array.from({ length: NUM_TUBES }, () => new THREE.Vector4()) },
    uTubeCol: { value: Array.from({ length: NUM_TUBES }, () => new THREE.Vector3()) },
    uTubeWash: { value: TUBES.map((t) => GROUP_COLOURS[t.group].wash) },
    uTubeShift: { value: TUBES.map((t) => GROUP_COLOURS[t.group].washShift) },
    uIsFloor: { value: 0 },
    uAmbient: { value: new THREE.Vector3() },
    uAmbWall: { value: LOOK.ambientWall },
    uAmbFloor: { value: LOOK.ambientFloor },
    uAmbCentreY: { value: LOOK.ambientCentreY },
    uAmbSpread: { value: new THREE.Vector2(...LOOK.ambientSpread) },
    uCorner: { value: LOOK.cornerShadow },
    uCornerW: { value: LOOK.cornerShadowWidth },
    uSpill: { value: LOOK.spillStrength },
    uSlab: { value: LOOK.slabStrength },
    uSlabWidth: { value: LOOK.slabWidth },
    uReflFade: { value: LOOK.reflectFade },
    uReflSharp: { value: LOOK.reflectSharp },
    uReflSharpRough: { value: LOOK.reflectSharpRough },
    uReflWide: { value: LOOK.reflectWide },
    uReflWideRough: { value: LOOK.reflectWideRough },
    uF0: { value: LOOK.fresnelF0 },
  });
  const wallMat = new THREE.ShaderMaterial({ vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG, uniforms: surfUniforms() });
  const floorMat = new THREE.ShaderMaterial({ vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG, uniforms: surfUniforms() });
  floorMat.uniforms.uIsFloor.value = 1;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), wallMat);
  wall.position.set(0, 10, 0);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 15);
  scene.add(wall, floor);

  // --- tubes
  const tubeGeo = new THREE.CylinderGeometry(ROOM.tubeRadius, ROOM.tubeRadius, ROOM.tubeHeight, 32, 1, true);
  const tubes = TUBES.map((t, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: TUBE_VERT,
      fragmentShader: TUBE_FRAG,
      uniforms: {
        uGlow: { value: new THREE.Vector3() },
        uCore: { value: new THREE.Vector3() },
        uLit: { value: new THREE.Vector2() },
      },
    });
    const m = new THREE.Mesh(tubeGeo, mat);
    m.position.set(tubeX[i], ROOM.tubeHeight / 2, ROOM.tubeZ);
    scene.add(m);
    return m;
  });

  // --- post: bloom -> tone mapping -> vignette -> dither (half-float buffers)
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  composer.addPass(new RenderPass(scene, camera));
  // keep the bloom's relative size the same at 1080p and 4K: one extra MIP level per doubling
  const levels = 8 + Math.max(0, Math.round(Math.log2(bh / 1080)));
  const bloom = new BloomEffect({
    mipmapBlur: true,
    intensity: LOOK.bloomIntensity,
    luminanceThreshold: LOOK.bloomThreshold,
    luminanceSmoothing: LOOK.bloomSmoothing,
    radius: LOOK.bloomRadius,
    levels,
  });
  const tone = new ToneMappingEffect({ mode: LOOK.toneMapping === "neutral" ? ToneMappingMode.NEUTRAL : ToneMappingMode.ACES_FILMIC });
  const vignette = new VignetteEffect({ offset: LOOK.vignetteOffset, darkness: LOOK.vignetteDarkness });
  const dither = new DitherEffect();
  composer.addPass(new EffectPass(camera, bloom, tone, vignette, dither));
  composer.setSize(bw, bh, false);

  const amb = lin(LOOK.ambientColour);
  const groupCol = Object.fromEntries(
    Object.entries(GROUP_COLOURS).map(([k, v]) => [k, { core: lin(v.core), glow: lin(v.glow), intensity: v.intensity, coreGain: v.coreGain }]),
  );

  const render = (rawFrame: number, cameraMove: boolean) => {
    // the timeline is periodic: frame 301 == frame 0, so the loop is seamless
    const frame = ((rawFrame % VIDEO.durationInFrames) + VIDEO.durationInFrames) % VIDEO.durationInFrames;
    // camera: V1 is static; V2 orbits + dollies and returns to the V1 pose at the loop point
    const th = (2 * Math.PI * frame) / VIDEO.durationInFrames;
    const m = cameraMove ? 1 : 0;
    const ease = (1 - Math.cos(th)) / 2;
    camera.position.set(
      m * CAMERA_MOVE.orbitX * Math.sin(th),
      ROOM.cameraHeight + m * CAMERA_MOVE.riseY * ease,
      ROOM.cameraDistance - m * CAMERA_MOVE.dollyIn * ease,
    );
    camera.lookAt(0, ROOM.cameraHeight + m * (CAMERA_MOVE.lookAtY - ROOM.cameraHeight) * ease, 0);
    camera.updateMatrixWorld();

    const ex = LOOK.exposure;
    for (const mat of [wallMat, floorMat]) mat.uniforms.uAmbient.value.set(amb.r * ex, amb.g * ex, amb.b * ex);
    TUBES.forEach((t, i) => {
      const g = growth(t.group, frame);
      const b = brightness(t.group, frame, i) * (g > 0 ? 1 : 0);
      const top = ROOM.tubeHeight;
      const bottom = top - g * ROOM.tubeHeight;
      const c = groupCol[t.group];
      const mat = tubes[i].material as THREE.ShaderMaterial;
      const k = b * ex * c.intensity;
      mat.uniforms.uGlow.value.set(c.glow.r, c.glow.g, c.glow.b).multiplyScalar(k * LOOK.tubeIntensity);
      mat.uniforms.uCore.value.set(c.core.r, c.core.g, c.core.b).multiplyScalar(k * c.coreGain * LOOK.coreIntensity);
      mat.uniforms.uLit.value.set(bottom, top);
      for (const sm of [wallMat, floorMat]) {
        sm.uniforms.uTube.value[i].set(tubeX[i], ROOM.tubeZ, bottom, top);
        sm.uniforms.uTubeCol.value[i].set(c.glow.r, c.glow.g, c.glow.b).multiplyScalar(k);
      }
    });
    (dither.uniforms.get("uFrame") as THREE.Uniform<number>).value = frame;
    composer.render(0);
    const gl = renderer.getContext();
    gl.finish();
  };

  return {
    render,
    dispose: () => {
      composer.dispose();
      renderer.dispose();
    },
  };
};
