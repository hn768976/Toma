import {useLayoutEffect, useRef, useState} from 'react';
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {FPS, HEIGHT, PALETTES, WIDTH} from './config';
import {drawTable, FONT_FAMILY} from './draw';
import {Finisher} from './finish';
import {tableAt} from './table';

export type TickerGridProps = {
  variant: 'v1' | 'v2';
  // LookDev: optional list of frames to show instead of the timeline frame
  lookDevFrames?: number[];
};

let fontPromise: Promise<void> | null = null;
const loadFont = () => {
  if (!fontPromise) {
    const face = new FontFace(FONT_FAMILY, `url(${staticFile('fonts/arimo-latin-400-normal.woff2')})`);
    fontPromise = face.load().then((f) => {
      document.fonts.add(f);
    });
  }
  return fontPromise;
};

// Render resolution follows the output scale (--scale=0.5 -> 1920x1080 buffer).
const pxScaleNow = () =>
  Math.min(1, Math.max(0.25, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));

export const TickerGrid: React.FC<TickerGridProps> = ({variant, lookDevFrames}) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finRef = useRef<Finisher | null>(null);
  const tableCanvas = useRef<HTMLCanvasElement | null>(null);
  // the handle only gates rendering until the font is ready; it never drives visuals
  const [fontHandle] = useState(() => delayRender('loading Arimo'));
  const [fontReady, setFontReady] = useState(false);
  const pxScale = pxScaleNow();
  const w = Math.round(WIDTH * pxScale);
  const h = Math.round(HEIGHT * pxScale);
  const shown = lookDevFrames ? lookDevFrames[frame % lookDevFrames.length] : frame;

  useLayoutEffect(() => {
    loadFont()
      .then(() => {
        setFontReady(true);
        continueRender(fontHandle);
      })
      .catch((e) => cancelRender(e));
  }, [fontHandle]);

  useLayoutEffect(() => {
    if (!fontReady) return;
    const handle = delayRender(`table frame ${shown}`);
    const canvas = canvasRef.current;
    if (!canvas) {
      continueRender(handle);
      return;
    }
    if (!tableCanvas.current) {
      tableCanvas.current = document.createElement('canvas');
      tableCanvas.current.width = w;
      tableCanvas.current.height = h;
    }
    if (!finRef.current) finRef.current = new Finisher(canvas, w, h, pxScale);
    const ctx = tableCanvas.current.getContext('2d')!;
    drawTable(ctx, tableAt(shown / FPS), PALETTES[variant], pxScale);
    finRef.current.render(tableCanvas.current, shown);
    continueRender(handle);
  }, [fontReady, shown, variant, w, h, pxScale]);

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <canvas ref={canvasRef} width={w} height={h} style={{width: WIDTH, height: HEIGHT, display: 'block'}} />
    </AbsoluteFill>
  );
};
