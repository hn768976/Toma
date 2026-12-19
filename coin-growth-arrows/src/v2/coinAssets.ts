import { staticFile } from "remotion";
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  NoColorSpace,
  RepeatWrapping,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COIN, STACKS, SPREAD } from "../config";
import { coinLandT } from "../CoinWorld";
import { mulberry32 } from "../engine/random";
import { COIN_MODEL, COIN_MODEL_FALLBACK, COIN_SCRATCH_NORMAL, LOOK2 } from "./config";

// Material groups of the coin geometry (index into the material array).
export const GROUP_FACE = 0;
export const GROUP_RIM = 1;
export const GROUP_EDGE = 2;

const exists = async (url: string) => {
  try {
    const r = await fetch(url, { method: "HEAD" });
    return r.ok;
  } catch {
    return false;
  }
};

// Reed shading LOD: 120 reeds are ~1 px apart at 720p and turn into moiré stripes when
// shaded at full contrast. Blend the edge-group normals toward the smooth radial normal
// (the reeds stay in the silhouette and the geometry; only their shading is softened).
const softenReedNormals = (geom: BufferGeometry) => {
  const k = LOOK2.reedNormalSoften;
  if (k <= 0) return;
  const g = geom.groups.find((x) => x.materialIndex === GROUP_EDGE);
  if (!g || !geom.index) return;
  // the edge group gets its own copy of its vertices so faces and rim keep theirs
  const idx = geom.index.array;
  const n = geom.attributes.normal as BufferAttribute;
  const pos = geom.attributes.position as BufferAttribute;
  const seen = new Set<number>();
  for (let i = g.start; i < g.start + g.count; i++) seen.add(idx[i]);
  // Wall vertices (near-horizontal normal) become exactly radial: a straight cylinder wall.
  // Chamfer vertices (hard-split from the wall in the model) keep a tilt, averaged per height
  // over the chamfer vertices only, so the teeth where the reeds fade out disappear too.
  // (Averaging wall and chamfer duplicates together made the walls look puffy, review #1/#3.)
  const isWall = (vi: number) => {
    const h = pos.getY(vi) / COIN.thickness;
    // everything but the outermost chamfer ring shades as wall: the model's reeds fade out
    // through the chamfer in a zig-zag, which otherwise shows as torn white tongues and specks
    // between the coins at 4K (review r2 #3)
    return h > 0.03 && h < 0.97;
  };
  const key = (vi: number) => Math.round((pos.getY(vi) / COIN.thickness) * 400);
  const sum = new Map<number, [number, number]>();
  seen.forEach((vi) => {
    if (isWall(vi)) return;
    const e = sum.get(key(vi)) ?? [0, 0];
    e[0] += n.getY(vi);
    e[1] += 1;
    sum.set(key(vi), e);
  });
  const v = new Vector3();
  const target = new Vector3();
  seen.forEach((vi) => {
    const rx = pos.getX(vi), rz = pos.getZ(vi);
    const l = Math.hypot(rx, rz) || 1;
    v.set(n.getX(vi), n.getY(vi), n.getZ(vi));
    // the wall gets a gentle barrel profile (up-tilt at the top, down-tilt at the bottom) so
    // every coin reads as its own band, bright above and softer below, as in the reference
    let ny = LOOK2.coinWallBarrel * (2 * (pos.getY(vi) / COIN.thickness) - 1);
    if (!isWall(vi)) {
      const e = sum.get(key(vi))!;
      ny = e[0] / e[1];
    }
    const h = Math.sqrt(Math.max(0, 1 - ny * ny));
    target.set((rx / l) * h, ny, (rz / l) * h);
    v.lerp(target, k).normalize();
    n.setXYZ(vi, v.x, v.y, v.z);
  });
  n.needsUpdate = true;
};

// Normalise any coin mesh: thin axis → Y, base at y = 0, centred in XZ, scaled to
// COIN.radius / COIN.thickness. Then sort its triangles into three groups so the
// faces, the rim lip and the reeded edge can carry their own roughness.
const KEEP = ["position", "normal", "uv", "tangent"];
const prepareCoin = (src: BufferGeometry, zoned: boolean): BufferGeometry => {
  let geom = src.clone();
  for (const name of Object.keys(geom.attributes)) {
    if (!KEEP.includes(name)) geom.deleteAttribute(name);
  }
  geom.computeBoundingBox();
  const size = new Vector3();
  geom.boundingBox!.getSize(size);
  if (size.z < size.y && size.z < size.x) geom.rotateX(-Math.PI / 2);
  else if (size.x < size.y && size.x < size.z) geom.rotateZ(Math.PI / 2);
  geom.computeBoundingBox();
  const b = geom.boundingBox!;
  const s = new Vector3();
  b.getSize(s);
  geom.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geom.scale((2 * COIN.radius) / s.x, COIN.thickness / s.y, (2 * COIN.radius) / s.z);
  if (!geom.index) geom = mergeVertices(geom, 1e-6);
  if (!geom.attributes.normal) geom.computeVertexNormals();
  else {
    // non-uniform scale: renormalise the stored (smooth, creased) normals properly
    const n = geom.attributes.normal as BufferAttribute;
    const kx = 1 / ((2 * COIN.radius) / s.x);
    const ky = 1 / (COIN.thickness / s.y);
    const kz = kx;
    const v = new Vector3();
    for (let i = 0; i < n.count; i++) {
      v.set(n.getX(i) * kx, n.getY(i) * ky, n.getZ(i) * kz).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const pos = geom.attributes.position as BufferAttribute;
  if (!geom.attributes.uv) {
    // planar UVs if the model has none (one coin face = one tile)
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / (2 * COIN.radius) + 0.5;
      uv[i * 2 + 1] = pos.getZ(i) / (2 * COIN.radius) + 0.5;
    }
    geom.setAttribute("uv", new BufferAttribute(uv, 2));
  }
  if (zoned) {
    softenReedNormals(geom);
    geom.computeBoundingSphere();
    geom.computeBoundingBox();
    return geom;
  }

  // no material zones in the model: classify triangles
  const idx = geom.index!.array;
  const buckets: number[][] = [[], [], []];
  const a = new Vector3(), bb = new Vector3(), c = new Vector3(), e1 = new Vector3(), e2 = new Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(pos, idx[t]);
    bb.fromBufferAttribute(pos, idx[t + 1]);
    c.fromBufferAttribute(pos, idx[t + 2]);
    const n = e1.subVectors(bb, a).cross(e2.subVectors(c, a)).normalize();
    const cx = (a.x + bb.x + c.x) / 3;
    const cz = (a.z + bb.z + c.z) / 3;
    const r = Math.hypot(cx, cz) / COIN.radius;
    let g = GROUP_FACE;
    if (r > 0.9 && Math.abs(n.y) < 0.6) g = GROUP_EDGE; // outer wall + reeds
    else if (r > 0.8) g = GROUP_RIM; // raised rim lip and its bevels
    buckets[g].push(idx[t], idx[t + 1], idx[t + 2]);
  }
  const all = [...buckets[0], ...buckets[1], ...buckets[2]];
  geom.setIndex(all);
  geom.clearGroups();
  let start = 0;
  buckets.forEach((bk, gi) => {
    geom.addGroup(start, bk.length, gi);
    start += bk.length;
  });
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
  return geom;
};

// The micro-scratch normal map is delivered by the model pipeline as a PNG; until it
// exists the coins render without it (scratch = null).
export type CoinAssets = { geometry: BufferGeometry; scratch: Texture | null; modelUrl: string };

let cache: Promise<CoinAssets> | null = null;
export const loadCoinAssets = (): Promise<CoinAssets> => {
  if (cache) return cache;
  cache = (async () => {
    const primary = staticFile(COIN_MODEL);
    const modelUrl = (await exists(primary)) ? primary : staticFile(COIN_MODEL_FALLBACK);
    const gltf = await new GLTFLoader().loadAsync(modelUrl);
    gltf.scene.updateMatrixWorld(true);
    // material zones (face / rim / edge) come from the model's materials when present
    const zoneOf: Record<string, number> = { face: GROUP_FACE, rim: GROUP_RIM, edge: GROUP_EDGE };
    const parts: { g: BufferGeometry; zone: number | undefined }[] = [];
    gltf.scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        const g = m.geometry.clone();
        g.applyMatrix4(m.matrixWorld);
        const name = (Array.isArray(m.material) ? m.material[0] : m.material).name;
        parts.push({ g, zone: zoneOf[name] });
      }
    });
    if (!parts.length) throw new Error(`${modelUrl} has no mesh`);
    const zoned = parts.length > 1 && parts.every((p) => p.zone !== undefined);
    let src: BufferGeometry;
    if (zoned) {
      // sort the primitives into face / rim / edge order and keep one group each
      parts.sort((a, b) => a.zone! - b.zone!);
      const common = KEEP.filter((k) => parts.every((p) => p.g.attributes[k]));
      const cleaned = parts.map((p) => {
        for (const n of Object.keys(p.g.attributes)) if (!common.includes(n)) p.g.deleteAttribute(n);
        return p.g;
      });
      src = mergeGeometries(cleaned, true)!;
      src.groups.forEach((gr, i) => (gr.materialIndex = parts[i].zone!));
    } else {
      src = parts[0].g;
      if (parts.length > 1) {
        const cleaned = parts.map((p) => {
          const q = p.g.index ? p.g.toNonIndexed() : p.g;
          for (const n of Object.keys(q.attributes)) if (n !== "position" && n !== "normal") q.deleteAttribute(n);
          return q;
        });
        src = mergeGeometries(cleaned, false)!;
      }
    }
    const geometry = prepareCoin(src, zoned);
    // a hair-thin gap between stacked coins (≈0.0026 units): no coplanar rims fighting, and
    // a dark seam between coins as in the reference (stack heights unchanged)
    geometry.scale(1, LOOK2.coinBodyScaleY, 1);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const scratchUrl = staticFile(COIN_SCRATCH_NORMAL);
    let scratch: Texture | null = null;
    if (await exists(scratchUrl)) {
      scratch = await new TextureLoader().loadAsync(scratchUrl);
      scratch.colorSpace = NoColorSpace;
      scratch.wrapS = scratch.wrapT = RepeatWrapping;
      scratch.anisotropy = 4;
      scratch.repeat.set(2, 2); // per the model notes
    }
    return { geometry, scratch, modelUrl };
  })();
  return cache;
};

// ---------- coin layout (same stacks, counts and growth timing as version 1) ----------
export type CoinInstV2 = {
  x: number;
  z: number;
  y: number;
  landT: number;
  rot: number;
  tiltX: number;
  tiltZ: number;
  variant: number;
};

export const buildCoinsV2 = (): CoinInstV2[] => {
  const rnd = mulberry32(COIN.seed + 101);
  const coins: CoinInstV2[] = [];
  const stacks = [...STACKS].sort((a, b) => a.order - b.order);
  const off = LOOK2.coinOffsetMax * COIN.radius;
  stacks.forEach((s) => {
    for (let k = 0; k < s.count; k++) {
      const ang = rnd() * Math.PI * 2;
      const rr = (0.45 + 0.55 * rnd()) * off; // visible but ≤ 2 % of the radius: stacks are not perfect cylinders
      coins.push({
        x: s.x * SPREAD + (k === 0 ? 0 : Math.cos(ang) * rr),
        z: s.z * SPREAD + (k === 0 ? 0 : Math.sin(ang) * rr),
        y: k * COIN.thickness,
        landT: k === 0 ? -1 : coinLandT(s, k),
        rot: rnd() * Math.PI * 2,
        // tilt ≤ 1.5°, lifted by half the tilt-induced drop so no rim dips into the coin below
        tiltX: (rnd() * 2 - 1) * LOOK2.coinTiltMax * 0.7,
        tiltZ: (rnd() * 2 - 1) * LOOK2.coinTiltMax * 0.7,
        variant: Math.floor(rnd() * LOOK2.coinVariants),
      });
    }
  });
  return coins;
};
