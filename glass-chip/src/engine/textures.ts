// Procedural, seeded canvas textures (no image assets). Each returns a canvas
// whose red channel is a mask: 1 = ink (trace / print), 0 = background.
import { CHIP, GROUND, SEEDS } from "../config";
import { mulberry32, pick, range } from "./rng";

const makeCanvas = (size: number) => {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  return { c, ctx };
};

type P = [number, number];
type Op = (ctx: CanvasRenderingContext2D) => void;

/** Draw every op 4 times, rotated 0/90/180/270° about the canvas centre (exact C4 symmetry). */
const drawC4 = (ctx: CanvasRenderingContext2D, size: number, ops: Op[]) => {
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((k * Math.PI) / 2);
    ctx.translate(-size / 2, -size / 2);
    ops.forEach((op) => op(ctx));
    ctx.restore();
  }
};

/** Offset a polyline sideways by d using mitred joins. */
const offsetPolyline = (pts: P[], d: number): P[] => {
  const out: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const a = i === 0 ? [next[0] - pts[i][0], next[1] - pts[i][1]] : [pts[i][0] - prev[0], pts[i][1] - prev[1]];
    const b = i === pts.length - 1 ? a : [next[0] - pts[i][0], next[1] - pts[i][1]];
    const la = Math.hypot(a[0], a[1]) || 1;
    const lb = Math.hypot(b[0], b[1]) || 1;
    const na: P = [-a[1] / la, a[0] / la];
    const nb: P = [-b[1] / lb, b[0] / lb];
    let mx = na[0] + nb[0];
    let my = na[1] + nb[1];
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml;
    my /= ml;
    const k = 1 / Math.max(0.3, mx * na[0] + my * na[1]);
    out.push([pts[i][0] + mx * d * k, pts[i][1] + my * d * k]);
  }
  return out;
};

const rot = (v: P, ang: number): P => [v[0] * Math.cos(ang) - v[1] * Math.sin(ang), v[0] * Math.sin(ang) + v[1] * Math.cos(ang)];

/** Board traces: bundles of parallel traces leaving the chip with 45° jogs (C4-symmetric). */
export const makeTraceTexture = (): HTMLCanvasElement => {
  const size = GROUND.textureSize;
  const G = GROUND.half;
  const { c, ctx } = makeCanvas(size);
  const r = mulberry32(SEEDS.traces);
  const px = (p: P): P => [((p[0] + G) / (2 * G)) * size, ((p[1] + G) / (2 * G)) * size];
  const s = size / (2 * G); // px per unit
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";
  const ops: Op[] = [];

  // jog: fixed jog direction (+1 / -1) so neighbouring bundles fan out instead of crossing; 0 = random
  const bundle = (start: P, dir: P, m: number, spacing: number, width: number, reach: number, jog = 0) => {
    const pts: P[] = [start];
    let cur: P = start;
    let d = dir;
    let turned = 0;
    let travelled = 0;
    let first = true;
    while (travelled < reach) {
      const len = first ? range(r, 0.12, 0.45) : turned !== 0 ? range(r, 0.1, 0.4) : range(r, 0.25, 1.1);
      first = false;
      cur = [cur[0] + d[0] * len, cur[1] + d[1] * len];
      pts.push(cur);
      travelled += len;
      if (turned === 0) {
        const coin = r() < 0.5 ? 1 : -1; // always drawn, keeps the seeded sequence stable
        turned = jog !== 0 ? jog : coin;
        d = rot(dir, (turned * Math.PI) / 4);
      } else {
        d = dir;
        turned = 0;
      }
    }
    for (let k = 0; k < m; k++) {
      const line = offsetPolyline(pts, (k - (m - 1) / 2) * spacing);
      const cut = 1 - range(r, 0, 0.35); // stagger the ends
      const n = line.length;
      const last = line[n - 1];
      const prev = line[n - 2];
      line[n - 1] = [prev[0] + (last[0] - prev[0]) * cut, prev[1] + (last[1] - prev[1]) * cut];
      const pix = line.map(px);
      ops.push((g) => {
        g.lineWidth = width * s;
        g.beginPath();
        pix.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.stroke();
      });
    }
  };

  // one side of the chip (+z); drawC4 makes the other three. Each side's
  // traces are clipped to its 90° sector so bundles from neighbouring sides never cross.
  const sectorOps: Op[] = [];
  const sideStart = ops.length;
  let t = -0.92;
  while (t < 0.85) {
    const m = Math.floor(range(r, 3, 9));
    const spacing = range(r, 0.05, 0.066);
    const span = (m - 1) * spacing;
    const centre = t + span / 2;
    bundle([centre, 0.82], [0, 1], m, spacing, range(r, 0.019, 0.025), range(r, 1.4, 2.8), centre > 0 ? -1 : 1); // fan outwards
    t += span + range(r, 0.08, 0.28);
  }
  sectorOps.push(...ops.splice(sideStart));
  const [cx, cy] = px([0, 0]);
  const far = 2 * size;
  ops.push((g) => {
    g.save();
    g.beginPath();
    // apex pulled back: a constant-width gap (2 x 0.07 units) along each diagonal keeps
    // neighbouring sides' 45° jogs from meeting in a zig-zag (honeycomb) lattice
    const gap = 0.07 * s * Math.SQRT2;
    g.moveTo(cx, cy + gap);
    g.lineTo(cx + far, cy + gap + far);
    g.lineTo(cx - far, cy + gap + far);
    g.closePath();
    g.clip();
    sectorOps.forEach((op) => op(g));
    g.restore();
  });
  // sparse background runs in one quadrant (+x), clipped to that 90° sector so the
  // rotated copies never overlap (overlapping 45° jogs read as a honeycomb lattice)
  const bgStart = ops.length;
  for (let i = 0; i < 14; i++) {
    const ang = pick(r, [0, Math.PI / 2, Math.PI, -Math.PI / 2]);
    const start: P = [range(r, 1.3, 4.6), range(r, -4.6, 4.6)];
    bundle(start, [Math.cos(ang), Math.sin(ang)], Math.floor(range(r, 1, 5)), range(r, 0.05, 0.07), range(r, 0.008, 0.011), range(r, 0.6, 2.0));
  }
  const bgOps = ops.splice(bgStart);
  ops.push((g) => {
    g.save();
    g.beginPath();
    const gap = 0.07 * s * Math.SQRT2;
    g.moveTo(cx + gap, cy);
    g.lineTo(cx + gap + far, cy - far);
    g.lineTo(cx + gap + far, cy + far);
    g.closePath();
    g.clip();
    bgOps.forEach((op) => op(g));
    g.restore();
  });
  // via rings
  for (let i = 0; i < 24; i++) {
    const p: P = [range(r, 1.15, 4.6), range(r, -4.6, 4.6)];
    const [x, y] = px(p);
    const rad = range(r, 0.012, 0.022) * s;
    ops.push((g) => {
      g.lineWidth = 0.008 * s;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.stroke();
    });
  }
  drawC4(ctx, size, ops);
  return c;
};

/** Print on top of the glass substrate: pad ring, micro text, dashes, dot triangles (C4-symmetric). */
export const makePrintTexture = (): HTMLCanvasElement => {
  const size = 2048;
  const { c, ctx } = makeCanvas(size);
  const r = mulberry32(SEEDS.print);
  const H = CHIP.half;
  const s = size / (2 * H);
  const px = (x: number, z: number): P => [(x + H) * s, (z + H) * s];
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  const ops: Op[] = [];
  const rect = (x: number, y: number, w: number, h: number, alpha = 1, ang = 0) =>
    ops.push((g) => {
      g.globalAlpha = alpha;
      if (ang === 0) g.fillRect(x, y, w, h);
      else {
        g.save();
        g.translate(x, y);
        g.rotate(ang);
        g.fillRect(0, -h / 2, w, h);
        g.restore();
      }
      g.globalAlpha = 1;
    });

  // ring of square pads near the edge: one straight side + one corner, x4
  const inset = 0.055;
  const h2 = H - inset;
  const r2 = Math.max(0.02, CHIP.radius - inset);
  const quarter = 2 * (h2 - r2) + (Math.PI / 2) * r2;
  const nq = Math.round(quarter / 0.032);
  for (let i = 0; i < nq; i++) {
    const [x, y] = px(...roundedRectPoint((i * quarter) / nq, h2, r2));
    const q = 0.014 * s;
    rect(x - q / 2, y - q / 2, q, q, 0.9);
  }
  // thin inner border (one side segment per quadrant)
  const b = H - 0.09;
  rect(px(-b + 0.05, -b)[0], px(0, -b)[1], (2 * b - 0.1) * s, 0.004 * s);

  // micro-text blocks
  for (let k = 0; k < 13; k++) {
    const w = range(r, 0.1, 0.36);
    const rows = Math.floor(range(r, 2, 9));
    const x0 = range(r, -0.85, 0.85 - w);
    const z0 = range(r, -0.86, -0.1);
    const alpha = range(r, 0.55, 1);
    for (let row = 0; row < rows; row++) {
      let x = x0;
      const z = z0 + row * 0.022;
      const rowW = w * range(r, 0.5, 1);
      while (x < x0 + rowW) {
        const gw = range(r, 0.004, 0.011);
        if (r() < 0.82) {
          const [a, bb] = px(x, z);
          rect(a, bb, gw * s, 0.011 * s, alpha);
        }
        x += gw + (r() < 0.15 ? 0.014 : 0.004);
      }
    }
  }
  // dashed lines, some at 45°
  for (let i = 0; i < 10; i++) {
    const ang = pick(r, [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]);
    const len = range(r, 0.08, 0.35);
    const x0 = range(r, -0.82, 0.82);
    const z0 = range(r, -0.82, -0.05);
    for (let t = 0; t < len; t += 0.03) {
      const [a, bb] = px(x0 + Math.cos(ang) * t, z0 + Math.sin(ang) * t);
      rect(a, bb, 0.018 * s, 0.008 * s, 1, ang);
    }
  }
  // triangles made of dots
  for (let i = 0; i < 4; i++) {
    const cx = range(r, -0.75, 0.75);
    const cz = range(r, -0.78, -0.15);
    const n = Math.floor(range(r, 5, 11));
    const ang = range(r, 0, Math.PI * 2);
    for (let row = 0; row < n; row++) {
      for (let k = 0; k <= row; k++) {
        const lx = (k - row / 2) * 0.011;
        const lz = row * 0.0095;
        const [x, y] = px(cx + lx * Math.cos(ang) - lz * Math.sin(ang), cz + lx * Math.sin(ang) + lz * Math.cos(ang));
        rect(x, y, 0.005 * s, 0.005 * s);
      }
    }
  }
  // bus lines
  for (let i = 0; i < 3; i++) {
    const [a, bb] = px(range(r, -0.85, 0), range(r, -0.8, -0.1));
    rect(a, bb, range(r, 0.2, 0.8) * s, 0.005 * s);
  }
  drawC4(ctx, size, ops);
  return c;
};

/** Print on the die: rounded circuit lines, ring pads and an edge of dots (C4-symmetric). */
export const makeDieTexture = (): HTMLCanvasElement => {
  const size = 1024;
  const { c, ctx } = makeCanvas(size);
  const r = mulberry32(SEEDS.die);
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  const ops: Op[] = [];
  for (let t = 0.05; t < 0.95; t += 0.0225) {
    ops.push((g) => g.fillRect(t * size - 3, 0.05 * size - 3, 6, 6));
  }
  ops.push((g) => {
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0.1 * size, 0.1 * size);
    g.lineTo(0.9 * size, 0.1 * size);
    g.stroke();
  });
  for (let i = 0; i < 3; i++) {
    const pts: P[] = [];
    let x = range(r, 0.15, 0.85);
    let y = range(r, 0.15, 0.5);
    pts.push([x, y]);
    for (let k = 0; k < 4; k++) {
      if (k % 2 === 0) x = Math.min(0.85, Math.max(0.15, x + range(r, -0.35, 0.35)));
      else y = Math.min(0.5, Math.max(0.15, y + range(r, -0.25, 0.25)));
      pts.push([x, y]);
    }
    const rad = range(r, 10, 22);
    ops.push((g) => {
      g.lineWidth = 6;
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach(([a, bb], j) => (j === 0 ? g.moveTo(a * size, bb * size) : g.lineTo(a * size, bb * size)));
      g.stroke();
      g.beginPath();
      g.arc(x * size, y * size, rad, 0, Math.PI * 2);
      g.stroke();
    });
  }
  drawC4(ctx, size, ops);
  return c;
};

/** Point at arc-length d along a rounded rectangle (half-size h, corner radius rr), centred at 0. */
export const roundedRectPoint = (d: number, h: number, rr: number): P => {
  const st = 2 * (h - rr);
  const arc = (Math.PI / 2) * rr;
  const seg = st + arc;
  const total = 4 * seg;
  let t = ((d % total) + total) % total;
  const side = Math.floor(t / seg);
  t -= side * seg;
  // local: along +x on the edge z = -h, then a corner, rotated per side
  let p: P;
  if (t < st) {
    p = [-(h - rr) + t, -h];
  } else {
    const a = -Math.PI / 2 + (t - st) / rr;
    p = [h - rr + Math.cos(a) * rr, -(h - rr) + Math.sin(a) * rr];
  }
  return rot(p, (side * Math.PI) / 2);
};

/** Tangent direction at arc-length d. */
export const roundedRectTangent = (d: number, h: number, rr: number): P => {
  const a = roundedRectPoint(d - 0.001, h, rr);
  const b = roundedRectPoint(d + 0.001, h, rr);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

export const roundedRectLength = (h: number, rr: number) => 4 * (2 * (h - rr) + (Math.PI / 2) * rr);

