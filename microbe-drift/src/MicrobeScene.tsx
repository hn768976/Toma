import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION_FRAMES, PALETTES } from "./config";
import { MicrobeWorld } from "./scene/world";

export type Variant = "v1" | "v2";

// Renders the whole frame imperatively inside a layout effect keyed on the Remotion
// frame. No useFrame / requestAnimationFrame: R3F's own render is a no-op (empty scene,
// autoClear off), and ThreeCanvas holds the screenshot until this frame is drawn.
const Driver: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const f = useCurrentFrame();
  const frame = frameMap ? frameMap[Math.min(f, frameMap.length - 1)] : f;
  const durationInFrames = DURATION_FRAMES;
  const gl = useThree((s) => s.gl);
  const world = useMemo(() => {
    gl.autoClear = false;
    return new MicrobeWorld(gl, PALETTES[variant]);
  }, [gl, variant]);
  useLayoutEffect(() => {
    world.render(frame, durationInFrames);
  }, [world, frame, durationInFrames]);
  return null;
};

export const MicrobeScene: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const { width, height } = useVideoConfig();
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTES[variant].background }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={dpr}
        linear
        flat
        gl={{ preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: "high-performance" }}
      >
        <Driver variant={variant} frameMap={frameMap} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
