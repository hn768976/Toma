import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  ExtrudeGeometry,
  LinearFilter,
  NoColorSpace,
  RGBAFormat,
  Shape,
  SRGBColorSpace,
  UnsignedByteType,
  Vector2,
} from "three";
import { LOOK2, RigPalette } from "./config";

// Arrow outline in local units (head width 1): tip at y = 0, head base at y = -0.82,
// shaft half-width 0.17 down to y = -2.6 — the same silhouette as version 1.
export const ARROW_TIP_Y = 0;
export const ARROW_HEAD_BASE_Y = -0.82;
export const ARROW_BOTTOM_Y = -2.6;
export const SHAFT_HW = 0.17;

const vOf = (y: number) => (y - ARROW_BOTTOM_Y) / (ARROW_TIP_Y - ARROW_BOTTOM_Y);

// UVs: v runs bottom of the stem (0) → tip (1) on every face (caps, walls and bevels),
// so one vertical gradient texture drives the emissive fade and the transparency.
const uvGen = {
  generateTopUV: (_g: unknown, v: number[], a: number, b: number, c: number) =>
    [a, b, c].map((i) => new Vector2(0.5, vOf(v[i * 3 + 1]))),
  generateSideWallUV: (_g: unknown, v: number[], a: number, b: number, c: number, d: number) =>
    [a, b, c, d].map((i) => new Vector2(0.5, vOf(v[i * 3 + 1]))),
};

export const makeArrowGeometry = () => {
  const s = new Shape();
  s.moveTo(0, ARROW_TIP_Y);
  s.lineTo(0.5, ARROW_HEAD_BASE_Y);
  s.lineTo(SHAFT_HW, ARROW_HEAD_BASE_Y);
  s.lineTo(SHAFT_HW, ARROW_BOTTOM_Y);
  s.lineTo(-SHAFT_HW, ARROW_BOTTOM_Y);
  s.lineTo(-SHAFT_HW, ARROW_HEAD_BASE_Y);
  s.lineTo(-0.5, ARROW_HEAD_BASE_Y);
  s.closePath();
  const bevel = 0.035;
  const depth = LOOK2.arrowDepth - 2 * bevel; // total depth incl. bevels ≈ 25 % of head width
  const g = new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8, // keep the outer silhouette at the nominal size
    bevelSegments: 4,
    curveSegments: 1,
    UVGenerator: uvGen as unknown as ExtrudeGeometry["parameters"]["options"]["UVGenerator"],
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
};

const HOT = new Color("#e8f7ff");

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Emissive colour × strength along the arrow (sRGB, multiplied by emissiveIntensity):
// hottest at the tip, saturated toward the head base, the stem fading to nothing.
export const makeArrowEmissiveMap = (p: RigPalette, n = 256) => {
  const data = new Uint8Array(4 * n * 4);
  const tip = new Color(p.arrowTip);
  const stem = new Color(p.arrowStem);
  const head = vOf(ARROW_HEAD_BASE_Y);
  const c = new Color();
  for (let j = 0; j < n; j++) {
    const v = j / (n - 1);
    // continuous across the head base (no step at the head/shaft junction): k = 0.75, mix = 0.4
    let k: number;
    let mix: number;
    let white = 0;
    if (v >= head) {
      const u = (v - head) / (1 - head);
      k = 0.75 + 0.25 * u;
      mix = 0.4 + 0.6 * u;
      white = 0.55 * smooth(0.85, 1.0, u); // white-hot only in the top ~15 % of the head
    } else {
      const u = v / head;
      k = 0.75 * Math.pow(smooth(0, 1, u), 1.6);
      mix = 0.4 * u;
    }
    // work in linear light, store sRGB (emissiveMap is sampled as sRGB)
    c.copy(stem).lerp(tip, mix).lerp(HOT, white).multiplyScalar(k);
    const srgb = c.clone().convertLinearToSRGB();
    for (let i = 0; i < 4; i++) {
      const o = (j * 4 + i) * 4;
      data[o] = Math.round(Math.min(1, srgb.r) * 255);
      data[o + 1] = Math.round(Math.min(1, srgb.g) * 255);
      data[o + 2] = Math.round(Math.min(1, srgb.b) * 255);
      data[o + 3] = 255;
    }
  }
  const t = new DataTexture(data, 4, n, RGBAFormat, UnsignedByteType);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
};

// Opacity along the arrow (alphaMap reads the green channel): solid head and upper stem,
// fading to exactly zero at the bottom of the stem.
// vStart: where the visible stem begins (just above the coin stack the arrow rises from), so the
// whole visible stem carries the gradient, not only the part hidden in the coins.
export const makeArrowAlphaMap = (n = 256, vStart = 0) => {
  const data = new Uint8Array(4 * n * 4);
  for (let j = 0; j < n; j++) {
    const v = j / (n - 1);
    // User note: in the reference the stem below the head is a gradient: bright just under the
    // head, fading steadily along its whole length to nothing at the bottom. Solid head.
    const head = vOf(ARROW_HEAD_BASE_Y);
    const a = v >= head ? 1 : Math.pow(smooth(vStart, head, v), 1.0);
    const b = Math.round(a * 255);
    for (let i = 0; i < 4; i++) {
      const o = (j * 4 + i) * 4;
      data[o] = data[o + 1] = data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  const t = new DataTexture(data, 4, n, RGBAFormat, UnsignedByteType);
  t.colorSpace = NoColorSpace;
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
};
