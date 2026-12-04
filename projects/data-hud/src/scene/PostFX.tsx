import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, DepthOfFieldEffect, EffectComposer, EffectPass, RenderPass, VignetteEffect } from "postprocessing";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { LOOK } from "../look";
import { FinishEffect } from "./FinishEffect";
import { SoftenEffect } from "./SoftenEffect";

/**
 * Post chain on half-float targets: render (MSAA x4) -> depth of field ->
 * bloom -> vignette -> finish (exposure, grade, grain, dither).  All values
 * are set from the current Remotion frame before the draw.  The priority-1
 * useFrame only ISSUES the draw when <ThreeCanvas> advances to a frame; it
 * reads no clock and animates nothing.
 */
export const PostFX: React.FC<{ camera: THREE.PerspectiveCamera; frame: number; focusDistance: number; focusRange: number; bokehScale: number }> = ({
  camera,
  frame,
  focusDistance,
  focusRange,
  bokehScale,
}) => {
  const { gl, scene, size } = useThree();
  const { composer, finish, dof } = useMemo(() => {
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    composer.addPass(new RenderPass(scene, camera));
    const dof = new DepthOfFieldEffect(camera, { worldFocusDistance: focusDistance, worldFocusRange: focusRange, bokehScale });
    const bloom = new BloomEffect({
      mipmapBlur: true,
      intensity: LOOK.bloom.intensity,
      luminanceThreshold: LOOK.bloom.threshold,
      luminanceSmoothing: LOOK.bloom.smoothing,
      radius: LOOK.bloom.radius,
    });
    const vignette = new VignetteEffect({ offset: LOOK.vignette.offset, darkness: LOOK.vignette.darkness });
    const finish = new FinishEffect({ exposure: LOOK.exposure, grain: LOOK.grain, dither: 1, toneMap: LOOK.toneMap, blackPoint: LOOK.blackPoint });
    composer.addPass(new EffectPass(camera, dof));
    composer.addPass(new EffectPass(camera, new SoftenEffect(LOOK.softness), bloom, vignette, finish));
    return { composer, finish, dof };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useLayoutEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height]);
  useLayoutEffect(() => () => composer.dispose(), [composer]);

  // bokeh scale is in pixels of the render; keep it relative to a 1080p frame
  const scaleK = size.height * gl.getPixelRatio() / 1080;
  dof.cocMaterial.worldFocusDistance = focusDistance;
  dof.cocMaterial.worldFocusRange = focusRange;
  dof.bokehScale = bokehScale * scaleK;
  finish.setFrame(frame);

  useFrame(() => {
    composer.render(0);
  }, 1);
  return null;
};
