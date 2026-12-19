import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  RGBAFormat,
  RepeatWrapping,
} from "three";
import type { RigPalette } from "./config";

// Studio backdrop as a half-float equirect texture: near-black above, a deep blue band and
// a bright haze hugging the horizon (stronger behind the pedestal, right of centre).
// Direction-based (not screen-space), so the pedestal top reflects it correctly and the
// path tracer can use the very same texture as its background.
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type SkyColors = { top: Color; upper: Color; mid: Color; horizon: Color; glow: number; below: Color };

export const skyColors = (p: RigPalette): SkyColors => ({
  top: new Color(p.skyTop),
  upper: new Color(p.skyUpper),
  mid: new Color(p.skyMid),
  horizon: new Color(p.skyHorizon),
  glow: p.skyGlow,
  below: new Color(p.skyBelow),
});

// elevation knots (degrees) of the gradient, measured on the reference: the brightest
// haze sits right where the pedestal's far edge meets the backdrop (≈ -3°)
const KNOTS = [-3, 2.0, 5.5, 10];
const ZENITH = 12;

// world direction → linear RGB radiance of the backdrop
export const skyRadiance = (c: SkyColors, x: number, y: number, z: number, out: Color) => {
  const e = (Math.asin(Math.max(-1, Math.min(1, y))) * 180) / Math.PI; // elevation (deg)
  const az = Math.atan2(x, -z); // 0 = straight ahead (the camera looks toward -z), + = right
  const cols = [c.horizon, c.mid, c.upper, c.top];
  if (e <= KNOTS[0]) out.copy(c.horizon).lerp(c.below, smooth(KNOTS[0], -10, e));
  // above the top stop the backdrop keeps falling to near black (the reference opens on a
  // near-black top while the camera still looks a few degrees higher, review r3)
  else if (e >= KNOTS[3]) out.copy(c.top).multiplyScalar(1 - 0.85 * smooth(KNOTS[3], ZENITH, e));
  else {
    let i = 0;
    while (e > KNOTS[i + 1]) i++;
    const u = (e - KNOTS[i]) / (KNOTS[i + 1] - KNOTS[i]);
    out.copy(cols[i]).lerp(cols[i + 1], u * u * (3 - 2 * u));
  }
  // haze lobe: brighter behind the pedestal to the right of centre, hugging the horizon
  const lobe = Math.exp(-Math.pow((az - 0.3) / 0.45, 2));
  const band = Math.exp(-Math.pow(Math.abs(e + 2) / 6.5, 1.5));
  return out.multiplyScalar(1 + c.glow * lobe * band);
};

export const makeSkyTexture = (p: RigPalette, width = 2048, height = 1024) => {
  const c = skyColors(p);
  const data = new Uint16Array(width * height * 4);
  const col = new Color();
  for (let j = 0; j < height; j++) {
    const v = (j + 0.5) / height;
    const theta = (v - 0.5) * Math.PI; // elevation
    const ct = Math.cos(theta);
    const y = Math.sin(theta);
    for (let i = 0; i < width; i++) {
      const u = (i + 0.5) / width;
      const phi = (u - 0.5) * 2 * Math.PI;
      // inverse of three's equirectUv: u = atan(z, x) / 2π + 0.5, v = asin(y) / π + 0.5
      const x = ct * Math.cos(phi);
      const z = ct * Math.sin(phi);
      skyRadiance(c, x, y, z, col);
      const k = (j * width + i) * 4;
      data[k] = DataUtils.toHalfFloat(col.r);
      data[k + 1] = DataUtils.toHalfFloat(col.g);
      data[k + 2] = DataUtils.toHalfFloat(col.b);
      data[k + 3] = DataUtils.toHalfFloat(1);
    }
  }
  const tex = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  tex.mapping = EquirectangularReflectionMapping;
  tex.colorSpace = LinearSRGBColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
};
