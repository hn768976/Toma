import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { staticFile } from "remotion";
import {
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  CanvasTexture,
  Color,
  DoubleSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Matrix4,
  Euler,
} from "three";
import {
  CamKey,
  CAMERA_V1,
  CAMERA_V2,
  COLORS,
  DURATION_IN_FRAMES,
  FIELD,
  FOV,
  FPS,
  HERO,
  HERO_ALERTS,
  HERO_NEIGHBOURS,
  PanelKind,
  SEED,
  TIMING,
} from "./config";
import { AccumRenderPass } from "./engine/AccumRenderPass";
import { GrainDitherEffect } from "./engine/GrainDitherEffect";
import { HuePreservingToneEffect } from "./engine/HuePreservingToneEffect";
import { clamp, lerp, mulberry32 } from "./engine/random";
import type { World, WorldFactory } from "./engine/ThreeStage";
import { LOOK } from "./look";
import { FONT_FAMILY, makePanelTexture } from "./panelTextures";

const lin = (hex: string, k = 1) => new Color(hex).multiplyScalar(k);

// ---------- warning triangle (SDF outline + "!" + round halo) ----------
const alertMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // premultiplied "over" for the opaque red stroke, additive for the halo:
    // red stays red on top of cyan glass instead of adding up to pink
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    side: DoubleSide,
    uniforms: {
      uColor: { value: lin(COLORS.alertCore, LOOK.alertHDR) },
      uHalo: { value: LOOK.alertHalo },
      uHaloW: { value: LOOK.alertHaloWidth },
      uIntensity: { value: 1 },
      uUnder: { value: 1 },
    },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uHalo, uHaloW, uIntensity, uUnder;
      varying vec2 vP; // triangle of side ~1 centred at the origin; quad is 2×2
      float sdEqTri(vec2 p, float r) {
        const float k = 1.7320508;
        p.x = abs(p.x) - r;
        p.y = p.y + r / k;
        if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
        p.x -= clamp(p.x, -2.0 * r, 0.0);
        return -length(p) * sign(p.y);
      }
      float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
      void main() {
        vec2 p = vP;
        float tri = sdEqTri(p - vec2(0.0, -0.04), 0.46) - 0.04; // rounded corners
        float outline = abs(tri + 0.04) - 0.026;
        float bar = sdBox(p - vec2(0.0, 0.02), vec2(0.032, 0.14)) - 0.012;
        float dot = length(p - vec2(0.0, -0.2)) - 0.045;
        // separate underline with a clear gap below the base, a little wider than the triangle
        // (small triangles only; the main one has none, as in the reference)
        float under = sdBox(p - vec2(0.0, -0.45), vec2(0.52, 0.02));
        float d = min(outline, min(bar, dot));
        if (uUnder > 0.5) d = min(d, under);
        float aa = fwidth(d) * 1.1;
        float core = 1.0 - smoothstep(-aa, aa, d);
        // round halo around the outline only (never a filled patch)
        float halo = exp(-max(d, 0.0) / (uHaloW * 0.3));
        // inside the triangle the glow stays faint, so hot (defocused) alerts read as outlined
        // triangles that bloom, not as filled pink stickers
        halo *= mix(0.25, 1.0, smoothstep(-0.03, 0.0, tri));
        vec3 c = uColor * (core + halo * uHalo * (1.0 - core));
        float edge = smoothstep(1.0, 0.7, max(abs(p.x), abs(p.y))); // zero at the quad edges
        float k = clamp(uIntensity, 0.0, 1.0);
        // the halo also gets some coverage so it tints the cyan glass red instead of adding up to pink
        float cover = clamp(core + halo * uHalo * 2.5 * (1.0 - core), 0.0, 1.0);
        gl_FragColor = vec4(c * uIntensity * edge, cover * k * edge);
      }`,
  });

// ---------- camera path ----------
// Positions are interpolated in polar coordinates around the hero (angle + radius + height),
// so a key pair far to the side becomes an arc rather than a straight line.
const polar = (p: [number, number, number]) => ({ a: Math.atan2(p[0], p[2]), r: Math.hypot(p[0], p[2]), y: p[1] });

// Monotone cubic (Fritsch-Carlson) through (ts, vs): smooth speed through every key, no
// overshoot, so dense keys measured from the reference can be followed exactly.
const monotone = (ts: number[], vs: number[]) => {
  const n = ts.length;
  const d = ts.slice(1).map((t, i) => (vs[i + 1] - vs[i]) / (t - ts[i]));
  const m = ts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const al = m[i] / d[i], be = m[i + 1] / d[i], h = Math.hypot(al, be);
    if (h > 3) { m[i] = (3 * al * d[i]) / h; m[i + 1] = (3 * be * d[i]) / h; }
  }
  return (t: number) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0;
    while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    return h00 * vs[i] + h10 * h * m[i] + h01 * vs[i + 1] + h11 * h * m[i + 1];
  };
};

const pathCache = new WeakMap<CamKey[], ((t: number) => number)[]>();
const channels = (keys: CamKey[]) => {
  let c = pathCache.get(keys);
  if (!c) {
    const ts = keys.map((k) => k.t);
    const P = keys.map((k) => polar(k.pos));
    // unwrap the angle so the arc never jumps across ±π
    const ang = P.map((p) => p.a);
    for (let i = 1; i < ang.length; i++) while (ang[i] - ang[i - 1] > Math.PI) ang[i] -= 2 * Math.PI;
    c = [
      monotone(ts, ang),
      monotone(ts, P.map((p) => p.r)),
      monotone(ts, P.map((p) => p.y)),
      monotone(ts, keys.map((k) => k.target[0])),
      monotone(ts, keys.map((k) => k.target[1])),
      monotone(ts, keys.map((k) => k.target[2])),
      monotone(ts, keys.map((k) => k.roll)),
    ];
    pathCache.set(keys, c);
  }
  return c;
};

export const cameraAt = (keys: CamKey[], t: number) => {
  const [fa, fr, fy, tx, ty, tz, fRoll] = channels(keys);
  const ang = fa(t);
  const rad = fr(t);
  const pos = new Vector3(Math.sin(ang) * rad, fy(t), Math.cos(ang) * rad);
  const target = new Vector3(tx(t), ty(t), tz(t));
  let roll = fRoll(t);
  // gentle hand-held drift after the settle (whole sine cycles, deterministic)
  if (t > TIMING.settle) {
    const k = clamp((t - TIMING.settle) / 1.5);
    const w = (2 * Math.PI) / 9.7;
    pos.x += Math.sin(t * w) * TIMING.drift * k;
    pos.y += Math.sin(t * w * 1.3 + 1.1) * TIMING.drift * 0.66 * k;
    target.x += Math.sin(t * w * 0.8 + 0.4) * TIMING.drift * 0.8 * k;
    roll += Math.sin(t * w * 0.7) * 0.004 * k;
  }
  return { pos, target, roll };
};

type PanelSpec = { x: number; y: number; z: number; w: number; h: number; kind: PanelKind; yaw: number; pitch: number; hero?: boolean };

// ---------- world ----------
export const makeCyberWorld = (cameraKeys: CamKey[]): WorldFactory => async (renderer, { width, height }) => {
  const fps = FPS; // not useVideoConfig().fps: a <Still> reports fps 1
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false;
  renderer.setClearColor(lin(COLORS.bgDeep), 1);

  // font for the panel faces
  const ff = new FontFace(FONT_FAMILY, `url(${staticFile("fonts/JetBrainsMono-500.woff2")})`, { weight: "500" });
  await ff.load();
  document.fonts.add(ff);

  const rnd = mulberry32(SEED);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, width / height, 0.1, 200);

  // backdrop (deep navy gradient with a soft lift behind the hero)
  const backdrop = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTop: { value: lin(COLORS.bgTop) },
        uBottom: { value: lin(COLORS.bgBottom) },
        uDeep: { value: lin(COLORS.bgDeep) },
        uGlow: { value: LOOK.bgGlow },
        uAspect: { value: width / height },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uBottom, uDeep; uniform float uGlow, uAspect; varying vec2 vUv;
        void main() {
          vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
          vec2 d = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
          float r = length(d);
          c = mix(uDeep, c, 0.55 + 0.45 * exp(-r * r * 1.6));
          c += uBottom * uGlow * exp(-r * r * 3.0);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  scene.add(backdrop);

  // ---- panel specs ----
  const specs: PanelSpec[] = [];
  specs.push({ x: 0, y: 0, z: 0, w: HERO.w, h: HERO.h, kind: "alert", yaw: 0, pitch: 0, hero: true });
  HERO_NEIGHBOURS.forEach((n) => specs.push({ ...n, yaw: n.yaw ?? 0, pitch: 0 }));
  // field mix (reference: about one window in four carries red triangles)
  const kinds: PanelKind[] = ["alert", "alert", "alert", "code", "code", "code", "code", "plain", "plain", "plain", "plain", "folder", "ai", "codesheet"];
  const pick = () => kinds[Math.floor(rnd() * kinds.length)];
  const inRange = (r: [number, number]) => lerp(r[0], r[1], rnd());
  // glass panels must never cut through each other: push a clashing panel back in depth
  // (no extra random draws, so the seeded layout and textures stay the same)
  const clashes = (c: { x: number; y: number; z: number; w: number; h: number; yaw: number }) =>
    specs.some((o) => {
      const depth = (Math.abs(Math.sin(c.yaw)) * c.w + Math.abs(Math.sin(o.yaw)) * o.w) / 2 + 0.35;
      return Math.abs(c.x - o.x) < (c.w + o.w) / 2 && Math.abs(c.y - o.y) < (c.h + o.h) / 2 && Math.abs(c.z - o.z) < depth;
    });
  // keep every field panel clear of BOTH camera paths during the fast move (the old corridor
  // test only knew the Version 1 axis, so the Version 2 arc flew straight through a window)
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
  // Version 2 opening: keep the sight line from its camera to the hero clear, so the hero
  // can be seen from the first frame while the side field slides past
  const v2Cams = [0, 0.3, 0.6, 0.9, 1.2, 1.5].map((t) => cameraAt(CAMERA_V2, t).pos);
  const blocksV2 = (x: number, y: number, z: number, w: number, h: number) =>
    v2Cams.some((c) => {
      const p = new Vector3(x, y, z);
      const seg = new Vector3(0, 0, 0).sub(c);
      const u = clamp(p.clone().sub(c).dot(seg) / seg.lengthSq());
      if (u >= 0.95) return false; // u ≈ 0: the panel is at the camera itself, also refused
      const q = c.clone().addScaledVector(seg, u);
      return q.distanceTo(p) < Math.max(w, h) / 2 + 1.0 + 2.2 * (1 - u); // hero half-size at the far end
    });
  // true when a panel at depth z lies completely outside the final (Version 1 end) framing
  const endZ = CAMERA_V1[CAMERA_V1.length - 1].pos[2];
  const outsideFinal = (x: number, y: number, z: number, w: number, h: number, margin: number) => {
    const d = endZ - z;
    if (d <= 0.5) return true; // behind the final camera
    return Math.abs(x - FIELD.axis[0]) - w / 2 > 0.56 * d + margin || Math.abs(y - FIELD.axis[1]) - h / 2 > 0.315 * d + margin;
  };
  let guard = 0;
  while (specs.length < 1 + HERO_NEIGHBOURS.length + FIELD.count && guard++ < 5000) {
    const z = inRange(FIELD.z);
    const x = inRange(FIELD.x);
    const y = inRange(FIELD.y);
    const kind = pick();
    const tile = kind === "folder" || kind === "doc" || kind === "ai" || kind === "data";
    const w = tile ? lerp(1.4, 1.9, rnd()) : inRange(FIELD.width);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    // keep the whole panel off the Version 1 camera axis (FIELD.axis) so the camera never
    // passes through glass (that washes the whole frame out) and the hero shows at 0 s
    if (Math.abs(x - FIELD.axis[0]) < w / 2 + FIELD.corridor && Math.abs(y - FIELD.axis[1]) < h / 2 + FIELD.corridor * 0.8) continue;
    if (blocksV2(x, y, z, w, h)) continue;
    const cand = unclash({ x, y, z, w, h, yaw: (rnd() - 0.5) * 0.7, pitch: (rnd() - 0.5) * 0.24 });
    // move it up or down out of the way instead of re-rolling (keeps the seeded layout and textures)
    for (let k = 0; k < 16 && nearPath(cand); k++) cand.y += cand.y >= 0.5 ? 0.4 : -0.4;
    specs.push({ ...unclash(cand), kind });
  }
  // the "wall": windows around the hero at about its depth, filling the opening frame
  // (reference 0 s: ~18 windows, most the hero's size); they slide out of frame as the
  // camera pushes in, so they must sit outside the final framing
  let wallAdded = 0;
  guard = 0;
  while (wallAdded < FIELD.wallCount && guard++ < 5000) {
    const kind = pick();
    const tile = kind === "folder" || kind === "doc" || kind === "ai" || kind === "data";
    const w = tile ? lerp(1.5, 2.0, rnd()) : inRange(FIELD.wallWidth);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    const x = inRange(FIELD.wallX);
    const y = inRange(FIELD.wallY);
    const z = inRange(FIELD.wallZ);
    // outside the final frame at this depth (half-size 0.56 × distance by 0.315 × distance)
    if (!outsideFinal(x, y, z, w, h, 0.4)) continue;
    // no two wall windows overlapping much (keeps the dark gaps of the reference)
    if (specs.some((o) => Math.abs(o.z - z) < 2.5 && Math.abs(o.x - x) < (o.w + w) * 0.42 && Math.abs(o.y - y) < (o.h + h) * 0.42)) continue;
    specs.push({ x, y, z, w, h, kind, yaw: (rnd() - 0.5) * 0.3, pitch: (rnd() - 0.5) * 0.12 });
    wallAdded++;
  }
  // the "ring": windows between the hero and its final camera, just outside the final
  // framing; they fill the frame edges during the push (reference 1.0-1.8 s) and slide out
  let ringAdded = 0;
  guard = 0;
  while (ringAdded < FIELD.ringCount && guard++ < 5000) {
    // plain/code only: these stay half in frame at the end as blurred corner panels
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
    const tile = kind === "folder" || kind === "doc" || kind === "ai" || kind === "data";
    const w = tile ? lerp(1.4, 1.9, rnd()) : inRange(FIELD.sideWidth);
    const h = tile ? w * 1.05 : w / lerp(1.35, 1.7, rnd());
    const x = inRange(FIELD.sideX);
    const y = inRange(FIELD.y);
    const z = inRange(FIELD.sideZ);
    // stay outside the final framing (camera near z = 11, half-width ≈ 0.56 × distance) with a margin
    if (x - w / 2 < (11.5 - z) * 0.62 + 3.0) continue;
    // ...and outside the Version 1 opening frame (camera at z ≈ 35.8 on the axis), so only
    // the Version 2 arc ever sees this side field
    if (x - w / 2 < FIELD.axis[0] + 0.56 * (CAMERA_V1[0].pos[2] - z) + 0.5) continue;
    if (blocksV2(x, y, z, w, h)) continue;
    const cand = unclash({ x, y, z, w, h, yaw: (rnd() - 0.5) * 0.7, pitch: (rnd() - 0.5) * 0.24 });
    // move it up or down out of the way instead of re-rolling (keeps the seeded layout and textures)
    for (let k = 0; k < 16 && nearPath(cand); k++) cand.y += cand.y >= 0.5 ? 0.4 : -0.4;
    specs.push({ ...unclash(cand), kind });
    sideAdded++;
  }
  // far layer: behind the hero, but never inside the final framing
  let farAdded = 0;
  guard = 0;
  while (farAdded < FIELD.farCount && guard++ < 5000) {
    // no red alerts behind the hero: defocused they become stray pink blobs beside the AI tile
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


  // ---- textures: unique for the hand-placed panels, a small reused pool for the field ----
  const pool = new Map<string, CanvasTexture[]>();
  const poolTex = (kind: PanelKind, aspect: number) => {
    const key = kind;
    if (!pool.has(key)) pool.set(key, []);
    const list = pool.get(key)!;
    if (list.length < 4) {
      const t = makePanelTexture(kind, aspect, rnd, aniso);
      list.push(t);
      return t;
    }
    return list[Math.floor(rnd() * list.length)];
  };
  const textures: CanvasTexture[] = [];

  const alertMats: { mat: ShaderMaterial; main: boolean; phase: number; rate: number; boost: number }[] = [];
  const addAlert = (parent: Mesh, x: number, y: number, size: number, main: boolean, boost = 1) => {
    const mat = alertMaterial();
    mat.uniforms.uUnder.value = main ? 0 : 1;
    const m = new Mesh(new PlaneGeometry(2, 2), mat);
    m.scale.setScalar(size);
    m.position.set(x, y, 0.03);
    parent.add(m);
    alertMats.push({ mat, main, phase: rnd() * 100, rate: 0.25 + rnd() * 0.25, boost });
  };

  specs.forEach((s, idx) => {
    const aspect = s.w / s.h;
    const unique = idx <= HERO_NEIGHBOURS.length;
    const tex = unique ? makePanelTexture(s.kind, aspect, rnd, aniso) : poolTex(s.kind, s.kind === "codesheet" ? 1.3 : aspect > 1.2 ? 1.52 : 0.95);
    if (unique) textures.push(tex);
    const isSheet = s.kind === "codesheet";
    const isTile = s.kind === "folder" || s.kind === "doc" || s.kind === "ai" || s.kind === "data";
    const mat = new MeshBasicMaterial({
      map: tex,
      color: new Color(1, 1, 1).multiplyScalar(isSheet ? LOOK.codeGain : isTile ? LOOK.glassGain * LOOK.tileGain : LOOK.glassGain),
      transparent: true,
      depthWrite: true, // code sheets too: without depth, DOF reads them as infinitely far and blurs them into blocks
      alphaTest: isSheet ? 0.02 : 0.01, // sheets: the faint backing (alpha 0.05) must pass so the whole sheet writes depth
      side: DoubleSide,
    });
    if (!isSheet) {
      // the brightest cyan texels (panel rims) go above 1.0 so the bloom gives the glass its
      // soft bright edges; white icons, title bars and the glass body stay below the threshold
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uHot = { value: LOOK.rimHDR };
        sh.fragmentShader = sh.fragmentShader
          .replace("void main() {", "uniform float uHot;\nvoid main() {")
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            float hotL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            float hot = smoothstep(0.55, 0.8, hotL) * (1.0 - smoothstep(0.45, 0.75, diffuseColor.r));
            diffuseColor.rgb *= 1.0 + (uHot - 1.0) * hot;`,
          );
      };
    }
    const mesh = new Mesh(new PlaneGeometry(s.w, s.h), mat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.rotation.set(s.pitch, s.yaw, 0);
    scene.add(mesh);
    if (s.hero) {
      HERO_ALERTS.forEach(([x, y, size], i) => addAlert(mesh, x, y - 0.18, size, i === 0));
    } else if (s.kind === "alert") {
      const th = Math.min(s.h * 0.1, s.w * 0.062);
      const bodyH = s.h - th;
      addAlert(mesh, 0, -th / 2, Math.min(s.w, bodyH) * 0.42, false, unique && s.z > 10 ? LOOK.flybyAlertBoost : s.z > 10 || (s.x > 9 && s.z > -5) ? LOOK.fieldAlertBoost : 1);
      alertMats[alertMats.length - 1].mat.uniforms.uUnder.value = 0; // big field triangle: no underline
      // (no small triangles on fly-through windows: defocused they read as clusters of red dots)
      const smalls = Math.floor(rnd() * 5);
      for (let k = 0; k < smalls; k++) {
        rnd(); // keep the seeded sequence (and so every later texture) unchanged
        rnd();
      }
    }
  });

  // ---- post: motion-blur render → DOF → bloom → tone mapping → grain/dither → SMAA ----
  const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 0 } /* MSAA breaks the depth blit DOF needs under ANGLE; SMAA below instead */);
  const accum = new AccumRenderPass(scene, camera);
  composer.addPass(accum);
  const dbScale = (height * renderer.getPixelRatio()) / 1080; // keep blur sizes resolution-independent
  const dof = new DepthOfFieldEffect(camera, { focusDistance: 12, focusRange: LOOK.dof.focusRange, bokehScale: LOOK.dof.bokehScale * dbScale });
  const bloom = new BloomEffect({
    mipmapBlur: true,
    intensity: LOOK.bloom.intensity,
    luminanceThreshold: LOOK.bloom.threshold,
    luminanceSmoothing: LOOK.bloom.smoothing,
    radius: LOOK.bloom.radius,
    levels: LOOK.bloom.levels,
  });
  const tone =
    LOOK.toneMapping === "HUE_PRESERVING"
      ? new HuePreservingToneEffect({ exposure: LOOK.exposure, ...LOOK.tone })
      : new ToneMappingEffect({ mode: ToneMappingMode[LOOK.toneMapping] });
  renderer.toneMappingExposure = LOOK.exposure;
  const grain = new GrainDitherEffect(LOOK.grain);
  // focus on a plane (view depth), like a real lens, not on a sphere around the camera:
  // with radial distance the hero's own corners and the code columns beside it fall out of focus
  dof.cocMaterial.fragmentShader = dof.cocMaterial.fragmentShader.replace("#define getDistance(viewPosition) length(viewPosition)", "#define getDistance(viewPosition) (-viewPosition.z)");
  dof.cocMaterial.needsUpdate = true;
  composer.addPass(new EffectPass(camera, dof));
  const vignette = LOOK.vignette > 0 ? [new VignetteEffect({ darkness: LOOK.vignette, offset: 0.3 })] : [];
  composer.addPass(new EffectPass(camera, bloom, ...vignette, tone, grain));
  // SMAA loads its lookup images asynchronously: wait for them, or a cold-start frame
  // would render without anti-aliasing and differ from the same frame in a full render.
  const smaa = new SMAAEffect({ preset: SMAAPreset.ULTRA });
  await new Promise<void>((resolve) => {
    const w = smaa as unknown as { weightsMaterial: { searchTexture: unknown; areaTexture: unknown } };
    if (w.weightsMaterial.searchTexture && w.weightsMaterial.areaTexture) resolve();
    else (smaa as unknown as { addEventListener: (t: string, f: () => void) => void }).addEventListener("load", () => resolve());
  });
  composer.addPass(new EffectPass(camera, smaa));
  void Vector2;

  const placeCamera = (t: number) => {
    const c = cameraAt(cameraKeys, t);
    camera.position.copy(c.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.target);
    camera.rotateZ(c.roll);
    camera.updateMatrixWorld();
    return c;
  };

  const renderFrame = (frame: number) => {
    const t = frame / fps;

    // alerts: the main hero triangle pulses slowly; the small ones flicker at different times
    alertMats.forEach((a) => {
      let v: number;
      if (a.main) {
        v = 0.78 + 0.22 * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / TIMING.mainPulsePeriod));
      } else {
        const x = (t + a.phase) * a.rate;
        const cell = Math.floor(x);
        const h = mulberry32(cell * 7919 + Math.floor(a.phase * 1000))();
        const f = x - cell;
        // short blink (about 0.3-0.5 s) that goes fully off, never a long grey ghost outline
        const off = h < 0.35 ? Math.sin(Math.PI * clamp((f - 0.45) / 0.12)) : 0;
        v = 1 - off;
      }
      a.mat.uniforms.uIntensity.value = v * a.boost;
    });

    // camera + motion blur sub-frames
    const c = placeCamera(t);
    const dt = 1 / fps;
    const p2 = cameraAt(cameraKeys, t + dt * 0.5).pos;
    const p1 = cameraAt(cameraKeys, t - dt * 0.5).pos;
    const speed = p2.distanceTo(p1); // world units per frame
    if (speed > LOOK.motionBlur.minSpeed) {
      const n = LOOK.motionBlur.samples;
      accum.subframes = Array.from({ length: n }, (_, i) => () => {
        placeCamera(t + (i / (n - 1) - 0.5) * LOOK.motionBlur.shutter * dt);
      });
    } else {
      accum.subframes = [];
    }
    accum.center = () => placeCamera(t);

    // focus on the hero window
    // view depth of the hero plane (z = 0) along the camera axis
    const fwd = new Vector3();
    camera.getWorldDirection(fwd);
    dof.cocMaterial.focusDistance = new Vector3(0, 0, 0).sub(c.pos).dot(fwd);
    dof.cocMaterial.focusRange = LOOK.dof.focusRange;

    grain.setFrame(frame);
    composer.render(0);
  };

  void DURATION_IN_FRAMES;
  const dispose = () => {
    composer.dispose();
    textures.forEach((t) => t.dispose());
    pool.forEach((l) => l.forEach((t) => t.dispose()));
  };
  const world: World = { renderFrame, dispose };
  return world;
};
