import { useEffect, useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion';
import { drawingForFrame } from './boil';
import { PALETTE_V1, Palette, DURATION_IN_FRAMES } from './config';
import { PaperRenderer } from './gl/paper';
import { LOOK } from './look';

export type GraphPaperProps = {
  // V2 changes exactly one thing: the palette (paper stock).
  palette?: Palette;
  frameOverride?: number;
};

export const GraphPaper: React.FC<GraphPaperProps> = ({ palette = PALETTE_V1, frameOverride }) => {
  const currentFrame = useCurrentFrame();
  // The piece loops: frame N is frame 0. Wrapping here makes the loop exact to the pixel
  // (frames 0..N-1 are unaffected).
  const frame = (((frameOverride ?? currentFrame) % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PaperRenderer | null>(null);
  const { delayRender, continueRender } = useDelayRender();

  useLayoutEffect(() => {
    const handle = delayRender(`Rendering paper frame ${frame}`);
    const canvas = canvasRef.current;
    if (!canvas) throw new Error('canvas missing');
    if (!rendererRef.current) {
      // Internal resolution follows the render scale: --scale=0.5 renders 1920x1080 natively.
      rendererRef.current = new PaperRenderer(canvas, Math.min(window.devicePixelRatio || 1, 1));
    }
    rendererRef.current.render(frame, drawingForFrame(frame), palette, LOOK);
    continueRender(handle);
  }, [frame, palette, delayRender, continueRender]);

  useEffect(() => {
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />
    </AbsoluteFill>
  );
};
