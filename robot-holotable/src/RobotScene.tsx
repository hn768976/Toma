import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "./config";
import { RobotWorld, Variant } from "./scene/world";

// The frame is rendered imperatively in a layout effect keyed on the Remotion frame
// (no useFrame / requestAnimationFrame). R3F's own render is a no-op (empty scene,
// autoClear off); ThreeCanvas holds the screenshot until this frame is drawn.
const Driver: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const f = useCurrentFrame();
  const frame = frameMap ? frameMap[Math.min(f, frameMap.length - 1)] : f;
  const gl = useThree((s) => s.gl);
  const world = useMemo(() => new RobotWorld(gl, variant), [gl, variant]);
  useLayoutEffect(() => {
    world.render(frame);
  }, [world, frame]);
  return null;
};

export const RobotScene: React.FC<{ variant: Variant; frameMap?: number[] }> = ({ variant, frameMap }) => {
  const { width, height } = useVideoConfig();
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bgDeep }}>
      <ThreeCanvas width={width} height={height} dpr={dpr} flat gl={{ preserveDrawingBuffer: true, antialias: false, alpha: false, stencil: false }}>
        <Driver variant={variant} frameMap={frameMap} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
