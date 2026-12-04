import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CAMERA_V1, CAMERA_V2 } from "./config";
import { createGlobe, FONT_FAMILY, Globe } from "./scene";

const loadFont = async () => {
  const faces = [
    new FontFace(FONT_FAMILY, `url(${staticFile("fonts/IBMPlexMono-Regular.woff2")})`, { weight: "400" }),
    new FontFace(FONT_FAMILY, `url(${staticFile("fonts/IBMPlexMono-SemiBold.woff2")})`, { weight: "600" }),
  ];
  for (const face of faces) {
    await face.load();
    document.fonts.add(face);
  }
  await document.fonts.ready;
};

export type DataGlobeProps = { camera: "v1" | "v2"; frameOverride?: number };

export const DataGlobe: React.FC<DataGlobeProps> = ({ camera, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  // Drawing buffer follows the render scale (--scale=0.5 -> 1920x1080, --scale=1 -> 3840x2160).
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  // One-time setup behind delayRender: font -> glyph atlas -> scene.
  useLayoutEffect(() => {
    const handle = delayRender("Loading font and building the globe");
    let cancelled = false;
    loadFont()
      .then(() => {
        if (cancelled) return;
        globe.current = createGlobe(canvasRef.current!, bw, bh, camera === "v1" ? CAMERA_V1 : CAMERA_V2);
        globe.current.render(frameRef.current);
        continueRender(handle);
      })
      .catch((e) => {
        throw e;
      });
    return () => {
      cancelled = true;
      globe.current?.dispose();
      globe.current = null;
    };
  }, [bw, bh, camera]);

  // Every frame is rendered synchronously from `frame` alone.
  useLayoutEffect(() => {
    globe.current?.render(frame);
  }, [frame]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={bw} height={bh} style={{ width, height }} />
    </AbsoluteFill>
  );
};
