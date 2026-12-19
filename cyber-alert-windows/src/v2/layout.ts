// Panel layout for the _v2 compositions. The seeded generation is the same as in
// ../CyberWorld.ts (same SEED, same draws in the same order), so the field, the hand-placed
// neighbours, the warning positions and the clearance from both camera paths are unchanged.
// Only the classification into render tiers is new.
import { Euler, Matrix4, Vector3 } from "three";
import { CAMERA_V1, CAMERA_V2, FIELD, HERO, HERO_NEIGHBOURS, PanelKind, SEED } from "../config";
import { cameraAt } from "../CyberWorld";
import { clamp, lerp, mulberry32 } from "../engine/random";

export type Tier = "hero" | "mid" | "near" | "far" | "code";
export type PanelSpec = {
  id: number;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  kind: PanelKind;
  yaw: number;
  pitch: number;
  hero?: boolean;
  unique: boolean; // hand-placed (hero + neighbours)
  flyby?: boolean; // the hand-placed fly-by alert windows
  tier: Tier;
};

export const isTile = (k: PanelKind) => k === "folder" || k === "doc" || k === "ai" || k === "data";

let cached: PanelSpec[] | null = null;

export const buildLayout = (): PanelSpec[] => {
  if (cached) return cached;
  type S = Omit<PanelSpec, "id" | "tier" | "unique">;
  const specs: S[] = [];
  const rnd = mulberry32(SEED);
  specs.push({ x: 0, y: 0, z: 0, w: HERO.w, h: HERO.h, kind: "alert", yaw: 0, pitch: 0, hero: true });
  HERO_NEIGHBOURS.forEach((n) => specs.push({ ...n, yaw: n.yaw ?? 0, pitch: 0 }));
  const kinds: PanelKind[] = ["alert", "alert", "alert", "code", "code", "code", "code", "plain", "plain", "plain", "plain", "folder", "ai", "codesheet"];
  const pick = () => kinds[Math.floor(rnd() * kinds.length)];
  const inRange = (r: [number, number]) => lerp(r[0], r[1], rnd());
  const clashes = (c: { x: number; y: number; z: number; w: number; h: number; yaw: number }) =>
    specs.some((o) => {
      const depth = (Math.abs(Math.sin(c.yaw)) * c.w + Math.abs(Math.sin(o.yaw)) * o.w) / 2 + 0.35;
      return Math.abs(c.x - o.x) < (c.w + o.w) / 2 && Math.abs(c.y - o.y) < (c.h + o.h) / 2 && Math.abs(c.z - o.z) < depth;
    });
  const pathPts = [CAMERA_V1, CAMERA_V2].flatMap((keys) => Array.from({ length: 61 }, (_, i) => cameraAt(keys, i * 0.05).pos));
  const nearPath = (c: { x: number; y: number; z: number; w: number; h: number; yaw: number; pitch: number }) => {
    const inv = new Matrix4().makeRotationFromEuler(new Euler(c.pitch, c.yaw, 0)).setPosition(c.x, c.y, c.z).invert();
    return pathPts.some((p) => {
      const q = p.clone().applyMatrix4(inv);
      return Math.hypot(Math.max(0, Math.abs(q.x) - c.w / 2), Math.max(0, Math.abs(q.y) - c.h / 2), q.z) < FIELD.clearance;
    });
  };
  const unclash = (c: { x: number; y: number; z: number; w: number; h: number; yaw: number; pitch: number }) => {
    for (let k = 0; k < 12 && clashes(c); k++) c.z -= 0.6;
    return c;
  };
  const v2Cams = [0, 0.3, 0.6, 0.9, 1.2, 1.5].map((t) => cameraAt(CAMERA_V2, t).pos);
  const blocksV2 = (x: number, y: number, z: number, w: number, h: number) =>
    v2Cams.some((c) => {
      const p = new Vector3(x, y, z);
      const seg = new Vector3(0, 0, 0).sub(c);
      const u = clamp(p.clone().sub(c).dot(seg) / seg.lengthSq());
      if (u >= 0.95) return false;
      const q = c.clone().addScaledVector(seg, u);
      return q.distanceTo(p) < Math.max(w, h) / 2 + 1.0 + 2.2 * (1 - u);
    });
  const endZ = CAMERA_V1[CAMERA_V1.length - 1].pos[2];
  const outsideFinal = (x: number, y: number, z: number, w: number, h: number, margin: number) => {
    const d = endZ - z;
    if (d <= 0.5) return true;
    return Math.abs(x - FIELD.axis[0]) - w / 2 > 0.56 * d + margin || Math.abs(y - FIELD.axis[1]) - h / 2 > 0.315 * d + margin;
  };
  let guard = 0;
  while (specs.length < 1 + HERO_NEIGHBOURS.length + FIELD.count && guard++ < 5000) {
    const z = inRange(FIELD.z);
    const x = inRange(FIELD.x);
    const y = inRange(FIELD.y);
    const kind = pick();
    const tile = isTile(kind);
    const w = tile ? lerp(1.4, 1.9, rnd()) : inRange(FIELD.width);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    if (Math.abs(x - FIELD.axis[0]) < w / 2 + FIELD.corridor && Math.abs(y - FIELD.axis[1]) < h / 2 + FIELD.corridor * 0.8) continue;
    if (blocksV2(x, y, z, w, h)) continue;
    const cand = unclash({ x, y, z, w, h, yaw: (rnd() - 0.5) * 0.7, pitch: (rnd() - 0.5) * 0.24 });
    for (let k = 0; k < 16 && nearPath(cand); k++) cand.y += cand.y >= 0.5 ? 0.4 : -0.4;
    specs.push({ ...unclash(cand), kind });
  }
  let wallAdded = 0;
  guard = 0;
  while (wallAdded < FIELD.wallCount && guard++ < 5000) {
    const kind = pick();
    const tile = isTile(kind);
    const w = tile ? lerp(1.5, 2.0, rnd()) : inRange(FIELD.wallWidth);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    const x = inRange(FIELD.wallX);
    const y = inRange(FIELD.wallY);
    const z = inRange(FIELD.wallZ);
    if (!outsideFinal(x, y, z, w, h, 0.4)) continue;
    if (specs.some((o) => Math.abs(o.z - z) < 2.5 && Math.abs(o.x - x) < (o.w + w) * 0.42 && Math.abs(o.y - y) < (o.h + h) * 0.42)) continue;
    specs.push({ x, y, z, w, h, kind, yaw: (rnd() - 0.5) * 0.3, pitch: (rnd() - 0.5) * 0.12 });
    wallAdded++;
  }
  let ringAdded = 0;
  guard = 0;
  while (ringAdded < FIELD.ringCount && guard++ < 5000) {
    const kind: PanelKind = rnd() < 0.5 ? "plain" : "code";
    const w = inRange(FIELD.ringWidth);
    const h = w / lerp(1.35, 1.7, rnd());
    const x = inRange(FIELD.ringX);
    const y = inRange(FIELD.ringY);
    const z = inRange(FIELD.ringZ);
    if (!outsideFinal(x, y, z, w, h, 0.4)) continue;
    if (blocksV2(x, y, z, w, h)) continue;
    if (specs.some((o) => Math.abs(o.z - z) < 2.0 && Math.abs(o.x - x) < (o.w + w) * 0.45 && Math.abs(o.y - y) < (o.h + h) * 0.45)) continue;
    specs.push({ x, y, z, w, h, kind, yaw: (rnd() - 0.5) * 0.3, pitch: (rnd() - 0.5) * 0.12 });
    ringAdded++;
  }
  let sideAdded = 0;
  guard = 0;
  while (sideAdded < FIELD.sideCount && guard++ < 5000) {
    const kind = pick();
    const tile = isTile(kind);
    const w = tile ? lerp(1.4, 1.9, rnd()) : inRange(FIELD.sideWidth);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    const x = inRange(FIELD.sideX);
    const y = inRange(FIELD.y);
    const z = inRange(FIELD.sideZ);
    if (x - w / 2 < (11.5 - z) * 0.62 + 3.0) continue;
    if (x - w / 2 < FIELD.axis[0] + 0.56 * (CAMERA_V1[0].pos[2] - z) + 0.5) continue;
    if (blocksV2(x, y, z, w, h)) continue;
    const cand = unclash({ x, y, z, w, h, yaw: (rnd() - 0.5) * 0.7, pitch: (rnd() - 0.5) * 0.24 });
    for (let k = 0; k < 16 && nearPath(cand); k++) cand.y += cand.y >= 0.5 ? 0.4 : -0.4;
    specs.push({ ...unclash(cand), kind });
    sideAdded++;
  }
  let farAdded = 0;
  guard = 0;
  while (farAdded < FIELD.farCount && guard++ < 5000) {
    const picked = pick();
    const kind: PanelKind = picked === "alert" ? "plain" : picked;
    const w = inRange([3, 7]);
    const h = w / lerp(1.2, 1.7, rnd());
    const x = (rnd() < 0.5 ? -1 : 1) * lerp(9, 24, rnd());
    const y = lerp(-11, 11, rnd());
    const z = inRange(FIELD.farZ);
    if (!outsideFinal(x, y, z, w, h, 0.5)) continue;
    specs.push({ x, y, z, w, h, kind, yaw: (rnd() - 0.5) * 0.4, pitch: (rnd() - 0.5) * 0.15 });
    farAdded++;
  }

  // ---- tiers ----
  // hero: MeshTransmissionMaterial. mid (~8): the four icon tiles plus the four glass windows
  // nearest the hero (the wall around it): MeshTransmissionMaterial too. Everything else is
  // cheaper MeshPhysicalMaterial transmission (near fly-through windows and far panels), and
  // "codesheet" panels become code-column planes.
  const out: PanelSpec[] = specs.map((s, i) => ({
    ...s,
    id: i,
    unique: i <= HERO_NEIGHBOURS.length,
    flyby: i >= 1 && i <= HERO_NEIGHBOURS.length && s.kind === "alert",
    tier: s.hero ? "hero" : s.kind === "codesheet" ? "code" : "far",
  }));
  out.forEach((s) => {
    if (s.tier !== "far") return;
    if (s.unique && isTile(s.kind)) s.tier = "mid";
    else if (s.z > 2.0) s.tier = "near";
  });
  const wall = out
    .filter((s) => s.tier === "far" && !s.unique && Math.abs(s.z) < 5.5 && !isTile(s.kind))
    .sort((a, b) => Math.hypot(a.x, a.y, a.z) - Math.hypot(b.x, b.y, b.z));
  wall.slice(0, 4).forEach((s) => (s.tier = "mid"));
  // DATA tile behind the hero glass (as in the reference: the hero overlaps it and it is soft),
  // scaled about the final camera so its screen position and size stay the same.
  out.forEach((o) => {
    if (!(o.unique && o.kind === "data")) return;
    const camZ = 10.5;
    const zNew = -0.5;
    const k = (camZ - zNew) / (camZ - o.z);
    o.x = 0.16 + (o.x - 0.16) * k;
    o.y *= k;
    o.w *= k;
    o.h *= k;
    o.z = zNew;
  });
  // Fly-in: keep the near fly-through windows out of the centre third of the frame (V1 camera,
  // 0.4–1.6 s) and keep at most 5 of them, so the opening is not a wall of pale blocks.
  const hx = Math.tan((35 * Math.PI) / 360) * (16 / 9);
  const hy = Math.tan((35 * Math.PI) / 360);
  const times = [0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6];
  const centrality = (o: PanelSpec) =>
    Math.min(
      ...times.map((t) => {
        const c = cameraAt(CAMERA_V1, t);
        const d = c.pos.z - o.z;
        if (d <= 0.3) return 9;
        return Math.max(Math.abs((o.x - c.pos.x) / d) / hx, Math.abs((o.y - c.pos.y) / d) / hy);
      }),
    );
  const field = out.filter((o) => o.tier === "near" && !o.unique);
  const hide = new Set<number>();
  field.forEach((o) => {
    if (centrality(o) < 1 / 3) hide.add(o.id);
  });
  field
    .filter((o) => !hide.has(o.id))
    .sort((a, b) => centrality(b) - centrality(a))
    .slice(5)
    .forEach((o) => hide.add(o.id));
  cached = out.filter((o) => !hide.has(o.id));
  return cached;
};
