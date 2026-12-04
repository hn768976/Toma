// Fit FIELD.brightnessCurve so the wall's brightness over the loop follows a target curve.
//
// usage: node scripts/fit-timeline.mjs <curves.json> [harmonics=16]
//   curves.json = {"ref": [...per-frame mean luminance of the reference...],
//                  "mine": [...per-frame mean luminance of a render made with brightnessCurve = []...]}
// Prints the coefficients to paste into src/config.ts -> FIELD.brightnessCurve.
//
// Method: per frame, the share of lit LEDs (from the CPU field) predicts the render's mean
// luminance almost linearly. Fit that line on "mine", turn the reference curve into a
// target lit share, solve the bias offset that hits it frame by frame, then keep the
// first N Fourier harmonics so the offset is smooth and exactly periodic.
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [curvesPath, harmArg] = process.argv.slice(2);
const K = Number(harmArg ?? 16);
const curves = JSON.parse(readFileSync(curvesPath, "utf8"));

const bundle = join(tmpdir(), `fit-field-${process.pid}.mjs`);
await build({
  stdin: {
    contents: `export { computeField } from "./src/field"; export { FIELD, COMP } from "./src/config"; export { LOOK } from "./src/look";`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: bundle,
  logLevel: "error",
});
const { computeField, FIELD, COMP, LOOK } = await import(bundle);
rmSync(bundle);

const N = COMP.durationInFrames;
if (curves.ref.length !== N || curves.mine.length !== N) throw new Error(`curves must have ${N} entries`);
FIELD.brightnessCurve = [];

const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const litShare = (vals, d) => {
  let s = 0;
  for (const v of vals) s += ss(LOOK.litLow, LOOK.litHigh, v + d);
  return s / vals.length;
};

// 1. visible field values per frame, and the lit share with no drift
const fields = [];
const lit0 = [];
for (let f = 0; f < N; f++) {
  const g = computeField(f);
  const m = Math.ceil(FIELD.margin / FIELD.cellSize);
  const vals = [];
  for (let j = m; j < g.h - m; j++) for (let i = m; i < g.w - m; i++) vals.push(g.data[2 * (j * g.w + i)]);
  fields.push(Float32Array.from(vals));
  lit0.push(g.meanLit);
}

// 2. render mean ~ alpha + beta * lit share
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const mx = mean(lit0);
const my = mean(curves.mine);
let sxy = 0;
let sxx = 0;
for (let f = 0; f < N; f++) {
  sxy += (lit0[f] - mx) * (curves.mine[f] - my);
  sxx += (lit0[f] - mx) ** 2;
}
const beta = sxy / sxx;
const alpha = my - beta * mx;

// 3. target lit share and the per-frame bias offset that reaches it
const delta = [];
for (let f = 0; f < N; f++) {
  const target = Math.min(0.98, Math.max(0.02, (curves.ref[f] - alpha) / beta));
  let lo = -1;
  let hi = 1;
  for (let it = 0; it < 40; it++) {
    const mid = 0.5 * (lo + hi);
    if (litShare(fields[f], mid) < target) lo = mid;
    else hi = mid;
  }
  delta.push(0.5 * (lo + hi));
}

// 4. keep harmonics 1..K (the constant term stays in FIELD.bias)
const coef = [];
for (let k = 1; k <= K; k++) {
  let a = 0;
  let b = 0;
  for (let f = 0; f < N; f++) {
    const t = (2 * Math.PI * f) / N;
    a += delta[f] * Math.cos(k * t);
    b += delta[f] * Math.sin(k * t);
  }
  coef.push([+((2 * a) / N).toFixed(4), +((2 * b) / N).toFixed(4)]);
}
const drift = (f) => coef.reduce((d, [a, b], i) => d + a * Math.cos((i + 1) * 2 * Math.PI * f / N) + b * Math.sin((i + 1) * 2 * Math.PI * f / N), 0);
const pred = [];
for (let f = 0; f < N; f++) pred.push(alpha + beta * litShare(fields[f], drift(f)));
const corr = (x, y) => {
  const a = mean(x);
  const b = mean(y);
  let n = 0;
  let p = 0;
  let q = 0;
  for (let i = 0; i < x.length; i++) {
    n += (x[i] - a) * (y[i] - b);
    p += (x[i] - a) ** 2;
    q += (y[i] - b) ** 2;
  }
  return n / Math.sqrt(p * q);
};
console.error(`fit: mean = ${alpha.toFixed(3)} + ${beta.toFixed(3)} * lit;  constant offset ${mean(delta).toFixed(4)} (left in FIELD.bias)`);
console.error(`correlation with the reference curve: before ${corr(curves.mine, curves.ref).toFixed(3)}, predicted after ${corr(pred, curves.ref).toFixed(3)}`);
console.log(JSON.stringify(coef));
