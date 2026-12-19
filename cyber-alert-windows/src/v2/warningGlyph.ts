// Warning icon as an emissive "neon tube" (round 3):
//  - texture A (full res, linear data): R = stroke coverage, G = tube-core profile (1 in the
//    middle ~30% of the stroke width, 0 at its edges), from the asset's SVG paths;
//  - texture B (quarter res): the glow halo, a Gaussian of the coverage computed in float and
//    stored as cube root, so its tail keeps precision down to ~1e-7 and fades out long before the
//    quad edge (padding 4.5 sigma): no clipped halo plate, no 8-bit steps.
// The shader mixes a saturated red edge into a pale core and adds the halo as a soft red "over"
// (it tints the glass red instead of adding up to violet). No outline, no shading.
import { CanvasTexture, CustomBlending, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, SRGBColorSpace, Uniform, Vector3 } from "three";
import { buildWarningIconPaths } from "./assets/warningIcon";

const TRI_W = 100;
const TRI_H = 90;

export type GlyphLook = { edge: string; core: string; halo: number; haloCover: number; coreAmt: number };

const lin = (hex: string) => {
  const c = hex.replace("#", "");
  const f = (i: number) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return new Vector3(f(0), f(2), f(4));
};

// separable Gaussian on a float image (w × h), in place
const gauss = (src: Float32Array, w: number, h: number, sigma: number) => {
  const r = Math.ceil(sigma * 3.5);
  const k = new Float32Array(2 * r + 1);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) {
        const xx = x + i;
        if (xx >= 0 && xx < w) a += src[y * w + xx] * k[i + r];
      }
      tmp[y * w + x] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) {
        const yy = y + i;
        if (yy >= 0 && yy < h) a += tmp[yy * w + x] * k[i + r];
      }
      src[y * w + x] = a;
    }
};

const dataTex = (cv: HTMLCanvasElement, srgb = false) => {
  const t = new CanvasTexture(cv);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.premultiplyAlpha = false;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

/**
 * triWorld: triangle width in world units; triScreenPx: its on-screen width in drawing-buffer px
 * (texture drawn at 2×); haloFrac: halo sigma as a fraction of the triangle width.
 */
export const makeWarningGlyph = (
  triWorld: number,
  triScreenPx: number,
  underline: boolean,
  opts: { strokeRatio: number; exclamation: boolean; haloFrac: number },
) => {
  const p = buildWarningIconPaths(opts.strokeRatio);
  const box = underline ? p.boxWithUnderline : p.box;
  const triPx = Math.max(24, Math.min(1600, triScreenPx * 2)); // texture px per triangle width
  const sc = triPx / TRI_W;
  const sigma = opts.haloFrac * triPx;
  const pad = Math.ceil(4.5 * sigma + 4);
  const W = Math.round(box.w * sc + 2 * pad);
  const H = Math.round(box.h * sc + 2 * pad);
  const ox = pad - box.x * sc;
  const oy = pad - box.y * sc;
  const drawShape = (g: CanvasRenderingContext2D, s: number, dx: number, dy: number) => {
    g.save();
    g.setTransform(s, 0, 0, s, dx, dy);
    g.fillStyle = "#fff";
    g.fill(new Path2D(p.triangle), "evenodd");
    if (opts.exclamation) g.fill(new Path2D(p.exclamation));
    if (underline) g.fill(new Path2D(p.underline));
    g.restore();
  };
  // coverage + tube profile
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  drawShape(g, sc, ox, oy);
  const cov = g.getImageData(0, 0, W, H);
  const tb = document.createElement("canvas");
  tb.width = W;
  tb.height = H;
  const tg = tb.getContext("2d", { willReadFrequently: true })!;
  tg.filter = `blur(${(opts.strokeRatio * TRI_W * sc * 0.28).toFixed(2)}px)`;
  drawShape(tg, sc, ox, oy);
  const tube = tg.getImageData(0, 0, W, H);
  const out = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const c = cov.data[i * 4 + 3] / 255;
    const b = tube.data[i * 4 + 3] / 255;
    // core ramps in only over the middle of the tube (blurred coverage ≈ 0.5 at the stroke edge,
    // ≈ 0.9+ in its centre)
    const t = Math.min(1, Math.max(0, (b - 0.62) / 0.33));
    out.data[i * 4] = Math.round(c * 255);
    out.data[i * 4 + 1] = Math.round(c * t * t * (3 - 2 * t) * 255);
    out.data[i * 4 + 2] = 0;
    out.data[i * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  // halo: quarter-res float Gaussian, cube-root encoded
  const q = 4;
  const hw = Math.max(4, Math.round(W / q));
  const hh = Math.max(4, Math.round(H / q));
  const hc = document.createElement("canvas");
  hc.width = hw;
  hc.height = hh;
  const hg = hc.getContext("2d", { willReadFrequently: true })!;
  drawShape(hg, sc * (hw / W), ox * (hw / W), oy * (hh / H));
  const hd = hg.getImageData(0, 0, hw, hh);
  const f = new Float32Array(hw * hh);
  for (let i = 0; i < f.length; i++) f[i] = hd.data[i * 4 + 3] / 255;
  gauss(f, hw, hh, Math.max(0.6, sigma / q));
  let peak = 1e-6;
  for (let i = 0; i < f.length; i++) peak = Math.max(peak, f[i]);
  const ho = hg.createImageData(hw, hh);
  for (let i = 0; i < f.length; i++) {
    const v = Math.round(Math.cbrt(Math.max(0, f[i] / peak)) * 255);
    ho.data[i * 4] = v;
    ho.data[i * 4 + 1] = v;
    ho.data[i * 4 + 2] = v;
    ho.data[i * 4 + 3] = 255;
  }
  hg.putImageData(ho, 0, 0);

  const planeW = W / sc / (TRI_W / triWorld); // world units
  const planeH = (planeW * H) / W;
  // triangle box centre in canvas px → offset of the plane centre from the triangle centre
  const tcx = ox + (TRI_W / 2) * sc;
  const tcy = oy + (TRI_H / 2) * sc;
  const dx = ((W / 2 - tcx) / W) * planeW;
  const dy = -((H / 2 - tcy) / H) * planeH;
  // plain premultiplied sRGB version (red shape), for the path tracer's emissive map
  const pt = (color: string) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const cg = c.getContext("2d")!;
    drawShape(cg, sc, ox, oy);
    cg.globalCompositeOperation = "source-in";
    cg.fillStyle = color;
    cg.fillRect(0, 0, W, H);
    const t = dataTex(c, true);
    t.premultiplyAlpha = true;
    return t;
  };
  return { map: dataTex(cv), halo: dataTex(hc), planeW, planeH, dx, dy, pt };
};

export const glyphMaterial = (map: CanvasTexture, halo: CanvasTexture, look: GlyphLook) =>
  new ShaderMaterial({
    transparent: false, // drawn in the opaque list after the glass (renderOrder), premultiplied "over"
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    toneMapped: false,
    uniforms: {
      uMap: new Uniform(map),
      uHalo: new Uniform(halo),
      uEdge: new Uniform(lin(look.edge)),
      uCore: new Uniform(lin(look.core)),
      uCoreAmt: new Uniform(look.coreAmt),
      uHaloAmt: new Uniform(look.halo),
      uHaloCover: new Uniform(look.haloCover),
      uGain: new Uniform(1),
      uOpacity: new Uniform(1),
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap, uHalo; uniform vec3 uEdge, uCore; uniform float uCoreAmt, uHaloAmt, uHaloCover, uGain, uOpacity;
      varying vec2 vUv;
      void main() {
        vec4 t = texture2D(uMap, vUv);
        float cov = t.r;
        float core = t.g * uCoreAmt;
        float h = texture2D(uHalo, vUv).r; h = h * h * h;
        vec3 stroke = mix(uEdge, uCore, core) * uGain;
        float ha = clamp(h * uHaloCover, 0.0, 1.0) * (1.0 - cov);
        vec3 rgb = stroke * cov + uEdge * uGain * h * uHaloAmt * (1.0 - cov);
        gl_FragColor = vec4(rgb * uOpacity, (cov + ha) * uOpacity);
      }`,
  });
