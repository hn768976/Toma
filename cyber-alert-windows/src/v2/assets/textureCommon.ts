// Shared helpers for the v2 2D texture assets (warning icon, hero UI, code columns).
//
// Alpha convention: every asset texture is uploaded PREMULTIPLIED (texture.premultiplyAlpha =
// true). A 2D canvas stores premultiplied pixels, so the upload is lossless, transparent texels
// are (0,0,0,0) and mipmaps/bilinear filtering are correct (no dark or light fringes). It also
// means rgb is already black wherever the texture is transparent, so the texture can be used
// directly as an emissiveMap.
//
// three's own `material.premultipliedAlpha = true` multiplies rgb by alpha AGAIN in the shader,
// so do not use it with these textures; use `applyPremultipliedBlending` below instead.
import {
  AddEquation,
  CanvasTexture,
  CustomBlending,
  LinearFilter,
  LinearMipmapLinearFilter,
  Material,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SRGBColorSpace,
  Wrapping,
  ClampToEdgeWrapping,
} from "three";

export const createCanvas = (w: number, h: number): HTMLCanvasElement => {
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  return cv;
};

export const get2d = (cv: HTMLCanvasElement): CanvasRenderingContext2D => {
  const g = cv.getContext("2d");
  if (!g) throw new Error("2D canvas context unavailable");
  g.clearRect(0, 0, cv.width, cv.height);
  return g;
};

export const finishTexture = (
  cv: HTMLCanvasElement,
  opts: { wrap?: Wrapping; anisotropy?: number } = {},
): CanvasTexture => {
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.premultiplyAlpha = true;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.wrapS = tex.wrapT = opts.wrap ?? ClampToEdgeWrapping;
  tex.anisotropy = opts.anisotropy ?? 8; // three clamps this to the GPU maximum
  tex.needsUpdate = true;
  return tex;
};

/**
 * Configure a material for the premultiplied textures of this folder.
 * "over":     out = src.rgb + dst * (1 - src.a)   (normal alpha compositing)
 * "additive": out = src.rgb + dst                  (glow; alpha only via rgb, which is premultiplied)
 */
export const applyPremultipliedBlending = <M extends Material>(m: M, mode: "over" | "additive" = "over"): M => {
  m.transparent = true;
  m.premultipliedAlpha = false; // see header: the texture is already premultiplied
  m.blending = CustomBlending;
  m.blendEquation = AddEquation;
  m.blendSrc = OneFactor;
  m.blendDst = mode === "additive" ? OneFactor : OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = OneFactor;
  m.blendDstAlpha = OneMinusSrcAlphaFactor;
  m.needsUpdate = true;
  return m;
};
