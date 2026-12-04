import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, useCurrentFrame, useDelayRender, useVideoConfig, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { Compositor } from "./gl/compositor";
import { drawScene, layerXf, Variant } from "./scene/draw";
import { buildMap } from "./scene/map";
import { DESIGN_W, DESIGN_H } from "./config";

let fontPromise: Promise<void> | null = null;
const ensureFont = () => {
  if (!fontPromise) {
    fontPromise = loadFont({ family: "ShareTechMono", url: staticFile("fonts/ShareTechMono-Regular.woff2") });
  }
  return fontPromise;
};

export const GrowthBars: React.FC<{ variant: Variant; times?: number[] }> = ({ variant, times }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  // LookDev passes fixed moments; otherwise time comes from the frame
  const t = times ? times[Math.min(frame, times.length - 1)] : frame / fps;
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const comp = useRef<Compositor | null>(null);
  const scene = useRef<HTMLCanvasElement | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("font + map"));

  useLayoutEffect(() => {
    ensureFont()
      .then(() => {
        buildMap();
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle, continueRender, cancelRender]);

  useLayoutEffect(() => {
    if (!ready || !glCanvas.current) return;
    // render at device resolution: 3840×2160 at --scale=1, 1920×1080 at --scale=0.5
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const W = Math.round(width * dpr),
      H = Math.round(height * dpr);
    if (!scene.current) scene.current = document.createElement("canvas");
    const sc = scene.current;
    if (sc.width !== W || sc.height !== H) {
      sc.width = W;
      sc.height = H;
    }
    if (!comp.current) comp.current = new Compositor(glCanvas.current);
    const ctx = sc.getContext("2d")!;
    drawScene(ctx, t, variant, W / DESIGN_W);
    const x = layerXf(variant, "bars", t);
    comp.current.render(sc, {
      frame,
      layerScale: [x.s, x.s],
      layerOffset: [x.ox / DESIGN_W, x.oy / DESIGN_H],
    });
  }, [ready, t, variant, width, height, frame]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#021a31" }}>
      <canvas ref={glCanvas} style={{ width, height, display: "block" }} />
    </AbsoluteFill>
  );
};
