import React, { useCallback } from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { ShaderCanvas, UniformValue } from "../gl/ShaderCanvas";
import { CELLS_FRAG } from "../shaders/cells";
import { Camera, DURATION_IN_FRAMES, FPS, RAMP } from "../config";
import { LOOK } from "../look";
import track from "../data/cell-track.json";

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const RAMP_L = RAMP.map(([l]) => l / 255);
const RAMP_C = RAMP.flatMap(([, c]) => rgb(c));

export const Cells: React.FC<{ camera: Camera; look?: Partial<typeof LOOK>; frameOverride?: number }> = ({
  camera,
  look,
  frameOverride,
}) => {
  const L = { ...LOOK, ...look };
  const uniforms = useCallback(
    (frame: number): Record<string, UniformValue> => {
      const f = Math.max(0, Math.min(track.seeds.length - 1, frame));
      const opt = {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.cubic),
      } as const;
      const end = DURATION_IN_FRAMES - 1;
      const s = track.shape;
      return {
        uTime: frame / FPS,
        uSeeds: track.seeds[f],
        uAx: s.ax,
        uS: s.s,
        uWr: s.wr,
        uRidge: s.ridge * L.ridgeGain,
        uLo: s.lo,
        uHi: s.hi,
        uZoom: interpolate(frame, [0, end], camera.zoom, opt),
        uRoll: (interpolate(frame, [0, end], camera.rollDeg, opt) * Math.PI) / 180,
        uCamCentre: [
          interpolate(frame, [0, end], [camera.centre[0][0], camera.centre[1][0]], opt),
          interpolate(frame, [0, end], [camera.centre[0][1], camera.centre[1][1]], opt),
        ],
        uRampL: RAMP_L,
        uRampC: RAMP_C,
        uRidgeSharp: L.ridgeSharp,
        uRidgeSharpW: L.ridgeSharpWidth,
        uWarp: L.warp,
        uBend: L.bend,
        uRidgeWidthMul: L.ridgeWidthMul,
        uMottle: L.mottle,
        uRidgeVar: L.ridgeVar,
        uSmoothK: L.smoothK,
        uGrain: L.grain,
        uVignette: L.vignette,
        uExposure: L.exposure,
        uSpecks: L.specks,
        uSpeckSize: L.speckSize,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [camera, JSON.stringify(look)],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: RAMP[1][1] }}>
      <ShaderCanvas frag={CELLS_FRAG} uniforms={uniforms} frameOverride={frameOverride} />
    </AbsoluteFill>
  );
};
