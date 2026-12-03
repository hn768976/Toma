import React, { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_IN_FRAMES, LOOKDEV_MOMENTS } from "./config";
import { createEngine, Engine } from "./engine";
import { Palette, PALETTE_V1, PALETTE_V2 } from "./look";

// Renders the texture for an explicit frame number. Everything visual is a pure function of `frame`.
export const WatercolorScene: React.FC<{ frame: number; palette: Palette }> = ({ frame, palette }) => {
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  // delayRender handle only (not a visual value): released once the first frame is drawn
  const [handle] = useState(() => delayRender("Initialising WebGL 2"));
  // Drawing-buffer scale follows the render scale (--scale=0.5 -> 1920x1080), capped at 4K.
  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1);
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    const engine = createEngine(canvasRef.current, bw, bh, palette);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [bw, bh, palette]);

  useLayoutEffect(() => {
    engineRef.current?.render(frame);
    continueRender(handle);
  }, [frame, handle, bw, bh, palette]);

  return <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height, display: "block" }} />;
};

export const WatercolorV1: React.FC = () => {
  const frame = useCurrentFrame();
  return <WatercolorScene frame={frame} palette={PALETTE_V1} />;
};

export const WatercolorV2: React.FC = () => {
  const frame = useCurrentFrame();
  return <WatercolorScene frame={frame} palette={PALETTE_V2} />;
};

// Look-development stills: frame i of this composition shows key moment LOOKDEV_MOMENTS[i].
export const LookDevV1: React.FC = () => {
  const frame = useCurrentFrame();
  return <WatercolorScene frame={LOOKDEV_MOMENTS[frame] ?? 0} palette={PALETTE_V1} />;
};

// Loop check (verification only): frame 0 shows scene frame 0, frame 1 shows scene frame
// DURATION_IN_FRAMES, i.e. the frame right after the last one. The two must be identical.
export const LoopCheckV1: React.FC = () => {
  const frame = useCurrentFrame();
  return <WatercolorScene frame={frame === 0 ? 0 : DURATION_IN_FRAMES} palette={PALETTE_V1} />;
};

export const LoopCheckV2: React.FC = () => {
  const frame = useCurrentFrame();
  return <WatercolorScene frame={frame === 0 ? 0 : DURATION_IN_FRAMES} palette={PALETTE_V2} />;
};
