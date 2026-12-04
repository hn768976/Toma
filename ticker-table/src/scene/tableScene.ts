import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { DUST, TABLE_X0, driftAt, driftXAt, stateKeyAt, tableStateAt, type CameraSetup } from "../config";
import { LOOK, PALETTE } from "../look";
import { DitherEffect } from "../lib/dither";
import { LensEffect, overscanFor } from "../lib/lens";
import { GradeEffect } from "../lib/grade";
import { GrainEffect } from "../lib/grain";
import { SharpenEffect } from "../lib/sharpen";
import { mulberry32, range } from "../lib/random";
import type { StageFactory } from "../lib/ThreeStage";
import { paintTable, tableHeightUnits, tableWidthUnits } from "./tableTexture";

const lin = (hex: string) => new Color(hex);

export const createTableScene =
  (cam: CameraSetup): StageFactory =>
  async ({ canvas, width, height, pixelRatio }) => {
    const renderer = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, stencil: false });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.toneMapping = NoToneMapping;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMappingExposure = LOOK.exposure;
    const bufH = Math.round(height * pixelRatio);

    const scene = new Scene();
    scene.background = lin(PALETTE.haze);

    // ---- table texture (repainted only when a value changes) ------------
    const TW = tableWidthUnits();
    const TH = tableHeightUnits();
    const maxTex = renderer.capabilities.maxTextureSize;
    const px = Math.max(48, Math.min(Math.floor(maxTex / TH), Math.floor(maxTex / TW), Math.round(130 * pixelRatio * 2)));
    const tc = document.createElement("canvas");
    tc.width = Math.ceil(TW * px);
    tc.height = Math.ceil(TH * px);
    const ctx = tc.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    const tex = new CanvasTexture(tc);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    let paintedKey: number | null = null;

    const tableMat = new ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uKeyPos: { value: new Vector3(...LOOK.keyPos) },
        uKeyRadius: { value: LOOK.keyRadius },
        uKeyIntensity: { value: LOOK.keyIntensity },
        uAmbient: { value: LOOK.ambient },
        uSheen: { value: LOOK.sheen },
        uLight: { value: lin(PALETTE.light) },
        uHaze: { value: lin(PALETTE.haze) },
        uFogDensity: { value: LOOK.fogDensity },
        uFogStart: { value: LOOK.fogStart },
        uVeil: { value: LOOK.veil },
        uVeilColor: { value: lin(PALETTE.veil) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vWorld; varying float vDepth;
        void main() {
          vUv = uv;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          vec4 mv = viewMatrix * w;
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec3 uKeyPos; uniform float uKeyRadius; uniform float uKeyIntensity;
        uniform float uAmbient; uniform float uSheen; uniform vec3 uLight; uniform vec3 uHaze;
        uniform float uFogDensity; uniform float uFogStart; uniform float uVeil; uniform vec3 uVeilColor;
        varying vec2 vUv; varying vec3 vWorld; varying float vDepth;
        void main() {
          vec3 base = texture2D(uMap, vUv).rgb;
          vec3 L = uKeyPos - vWorld;
          float d = length(L);
          L /= d;
          float diff = max(L.z, 0.0);
          float fall = 1.0 / (1.0 + (d / uKeyRadius) * (d / uKeyRadius));
          vec3 V = normalize(cameraPosition - vWorld);
          vec3 Hh = normalize(L + V);
          float spec = pow(max(Hh.z, 0.0), 24.0);
          vec3 col = base * (uAmbient + uKeyIntensity * diff * fall * uLight) + uSheen * spec * fall * uLight
            // the coat's sheen is weaker on the dark print, so text stays dark under the highlight
            * mix(0.15, 1.0, smoothstep(0.01, 0.12, dot(base, vec3(0.2126, 0.7152, 0.0722))));
          float fog = 1.0 - exp(-uFogDensity * max(vDepth - uFogStart, 0.0));
          col = mix(col, uHaze, clamp(fog, 0.0, 1.0));
          // veil: a soft blue-grey haze over everything (lifts blacks, flattens contrast)
          gl_FragColor = vec4(mix(col, uVeilColor, uVeil), 1.0);
        }`,
    });
    const table = new Mesh(new PlaneGeometry(TW, TH), tableMat);
    // table spans x TABLE_X0..TABLE_X0+TW, y -4..TH-4 (row 0 nearest)
    table.position.set(TABLE_X0 + TW / 2, TH / 2 - 4, 0);
    scene.add(table);

    // ---- camera ------------------------------------------------------------
    // render a little wider than the final framing; the lens pass maps it back
    const overscan = overscanFor(cam.k, width / height);
    const fovR = (2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) / overscan) * 180) / Math.PI;
    const camera = new PerspectiveCamera(fovR, width / height, 2, 400);
    camera.position.set(...cam.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(new Vector3(...cam.target));
    camera.rotateZ((cam.roll * Math.PI) / 180);
    camera.updateMatrixWorld();

    // ---- dust: drawn after DOF with its own defocus (see hud-tunnel notes) ----
    const drng = mulberry32(DUST.seed);
    const n = DUST.count;
    const base = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const size = new Float32Array(n);
    const fwd = new Vector3();
    camera.getWorldDirection(fwd);
    for (let i = 0; i < n; i++) {
      // place motes in a box in front of the camera, between 5 and 22 units away
      const dist = i < DUST.blobs ? range(drng, 6, 10) : range(drng, 18, 60);
      const sx = range(drng, -1, 1) * dist * 0.62;
      const sy = range(drng, -1, 1) * dist * 0.36;
      const right = new Vector3().crossVectors(fwd, camera.up).normalize();
      const up = new Vector3().crossVectors(right, fwd).normalize();
      const p = camera.position.clone().addScaledVector(fwd, dist).addScaledVector(right, sx).addScaledVector(up, sy);
      base.set([p.x, p.y, p.z], i * 3);
      phase[i] = drng();
      size[i] = range(drng, DUST.size[0], DUST.size[1]);
    }
    const dg = new BufferGeometry();
    dg.setAttribute("position", new BufferAttribute(base, 3));
    dg.setAttribute("aPhase", new BufferAttribute(phase, 1));
    dg.setAttribute("aSize", new BufferAttribute(size, 1));
    const dustMat = new ShaderMaterial({
      uniforms: {
        uPhase: { value: 0 },
        uDrift: { value: DUST.drift },
        uScale: { value: bufH / (2 * Math.tan((fovR * Math.PI) / 360)) },
        uColor: { value: lin(PALETTE.dust) },
        uBright: { value: LOOK.dustBrightness },
        uFocus: { value: cam.focus },
        uTilt: { value: LOOK.dof.tilt },
        uRange: { value: cam.range ?? LOOK.dof.focusRange },
        uBlurPx: { value: (LOOK.dof.bokehScale * pixelRatio * 0.7) / (LOOK.dof.resolutionScale * 4) },
        uMinPx: { value: Math.max(1.0, 2.0 * pixelRatio) },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase; attribute float aSize;
        uniform float uPhase; uniform float uDrift; uniform float uScale;
        uniform float uFocus; uniform float uTilt; uniform float uRange; uniform float uBlurPx; uniform float uMinPx;
        varying float vEnergy;
        void main() {
          float a = 6.28318530718 * (uPhase + aPhase);
          vec3 p = position + uDrift * vec3(cos(a), sin(a), 0.5 * sin(2.0 * a));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float depth = -mv.z;
          float core = max(uMinPx, aSize * uScale / depth);
          float blur = uBlurPx * smoothstep(0.0, uRange, abs(depth - uTilt * mv.x - uFocus));
          float s = sqrt(core * core + blur * blur);
          vEnergy = (core * core) / (s * s);
          gl_PointSize = s * 2.0;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uBright; varying float vEnergy;
        void main() {
          vec2 c = (gl_PointCoord - 0.5) * 2.0;
          float r2 = dot(c, c);
          if (r2 > 1.0) discard;
          gl_FragColor = vec4(uColor * uBright * vEnergy * exp(-r2 * 4.0) * 2.0, 1.0);
        }`,
      transparent: true,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    const dust = new Points(dg, dustMat);
    dust.frustumCulled = false;
    const dustScene = new Scene();
    dustScene.add(dust);

    // ---- post --------------------------------------------------------------
    const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 4 });
    composer.setSize(width, height, false);
    composer.addPass(new RenderPass(scene, camera));
    const dof = new DepthOfFieldEffect(camera, {
      focusDistance: cam.focus,
      focusRange: cam.range ?? LOOK.dof.focusRange,
      bokehScale: LOOK.dof.bokehScale * pixelRatio,
      resolutionScale: LOOK.dof.resolutionScale,
    });
    // tilted focal plane (like a tilt lens): focus distance is measured along the view
    // axis tilted sideways, so the sharp band runs diagonally across the table as in
    // the reference (near right column and far upper left both fall out of focus)
    const coc = dof.cocMaterial;
    if (!coc.fragmentShader.includes("float distance=getDistance(viewPosition);")) throw new Error("DOF shader changed: cannot tilt the focal plane");
    coc.fragmentShader = coc.fragmentShader.replace(
      "float distance=getDistance(viewPosition);",
      `float distance=-viewPosition.z-(${LOOK.dof.tilt.toFixed(4)})*viewPosition.x;`,
    );
    coc.needsUpdate = true;
    composer.addPass(new EffectPass(camera, dof));
    const dustPass = new RenderPass(dustScene, camera);
    dustPass.clearPass.enabled = false;
    dustPass.ignoreBackground = true;
    composer.addPass(dustPass);
    composer.addPass(new EffectPass(camera, new SharpenEffect(LOOK.sharpen.amount, LOOK.sharpen.radius * pixelRatio * 2)));
    const grain = new GrainEffect(LOOK.grain, Math.max(1, pixelRatio * 1.5));
    composer.addPass(
      new EffectPass(
        camera,
        new LensEffect(cam.k, width / height),
        new BloomEffect({ mipmapBlur: true, luminanceThreshold: LOOK.bloomThreshold, intensity: LOOK.bloomIntensity, radius: LOOK.bloomRadius }),
        new VignetteEffect({ offset: LOOK.vignetteOffset, darkness: LOOK.vignetteDarkness }),
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
        new GradeEffect(LOOK.grade),
        grain,
        new DitherEffect(),
      ),
    );

    return {
      render: (frame: number) => {
        const key = stateKeyAt(frame);
        if (key !== paintedKey) {
          paintTable(ctx, px, tableStateAt(frame));
          tex.needsUpdate = true;
          paintedKey = key;
        }
        // measured camera drift = an image shift (lens shift), vertical and horizontal
        const shift = driftAt(frame) * height;
        camera.setViewOffset(width, height, driftXAt(frame) * height, shift, width, height);
        camera.updateProjectionMatrix();
        dustMat.uniforms.uPhase.value = frame / 300;
        grain.setFrame(frame);
        composer.render(1 / 30);
      },
      dispose: () => {
        composer.dispose();
        renderer.dispose();
        tex.dispose();
      },
    };
  };
