// Adapter between the scene and the 2D texture assets in ./assets (owned by the asset agent).
// All asset textures are sRGB, mipmapped and premultiplied (texture.premultiplyAlpha = true).
import { CanvasTexture, RepeatWrapping } from "three";
import { CODE_FONT_STACK, loadCodeFont, makeCodeColumnsTexture } from "./assets/codeColumns";
import { makeHeroUITexture } from "./assets/heroUI";
import { makeWarningIconTexture, WarningIconUserData } from "./assets/warningIcon";
import { COLORS2 } from "./look2";

export const FONT_STACK_V2 = CODE_FONT_STACK;
export const loadFontsV2 = (url: string) => loadCodeFont(url);

// Warning icon. `screenPx` = on-screen width of the icon's triangle in drawing-buffer px; the
// texture is drawn at 2× that. Returns the texture plus the plane size/offset that put the
// triangle (not the bounding box) on the anchor with the given triangle width.
export const warningIcon = (
  triWorld: number,
  triScreenPx: number,
  underline: boolean,
  opts: { exclamation?: boolean; glow?: number; glowRadius?: number; core?: string; strokeScale?: number } = {},
) => {
  const strokeRatio = (triScreenPx < 40 ? 0.085 : triScreenPx < 80 ? 0.075 : 0.07) * (opts.strokeScale ?? 1);
  // texture width ≈ triangle px / triangle fraction of width (≈0.84 with default padding)
  const sizePx = Math.max(48, Math.min(2048, Math.round((triScreenPx * 2) / 0.84)));
  const tex = makeWarningIconTexture({
    sizePx,
    color: COLORS2.alert,
    withUnderline: underline,
    strokeRatio,
    withExclamation: opts.exclamation ?? true,
    glow: opts.glow ?? 0,
    glowRadius: opts.glowRadius,
    core: opts.core,
    padding: opts.glow ? 0.16 : 0.08,
  });
  const ud = tex.userData as WarningIconUserData;
  const fw = ud.triangleUV.u1 - ud.triangleUV.u0;
  const planeW = triWorld / fw;
  const planeH = planeW / ud.aspect;
  // offset from the triangle-box centre to the plane centre
  const dx = (0.5 - ud.triangleCenterUV.u) * planeW;
  const dy = (0.5 - ud.triangleCenterUV.v) * planeH;
  return { tex, planeW, planeH, dx, dy };
};

// Hero / window chrome covering the whole face (transparent below the title bar).
export const heroUITexture = (wPx: number, hPx: number): CanvasTexture =>
  makeHeroUITexture({ widthPx: Math.round(wPx), heightPx: Math.round(hPx), cornerRadiusRatio: 0.04 });

// Code columns, seamless in y (scroll via texture.offset.y from the frame).
export const codeColumnTexture = (seed: number, wPx: number, hPx: number, fontPx: number, columns: number, density = 0.85): CanvasTexture => {
  const t = makeCodeColumnsTexture({
    widthPx: Math.round(wPx),
    heightPx: Math.round(hPx),
    seed,
    columns,
    fontPx,
    color: "#7FE6FF",
    opacity: 1,
    density,
    backing: 0,
  });
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  return t;
};
