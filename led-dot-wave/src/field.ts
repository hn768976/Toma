import { noise4D } from "@remotion/noise";
import { COMP, FIELD, REF } from "./config";
import { LOOK } from "./look";

export type FieldGrid = {
  data: Float32Array; // interleaved RG: R = raw field, G = LED bloom (blurred lit mask)
  w: number;
  h: number;
  originX: number; // ref px of texel (0,0) centre
  originY: number;
  step: number;
  meanLit: number; // share of the visible frame that is lit (drives veiling glare)
};

export const fieldDims = () => {
  const w = Math.ceil((REF.width + 2 * FIELD.margin) / FIELD.cellSize) + 1;
  const h = Math.ceil((REF.height + 2 * FIELD.margin) / FIELD.cellSize) + 1;
  return { w, h };
};

/**
 * Brightness field for one frame. Pure function of `frame` (seeded noise,
 * time on a circle), so any frame can be rendered cold and the clip loops.
 */
export const computeField = (frame: number, out?: Float32Array): FieldGrid => {
  const { w, h } = fieldDims();
  const data = out ?? new Float32Array(w * h * 2);
  const raw = new Float32Array(w * h);
  const theta = (2 * Math.PI * frame) / COMP.durationInFrames;
  const drift = brightnessDrift(theta);
  const ox = -FIELD.margin;
  const oy = -FIELD.margin;
  const ca = Math.cos((FIELD.bandAngleDeg * Math.PI) / 180);
  const sa = Math.sin((FIELD.bandAngleDeg * Math.PI) / 180);
  for (let j = 0; j < h; j++) {
    const py = oy + j * FIELD.cellSize;
    for (let i = 0; i < w; i++) {
      const px = ox + i * FIELD.cellSize;
      // rotate into the band frame: x runs along the bands (stretched), y across
      const x = (px * ca + py * sa) / FIELD.bandStretch;
      const y = -px * sa + py * ca;
      let n = 0;
      let amp = 1;
      let norm = 0;
      let f = FIELD.scale;
      let tr = FIELD.timeRadius;
      for (let o = 0; o < FIELD.octaves; o++) {
        n +=
          amp *
          noise4D(
            `${FIELD.seed}-${o}`,
            x * f,
            y * f,
            Math.cos(theta) * tr,
            Math.sin(theta) * tr,
          );
        norm += amp;
        amp *= FIELD.gain;
        f *= FIELD.lacunarity;
        tr *= FIELD.octaveTimeBoost;
      }
      raw[j * w + i] = 0.5 + FIELD.bias + drift + FIELD.contrast * 0.5 * (n / norm);
    }
  }
  // LED bloom: lit mask blurred at two scales (tight core + wide soft halo)
  const lit = new Float32Array(w * h);
  let litSum = 0;
  let litN = 0;
  const m = Math.ceil(FIELD.margin / FIELD.cellSize);
  for (let k = 0; k < w * h; k++) {
    lit[k] = smoothstep(LOOK.litLow, LOOK.litHigh, raw[k]);
    const i = k % w;
    const j = Math.floor(k / w);
    if (i >= m && i < w - m && j >= m && j < h - m) {
      litSum += lit[k];
      litN++;
    }
  }
  const b1 = blur2D(lit, w, h, LOOK.bloomTightSigma / FIELD.cellSize);
  const b2 = blur2D(lit, w, h, LOOK.bloomWideSigma / FIELD.cellSize);
  for (let k = 0; k < w * h; k++) {
    data[2 * k] = raw[k];
    data[2 * k + 1] = LOOK.bloomTightWeight * b1[k] + (1 - LOOK.bloomTightWeight) * b2[k];
  }
  return { data, w, h, originX: ox, originY: oy, step: FIELD.cellSize, meanLit: litSum / litN };
};

// global brightness drift over the loop (periodic Fourier series, see FIELD.brightnessCurve)
export const brightnessDrift = (theta: number) => {
  let d = 0;
  FIELD.brightnessCurve.forEach(([a, b], k) => {
    d += a * Math.cos((k + 1) * theta) + b * Math.sin((k + 1) * theta);
  });
  return d;
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// separable Gaussian blur, edge-clamped
const blur2D = (src: Float32Array, w: number, h: number, sigma: number) => {
  const r = Math.ceil(sigma * 3);
  const k: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-0.5 * (i / sigma) ** 2);
    k.push(v);
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += k[i + r] * src[y * w + Math.min(w - 1, Math.max(0, x + i))];
      tmp[y * w + x] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += k[i + r] * tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x];
      dst[y * w + x] = a;
    }
  return dst;
};
