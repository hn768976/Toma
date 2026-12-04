import React, { useLayoutEffect, useRef } from "react";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectAttribute,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraState } from "./camera-path";
import { COMP, LENS } from "./config";
import { LOOK } from "./look";
import { buildScene, BuiltScene, updateLights } from "./scene";

// Final pass in display space: a mild vignette, fixed film grain (hash of pixel +
// frame) and a +-1/255 dither against banding, both faded to exactly zero on pure black.
class GrainDitherEffect extends Effect {
  constructor() {
    super(
      "GrainDitherEffect",
      /* glsl */ `
      uniform float uFrame;
      uniform float uGrain;
      uniform float uDither;
      uniform float uVignette;
      float h3(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }
      vec3 toSRGB(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
      vec3 toLin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 q = uv - 0.5;
        float vig = 1.0 - uVignette * smoothstep(0.2, 0.75, length(q * vec2(1.0, 0.75)) * 1.25);
        vec3 s = toSRGB(inputColor.rgb * vig);
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float m = smoothstep(0.0, 0.03, l);
        float g = h3(vec3(gl_FragCoord.xy, uFrame)) - 0.5;
        float d = h3(vec3(gl_FragCoord.xy + 31.0, uFrame + 7.0)) - 0.5;
        s += (g * uGrain + d * uDither) * m;
        outputColor = vec4(toLin(clamp(s, 0.0, 1.0)), inputColor.a);
      }`,
      {
        blendFunction: BlendFunction.NORMAL,
        uniforms: new Map<string, THREE.Uniform>([
          ["uFrame", new THREE.Uniform(0)],
          ["uGrain", new THREE.Uniform(LOOK.grain)],
          ["uDither", new THREE.Uniform(LOOK.dither)],
          ["uVignette", new THREE.Uniform(LOOK.vignette)],
        ]),
      },
    );
  }
}

// Small tent blur (3 x 3, offset in 1080p pixels scaled with resolution), on the
// linear HDR image before bloom.
class SoftenEffect extends Effect {
  constructor() {
    super(
      "SoftenEffect",
      /* glsl */ `
      uniform float uSoft;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 t = texelSize * uSoft * (resolution.y / 1080.0);
        vec4 c = inputColor * 0.25;
        c += 0.125 * (texture2D(inputBuffer, uv + vec2(t.x, 0.0)) + texture2D(inputBuffer, uv - vec2(t.x, 0.0))
                    + texture2D(inputBuffer, uv + vec2(0.0, t.y)) + texture2D(inputBuffer, uv - vec2(0.0, t.y)));
        c += 0.0625 * (texture2D(inputBuffer, uv + t) + texture2D(inputBuffer, uv - t)
                     + texture2D(inputBuffer, uv + vec2(t.x, -t.y)) + texture2D(inputBuffer, uv - vec2(t.x, -t.y)));
        outputColor = c;
      }`,
      {
        attributes: EffectAttribute.CONVOLUTION,
        blendFunction: BlendFunction.NORMAL,
        uniforms: new Map<string, THREE.Uniform>([["uSoft", new THREE.Uniform(LOOK.soften)]]),
      },
    );
  }
}

type GLState = {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  camera: THREE.PerspectiveCamera;
  built: BuiltScene;
  grain: GrainDitherEffect;
};

const init = (canvas: HTMLCanvasElement, pw: number, ph: number): GLState => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(pw, ph, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the effect pass
  const built = buildScene(renderer);
  const camera = new THREE.PerspectiveCamera(LENS.fovVertical, pw / ph, LENS.near, LENS.far);
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: LOOK.multisampling,
  });
  composer.addPass(new RenderPass(built.scene, camera));
  const bloom = new BloomEffect({
    mipmapBlur: true,
    intensity: LOOK.bloomIntensity,
    luminanceThreshold: LOOK.bloomThreshold,
    luminanceSmoothing: LOOK.bloomSmoothing,
    radius: LOOK.bloomRadius,
  });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const grain = new GrainDitherEffect();
  if (LOOK.soften > 0) composer.addPass(new EffectPass(camera, new SoftenEffect()));
  composer.addPass(new EffectPass(camera, bloom, tone));
  composer.addPass(new EffectPass(camera, grain));
  composer.setSize(pw, ph, false);
  return { renderer, composer, camera, built, grain };
};

export const TileSphere: React.FC<{
  cameraAt: (frame: number) => CameraState;
  frameOverride?: number;
}> = ({ cameraAt, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef<GLState | null>(null);
  // --scale=0.5 sets devicePixelRatio 0.5: a 4K composition renders a true 1080p canvas
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1);
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);

  useLayoutEffect(() => {
    if (!st.current) st.current = init(canvasRef.current!, pw, ph);
    const { composer, camera, built, grain } = st.current;
    const loopFrame = ((frame % COMP.durationInFrames) + COMP.durationInFrames) % COMP.durationInFrames;
    const cs = cameraAt(loopFrame);
    camera.position.copy(cs.position);
    camera.quaternion.copy(cs.quaternion);
    camera.updateMatrixWorld();
    updateLights(built.lights, loopFrame);
    built.glowFrame.value = loopFrame;
    built.updateSeams(loopFrame);
    grain.uniforms.get("uFrame")!.value = loopFrame;
    composer.render(0);
    st.current.renderer.getContext().finish();
  }, [frame, cameraAt, pw, ph]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={pw} height={ph} style={{ width, height }} />
    </AbsoluteFill>
  );
};
