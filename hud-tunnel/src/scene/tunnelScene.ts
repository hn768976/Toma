import {
  BlendFunction,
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
  Color,
  Group,
  HalfFloatType,
  Mesh,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { BOKEH, CAMERA, CYCLE_FRAMES, ROTATION_FRAMES, DUST, FLOOR, funnelZ, LAYERS, SPARKLE, WISPS } from "../config";
import { LOOK, type Palette } from "../look";
import { DitherEffect } from "../lib/dither";
import { GradeEffect } from "../lib/grade";
import { SharpenEffect } from "../lib/sharpen";
import { GrainEffect } from "../lib/grain";
import { mulberry32, range } from "../lib/random";
import type { StageFactory } from "../lib/ThreeStage";
import { buildFloorGeometry, buildLayerGeometry } from "./rings";

const TAU = Math.PI * 2;
const lin = (hex: string) => new Color(hex); // THREE.Color converts sRGB hex -> linear working space

/** Background glow shared by the background, the fog and the veil (GLSL). */
const BG_GLSL = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uGlowUv;
uniform float uGlowRadius;
uniform float uGlowPower;
uniform float uGlowStretch;
uniform float uMidRadius;
uniform vec3 uBgCore;
uniform vec3 uBgMid;
uniform vec3 uBgFar;
float glowDist(vec2 fragCoord) {
  vec2 uv = fragCoord / uRes;
  vec2 p = (uv - uGlowUv) * vec2(1.0 / uGlowStretch, uRes.y / uRes.x); // in frame widths
  return length(p);
}
vec3 bgColor(vec2 fragCoord) {
  float d = glowDist(fragCoord);
  float core = exp(-pow(d / uGlowRadius, uGlowPower));
  float mid = exp(-pow(d / uMidRadius, 2.0));
  vec3 c = mix(uBgFar, uBgMid, mid);
  return mix(c, uBgCore, core);
}`;

const NOISE_GLSL = /* glsl */ `
float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }`;

export type TunnelOptions = { palette: Palette };

export const createTunnelScene =
  ({ palette }: TunnelOptions): StageFactory =>
  async ({ canvas, width, height, pixelRatio }) => {
    const renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.toneMapping = NoToneMapping;
    renderer.outputColorSpace = SRGBColorSpace;
    const bufW = Math.round(width * pixelRatio);
    const bufH = Math.round(height * pixelRatio);

    const scene = new Scene();
    const camera = new PerspectiveCamera(CAMERA.fov, width / height, CAMERA.near, CAMERA.far);
    camera.position.set(...CAMERA.position);
    camera.up.set(0, 0, 1);
    camera.lookAt(new Vector3(...CAMERA.target));
    camera.rotateZ((CAMERA.roll * Math.PI) / 180);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // lens shift so the anchor lands exactly at screenAt
    {
      const p = new Vector3(...CAMERA.anchor).project(camera);
      const want = new Vector2(CAMERA.screenAt[0] * 2 - 1, 1 - CAMERA.screenAt[1] * 2);
      const offX = ((p.x - want.x) / 2) * width;
      const offY = (-(p.y - want.y) / 2) * height;
      camera.setViewOffset(width, height, offX, offY, width, height);
      camera.updateProjectionMatrix();
    }

    const bgUniforms = {
      uRes: { value: new Vector2(bufW, bufH) },
      uGlowUv: { value: new Vector2(...LOOK.glowUv) },
      uGlowRadius: { value: LOOK.glowRadius },
      uGlowPower: { value: LOOK.glowPower },
      uGlowStretch: { value: LOOK.glowStretch },
      uMidRadius: { value: LOOK.midRadius },
      uBgCore: { value: lin(palette.bgCore).multiplyScalar(LOOK.glowGain) },
      uBgMid: { value: lin(palette.bgMid) },
      uBgFar: { value: lin(palette.bgFar) },
    };

    // ---- background (screen-space, behind everything) ---------------------
    const fullTri = new BufferGeometry();
    fullTri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const bg = new Mesh(
      fullTri,
      new ShaderMaterial({
        uniforms: bgUniforms,
        vertexShader: `void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); }`,
        fragmentShader: `${BG_GLSL}\nvoid main(){ gl_FragColor = vec4(bgColor(gl_FragCoord.xy), 1.0); }`,
        depthWrite: false,
        depthTest: false,
      }),
    );
    bg.frustumCulled = false;
    bg.renderOrder = -10;
    scene.add(bg);

    // ---- HUD material ----------------------------------------------------
    const hudMat = new ShaderMaterial({
      uniforms: {
        ...bgUniforms,
        uLine: { value: lin(palette.line) },
        uPanel: { value: lin(palette.panel) },
        uLight: { value: lin(palette.light) },
        uHaze: { value: lin(palette.haze) },
        uKeyPos: { value: new Vector3(...LOOK.keyPos) },
        uKeyIntensity: { value: LOOK.keyIntensity },
        uKeyRadius: { value: LOOK.keyRadius },
        uAmbient: { value: LOOK.ambient },
        uPanelNoise: { value: LOOK.panelNoise },
        uFogDensity: { value: LOOK.fogDensity },
        uFogStart: { value: LOOK.fogStart },
      },
      vertexShader: /* glsl */ `
        attribute float aLevel;
        attribute float aPanel;
        varying float vLevel;
        varying float vPanel;
        varying vec3 vWorld;
        varying vec3 vLocal;
        varying float vDepth;
        void main() {
          vLevel = aLevel; vPanel = aPanel; vLocal = position;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          vec4 mv = viewMatrix * w;
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        ${BG_GLSL}
        ${NOISE_GLSL}
        uniform vec3 uLine; uniform vec3 uPanel; uniform vec3 uLight; uniform vec3 uHaze;
        uniform vec3 uKeyPos; uniform float uKeyIntensity; uniform float uKeyRadius; uniform float uAmbient;
        uniform float uPanelNoise; uniform float uFogDensity; uniform float uFogStart;
        varying float vLevel; varying float vPanel; varying vec3 vWorld; varying vec3 vLocal; varying float vDepth;
        void main() {
          vec3 base;
          if (vPanel > 0.5) {
            // dark surface with texture at three scales
            float n = 0.55 * fbm(vLocal.xy * 0.6) + 0.3 * fbm(vLocal.xy * 4.0) + 0.15 * h21(floor(vLocal.xy * 60.0));
            base = uPanel * (1.0 + uPanelNoise * (n - 0.5) * 2.0);
          } else {
            base = uLine * vLevel;
          }
          float d = distance(vWorld, uKeyPos);
          float key = uKeyIntensity / (1.0 + (d / uKeyRadius) * (d / uKeyRadius));
          // the key keeps most of its brightness but only 30 % of its tint, so a coloured key
          // (V2's amber) does not mute lines of a contrasting colour
          vec3 keyCol = mix(vec3(dot(uLight, vec3(0.2126, 0.7152, 0.0722))), uLight, 0.3);
          vec3 lit = base * (uAmbient + key * keyCol);
          float fog = 1.0 - exp(-uFogDensity * max(vDepth - uFogStart, 0.0));
          vec3 col = mix(lit, bgColor(gl_FragCoord.xy) * uHaze, clamp(fog, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }`,
    });

    // ---- rings -----------------------------------------------------------
    const ringGroups: Array<{ g: Group; fold: number; turn: number }> = [];
    for (const L of LAYERS) {
      const g = new Group();
      g.add(new Mesh(buildLayerGeometry(L), hudMat));
      g.position.z = funnelZ((L.r0 + L.r1) / 2);
      scene.add(g);
      ringGroups.push({ g, fold: L.fold, turn: L.turn });
    }
    // stepped floor following the funnel (one annulus per layer band)
    for (let i = 0; FLOOR.enabled && i < 24; i++) {
      const r0 = FLOOR.r0 + ((FLOOR.r1 - FLOOR.r0) * i) / 24;
      const r1 = FLOOR.r0 + ((FLOOR.r1 - FLOOR.r0) * (i + 1)) / 24 + 0.02;
      const m = new Mesh(buildFloorGeometry(r0, r1, FLOOR.z), hudMat);
      m.position.z = funnelZ((r0 + r1) / 2);
      scene.add(m);
    }

    // ---- dust --------------------------------------------------------------
    const drng = mulberry32(DUST.seed);
    const nPts = DUST.count + SPARKLE.count + BOKEH.count;
    const dBase = new Float32Array(nPts * 3);
    const dPhase = new Float32Array(nPts);
    const dSize = new Float32Array(nPts);
    for (let i = 0; i < DUST.count; i++) {
      for (let tries = 0; tries < 50; tries++) {
        for (let k = 0; k < 3; k++) dBase[i * 3 + k] = range(drng, DUST.min[k], DUST.max[k]);
        const dx = dBase[i * 3] - CAMERA.position[0];
        const dy = dBase[i * 3 + 1] - CAMERA.position[1];
        const dz = dBase[i * 3 + 2] - CAMERA.position[2];
        if (Math.hypot(dx, dy, dz) > DUST.minCameraDistance) break;
      }
      dPhase[i] = drng();
      dSize[i] = range(drng, DUST.size[0], DUST.size[1]) * (drng() < 0.08 ? 2.2 : 1);
    }
    // sparkle: tiny specks just above the disc surface
    const srng = mulberry32(SPARKLE.seed);
    for (let j = 0; j < SPARKLE.count; j++) {
      const i = DUST.count + j;
      const r = Math.sqrt(range(srng, SPARKLE.r[0] ** 2, SPARKLE.r[1] ** 2));
      const a = srng() * Math.PI * 2;
      dBase.set([r * Math.cos(a), r * Math.sin(a), funnelZ(r) + range(srng, SPARKLE.lift[0], SPARKLE.lift[1])], i * 3);
      dPhase[i] = srng();
      dSize[i] = range(srng, SPARKLE.size[0], SPARKLE.size[1]);
    }
    // bokeh: a few motes close to the lens (the depth-of-field defocus makes them big soft discs)
    {
      const brng = mulberry32(BOKEH.seed);
      const cp = new Vector3(...CAMERA.position);
      const fwd = new Vector3(...CAMERA.target).sub(cp).normalize();
      const right = new Vector3().crossVectors(fwd, new Vector3(0, 0, 1)).normalize();
      const up = new Vector3().crossVectors(right, fwd).normalize();
      for (let j = 0; j < BOKEH.count; j++) {
        const i = DUST.count + SPARKLE.count + j;
        const d = range(brng, BOKEH.distance[0], BOKEH.distance[1]);
        const p = cp.clone().addScaledVector(fwd, d).addScaledVector(right, range(brng, -0.9, 0.9) * d).addScaledVector(up, range(brng, -0.5, 0.5) * d);
        dBase.set([p.x, p.y, p.z], i * 3);
        dPhase[i] = brng();
        dSize[i] = range(brng, BOKEH.size[0], BOKEH.size[1]);
      }
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute("position", new BufferAttribute(dBase, 3));
    dustGeo.setAttribute("aPhase", new BufferAttribute(dPhase, 1));
    dustGeo.setAttribute("aSize", new BufferAttribute(dSize, 1));
    // Dust is drawn in its own pass AFTER depth of field: points are tiny, and the
    // DOF kernel turns tiny bright points into ring-shaped bokeh. Instead each mote
    // gets its own defocus from its distance to the focus plane (energy preserving).
    const dustMat = new ShaderMaterial({
      uniforms: {
        uPhase: { value: 0 },
        uDrift: { value: DUST.drift },
        uScale: { value: bufH / (2 * Math.tan((CAMERA.fov * Math.PI) / 360)) },
        uColor: { value: lin(palette.dust) },
        uLight: { value: lin(palette.light) },
        uKeyPos: { value: new Vector3(...LOOK.keyPos) },
        uKeyRadius: { value: LOOK.keyRadius },
        uBright: { value: LOOK.dustBrightness },
        uFocus: { value: LOOK.dof.focusDistance },
        uRange: { value: LOOK.dof.focusRange },
        uBlurPx: { value: (LOOK.dof.bokehScale * pixelRatio * 0.7) / (LOOK.dof.resolutionScale * 4) },
        uMinPx: { value: Math.max(1.0, 2.2 * pixelRatio) },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase; attribute float aSize;
        uniform float uPhase; uniform float uDrift; uniform float uScale;
        uniform vec3 uKeyPos; uniform float uKeyRadius;
        uniform float uFocus; uniform float uRange; uniform float uBlurPx; uniform float uMinPx;
        varying float vKey;
        varying float vEnergy;
        const float TAU = 6.28318530718;
        void main() {
          float a = TAU * (uPhase + aPhase);
          vec3 p = position + uDrift * vec3(cos(a), sin(a), 0.6 * sin(2.0 * a + aPhase * 9.0));
          float d = distance(p, uKeyPos);
          vKey = 0.25 + 1.0 / (1.0 + (d / uKeyRadius) * (d / uKeyRadius));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float depth = -mv.z;
          float core = max(uMinPx, aSize * uScale / depth);
          float blur = uBlurPx * smoothstep(0.0, uRange, abs(depth - uFocus));
          float size = sqrt(core * core + blur * blur);
          vEnergy = (core * core) / (size * size);
          gl_PointSize = size * 2.0;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform vec3 uLight; uniform float uBright;
        varying float vKey; varying float vEnergy;
        void main() {
          vec2 c = (gl_PointCoord - 0.5) * 2.0;
          float r2 = dot(c, c);
          if (r2 > 1.0) discard;
          float g = exp(-r2 * 4.0);
          gl_FragColor = vec4(uColor * uLight * vKey * uBright * vEnergy * g * 2.0, 1.0);
        }`,
      transparent: true,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    const dust = new Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    const dustScene = new Scene();
    dustScene.add(dust);

    // ---- wisps (smoke sprites) -------------------------------------------
    const wispMats: ShaderMaterial[] = [];
    for (const w of WISPS) {
      const m = new ShaderMaterial({
        uniforms: {
          uPhase: { value: 0 },
          uSeed: { value: w.seed * 13.7 },
          uOpacity: { value: w.opacity * LOOK.wispOpacity },
          uColor: { value: lin(palette.haze).multiply(lin(palette.light)) },
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          ${NOISE_GLSL}
          uniform float uPhase; uniform float uSeed; uniform float uOpacity; uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float a = 6.28318530718 * uPhase;
            vec2 p = vUv * 2.6 + vec2(uSeed, uSeed * 0.37);
            vec2 loopOff = 0.55 * vec2(cos(a), sin(a));
            float n = fbm(p + loopOff + 0.6 * vec2(fbm(p * 1.3 - loopOff), fbm(p * 1.3 + loopOff + 4.1)));
            float r = length(vUv - 0.5) * 2.0;
            float mask = smoothstep(1.0, 0.15, r);
            float s = smoothstep(0.42, 0.85, n) * mask;
            gl_FragColor = vec4(uColor * s * uOpacity, 1.0);
          }`,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new Mesh(new PlaneGeometry(w.size, w.size), m);
      mesh.position.set(w.pos[0], w.pos[1], w.pos[2]);
      mesh.quaternion.copy(camera.quaternion);
      mesh.renderOrder = 5;
      scene.add(mesh);
      wispMats.push(m);
    }

    // ---- veil: light spilling over the foreground (screen space, additive) ---
    const veil = new Mesh(
      fullTri,
      new ShaderMaterial({
        uniforms: { ...bgUniforms, uVeil: { value: LOOK.veil }, uLight: { value: lin(palette.light) } },
        vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: `${BG_GLSL}
          uniform float uVeil; uniform vec3 uLight;
          void main(){
            float d = glowDist(gl_FragCoord.xy);
            float v = exp(-pow(d / (uGlowRadius * 1.6), 1.6));
            gl_FragColor = vec4(uLight * v * uVeil, 1.0);
          }`,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      }),
    );
    veil.frustumCulled = false;
    veil.renderOrder = 100;
    scene.add(veil);

    // ---- post ----------------------------------------------------------------
    const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 4 });
    composer.setSize(width, height, false);
    composer.addPass(new RenderPass(scene, camera));
    const dof = new DepthOfFieldEffect(camera, {
      focusDistance: LOOK.dof.focusDistance,
      focusRange: LOOK.dof.focusRange,
      bokehScale: LOOK.dof.bokehScale * pixelRatio,
      resolutionScale: LOOK.dof.resolutionScale,
    });
    // focus sphere: the circle of confusion grows with the 3D distance from the core
    // (LOOK.dof.focusPoint), not with depth along the view axis. The core, the slab band and
    // the floating rings stay sharp while the outer rings blur toward the frame edges,
    // including the lower-left foreground, as in the reference.
    const fp = new Vector3(...LOOK.dof.focusPoint).applyMatrix4(camera.matrixWorldInverse);
    const coc = dof.cocMaterial;
    if (!coc.fragmentShader.includes("float distance=getDistance(viewPosition);")) throw new Error("DOF shader changed: cannot set the focus sphere");
    coc.fragmentShader = coc.fragmentShader.replace(
      "float distance=getDistance(viewPosition);",
      `float distance=${LOOK.dof.focusDistance.toFixed(4)}+max(0.0,length(viewPosition-vec3(${fp.x.toFixed(4)},${fp.y.toFixed(4)},${fp.z.toFixed(4)}))-${LOOK.dof.sharpRadius.toFixed(4)});`,
    );
    coc.needsUpdate = true;
    composer.addPass(new EffectPass(camera, dof));
    const dustPass = new RenderPass(dustScene, camera);
    dustPass.clearPass.enabled = false;
    dustPass.ignoreBackground = true;
    composer.addPass(dustPass);
    // lens softness (negative unsharp mask): the reference is a soft, slightly smeared render
    composer.addPass(new EffectPass(camera, new SharpenEffect(LOOK.soften.amount, LOOK.soften.radius * pixelRatio * 2)));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: LOOK.bloomThreshold,
      luminanceSmoothing: LOOK.bloomSmoothing,
      intensity: LOOK.bloomIntensity,
      radius: LOOK.bloomRadius,
    });
    const vignette = new VignetteEffect({ offset: LOOK.vignetteOffset, darkness: LOOK.vignetteDarkness });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const grade = new GradeEffect({
      ...LOOK.grade,
      saturation: palette.saturation,
      shadowTint: palette.shadowTint,
      highlightTint: palette.highlightTint,
    });
    const grain = new GrainEffect(LOOK.grain, Math.max(1, pixelRatio * 1.5));
    const dither = new DitherEffect();
    vignette.blendMode.blendFunction = BlendFunction.NORMAL;
    composer.addPass(new EffectPass(camera, bloom, vignette, tone, grade, grain, dither));

    renderer.toneMappingExposure = LOOK.exposure;

    return {
      render: (frame: number) => {
        const phase = (frame / CYCLE_FRAMES) % 1;
        const turn = (frame / ROTATION_FRAMES) % 1;
        for (const r of ringGroups) r.g.rotation.z = (TAU / r.fold) * r.turn * turn;
        dustMat.uniforms.uPhase.value = phase;
        for (const m of wispMats) m.uniforms.uPhase.value = phase;
        grain.setFrame(frame % ROTATION_FRAMES); // wraps with the loop, so frame 301 == frame 0
        composer.render(1 / 30);
      },
      dispose: () => {
        composer.dispose();
        renderer.dispose();
      },
    };
  };
