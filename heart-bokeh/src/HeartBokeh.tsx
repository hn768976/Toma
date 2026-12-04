import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FPS, Heart, LAYOUT_1, LAYOUT_2, SEGMENTS } from "./config";
import { GlCanvas } from "./gl/GlCanvas";
import { GOLD, LAYOUT_LOOK, LOOK, PALETTE_GOLD, PALETTE_RED } from "./look";
import { FINAL_FRAG, MAX_AMBIENT, MAX_HEARTS, SCENE_FRAG } from "./shaders";

export type HeartBokehProps = {
  /** "red" = Version 1 (reference palette), "gold" = Version 2 (champagne gold). */
  palette: "red" | "gold";
  /** Look-dev only: show this time (seconds) instead of the timeline. */
  stillAtSeconds?: number;
};

const packLayout = (hearts: Heart[], aspect: number) => {
  const geo = new Float32Array(MAX_HEARTS * 4);
  const mat = new Float32Array(MAX_HEARTS * 4);
  hearts.slice(0, MAX_HEARTS).forEach(([x, y, w, rot, intensity, blur, asym = 0], i) => {
    geo.set([x * aspect, y, w * aspect, (rot * Math.PI) / 180], i * 4);
    mat.set([intensity, Math.max(blur * LOOK.edgeSharpen, 0.0015), asym * LOOK.lobeAsym, 0], i * 4);
  });
  return { geo, mat, count: Math.min(hearts.length, MAX_HEARTS) };
};

export const HeartBokeh: React.FC<HeartBokehProps> = ({ palette, stillAtSeconds }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // (Stills run at 1 fps, so time is always derived with the project FPS.)
  const fps = FPS;
  const aspect = width / height;
  const t = stillAtSeconds ?? frame / fps;

  const layouts = useMemo(() => ({ 1: packLayout(LAYOUT_1, aspect), 2: packLayout(LAYOUT_2, aspect) }), [aspect]);
  const pal = useMemo(() => new Float32Array((palette === "gold" ? PALETTE_GOLD : PALETTE_RED).flat()), [palette]);
  const ambients = useMemo(() => {
    const pack = (L: 1 | 2) => {
      const a = new Float32Array(MAX_AMBIENT * 4);
      LAYOUT_LOOK[L].ambient.slice(0, MAX_AMBIENT).forEach(([x, y, r, k], i) => a.set([x * aspect, y, r, k], i * 4));
      return a;
    };
    return { 1: pack(1), 2: pack(2) };
  }, [aspect]);

  const seg = SEGMENTS.find((s) => t >= s.from && t < s.to) ?? SEGMENTS[SEGMENTS.length - 1];
  const exposure = interpolate(
    t,
    seg.exposure.map((k) => k[0]),
    seg.exposure.map((k) => k[1]),
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const L = layouts[seg.layout];
  const look = LAYOUT_LOOK[seg.layout];

  return (
    <AbsoluteFill style={{ backgroundColor: "#030204" }}>
      <GlCanvas
        sceneFrag={SCENE_FRAG}
        finalFrag={FINAL_FRAG}
        scene={{
          uCount: ["1i", L.count],
          uGeo: ["4fv", L.geo],
          uMat: ["4fv", L.mat],
          uAmb: ["4fv", ambients[seg.layout]],
          uAmbCount: ["1i", Math.min(look.ambient.length, MAX_AMBIENT)],
          uAmbScale: ["1f", Math.pow(Math.min(Math.max(exposure, 0), 1), LOOK.ambientFade)],
          uRim: ["1f", look.rimAmount],
          uRimW: ["1f", look.rimWidth],
          uHalo: ["1f", look.haloAmount],
          uTipCut: ["1f", look.tipCut],
          uHaloR: ["1f", look.haloRadius],
          uVig: ["1f", look.vignette],
          uSquash: ["1f", look.squash],
          uBulge: ["1f", look.bulge],
          uRound: ["1f", look.round],
        }}
        final={{
          uExposure: ["1f", exposure],
          uHiLift: ["1f", LOOK.highlightLift],
          uToneK: ["1f", look.toneK],
          uGrain: ["1f", LOOK.grain * (palette === "gold" ? GOLD.grainScale : 1)],
          uDither: ["1f", LOOK.dither],
          uFrame: ["1f", Math.round(t * fps)],
          uPal: ["3fv", pal],
        }}
      />
    </AbsoluteFill>
  );
};
