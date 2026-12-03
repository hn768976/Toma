import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ShaderCanvas, UniformValue } from "./gl/ShaderCanvas";
import { componentsFromRow, rowColor, sampleTrack, srgbToLinear } from "./gl/tracks";
import { BACKGROUND, DURATION_FRAMES, FAMILIES, FPS, HIGHLIGHT, LED, REF_FPS, V2_CAMERA } from "./config";
import { LOOK } from "./look";
import { FRAG, MAX_COMPONENTS } from "./shader";
import tracks from "./data/tracks.json";

export type Variant = "v1" | "v2";
export type SceneProps = { variant: Variant; frameOffset?: number };

const hexToLinear = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => srgbToLinear(c / 255)) as [number, number, number];
};

const FAMILY_KEYS = FAMILIES.map((f) => (tracks.families as Record<string, number[][]>)[f.name]);
const K = tracks.k;

const H_OVER_W = 2160 / 3840;

/**
 * V2 camera aim: the light's centre of mass per frame (component brightness x
 * area), smoothed with a gaussian over time. Computed once, deterministically,
 * at module load from the same track data.
 */
const FOLLOW_PATH: [number, number][] = (() => {
  const raw: [number, number, number][] = [];
  for (let f = 0; f < DURATION_FRAMES; f++) {
    const key = (f * REF_FPS) / FPS / tracks.step;
    let sx = 0, sy = 0, sw = 0;
    FAMILIES.forEach((_, fi) => {
      const row = sampleTrack(FAMILY_KEYS[fi], key);
      for (const c of componentsFromRow(row, K, 1)) {
        // weight = peak x footprint (1/sqrt(det of inverse covariance))
        const area = 1 / Math.sqrt(Math.max(c.ia * c.ic - c.ib * c.ib, 1e-9));
        const w = c.amp * area;
        sx += w * Math.min(Math.max(c.cx, 0), 1);
        sy += w * Math.min(Math.max(c.cy, 0), H_OVER_W);
        sw += w;
      }
    });
    raw.push(sw > 0 ? [sx / sw, sy / sw, sw] : [0.5, 0.5 * H_OVER_W, 0]);
  }
  const sig = V2_CAMERA.followSmoothing;
  const r = Math.ceil(sig * 3);
  return raw.map((_, i) => {
    let ax = 0, ay = 0, aw = 0;
    for (let j = -r; j <= r; j++) {
      const k = Math.min(Math.max(i + j, 0), DURATION_FRAMES - 1);
      const w = Math.exp(-0.5 * (j / sig) ** 2);
      ax += w * raw[k][0];
      ay += w * raw[k][1];
      aw += w;
    }
    return [ax / aw, ay / aw] as [number, number];
  });
})();

/** Everything the shader needs for one frame: a pure function of (frame, variant). */
export const uniformsFor = (frame: number, fps: number, variant: Variant): Record<string, UniformValue> => {
  const refFrame = (frame * REF_FPS) / fps;
  const key = refFrame / tracks.step;
  const compA = new Float32Array(MAX_COMPONENTS * 4);
  const compB = new Float32Array(MAX_COMPONENTS * 4);
  const famCol = new Float32Array(8);
  let n = 0;
  FAMILIES.forEach((fam, fi) => {
    const row = sampleTrack(FAMILY_KEYS[fi], key);
    const c0 = rowColor(row);
    const c: [number, number, number] = [Math.min(1, c0[0] + fam.warm * c0[2]), c0[1], c0[2]];
    // push saturation away from the colour's own grey (Rec.709 luma)
    const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const cs = c.map((v) => Math.max(0, y + (v - y) * LOOK.colourSaturation));
    const mx = Math.max(cs[0], cs[1], cs[2], 1e-3);
    famCol.set([cs[0] / mx, cs[1] / mx, cs[2] / mx, 1], fi * 4);
    for (const comp of componentsFromRow(row, K, LOOK.sizeScale)) {
      // brightness of the component = tracked value (max channel) of its family
      compA.set([comp.cx, comp.cy, comp.amp * LOOK.ampScale, fi], n * 4);
      compB.set([comp.ia, comp.ib, comp.ic, 0], n * 4);
      n++;
    }
  });

  let zoom = 1;
  let cam: [number, number] = [0.5, 0.5 * H_OVER_W];
  if (variant === "v2") {
    const t = interpolate(frame, [0, DURATION_FRAMES - 1], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.45, 0, 0.55, 1),
    });
    zoom = V2_CAMERA.zoomFrom * Math.pow(V2_CAMERA.zoomTo / V2_CAMERA.zoomFrom, t); // perceptually even push
    const fi = Math.min(Math.max(Math.round(frame), 0), DURATION_FRAMES - 1);
    const [lx, ly] = FOLLOW_PATH[fi];
    // keep the view on the wall: the centre may move by at most half the cropped margin
    const mx = 0.5 * (1 - 1 / zoom);
    const my = 0.5 * H_OVER_W * (1 - 1 / zoom);
    const cx = 0.5 + Math.max(-mx, Math.min(mx, (lx - 0.5) * V2_CAMERA.follow));
    const cy = 0.5 * H_OVER_W + Math.max(-my, Math.min(my, (ly - 0.5 * H_OVER_W) * V2_CAMERA.follow));
    cam = [cx, cy];
  }

  return {
    uFrame: frame,
    uTime: frame / fps,
    uCamCenter: cam,
    uZoom: zoom,
    uCompA: compA,
    uCompB: compB,
    uCount: n,
    uFamCol: famCol,
    uExposure: LOOK.exposure,
    uGamma: LOOK.gamma,
    uShoulder: LOOK.shoulder,
    uBlackPoint: LOOK.blackPoint,
    uEnvPower: LOOK.envelopePower,
    uFlowAmt: LOOK.flowAmount,
    uFlowFreq: LOOK.flowFreq,
    uFlowStretch: LOOK.flowStretch,
    uFlowWarp: LOOK.flowWarp,
    uEvolve: LOOK.evolve,
    uDrift: LOOK.drift,
    uHiStart: LOOK.highlightStart,
    uHiAmt: LOOK.highlightAmount,
    uVeil: LOOK.veil,
    uVeilStart: LOOK.veilStart,
    uGrain: LOOK.grain,
    uMottle: LOOK.mottle,
    uHighlight: hexToLinear(HIGHLIGHT),
    uPitch: LED.pitch,
    uDotFill: LED.dotFill,
    uGap: LOOK.gapLevel,
    uGapHi: LOOK.gapHighlight,
    uDotSoft: LOOK.dotSoftness,
    uDotVar: LOOK.dotVariance,
    uDotWhiten: LOOK.dotWhiten,
    uGridFadeDark: LOOK.gridFadeDark,
    uDotRound: LOOK.dotRound,
    uVignette: LOOK.vignette,
    uDither: LOOK.dither,
  };
};

export const Scene: React.FC<SceneProps> = ({ variant, frameOffset = 0 }) => {
  const frame = useCurrentFrame() + frameOffset;
  const { fps } = useVideoConfig();
  const uniforms = useMemo(() => uniformsFor(frame, fps, variant), [frame, fps, variant]);
  return (
    <AbsoluteFill style={{ backgroundColor: BACKGROUND }}>
      <ShaderCanvas fragment={FRAG} uniforms={uniforms} />
    </AbsoluteFill>
  );
};

/** A still of one look-dev moment (same renderer, fixed frame). */
export const LookDevStill: React.FC<{ frame: number }> = ({ frame }) => {
  // A <Still> has fps 1, so use the project frame rate to place the moment.
  const uniforms = useMemo(() => uniformsFor(frame, FPS, "v1"), [frame]);
  return (
    <AbsoluteFill style={{ backgroundColor: BACKGROUND }}>
      <ShaderCanvas fragment={FRAG} uniforms={uniforms} />
    </AbsoluteFill>
  );
};
