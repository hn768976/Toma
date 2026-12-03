import {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {DURATION_FRAMES, FPS, HEIGHT, WIDTH} from './config';
import {ChartRenderer} from './renderer';
import {buildFrame, Variant} from './scene';

export type GlowLineChartProps = {
  variant: Variant;
  // LookDev: optional list of frames to show instead of the timeline frame
  lookDevFrames?: number[];
};

// Render resolution follows the output scale (--scale=0.5 -> 1920x1080 buffer),
// capped at the 4K composition size. Constant for a whole render.
const pxScaleNow = () =>
  Math.min(1, Math.max(0.25, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));

export const GlowLineChart: React.FC<GlowLineChartProps> = ({variant, lookDevFrames}) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ChartRenderer | null>(null);
  const pxScale = pxScaleNow();
  const w = Math.round(WIDTH * pxScale);
  const h = Math.round(HEIGHT * pxScale);
  const shownFrame = lookDevFrames ? lookDevFrames[frame % lookDevFrames.length] : frame;

  useLayoutEffect(() => {
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const handle = delayRender(`webgl frame ${shownFrame}`);
    const canvas = canvasRef.current;
    if (!canvas) {
      continueRender(handle);
      return;
    }
    if (!rendererRef.current) {
      rendererRef.current = new ChartRenderer(canvas, w, h, pxScale);
    }
    const r = rendererRef.current;
    buildFrame(shownFrame / FPS, variant, pxScale, r.buffer);
    r.render(shownFrame % DURATION_FRAMES); // grain pattern loops with the video
    continueRender(handle);
  }, [shownFrame, variant, w, h, pxScale]);

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        style={{width: WIDTH, height: HEIGHT, display: 'block'}}
      />
    </AbsoluteFill>
  );
};
