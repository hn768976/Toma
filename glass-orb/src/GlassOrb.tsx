import React, { useCallback, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_IN_FRAMES, SPECKS, type Variant } from "./config";
import { GLCanvas } from "./gl/GLCanvas";
import { createDataTexture, createProgram, createTarget, drawPass, uploadDataTexture, type Program, type Target, type Uniforms } from "./gl/webgl";
import { LOOK } from "./look";
import { ASPECT, backgroundUniform, cameraAt, filmWeights, lightsAt, loopPhase, PROFILE_RHO0, project, RING_ROWS, RING_SAMPLES, ringsAt, specksAt, hexToLinear, tanHalfFov, veilAt } from "./scene";
import { COMPOSITE_FS, DOWN_FS, SCENE_FS, UP_FS } from "./shaders/orb";

export type GlassOrbProps = {
  variant: Variant;
  /** Optional: show this frame instead of the current one (used by LookDev). */
  frameOverride?: number;
};

type State = {
  scene: Program;
  down: Program;
  up: Program;
  composite: Program;
  sceneTarget: Target;
  downs: Target[];
  ups: Target[];
  rings: WebGLTexture;
};

const BG = backgroundUniform();
const FILM = filmWeights();
const BLOOM_LEVELS = LOOK.bloomWeights.length;

export const GlassOrb: React.FC<GlassOrbProps> = ({ variant, frameOverride }) => {
  const current = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const frame = frameOverride ?? current;

  const sceneUniforms = useMemo(() => {
    const cam = cameraAt(frame, variant);
    const lights = lightsAt(frame);
    const rings = ringsAt(frame, LOOK.f0, LOOK.ringGain, LOOK.ringFloor, LOOK.ringContrast, LOOK.rimTint, LOOK.innerColour, LOOK.innerColourMix);
    const specks = specksAt(frame, SPECKS);
    const fn = (w: number, h: number): Uniforms => {
      const p = project(cam, cam.orb, w, h);
      return {
        uTau: { t: "1f", v: loopPhase(frame) },
        uCamPos: { t: "3f", v: cam.pos },
        uCamRight: { t: "3f", v: cam.right },
        uCamUp: { t: "3f", v: cam.up },
        uCamFwd: { t: "3f", v: cam.fwd },
        uTanHalfFov: { t: "1f", v: tanHalfFov },
        uAspect: { t: "1f", v: ASPECT },
        uOrbC: { t: "3f", v: cam.orb },
        uOrbScreen: { t: "3f", v: [p.x, p.y, p.r] },
        uLightDir: { t: "4fv", v: lights.dirs },
        uLightCol: { t: "4fv", v: lights.cols },
        uLightCount: { t: "1i", v: lights.count },
        uLightMask: { t: "2fv", v: lights.masks },
        uProfileRho0: { t: "1f", v: PROFILE_RHO0 },
        uBg: { t: "3fv", v: BG },
        uBgTanHalf: { t: "1f", v: tanHalfFov },
        uBgAspect: { t: "1f", v: ASPECT },
        uF0: { t: "1f", v: LOOK.f0 },
        uBackWall: { t: "1f", v: LOOK.backWall },
        uAbsorb: { t: "1f", v: LOOK.shellAbsorption },
        uRipple: { t: "1f", v: LOOK.ripple },
        uRippleScale: { t: "1f", v: LOOK.rippleScale },
        uRippleDrift: { t: "1f", v: LOOK.rippleDrift },
        uFilm: { t: "1f", v: LOOK.film },
        uFilmThick: { t: "2f", v: [LOOK.filmThicknessMin, LOOK.filmThicknessMax] },
        uFilmIor: { t: "1f", v: LOOK.filmIor },
        uFilmW: { t: "3fv", v: FILM.w },
        uFilmLambda: { t: "1fv", v: FILM.lambdas },
        uExposure: { t: "1f", v: LOOK.exposure },
        uHalo: { t: "1f", v: LOOK.halo },
        uVeil: { t: "3f", v: veilAt(frame, LOOK.veil, LOOK.veilTint) },
        uVeilShape: { t: "3f", v: [LOOK.veilRim, LOOK.veilTop, 0] },
        uSpecks: { t: "4fv", v: specks },
        uSpeckCol: { t: "3f", v: hexToLinear(SPECKS.color) },
      };
    };
    return { uniforms: fn, rings };
  }, [frame, variant]);

  const init = useCallback((gl: WebGL2RenderingContext, size: { w: number; h: number }): State => {
    const downs: Target[] = [];
    const ups: Target[] = [];
    let w = size.w;
    let h = size.h;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      downs.push(createTarget(gl, w, h));
      ups.push(createTarget(gl, w, h));
    }
    return {
      scene: createProgram(gl, SCENE_FS),
      down: createProgram(gl, DOWN_FS),
      up: createProgram(gl, UP_FS),
      composite: createProgram(gl, COMPOSITE_FS),
      sceneTarget: createTarget(gl, size.w, size.h),
      downs,
      ups,
      rings: createDataTexture(gl, RING_SAMPLES, RING_ROWS),
    };
  }, []);

  const draw = useCallback(
    (gl: WebGL2RenderingContext, s: State, size: { w: number; h: number }) => {
      // 1. Scene (HDR, half float).
      uploadDataTexture(gl, s.rings, RING_SAMPLES, RING_ROWS, sceneUniforms.rings);
      drawPass(gl, s.scene, s.sceneTarget, size, sceneUniforms.uniforms(size.w, size.h), { uRings: s.rings });
      // 2. Bloom: downsample chain...
      let src = s.sceneTarget.tex;
      for (let i = 0; i < BLOOM_LEVELS; i++) {
        drawPass(gl, s.down, s.downs[i], size, {}, { uSrc: src });
        src = s.downs[i].tex;
      }
      // ...then upsample, adding each level by its weight (finest first in LOOK.bloomWeights).
      const wts = LOOK.bloomWeights;
      let coarse = s.downs[BLOOM_LEVELS - 1].tex;
      let coarseWeight = wts[BLOOM_LEVELS - 1];
      for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
        drawPass(gl, s.up, s.ups[i], size, { uFineWeight: { t: "1f", v: wts[i] }, uCoarseWeight: { t: "1f", v: coarseWeight } }, { uCoarse: coarse, uFine: s.downs[i].tex });
        coarse = s.ups[i].tex;
        coarseWeight = 1;
      }
      const norm = 1 / wts.reduce((a, b) => a + b, 0);
      // 3. Composite to the canvas: bloom mix, ACES, sRGB, vignette, dither.
      drawPass(
        gl,
        s.composite,
        null,
        size,
        {
          uBloomMix: { t: "1f", v: LOOK.bloom },
          uBloomNorm: { t: "1f", v: norm },
          uVignette: { t: "1f", v: LOOK.vignette },
          uGrain: { t: "1f", v: LOOK.grain },
          uDither: { t: "1f", v: LOOK.dither },
          // Dither seed wraps with the loop, so frame 300 is exactly frame 0.
          uFrame: { t: "1f", v: Math.round(loopPhase(frame) * DURATION_IN_FRAMES) },
        },
        { uScene: s.sceneTarget.tex, uBloom: coarse },
      );
    },
    [sceneUniforms, frame],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0617" }}>
      <GLCanvas width={width} height={height} init={init} draw={draw} drawKey={`${variant}-${frame}`} />
    </AbsoluteFill>
  );
};
