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

/** mirror positions and blend weight at frame f */
const mirrorState = (f: number): { m0: number; m1: number; w: number } => {
  const keys = CHEVRON.mirror;
  let m = keys[0][2];
  for (const [f0, f1, from, to] of keys) {
    if (f < f0) break;
    if (f <= f1) return { m0: from, m1: to, w: smoothstep(0, 1, (f - f0) / (f1 - f0)) };
    m = to;
  }
  return { m0: m, m1: m, w: 0 };
};

/** Intensity 0..1 for every LED (row-major, row 0 = top) at frame f. */
export const ledIntensities = (f: number): Float32Array => {
  const out = new Float32Array(GRID.cols * GRID.rows);
  // family 1 state
  const { m0, m1, w } = mirrorState(f);
  const [r0, r1] = CHEVRON.phaseRamp;
  const a = Math.min(1, Math.max(0, (f - r0) / (r1 - r0)));
  const phase1 = CHEVRON.family.phase + (CHEVRON.phaseLate - CHEVRON.family.phase) * a;
  const chevron = (col: number, dy: number, m: number) => {
    const x = col > m ? 2 * m - col : col;
    return band(x - XC - CHEVRON.k * hyp(dy, CHEVRON.e), CHEVRON.family, f, phase1);
  };
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const dx = col - XC;
      const dy = row - YC;
      let v = w > 0 ? chevron(col, dy, m0) * (1 - w) + chevron(col, dy, m1) * w : chevron(col, dy, m0);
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
