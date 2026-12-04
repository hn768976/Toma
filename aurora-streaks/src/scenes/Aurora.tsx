import React, { useCallback } from "react";
import { AbsoluteFill } from "remotion";
import { ShaderCanvas, UniformValue } from "../gl/ShaderCanvas";
import { AURORA_FRAG } from "../shaders/aurora";
import { FPS, Palette } from "../config";
import { LOOK } from "../look";
import track from "../data/curtain-track.json";

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// background luminance per ninth of the frame height, from the fit (63 rows)
const BG_L: number[] = Array.from({ length: 9 }, (_, i) => {
  const rows = track.bg.slice(i * 7, i * 7 + 7);
  return rows.reduce((a, b) => a + b, 0) / rows.length;
});

export function paletteUniforms(p: Palette): Record<string, UniformValue> {
  return {
    uBgTop: rgb(p.bgTop),
    uBgMid: rgb(p.bgMid),
    uBgBot: rgb(p.bgBot),
    uRampL: p.ramp.map(([l]) => l / 255),
    uRampC: p.ramp.flatMap(([, c]) => rgb(c)),
    uHighTint: rgb(p.highTint),
    uHighTintAmt: p.highTintAmt,
  };
}

export const Aurora: React.FC<{ palette: Palette; look?: Partial<typeof LOOK>; frameOverride?: number }> = ({
  palette,
  look,
  frameOverride,
}) => {
  const L = { ...LOOK, ...look };
  const uniforms = useCallback(
    (frame: number): Record<string, UniformValue> => {
      const f = Math.max(0, Math.min(track.layers[0].edge.length - 1, frame));
      return {
        uTime: frame / FPS,
        uEdge0: track.layers[0].edge[f],
        uAmp0: track.layers[0].amp[f],
        uEdge1: track.layers[1].edge[f],
        uAmp1: track.layers[1].amp[f],
        uProfile: [track.up, track.down, track.peak],
        uBgL: BG_L,
        uGain: track.gain[f],
        uGainAmt: L.gainAmt,
        uGainMax: L.gainMax,
        uUnderGlow: L.underGlow,
        uUpScale: L.upScale,
        uShadowSat: L.shadowSat,
        uRayContrast: L.rayContrast,
        uRayScale: L.rayScale,
        uRayDrift: L.rayDrift,
        uRayTilt: track.tilt ?? 0.8, // must match the fit
        uRayHeightVar: L.rayHeightVar,
        uExposure: L.exposure,
        uShoulder: L.shoulder,
        uVeil: L.veil,
        uVeilColor: rgb(palette.veil),
        uFineRays: L.fineRays,
        uHalo: L.halo,
        uGrain: L.grain,
        uVignette: L.vignette,
        ...paletteUniforms(palette),
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [palette, JSON.stringify(look)],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: palette.bgMid }}>
      <ShaderCanvas frag={AURORA_FRAG} uniforms={uniforms} frameOverride={frameOverride} />
    </AbsoluteFill>
  );
};
