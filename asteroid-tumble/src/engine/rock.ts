// Procedural asteroid mesh: lumpy potato + power-law craters + grit.
// Built in a local frame whose +Y is the spin axis. Every feature is repeated at
// 0°/120°/240° around +Y, so after a 120° spin the rock looks exactly the same
// (seamless loop) while still reading as an irregular body.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROCK } from "../config";
import { LOOK } from "../look";
import { mulberry32, range } from "./rng";

// ---- seeded 3D value noise
const makeNoise = (seed: number) => {
  const r = mulberry32(seed);
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const val = new Float32Array(256).map(() => r());
  const h = (x: number, y: number, z: number) => val[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
  const fade = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = fade(xf), v = fade(yf), w = fade(zf);
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(
      l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
      w,
    );
  };
  return (x: number, y: number, z: number, oct = 4) => {
    let a = 0.5, s = 0, f = 1;
    for (let i = 0; i < oct; i++) {
      s += a * noise(x * f + 31.7 * i, y * f, z * f);
      f *= 2.03;
      a *= 0.5;
    }
    return s; // ~0..1
  };
};

const C = Math.cos((2 * Math.PI) / 3);
const S = Math.sin((2 * Math.PI) / 3);
/** rotate (x,z) by k*120° about Y */
const rotY3 = (x: number, z: number, k: number): [number, number] => {
  let a = x, b = z;
  for (let i = 0; i < k; i++) [a, b] = [a * C + b * S, -a * S + b * C];
  return [a, b];
};

type Crater = { x: number; y: number; z: number; cosMax: number; a: number; depth: number; floor: number };

export const buildRockGeometry = () => {
  const r = mulberry32(ROCK.seed);
  const fbm = makeNoise(ROCK.seed + 1);
  const fbmB = makeNoise(ROCK.seed + 2);

  // ---- craters (power-law sizes), replicated x3 about the spin axis
  const craters: Crater[] = [];
  const addCraters = (n: number, aMin: number, aMax: number, depthK: number) => {
    for (let i = 0; i < n; i++) {
      const u = range(r, -1, 1);
      const th = range(r, 0, Math.PI * 2);
      const s = Math.sqrt(1 - u * u);
      const x0 = s * Math.cos(th), y0 = u, z0 = s * Math.sin(th);
      const a = aMin * Math.pow(aMax / aMin, Math.pow(r(), 1.8)); // more small than large
      const depth = a * depthK * range(r, 0.6, 1.2);
      const floor = range(r, -0.75, -0.45); // one value for all three copies (keeps the 3-fold symmetry exact)
      for (let k = 0; k < 3; k++) {
        const [x, z] = rotY3(x0, z0, k);
        craters.push({ x, y: y0, z, a, cosMax: Math.cos(Math.min(Math.PI, a * 1.8)), depth, floor });
      }
    }
  };
  addCraters(ROCK.bigCraters, 0.3, 0.55, 0.2);
  addCraters(ROCK.midCraters, 0.06, 0.16, 0.3);
  addCraters(ROCK.smallCraters, 0.016, 0.07, 0.6);
  const lobePhase = range(r, 0, Math.PI * 2);

  // ---- sphere
  // UV sphere around +Y with a longitude count divisible by 3: its vertex set maps onto
  // itself under a 120° turn, so the tessellation is as symmetric as the shape.
  const segs = 3 * Math.round(ROCK.segments / 3);
  let geo: THREE.BufferGeometry = new THREE.SphereGeometry(1, segs, Math.round(segs / 2));
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  geo = mergeVertices(geo, 1e-5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const n = pos.count;
  const colors = new Float32Array(n * 3);

  const sym3 = (f: typeof fbm, x: number, y: number, z: number, freq: number, oct: number) => {
    let s = 0;
    for (let k = 0; k < 3; k++) {
      const [a, b] = rotY3(x, z, k);
      s += f(a * freq + 11.1, y * freq - 3.7, b * freq + 5.3, oct);
    }
    return s / 3;
  };

  for (let i = 0; i < n; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const l = Math.hypot(x, y, z);
    x /= l; y /= l; z /= l;
    // large lumps (symmetrised noise loses contrast, so boost it) + a 3-lobed cross-section
    let rad = 1 + ROCK.lumps * 1.9 * (sym3(fbm, x, y, z, 1.15, 3) - 0.5);
    rad += 0.085 * Math.cos(3 * Math.atan2(z, x) + lobePhase) * (1 - y * y);
    rad += 0.05 * y * y * y; // slightly pear-shaped along the axis
    // craters
    let crater = 0;
    let fresh = 0;
    for (let c = 0; c < craters.length; c++) {
      const k = craters[c];
      const d = x * k.x + y * k.y + z * k.z;
      if (d < k.cosMax) continue;
      const t = Math.acos(Math.min(1, d)) / k.a;
      const cavity = t * t - 1;
      const rim = t < 1.7 ? 0.55 * (t - 1.7) * (t - 1.7) : 0;
      let h = Math.min(cavity, rim);
      h = Math.max(h, k.floor); // flat-ish floor
      crater += h * k.depth;
      if (t < 1.25 && k.a < 0.09) fresh += (1.25 - t) * 0.6; // small fresh craters are slightly brighter
    }
    rad += crater;
    // grit
    rad += ROCK.roughness * (sym3(fbmB, x, y, z, 14, 3) - 0.5) * 2 + ROCK.roughness * 0.65 * (sym3(fbmB, x, y, z, 40, 2) - 0.5) * 2;
    pos.setXYZ(i, x * rad * ROCK.scale[0], y * rad * ROCK.scale[1], z * rad * ROCK.scale[2]);
    // albedo: blotchy regolith, darker crater floors, brighter fresh rims
    const blot = sym3(fbm, x, y, z, 3.2, 3) - 0.5;
    let alb = LOOK.surface.albedo * (1 + LOOK.surface.albedoVariation * 2 * blot + 0.12 * Math.min(1, fresh));
    alb *= 1 + Math.max(-0.12, crater * 0.6);
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = alb;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
};
