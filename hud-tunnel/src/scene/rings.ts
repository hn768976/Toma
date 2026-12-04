import { BufferAttribute, BufferGeometry } from "three";
import type { Layer } from "../config";
import { mulberry32, range, type Rng } from "../lib/random";

/**
 * Builds flat HUD geometry (annular sectors, radial bars, outlines) for one ring
 * layer. Every element carries a brightness (aLevel) and a panel flag (aPanel:
 * 0 = emissive line art, 1 = dark backing surface).
 * Patterns are generated for one sector of 2*PI/fold and repeated `fold` times,
 * so rotating the layer by one sector is a seamless loop.
 */
class Buf {
  pos: number[] = [];
  lvl: number[] = [];
  pnl: number[] = [];
  idx: number[] = [];
  private v(x: number, y: number, z: number, l: number, p: number) {
    this.pos.push(x, y, z);
    this.lvl.push(l);
    this.pnl.push(p);
    return this.pos.length / 3 - 1;
  }
  /** annular sector r0..r1, a0..a1 (radians) */
  sector(r0: number, r1: number, a0: number, a1: number, z: number, l: number, p = 0) {
    if (a1 <= a0 || r1 <= r0) return;
    const step = (0.6 * Math.PI) / 180;
    const n = Math.max(1, Math.ceil((a1 - a0) / step));
    let prevI = -1;
    let prevO = -1;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const vi = this.v(c * r0, s * r0, z, l, p);
      const vo = this.v(c * r1, s * r1, z, l, p);
      if (i > 0) this.idx.push(prevI, prevO, vo, prevI, vo, vi);
      prevI = vi;
      prevO = vo;
    }
  }
  /** vertical wall (cylinder strip) at radius r from z0 to z1 - the side of a raised plate */
  wall(r: number, a0: number, a1: number, z0: number, z1: number, l: number) {
    if (a1 <= a0) return;
    const step = (0.6 * Math.PI) / 180;
    const n = Math.max(1, Math.ceil((a1 - a0) / step));
    let pb = -1;
    let pt = -1;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const vb = this.v(c * r, s * r, z0, l, 0);
      const vt = this.v(c * r, s * r, z1, l, 0);
      if (i > 0) this.idx.push(pb, vb, vt, pb, vt, pt);
      pb = vb;
      pt = vt;
    }
  }
  /** straight radial bar of constant physical width */
  radial(r0: number, r1: number, a: number, w: number, z: number, l: number) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const nx = -s * (w / 2);
    const ny = c * (w / 2);
    const i0 = this.v(c * r0 - nx, s * r0 - ny, z, l, 0);
    const i1 = this.v(c * r1 - nx, s * r1 - ny, z, l, 0);
    const i2 = this.v(c * r1 + nx, s * r1 + ny, z, l, 0);
    const i3 = this.v(c * r0 + nx, s * r0 + ny, z, l, 0);
    this.idx.push(i0, i1, i2, i0, i2, i3);
  }
  /** outline of an annular sector, stroke width w */
  outline(r0: number, r1: number, a0: number, a1: number, w: number, z: number, l: number) {
    this.sector(r0, r0 + w, a0, a1, z, l);
    this.sector(r1 - w, r1, a0, a1, z, l);
    const rm = (r0 + r1) / 2;
    const aw = w / rm / 2;
    this.radial(r0 + w, r1 - w, a0 + aw, w, z, l);
    this.radial(r0 + w, r1 - w, a1 - aw, w, z, l);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("aLevel", new BufferAttribute(new Float32Array(this.lvl), 1));
    g.setAttribute("aPanel", new BufferAttribute(new Float32Array(this.pnl), 1));
    g.setIndex(this.idx);
    return g;
  }
}

const lvl = (rng: Rng, L: Layer) => Math.max(0.05, L.level * (1 - L.spread * rng()));

type Emit = (b: Buf, off: number) => void;

/** generate one sector's worth of elements as emitters (angle offset applied later) */
const sectorPattern = (L: Layer): Emit[] => {
  const rng = mulberry32(L.seed * 7919 + 17);
  const span = (Math.PI * 2) / L.fold;
  const out: Emit[] = [];
  const z = L.z;
  const deg = Math.PI / 180;
  switch (L.kind) {
    case "blocks": {
      let a = range(rng, 0, 2) * deg;
      while (a < span - 2 * deg) {
        const len = Math.min(span - a - 0.6 * deg, range(rng, span / (L.density * 2.2), span / L.density));
        const gap = range(rng, 0.5, 2.6) * deg;
        const l = lvl(rng, L);
        const a0 = a;
        const a1 = a + len;
        const t = rng();
        const r0 = L.r0;
        const r1 = L.r1;
        if (t < 0.22) {
          out.push((b, o) => b.outline(r0, r1, a0 + o, a1 + o, (r1 - r0) * 0.16, z, l));
        } else if (t < 0.45) {
          const rm = r0 + (r1 - r0) * range(rng, 0.4, 0.6);
          const l2 = lvl(rng, L);
          out.push((b, o) => {
            b.sector(r0, rm - 0.012, a0 + o, a1 + o, z, l);
            b.sector(rm + 0.012, r1, a0 + o, a1 + o, z, l2);
          });
        } else if (t < 0.55) {
          // segmented block: a row of small cells
          const cells = 3 + Math.floor(rng() * 6);
          const cw = (a1 - a0) / cells;
          out.push((b, o) => {
            for (let i = 0; i < cells; i++) b.sector(r0, r1, a0 + i * cw + o, a0 + (i + 0.78) * cw + o, z, l);
          });
        } else {
          // raised plate: top face + lit outer side wall
          const h = (r1 - r0) * 0.35;
          out.push((b, o) => {
            b.sector(r0, r1, a0 + o, a1 + o, z + h, l);
            b.wall(r1, a0 + o, a1 + o, z, z + h, l * 0.55);
          });
        }
        a = a1 + gap;
      }
      break;
    }
    case "ticks": {
      let a = range(rng, 0, 3) * deg;
      const rm = (L.r0 + L.r1) / 2;
      while (a < span) {
        // a run of ticks (barcode), then a gap
        const runLen = range(rng, 4, 14) * deg * (6 / Math.max(3, rm));
        const pitch = range(rng, 0.024, 0.05) / rm;
        const align = rng();
        const base = lvl(rng, L);
        for (let t = a; t < Math.min(a + runLen, span); t += pitch) {
          const w = range(rng, 0.008, 0.02) * (0.6 + rm * 0.02);
          const lenF = range(rng, 0.25, 1.0);
          const len = (L.r1 - L.r0) * lenF;
          const r0 = align < 0.4 ? L.r0 : align < 0.8 ? L.r1 - len : L.r0 + (L.r1 - L.r0 - len) * rng();
          const l = base * range(rng, 0.7, 1.05);
          const at = t;
          out.push((b, o) => b.radial(r0, r0 + len, at + o, w, z, l));
        }
        // occasional cross bar under the run
        if (rng() < 0.5) {
          const rb = rng() < 0.5 ? L.r0 - 0.03 : L.r1 + 0.01;
          const a0 = a;
          const a1 = Math.min(a + runLen, span);
          const l = base * 0.9;
          out.push((b, o) => b.sector(rb, rb + 0.022, a0 + o, a1 + o, z, l));
        }
        a += runLen + range(rng, 2, 10) * deg * (6 / Math.max(3, rm)) * (40 / (L.density + 14));
      }
      break;
    }
    case "line": {
      const arcs = Math.max(1, L.density);
      let a = 0;
      for (let i = 0; i < arcs; i++) {
        const len = span / arcs;
        const gap = rng() < 0.6 ? range(rng, 0.3, 2.5) * deg : 0;
        const a0 = a;
        const a1 = a + len - gap;
        const l = L.level * range(rng, 0.85, 1.05);
        out.push((b, o) => b.sector(L.r0, L.r1, a0 + o, a1 + o, z, l));
        a += len;
      }
      break;
    }
    case "radials": {
      for (let i = 0; i < L.density; i++) {
        const a = range(rng, 0, span);
        const r0 = L.r0 + (L.r1 - L.r0) * range(rng, 0, 0.35);
        const r1 = L.r1 - (L.r1 - L.r0) * range(rng, 0, 0.4);
        const w = range(rng, 0.01, 0.02);
        const l = lvl(rng, L);
        out.push((b, o) => b.radial(r0, r1, a + o, w, z, l));
        // short end cap / tick
        if (rng() < 0.6) {
          const cap = range(rng, 1.2, 4) * deg;
          out.push((b, o) => b.sector(r1 - w, r1, a + o - cap / 2, a + o + cap / 2, z, l));
        }
      }
      // a couple of paired lines
      if (rng() < 0.7) {
        const a = range(rng, 0, span);
        const w = 0.014;
        const l = lvl(rng, L);
        out.push((b, o) => {
          b.radial(L.r0, L.r1 * 0.9, a + o, w, z, l);
          b.radial(L.r0, L.r1 * 0.9, a + o + (0.09 / L.r0), w, z, l);
        });
      }
      break;
    }
    case "brackets": {
      let a = range(rng, 0, 4) * deg;
      for (let i = 0; i < L.density && a < span - 3 * deg; i++) {
        const len = Math.min(span - a - 1 * deg, range(rng, span * 0.12, span * 0.36));
        const r0 = L.r0 + (L.r1 - L.r0) * range(rng, 0, 0.3);
        const r1 = L.r1 - (L.r1 - L.r0) * range(rng, 0, 0.3);
        const w = range(rng, 0.035, 0.07);
        const l = lvl(rng, L);
        const a0 = a;
        const a1 = a + len;
        out.push((b, o) => b.outline(r0, r1, a0 + o, a1 + o, w, z, l));
        // filled small blocks / ticks inside
        const inner = Math.floor(rng() * 4);
        for (let k = 0; k < inner; k++) {
          const ia0 = a0 + (a1 - a0) * range(rng, 0.1, 0.7);
          const ia1 = Math.min(a1 - 0.5 * deg, ia0 + (a1 - a0) * range(rng, 0.05, 0.25));
          const ir0 = r0 + (r1 - r0) * range(rng, 0.2, 0.6);
          const ir1 = Math.min(r1 - w * 2, ir0 + (r1 - r0) * range(rng, 0.08, 0.25));
          const il = lvl(rng, L) * 0.9;
          out.push((b, o) => b.sector(ir0, ir1, ia0 + o, ia1 + o, z, il));
        }
        a = a1 + range(rng, 1.5, 6) * deg;
      }
      break;
    }
    case "dots": {
      const n = Math.round(L.density / L.fold);
      for (let i = 0; i < n; i++) {
        const a = range(rng, 0, span);
        const r = range(rng, L.r0, L.r1);
        const s = range(rng, 0.012, 0.03);
        const l = lvl(rng, L);
        out.push((b, o) => b.sector(r, r + s, a + o, a + o + s / r, z, l));
      }
      break;
    }
    case "circuit": {
      // maze-like traces: alternating radial and arc runs, with pads at the ends
      const band = L.r1 - L.r0;
      const rm = (L.r0 + L.r1) / 2;
      for (let i = 0; i < L.density; i++) {
        let r = range(rng, L.r0, L.r1);
        let a = range(rng, 0, span);
        const w = range(rng, 0.006, 0.012) * (1 + rm * 0.015);
        const l = lvl(rng, L);
        const steps = 2 + Math.floor(rng() * 4);
        let radialMove = rng() < 0.5;
        for (let k = 0; k < steps; k++) {
          if (radialMove) {
            const nr = Math.min(L.r1, Math.max(L.r0, r + (rng() < 0.5 ? -1 : 1) * band * range(rng, 0.15, 0.6)));
            const ra = Math.min(r, nr);
            const rb = Math.max(r, nr);
            const aa = a;
            out.push((b, o) => b.radial(ra, rb, aa + o, w, z, l));
            r = nr;
          } else {
            const na = a + (rng() < 0.5 ? -1 : 1) * range(rng, 0.8, 4) * deg * (4 / Math.max(2, r));
            const a0 = Math.min(a, na);
            const a1 = Math.max(a, na);
            const rr = r;
            out.push((b, o) => b.sector(rr - w / 2, rr + w / 2, a0 + o, a1 + o, z, l));
            a = na;
          }
          radialMove = !radialMove;
        }
        if (rng() < 0.6) {
          const pr = r;
          const pa = a;
          const ps = w * 2.6;
          out.push((b, o) => b.sector(pr - ps / 2, pr + ps / 2, pa + o - ps / 2 / pr, pa + o + ps / 2 / pr, z, l));
        }
      }
      break;
    }
    case "dotgrid": {
      // dot matrices: a few patches of rows x columns of small squares
      const rows = 3 + Math.floor(rng() * 4);
      const band = L.r1 - L.r0;
      let a = range(rng, 0, 6) * deg;
      while (a < span) {
        const ext = range(rng, 4, 16) * deg * (3 / Math.max(2, L.r0));
        const ds = Math.min(0.022, (band / rows) * 0.55);
        const pitch = (band / rows) / L.r0;
        const l = lvl(rng, L);
        const a0 = a;
        for (let rI = 0; rI < rows; rI++) {
          const r = L.r0 + (rI + 0.25) * (band / rows);
          for (let t = a0; t < Math.min(a0 + ext, span); t += pitch * 1.1) {
            if (rng() < 0.12) continue;
            const tt = t;
            out.push((b, o) => b.sector(r, r + ds, tt + o, tt + o + ds / r, z, l));
          }
        }
        a += ext + range(rng, 6, 30) * deg * (3 / Math.max(2, L.r0));
      }
      break;
    }
    case "notchRing": {
      const w = 0.02;
      const gaps: Array<[number, number]> = [];
      const ng = 1 + Math.floor(rng() * 2);
      for (let i = 0; i < ng; i++) {
        const g0 = range(rng, 0, span * 0.85);
        gaps.push([g0, g0 + range(rng, 1.5, 4) * deg]);
      }
      const segs: Array<[number, number]> = [];
      let s0 = 0;
      for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) {
        if (g0 > s0) segs.push([s0, g0]);
        s0 = Math.max(s0, g1);
      }
      if (s0 < span) segs.push([s0, span]);
      for (const [a0, a1] of segs) {
        out.push((b, o) => {
          b.sector(L.r0, L.r0 + w, a0 + o, a1 + o, z, L.level);
          b.sector(L.r1 - w, L.r1, a0 + o, a1 + o, z, L.level);
        });
      }
      // notches spanning the two lines
      let a = range(rng, 1, 4) * deg;
      while (a < span - 1 * deg) {
        const len = range(rng, 0.8, 3.0) * deg;
        const l = L.level * range(rng, 0.75, 1);
        const a0 = a;
        if (rng() < 0.6) {
          out.push((b, o) => b.outline(L.r0, L.r1, a0 + o, a0 + len + o, w * 0.8, z, l));
        } else {
          out.push((b, o) => b.sector(L.r0 + w, L.r1 - w, a0 + o, a0 + len + o, z, l * 0.85));
        }
        a += len + range(rng, 6, 20) * deg;
      }
      break;
    }
  }
  return out;
};

export const buildLayerGeometry = (L: Layer) => {
  const b = new Buf();
  const span = (Math.PI * 2) / L.fold;
  const pattern = sectorPattern(L);
  for (let k = 0; k < L.fold; k++) for (const e of pattern) e(b, k * span);
  if (L.backing) b.sector(L.r0 - 0.08, L.r1 + 0.08, 0, Math.PI * 2, L.z - 0.012, 1, 1);
  return b.geometry();
};

/** the continuous dark floor under the whole structure */
export const buildFloorGeometry = (r0: number, r1: number, z: number) => {
  const b = new Buf();
  b.sector(r0, r1, 0, Math.PI * 2, z, 1, 1);
  return b.geometry();
};
