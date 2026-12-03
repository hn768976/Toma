import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ShaderCanvas, UniformValue } from "./gl/ShaderCanvas";
import { componentsFromRow, sampleTrack } from "./gl/tracks";
import { FPS, LOOP_FRAMES, Palette, PALETTE_V1, PALETTE_V2, REF_HALF } from "./config";
import { LOOK } from "./look";
import { FRAG, MAX_COMPONENTS } from "./shader";
import tracks from "./data/tracks.json";

export type Variant = "v1" | "v2";
export type SceneProps = { variant: Variant; frameOffset?: number };

const INKS = ["pink", "periwinkle"] as const; // track families -> inkA, inkB
const KEYS = INKS.map((n) => (tracks.families as Record<string, number[][]>)[n]);

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Fold a frame into the palindrome: f and LOOP-f give the same picture. */
export const foldFrame = (frame: number) => {
  const f = ((frame % LOOP_FRAMES) + LOOP_FRAMES) % LOOP_FRAMES;
  return Math.min(f, LOOP_FRAMES - f); // 0 .. LOOP/2
};

/** Everything the shader needs for one frame: a pure function of (frame, variant). */
export const uniformsFor = (frame: number, variant: Variant): Record<string, UniformValue> => {
  const g = foldFrame(frame);
  const refFrame = (g * REF_HALF) / (LOOP_FRAMES / 2);
  const key = refFrame / tracks.step;
  const compA = new Float32Array(MAX_COMPONENTS * 4);
  const compB = new Float32Array(MAX_COMPONENTS * 4);
  let n = 0;
  INKS.forEach((_, ii) => {
    const row = sampleTrack(KEYS[ii], key);
    for (const c of componentsFromRow(row, tracks.k, LOOK.sizeScale)) {
      compA.set([c.cx, c.cy, c.amp * LOOK.ampScale, ii], n * 4);
      compB.set([c.ia, c.ib, c.ic, 0], n * 4);
      n++;
    }
  });
  const pal: Palette = variant === "v1" ? PALETTE_V1 : PALETTE_V2;
  return {
    uGrainFrame: ((frame % LOOP_FRAMES) + LOOP_FRAMES) % LOOP_FRAMES,
    uFold: g / FPS,
    uCompA: compA,
    uCompB: compB,
    uCount: n,
    uGround: hex(pal.ground),
    uInkA: hex(pal.inkA),
    uInkB: hex(pal.inkB),
    uInk: LOOK.inkStrength,
    uPlateau: LOOK.plateau,
    uEnvPower: LOOK.envelopePower,
    uWarp: LOOK.warp,
    uWarpFreq: LOOK.warpFreq,
    uWarpSpeed: LOOK.warpSpeed,
    uScatter: LOOK.scatter,
    uGrain: LOOK.grain,
    uGrainGround: LOOK.grainGround,
    uGrainRamp: LOOK.grainRamp,
    uToe: LOOK.toe,
    uClump: LOOK.clump,
    uGrainBias: LOOK.grainBias,
    uMaxCover: LOOK.maxCover,
    uHalo: LOOK.halo,
    uHaloShrink: LOOK.haloShrink,
    uClumpSize: LOOK.clumpSize,
    uGrainSize: LOOK.grainSize,
    uDither: LOOK.dither,
  };
};

export const Scene: React.FC<SceneProps> = ({ variant, frameOffset = 0 }) => {
  const frame = useCurrentFrame() + frameOffset;
  const uniforms = useMemo(() => uniformsFor(frame, variant), [frame, variant]);
  const pal = variant === "v1" ? PALETTE_V1 : PALETTE_V2;
  return (
    <AbsoluteFill style={{ backgroundColor: pal.ground }}>
      <ShaderCanvas fragment={FRAG} uniforms={uniforms} />
    </AbsoluteFill>
  );
};

/** A still of one look-dev moment (same renderer, fixed frame). */
export const LookDevStill: React.FC<{ frame: number }> = ({ frame }) => {
  const uniforms = useMemo(() => uniformsFor(frame, "v1"), [frame]);
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE_V1.ground }}>
      <ShaderCanvas fragment={FRAG} uniforms={uniforms} />
    </AbsoluteFill>
  );
};
