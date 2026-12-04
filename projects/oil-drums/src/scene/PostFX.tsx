import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, EffectComposer, EffectPass, RenderPass, VignetteEffect } from "postprocessing";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { DURATION_FRAMES } from "../config";
import { LOOK } from "../look";
import { FinishEffect } from "./FinishEffect";
import { SoftenEffect } from "./SoftenEffect";

/**
 * Post chain on half-float targets: render (MSAA x4) -> bloom -> vignette ->
 * finish (exposure, ACES, grain, dither).  Every parameter is set from the
 * current Remotion frame before the draw.  The priority-1 useFrame below only
 * ISSUES the draw call when <ThreeCanvas> advances to a frame; it does not
 * animate anything (no delta/clock is read).
 */
export const PostFX: React.FC<{ camera: THREE.Camera; frame: number }> = ({ camera, frame }) => {
  const { gl, scene, size } = useThree();
  const { composer, finish } = useMemo(() => {
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      intensity: LOOK.bloom.intensity,
      luminanceThreshold: LOOK.bloom.threshold,
      luminanceSmoothing: LOOK.bloom.smoothing,
      radius: LOOK.bloom.radius,
    });
    const vignette = new VignetteEffect({ offset: LOOK.vignette.offset, darkness: LOOK.vignette.darkness });
    const finish = new FinishEffect({ exposure: LOOK.exposure, grain: LOOK.grain, dither: 1, blackPoint: LOOK.blackPoint });
    composer.addPass(new EffectPass(camera, new SoftenEffect(LOOK.softness), bloom, vignette, finish));
    return { composer, finish };
  }, [gl, scene, camera]);

  useLayoutEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height]);

  useLayoutEffect(() => () => composer.dispose(), [composer]);

  // grain repeats with the loop, so frame 510 is byte-identical to frame 0
  finish.setFrame(frame % DURATION_FRAMES);

  useFrame(() => {
    composer.render(0);
  }, 1);
  return null;
};
