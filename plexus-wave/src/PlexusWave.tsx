import { useEffect, useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion';
import { DURATION_IN_FRAMES, PALETTE_V1, Palette } from './config';
import { LOOK } from './look';
import { PlexusRenderer } from './gl/PlexusRenderer';

export type PlexusWaveProps = {
  // V2 changes exactly one thing: the camera flies forward over the terrain.
  flyover: boolean;
  palette?: Palette;
  // LookDev stills render a fixed moment of the loop
  frameOverride?: number;
};

export const PlexusWave: React.FC<PlexusWaveProps> = ({ flyover, palette = PALETTE_V1, frameOverride }) => {
  const currentFrame = useCurrentFrame();
  // The piece loops: frame N is frame 0. Wrapping here makes the loop exact to the pixel
  // (frames 0..N-1 are unaffected).
  const frame = (((frameOverride ?? currentFrame) % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PlexusRenderer | null>(null);
  const { delayRender, continueRender } = useDelayRender();

  useLayoutEffect(() => {
    const handle = delayRender(`Rendering plexus frame ${frame}`);
    const canvas = canvasRef.current;
    if (!canvas) throw new Error('canvas missing');
    if (!rendererRef.current) {
      // Internal resolution follows the render scale: --scale=0.5 renders 1920x1080 natively.
      const dpr = Math.min(window.devicePixelRatio || 1, 1);
      rendererRef.current = new PlexusRenderer(canvas, dpr);
    }
    rendererRef.current.render({
      frame,
      loopFrames: DURATION_IN_FRAMES,
      flyover,
      palette,
      look: LOOK,
    });
    continueRender(handle);
  }, [frame, flyover, palette, delayRender, continueRender]);

  useEffect(() => {
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />
    </AbsoluteFill>
  );
};
