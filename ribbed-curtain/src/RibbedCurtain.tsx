import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Palette, RIBS, VIDEO } from "./config";
import { createFullscreenProgram, GLProgram, hexToLinear } from "./gl";
import { LOOK } from "./look";
import { FRAG } from "./shader";

type Props = {
  palette: Palette;
  /** Optional: render this loop frame instead of the current frame (used by LookDev). */
  frameOverride?: number[];
};

export const RibbedCurtain: React.FC<Props> = ({ palette, frameOverride }) => {
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ? frameOverride[Math.min(currentFrame, frameOverride.length - 1)] : currentFrame;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progRef = useRef<GLProgram | null>(null);
  // --scale sets the device pixel ratio: 0.5 -> 1920x1080 drawing buffer, 1 -> 3840x2160.
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    const handle = delayRender("ribbed-curtain draw " + frame);
    const canvas = canvasRef.current!;
    if (!progRef.current) progRef.current = createFullscreenProgram(canvas, FRAG);
    const { gl, uniform, draw, program } = progRef.current;
    gl.useProgram(program);
    const total = VIDEO.durationInFrames;
    // periodic timeline: frame `total` is identical to frame 0, so the loop is seamless
    const lf = ((frame % total) + total) % total;
    const f1 = (n: string, v: number) => gl.uniform1f(uniform(n), v);
    gl.uniform2f(uniform("uRes"), gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(uniform("uComp"), width, height);
    f1("uTheta", (2 * Math.PI * VIDEO.cyclesPerLoop * lf) / total);
    f1("uTheta1", (2 * Math.PI * lf) / total);
    f1("uFrame", lf);
    gl.uniform3fv(uniform("uStops"), new Float32Array(palette.stops.flatMap(hexToLinear)));
    f1("uSeed", RIBS.seed);
    f1("uCount", RIBS.count);
    f1("uFineMul", RIBS.fineMultiplier);
    f1("uJitter", RIBS.widthJitter);
    f1("uFineMix", RIBS.fineMix);
    f1("uSway", RIBS.swayAmplitude);
    f1("uExposure", LOOK.exposure);
    f1("uBlackLift", LOOK.blackLift);
    f1("uRampGamma", LOOK.rampGamma);
    f1("uAmbient", LOOK.ambient);
    f1("uPoolStrength", LOOK.poolStrength);
    f1("uPoolRadius", LOOK.poolRadius);
    gl.uniform2f(uniform("uPoolCentre"), ...LOOK.poolCentre);
    gl.uniform2f(uniform("uPoolOrbit"), ...LOOK.poolOrbit);
    f1("uPoolPhase", LOOK.poolPhase);
    f1("uPulse", LOOK.pulseAmount);
    f1("uPulsePhase", LOOK.pulsePhase);
    f1("uLeftFalloff", LOOK.leftFalloff);
    f1("uBottomLift", LOOK.bottomLift);
    f1("uDiffuse", LOOK.diffuse);
    f1("uSpecular", LOOK.specular);
    f1("uShininess", LOOK.shininess);
    f1("uEdgeLine", LOOK.edgeLine);
    f1("uEdgeWidth", LOOK.edgeWidth);
    f1("uRibJitter", LOOK.ribBrightnessJitter);
    f1("uVertVar", LOOK.verticalVariation);
    f1("uGrain", LOOK.grain);
    f1("uVignette", LOOK.vignette);
    f1("uSoftness", LOOK.softness);
    gl.uniform3fv(uniform("uAccent"), new Float32Array(hexToLinear(palette.accent)));
    f1("uTint", LOOK.tint);
    f1("uKeyX", LOOK.keyLightX);
    f1("uLineBottom", LOOK.lineBottom);
    f1("uTilt", LOOK.fluteTilt);
    f1("uPool2", LOOK.secondPool);
    f1("uLift", LOOK.liftAmount);
    f1("uLiftPhase", LOOK.liftPhase);
    f1("uGlow", LOOK.glow);
    f1("uGlowThreshold", LOOK.glowThreshold);
    draw();
    continueRender(handle);
  }, [frame, palette, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
