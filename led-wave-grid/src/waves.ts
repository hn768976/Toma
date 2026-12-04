// Pure, frame-driven LED intensity model. No randomness, no clocks.
import {
  BAND_PROFILE,
  CHEVRON,
  CONVERGE_V,
  ELLIPSES,
  Family,
  FRAMES_PER_CYCLE,
  GRID,
  RINGS,
  XC,
  YC,
} from "./config";

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const hyp = (a: number, e: number) => Math.sqrt(a * a + e * e) - e;

const piecewise = (keys: [number, number][], f: number) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i];
    const [f1, v1] = keys[i + 1];
    if (f >= f0 && f <= f1) {
      if (f1 === f0) return v1;
      // a step (same frame twice) resolves to the later key once past it
      return v0 + ((v1 - v0) * (f - f0)) / (f1 - f0);
    }
  }
  return keys[keys.length - 1][1];
};

const band = (d: number, fam: Family, f: number, phase = fam.phase) => {
  const c = (fam.dir * f) / FRAMES_PER_CYCLE + phase;
  const ur = d / fam.lambda - c;
  const n = Math.round(ur);
  if (n < fam.ids[0] || n > fam.ids[1]) return 0;
  const u = Math.abs(ur - n);
  return 1 - smoothstep(BAND_PROFILE.plateau, BAND_PROFILE.edge, u);
};

const superellipse = (dx: number, dy: number, p: number, ay: number) =>
  Math.pow(Math.pow(Math.abs(dx), p) + Math.pow(Math.abs(dy * ay), p), 1 / p);

/** Intensity 0..1 for every LED (row-major, row 0 = top) at frame f. */
export const ledIntensities = (f: number): Float32Array => {
  const out = new Float32Array(GRID.cols * GRID.rows);
  // family 1 state
  const m = piecewise(CHEVRON.mirror, f);
  const [r0, r1] = CHEVRON.phaseRamp;
  const a = Math.min(1, Math.max(0, (f - r0) / (r1 - r0)));
  const phase1 = CHEVRON.family.phase + (CHEVRON.phaseLate - CHEVRON.family.phase) * a;
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const dx = col - XC;
      const dy = row - YC;
      const x = col > m ? 2 * m - col : col;
      const d1 = x - XC - CHEVRON.k * hyp(dy, CHEVRON.e);
      let v = band(d1, CHEVRON.family, f, phase1);
      const d4 = Math.abs(dy) + CONVERGE_V.k * hyp(dx, CONVERGE_V.e);
      v = Math.max(v, band(d4, CONVERGE_V.family, f));
      const d5 = superellipse(dx, dy, RINGS.p, RINGS.ay);
      v = Math.max(v, band(d5, RINGS.family, f));
      const d6 = superellipse(dx, dy, ELLIPSES.p, ELLIPSES.ay);
      v = Math.max(v, band(d6, ELLIPSES.family, f));
      out[row * GRID.cols + col] = v;
    }
  }
  return out;
};
