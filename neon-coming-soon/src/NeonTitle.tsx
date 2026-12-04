import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  Easing,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DUST, Palette, TEXT, TIMING } from "./config";
import { FrameParams, NeonRenderer } from "./NeonRenderer";
import { hash01, mulberry32 } from "./random";

// ---------------------------------------------------------------------------
// Font: loaded once, behind delayRender (see component).
let fontPromise: Promise<void> | null = null;
const loadFontOnce = () => {
  if (!fontPromise) {
    const face = new FontFace(TEXT.fontFamily, `url(${staticFile(TEXT.fontFile)}) format("woff2")`);
    fontPromise = face.load().then((f) => {
      document.fonts.add(f);
    });
  }
  return fontPromise;
};

// ---------------------------------------------------------------------------
// Per-letter random parameters, seeded at module level (never Math.random()).
const rng = mulberry32(20261204);
const LETTERS = TEXT.words.join(" ").replace(/ /g, "").split("");
const LETTER_RAND = LETTERS.map(() => ({ onset: rng(), dur: rng(), seed: Math.floor(rng() * 1e6) }));

type Layout = {
  fontPx: number;
  capPx: number;
  naturalW: number;
  sx: number;
  glyphs: { ch: string; x: number }[];
};

const computeLayout = (ctx: CanvasRenderingContext2D, W: number, H: number): Layout => {
  ctx.font = `100px "${TEXT.fontFamily}"`;
  const capRatio = ctx.measureText("H").actualBoundingBoxAscent / 100;
  const capPx = TEXT.capHeight * H;
  const fontPx = capPx / capRatio;
  ctx.font = `${fontPx}px "${TEXT.fontFamily}"`;
  const glyphs: Layout["glyphs"] = [];
  let x = 0;
  TEXT.words.forEach((word, wi) => {
    if (wi > 0) x += TEXT.wordGap * capPx;
    word.split("").forEach((ch, ci) => {
      if (ci > 0) x += TEXT.tracking * capPx;
      glyphs.push({ ch, x });
      x += ctx.measureText(ch).width;
    });
  });
  const naturalW = x;
  const sx = (TEXT.widthAt3s * W) / naturalW;
  return { fontPx, capPx, naturalW, sx, glyphs };
};

/** Brightness of letter i at time t during the flicker-on (0..1). */
const letterIntensity = (i: number, t: number, frame: number) => {
  const p = (t - TIMING.revealStart) / (TIMING.revealEnd - TIMING.revealStart);
  if (p <= 0) return 0;
  const r = LETTER_RAND[i];
  // golden-ratio spacing keeps the onsets evenly spread over the reveal (some letters catch light at once)
  const onset = 0.3 * ((r.onset + i * 0.618034) % 1) - 0.03;
  const dur = 0.2 + 0.2 * r.dur;
  const ramp = Math.min(1, Math.max(0, (p - onset) / dur));
  if (ramp >= 1) return 1;
  if (ramp <= 0) return 0;
  // flicker: on/off decided per 2-frame step, more often "on" as the ramp grows
  const step = Math.floor(frame / 2);
  const on = hash01(r.seed, step) < 0.5 + 0.5 * ramp;
  return on ? 0.6 + 0.4 * ramp : 0.06 * ramp;
};

const drawTextLayer = (
  ctx: CanvasRenderingContext2D,
  L: Layout,
  W: number,
  H: number,
  t: number,
  frame: number,
) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const scale = 1 + TIMING.zoomPerSecond * (t - 3);
  const cx = TEXT.centerX * W;
  const cy = TEXT.centerY * H;
  ctx.globalCompositeOperation = "lighter";
  ctx.setTransform(scale * L.sx, 0, 0, scale, cx - (scale * L.sx * L.naturalW) / 2, cy + (scale * L.capPx) / 2);
  ctx.font = `${L.fontPx}px "${TEXT.fontFamily}"`;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.textBaseline = "alphabetic";
  L.glyphs.forEach((g, i) => {
    const I = letterIntensity(i, t, frame);
    if (I <= 0) return;
    ctx.globalAlpha = I;
    ctx.fillStyle = "rgb(0,255,0)";
    ctx.fillText(g.ch, g.x, 0);
    ctx.strokeStyle = "rgb(255,0,0)";
    ctx.lineWidth = TEXT.strokeWidth * L.capPx;
    ctx.strokeText(g.ch, g.x, 0);
    ctx.strokeStyle = "rgb(0,0,255)";
    ctx.lineWidth = TEXT.coreWidth * L.capPx;
    ctx.strokeText(g.ch, g.x, 0);
  });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const frameParams = (t: number, frame: number, W: number, H: number, palette: Palette): FrameParams => {
  // the first fragments catch light almost at once, then the rest of the letters fill in
  const reveal = interpolate(t, [TIMING.revealStart, TIMING.revealStart + 0.1, TIMING.revealStart + 0.25, 2.1, TIMING.revealEnd - 0.3], [0, 0.4, 0.44, 0.56, 1], clamp);
  // the glass fills in only once the tubes have lit (an early fill reads as doubled letters)
  const fill = interpolate(t, [TIMING.revealEnd - 0.6, TIMING.revealEnd + 0.2], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.quad),
  });
  const on = interpolate(t, [...TIMING.flareOn], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const off = interpolate(t, [...TIMING.flareOff], [1, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const flareI = on * off;
  // flares drift vertically (left one down, right one up), crossing around 8 s
  const k = (t - 2.7) / (9.3 - 2.7);
  const flareA: FrameParams["flareA"] = [0.235, 0.44 + (0.527 - 0.44) * k, flareI, 0];
  const flareB: FrameParams["flareB"] = [0.75, 0.56 + (0.488 - 0.56) * k, flareI * 0.95, 0];
  const outroR = interpolate(t, [TIMING.outroStart + 0.05, 9.76, 10.03, 10.38, TIMING.outroEnd + 0.17], [0.42, 0.34, 0.225, 0.08, -0.03], clamp);
  return {
    time: t,
    frame,
    reveal,
    revealStep: Math.floor(frame / 2),
    fill,
    textBox: [TEXT.centerX * W, TEXT.centerY * H, 0, 0],
    outroR,
    // letters come in dim and smoky, reaching full brightness as the flares hit
    gain: interpolate(t, [TIMING.revealStart, TIMING.revealStart + 0.25, 2.0, TIMING.revealEnd], [0.6, 0.3, 0.18, 1], clamp),
    // smoky ghosting while the letters flicker on, and again while they dissolve
    revealGhost:
      interpolate(t, [TIMING.revealStart, 2.2, TIMING.revealEnd], [1.3, 1.0, 0], clamp) +
      interpolate(t, [TIMING.outroStart, 9.9, TIMING.outroEnd + 0.15], [0, 0.55, 0], clamp),
    flareA,
    flareB,
    haze: flareI * 0.8 + 0.2 * fill * off,
    palette,
  };
};

export const NeonTitle: React.FC<{ palette: Palette; timeOverride?: number }> = ({ palette, timeOverride }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = timeOverride ?? frame / fps;
  const noiseFrame = timeOverride !== undefined ? Math.round(timeOverride * fps) : frame;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<NeonRenderer | null>(null);
  const textRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; layout: Layout } | null>(null);
  // Loading gate only (font + GL init). Visuals are a pure function of the frame.
  const [handle] = useState(() => delayRender("Loading font"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadFontOnce()
      .then(() => setReady(true))
      .catch((e) => cancelRender(e));
  }, []);

  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    try {
      if (!rendererRef.current) rendererRef.current = new NeonRenderer(canvasRef.current);
      if (!textRef.current) {
        const c = document.createElement("canvas");
        c.width = width;
        c.height = height;
        const ctx = c.getContext("2d", { willReadFrequently: false })!;
        textRef.current = { canvas: c, ctx, layout: computeLayout(ctx, width, height) };
      }
      const T = textRef.current;
      drawTextLayer(T.ctx, T.layout, width, height, t, noiseFrame);
      rendererRef.current.render(T.canvas, frameParams(t, noiseFrame, width, height, palette), DUST.drift);
    } catch (e) {
      cancelRender(e as Error);
    }
  }, [ready, t, noiseFrame, width, height, palette]);

  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
