import { Environment, Lightformer, MeshTransmissionMaterial } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer as PPComposer, SMAAEffect, SMAAPreset, ToneMappingMode } from "postprocessing";
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BackSide,
  CanvasTexture,
  Color,
  CustomBlending,
  Frustum,
  Group,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Sphere,
  Texture,
  Uniform,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { CamKey, FOV, FPS, HERO_ALERTS, SEED, TIMING } from "../config";
import { cameraAt } from "../CyberWorld";
import { GrainDitherEffect } from "../engine/GrainDitherEffect";
import { HuePreservingToneEffect } from "../engine/HuePreservingToneEffect";
import { clamp, lerp, mulberry32 } from "../engine/random";
import { DofUnit, L_BACK, LayeredDofPass } from "./LayeredDofPass";
import { tileTexture, windowTexture } from "./contentTextures";
import { ExposureEffect } from "./effects";
import { bodyGradient, coatMaterial, patchTransmissionLod, slabDims, slabGeometry } from "./glass";
import { buildLayout, isTile, PanelSpec } from "./layout";
import { COLORS2, LOOK2 } from "./look2";
import { codeColumnTexture, heroUITexture, loadFontsV2 } from "./textures";
import { glyphMaterial, makeWarningGlyph } from "./warningGlyph";

// Render layers: 0 = main view, 1 = "behind the glass" buffer (backdrop + code columns),
// 2 = buffer for the near fly-through windows (everything except those windows).
const L_B1 = 1;
const L_B2 = 2;
// buffer seen through the hero glass only: B1 + the DATA tile that sits behind the hero
const L_B3 = 22;

export type LookOverrides = Partial<{ tone: typeof LOOK2.tone; hdri: typeof LOOK2.hdri; exposure: number }>;

type AlertRec = { mats: [ShaderMaterial, number][]; main: boolean; flicker: boolean; base: number; phase: number; rate: number; boost: number };

// All face textures are premultiplied (./assets convention): ONE / ONE_MINUS_SRC_ALPHA "over".
const premultMat = (map: Texture, gain = 1, opacity = 1) => {
  return new MeshBasicMaterial({
    map,
    color: new Color(gain * opacity, gain * opacity, gain * opacity),
    opacity,
    transparent: false, // stays in the opaque list: written before the glass that samples the buffers
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    premultipliedAlpha: false,
    depthWrite: true,
    alphaTest: 0.02,
    toneMapped: false,
    fog: false,
  });
};


// Gaussian-blurred copy of a premultiplied, vertically tiling canvas texture (tiles above and
// below are drawn too, so the blur wraps and scrolling stays seamless).
const blurredCopy = (src: Texture, px: number, glowPx = 0, glowA = 0) => {
  if (px < 0.35 && glowA <= 0) return src;
  const im = src.image as HTMLCanvasElement;
  const W = im.width;
  const H = im.height;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  if (glowA > 0) {
    // soft glow under the text (the reference's code reads as glowing, not as crisp IDE text)
    g.filter = `blur(${glowPx.toFixed(2)}px)`;
    g.globalAlpha = glowA;
    for (const dy of [-H, 0, H]) g.drawImage(im, 0, dy);
    g.globalAlpha = 1;
  }
  g.filter = px >= 0.35 ? `blur(${px.toFixed(2)}px)` : "none";
  for (const dy of [-H, 0, H]) g.drawImage(im, 0, dy);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.premultiplyAlpha = true;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  src.dispose();
  return t;
};

// code layer 0: hand-placed around and behind the hero (x, y, z, w, h). Two columns sit behind
// the hero glass (lower right, as in the reference) and show through the frosted transmission.
const CODE_L0: { x: number; y: number; z: number; w: number; h: number; behindGlass?: boolean }[] = [
  { x: 1.9, y: -1.05, z: -0.75, w: 2.6, h: 2.4, behindGlass: true },
  { x: -1.7, y: 0.2, z: -0.95, w: 2.0, h: 2.6, behindGlass: true },
  { x: -1.9, y: 3.25, z: -0.7, w: 3.0, h: 1.5 },
  { x: 1.9, y: 3.3, z: -0.8, w: 2.8, h: 1.4 },
  { x: 2.1, y: -3.35, z: -0.85, w: 3.0, h: 1.5 },
  { x: 6.25, y: 1.0, z: -1.1, w: 1.1, h: 3.2 },
];

const setLayers = (o: Object3D, layers: number[]) => {
  o.layers.disableAll();
  layers.forEach((l) => o.layers.enable(l));
};
const layersForTier = (tier: PanelSpec["tier"]) => (tier === "near" ? [0] : [0, L_B2]);

// ---------------- world (everything except the glass slabs themselves) ----------------
export type World = {
  extras: Map<number, Group>; // per panel: UI/content plane, warnings, front coat
  code: Group;
  codeCols: { tex: Texture; speed: number; base: number }[];
  alerts: AlertRec[];
  backdrop: Mesh;
  sweep: Uniform<number>;
  coats: ShaderMaterial[];
};

export const buildWorld = (layout: PanelSpec[], ppu: (d: number) => number, maxTex: number, bufH: number): World => {
  const rnd = mulberry32(SEED + 101);
  const cap = (v: number, c = maxTex) => Math.max(16, Math.min(c, Math.round(v)));
  const sweep = new Uniform(0);
  const extras = new Map<number, Group>();
  const alerts: AlertRec[] = [];
  const coats: ShaderMaterial[] = [];
  const dFinal = 10.5;

  // `size` is the old layout's triangle size: triangle width 0.92 × size, triangle box centre
  // 0.093 × size above the anchor (same placement as the old SDF triangles)
  // kinds: the hero's main triangle, its small ones (underline, soft glow, flicker), and the big
  // triangles of the fly-through windows (no "!": defocused, a blurred "!" became a bow-tie blob;
  // lower emissive so the blur never clips to a white-pink fill)
  // kinds: the hero's main triangle, its small ones (underline, flicker), and the big triangles of
  // the fly-through windows (same glyph; they blur together with their host panel).
  const addAlert = (parent: Group, x: number, y: number, size: number, z: number, kind: "main" | "small" | "field", boost: number, d: number, layers: number[]) => {
    const main = kind === "main";
    const tri = 0.92 * size;
    const triPx = tri * ppu(d);
    const G = LOOK2.glyph;
    const strokeRatio = (triPx < 40 ? 0.085 : triPx < 80 ? 0.075 : 0.07) * (kind === "field" ? G.fieldStroke : G.stroke);
    const gl = makeWarningGlyph(tri, triPx, kind !== "main", { strokeRatio, exclamation: true, haloFrac: kind === "field" ? G.fieldHaloFrac : G.haloFrac });
    const look = kind === "field" ? G.fieldLook : G.look;
    const base = kind === "main" ? LOOK2.alertHDR : kind === "small" ? LOOK2.alertSmall : LOOK2.alertField;
    const mat = glyphMaterial(gl.map, gl.halo, look);
    const geo = new PlaneGeometry(gl.planeW, gl.planeH);
    const m = new Mesh(geo, mat);
    m.position.set(x + gl.dx, y + 0.093 * size + gl.dy, z);
    m.renderOrder = 6;
    // hero icons: their own (capped) depth-of-field unit; field icons blur with their panel
    m.userData.alert = kind !== "field";
    m.userData.pt = () => gl.pt(COLORS2.alert);
    parent.add(m);
    const mats: [ShaderMaterial, number][] = [[mat, 1]];
    if (layers.includes(L_B2)) {
      // seen through the near fly-through glass (buffer B2) the warning runs hotter, so its red
      // still wins over that glass's own cyan glow instead of turning into a faint pink ghost
      setLayers(m, layers.filter((l) => l !== L_B2));
      const mat2 = glyphMaterial(gl.map, gl.halo, look);
      const m2 = new Mesh(geo, mat2);
      m2.position.copy(m.position);
      m2.renderOrder = 6;
      m2.userData.alert = m.userData.alert;
      setLayers(m2, [L_B2]);
      parent.add(m2);
      mats.push([mat2, LOOK2.alertThroughGlass]);
    } else setLayers(m, layers);
    alerts.push({ mats, main, flicker: kind === "small", base, phase: rnd() * 100, rate: 0.25 + rnd() * 0.25, boost });
  };

  layout.forEach((s) => {
    if (s.tier === "code") return;
    const g = new Group();
    const layers = layersForTier(s.tier);
    // content (UI, warnings) of every panel is visible in the near-glass buffer, so a near window
    // shows the warnings of another near window behind it instead of cutting them off
    const contentLayers = s.kind === "data" ? [0, L_B2, L_B3] : [0, L_B2];
    const { depth } = slabDims(s.w);
    const zIn = depth * 0.2; // just behind the front face (front face at depth / 2)
    const near = s.tier === "near";
    // on-screen size at the closest framing that matters (final camera for hero/mid; for
    // the fly-through windows a typical fly-by distance, they are defocused there anyway)
    const d = s.tier === "hero" || s.tier === "mid" ? Math.max(2, dFinal - s.z) : near ? 6 : Math.max(4, dFinal - s.z);
    const k = s.tier === "hero" || s.tier === "mid" ? 2 : 1;
    const wPx = cap(s.w * ppu(d) * k, s.tier === "hero" ? maxTex : 2048);
    const hPx = cap((wPx * s.h) / s.w, maxTex);
    let tex: Texture | null = null;
    if (s.hero) tex = heroUITexture(wPx, hPx);
    else if (isTile(s.kind)) tex = tileTexture(s.kind, wPx, hPx);
    else tex = windowTexture(s.kind, wPx, hPx, rnd, s.tier === "near");
    const content = new Mesh(new PlaneGeometry(s.w, s.h), premultMat(tex, s.hero ? 1.0 : isTile(s.kind) ? 1.15 : 0.95));
    content.position.z = zIn;
    content.renderOrder = 5;
    setLayers(content, contentLayers);
    g.add(content);
    if (s.hero) {
      HERO_ALERTS.forEach(([x, y, size], i) =>
        addAlert(g, x, y - 0.18, size, zIn + 0.002, i === 0 ? "main" : "small", 1, dFinal, contentLayers),
      );
    } else if (s.kind === "alert") {
      const th = Math.min(s.h * 0.1, s.w * 0.062);
      const bodyH = s.h - th;
      const size = Math.min(s.w, bodyH) * 0.42;
      const boost = s.flyby ? LOOK2.flybyBoost : 1;
      addAlert(g, 0, -th / 2, size, zIn + 0.002, "field", boost, s.flyby ? 4 : d, contentLayers);
    }
    const coat = coatMaterial(s.w, s.h, s.tier === "hero" ? 1 : s.tier === "mid" ? 0.9 : 0.8);
    coat.uniforms.uSweepPos = sweep;
    coats.push(coat);
    const cm = new Mesh(slabGeometry(s.w, s.h), coat);
    cm.renderOrder = 10;
    setLayers(cm, s.kind === "data" ? [...layers, L_B3] : layers);
    g.add(cm);
    extras.set(s.id, g);
  });

  // ---- code columns: 3 depth layers (behind/around the hero, mid, far), seeded ----
  // Each layer is pre-blurred in its texture (a real Gaussian, scaled with the drawing buffer)
  // and every plane writes depth over its whole area, so the DOF sees one clean depth per
  // column: no multi-tap ghost copies of sharp glyphs. Columns fade out at top and bottom and
  // never overlap on screen in the final framing.
  const code = new Group();
  const codeCols: World["codeCols"] = [];
  const crnd = mulberry32(SEED + 303);
  type Col = { x: number; y: number; z: number; w: number; h: number; layer: number; behindGlass?: boolean };
  const cols: Col[] = [...CODE_L0.map((c) => ({ ...c, layer: 0 }))];
  // screen rectangle in the final framing (V1 end camera), in tan units
  const endCam = [0.16, 0, 10.5] as const;
  const scr = (c: { x: number; y: number; z: number; w: number; h: number }) => {
    const d = endCam[2] - c.z;
    return { x0: (c.x - c.w / 2 - endCam[0]) / d, x1: (c.x + c.w / 2 - endCam[0]) / d, y0: (c.y - c.h / 2) / d, y1: (c.y + c.h / 2) / d };
  };
  const HX = 0.5606;
  const HY = 0.3153;
  // what code may not sit behind in the final framing (it would read as clutter through the tiles)
  const blockers = layout
    .filter((s) => s.tier === "mid" || s.tier === "hero")
    .map((s) => (s.hero ? { ...scr(s), y1: scr(s).y1 } : scr(s)));
  const ov = (a: ReturnType<typeof scr>, b: ReturnType<typeof scr>, m: number) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
  for (let li = 1; li < LOOK2.codeLayers.length; li++) {
    const L = LOOK2.codeLayers[li];
    let added = 0;
    let guard = 0;
    while (added < L.count && guard++ < 6000) {
      const w = lerp(L.w[0], L.w[1], crnd());
      const h = lerp(L.h[0], L.h[1], crnd());
      const x = lerp(L.x[0], L.x[1], crnd());
      const y = lerp(L.y[0], L.y[1], crnd());
      const z = lerp(L.z[0], L.z[1], crnd());
      const c = { x, y, z, w, h, layer: li };
      const r = scr(c);
      // same layer: keep a gap of about one column width in the world
      if (cols.some((o) => o.layer === li && Math.abs(o.x - x) < (o.w + w) / 2 + w * 0.6 && Math.abs(o.y - y) < (o.h + h) / 2 + 0.6)) continue;
      const inFrame = r.x1 > -HX && r.x0 < HX && r.y1 > -HY && r.y0 < HY;
      if (inFrame) {
        // no cut-off fragments at the frame edge: mostly inside, or not in the final frame at all
        const fx = (Math.min(r.x1, HX) - Math.max(r.x0, -HX)) / (r.x1 - r.x0);
        if (fx < 0.6) continue;
        // no overlaps with other code (any layer) or behind the tiles in the final framing
        // (the soft far layer may pass behind the sharper layers and the glass: that reads as depth)
        if (cols.some((o) => (li < 2 || o.layer === li) && ov(scr(o), r, 0.01))) continue;
        if (li < 2 && blockers.some((b) => ov(b, r, 0.0))) continue;
      }
      cols.push(c);
      added++;
    }
  }
  const fade = (() => {
    const cv = document.createElement("canvas");
    cv.width = 4;
    cv.height = 256;
    const g = cv.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#000");
    gr.addColorStop(0.16, "#fff");
    gr.addColorStop(0.84, "#fff");
    gr.addColorStop(1, "#000");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    const t = new CanvasTexture(cv);
    t.needsUpdate = true;
    return t;
  })();
  cols.forEach((c, i) => {
    const L = LOOK2.codeLayers[c.layer];
    const d = dFinal - c.z;
    const k = c.layer === 0 ? 2 : 1.25;
    const wPx = cap(c.w * ppu(d) * k, 2048);
    const hPx = cap((wPx * c.h) / c.w, 4096);
    // columns that are only ever seen through the hero's frosted glass: bigger, brighter glyphs,
    // so they survive the frost blur and read at roughly a third of the glass contrast
    const glass = c.behindGlass ? LOOK2.codeBehindGlass : null;
    const glyph = (glass ? glass.glyph : L.glyph) * (bufH / 1080) * (wPx / Math.max(1, c.w * ppu(d)));
    const sharp = codeColumnTexture(SEED * 13 + i * 7 + 1, wPx, hPx, Math.max(5, glyph), Math.max(1, Math.round(c.w / L.colW)), L.density);
    const pxScale = (bufH / 1080) * (wPx / Math.max(1, c.w * ppu(d)));
    const tex = blurredCopy(sharp, L.preBlur * pxScale, LOOK2.codeGlow.px * pxScale, LOOK2.codeGlow.alpha);
    // per-column opacity 0.35–1.0 (scaled by the layer's), for depth variety
    const op = Math.min(1, L.opacity * lerp(0.55, 1.25, crnd()));
    const mat = premultMat(tex, glass ? glass.gain : L.gain, glass ? L.opacity : op);
    mat.alphaMap = fade;
    // code is emissive text blended over what is behind it; it writes no depth (the layered
    // depth of field sorts it by its own depth, so it needs none)
    mat.alphaTest = 0;
    mat.transparent = true;
    mat.depthWrite = false;
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_fragment>", "diffuseColor *= texture2D( alphaMap, vAlphaMapUv ).g;");
    };
    mat.customProgramCacheKey = () => "code-fade";
    const m = new Mesh(new PlaneGeometry(c.w, c.h), mat);
    m.position.set(c.x, c.y, c.z);
    m.renderOrder = 4 - c.layer; // far layers first, nearer ones blend over them
    // only the near-hero layer shows through the frosted glass (the ref's hero shows a little code
    // in its lower right, not a busy stack of every layer)
    setLayers(m, c.layer === 0 ? [0, L_B1, L_B2, L_B3] : [0, L_B2]);
    code.add(m);
    codeCols.push({ tex, speed: LOOK2.codeScroll * (0.7 + 0.6 * crnd()), base: crnd() });
  });

  // ---- backdrop: deep navy gradient + haze, behind everything (dithered in post) ----
  const top = new Color(COLORS2.bgTop);
  const bottom = new Color(COLORS2.bgBottom);
  const backdrop = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uTop: new Uniform(top), uBottom: new Uniform(bottom) },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uBottom; varying vec2 vUv;
        void main() {
          vec3 c = mix(uBottom, uTop, smoothstep(0.1, 1.0, vUv.y));
          vec2 d = vec2((vUv.x - 0.5) * 1.78, vUv.y - 0.42);
          c += vec3(0.004, 0.014, 0.050) * exp(-dot(d, d) * 0.7); // deep navy-blue haze in the gaps // soft cyan-teal haze behind the hero (lifts the gaps like the ref)
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  setLayers(backdrop, [0, L_B1, L_B2, L_B3]);
  return { extras, code, codeCols, alerts, backdrop, sweep, coats };
};

// warnings (pulse / flicker) and code scroll for a time: shared by the raster and the path tracer
export const applyFrameState = (world: World, t: number, cameraKeys?: CamKey[]) => {
  void cameraKeys;
  world.alerts.forEach((a) => {
    let v: number;
    if (a.main) {
      v = 0.8 + 0.2 * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / TIMING.mainPulsePeriod));
    } else if (!a.flicker || t < TIMING.settle + 0.4) {
      v = 1; // every warning is fully on through the fly-in (no half-faded ghost at 1 s)
    } else {
      const x = (t + a.phase) * a.rate;
      const cell = Math.floor(x);
      const h = mulberry32(cell * 7919 + Math.floor(a.phase * 1000))();
      const f = x - cell;
      const off = h < 0.35 ? Math.sin(Math.PI * clamp((f - 0.45) / 0.12)) : 0;
      v = 1 - off;
    }
    const k = a.base * a.boost * v;
    a.mats.forEach(([m, mul]) => {
      m.uniforms.uGain.value = k * mul;
      m.uniforms.uOpacity.value = clamp(v);
    });
  });
  world.codeCols.forEach((c) => {
    c.tex.offset.y = (c.base - t * c.speed) % 1;
  });
};

// ---------------- glass slab (drei MeshTransmissionMaterial) ----------------
const GlassSlab: React.FC<{
  s: PanelSpec;
  extras: Group;
  b1: Texture;
  b3: Texture;
  b2: Texture;
  lod: Record<"hero" | "mid" | "cheap" | "near", Uniform<number>>;
  roots: Map<number, Object3D>;
}> = React.memo(({ s, extras, b1, b2, b3, lod, roots }) => {
  const geo = slabGeometry(s.w, s.h);
  const hq = s.tier === "hero" || s.tier === "mid";
  const P = LOOK2.mtm;
  const lodU = s.tier === "hero" ? lod.hero : s.tier === "mid" ? lod.mid : s.tier === "near" ? lod.near : lod.cheap;
  const meshRef = useCallback(
    (m: Mesh | null) => m && setLayers(m, s.kind === "data" ? [...layersForTier(s.tier), L_B3] : layersForTier(s.tier)),
    [s.tier, s.kind],
  );
  const matRef = useCallback(
    (m: unknown) => {
      if (m) patchTransmissionLod(m as never, lodU);
    },
    [lodU],
  );
  const emi = s.tier === "hero" ? LOOK2.emissive.hero : s.tier === "mid" ? LOOK2.emissive.mid : s.tier === "near" ? (s.unique ? LOOK2.emissive.near : LOOK2.emissive.flythrough) : LOOK2.emissive.far;
  return (
    <group
      position={[s.x, s.y, s.z]}
      rotation={[s.pitch, s.yaw, 0]}
      ref={(g) => {
        if (g) roots.set(s.id, g);
      }}
    >
      <mesh ref={meshRef} geometry={geo} renderOrder={0}>
        <MeshTransmissionMaterial
          ref={matRef}
          buffer={s.hero ? b3 : s.tier === "near" ? b2 : b1}
          resolution={1}
          backsideResolution={1}
          backside={false}
          side={BackSide}
          transmission={hq ? P.transmission : LOOK2.far.transmission}
          thickness={hq ? P.thickness : LOOK2.far.thickness}
          roughness={s.tier === "hero" ? P.heroRoughness : hq ? P.roughness : LOOK2.far.roughness}
          ior={P.ior}
          chromaticAberration={hq ? P.chromaticAberration : 0}
          anisotropicBlur={P.anisotropicBlur}
          distortion={0}
          distortionScale={0}
          temporalDistortion={0}
          samples={hq ? P.samples : 3}
          color={hq ? COLORS2.glass : LOOK2.far.color}
          attenuationColor={COLORS2.attenuation}
          attenuationDistance={hq ? P.attenuationDistance : LOOK2.far.attenuationDistance}
          emissive={COLORS2.glassEmissive}
          emissiveMap={bodyGradient()}
          emissiveIntensity={emi}
          toneMapped={false}
        />
      </mesh>
      <primitive object={extras} />
    </group>
  );
});
GlassSlab.displayName = "GlassSlab";

// ---------------- post ----------------
const Post: React.FC<{
  accum: LayeredDofPass;
  smaaRef: React.RefObject<SMAAEffect | null>;
  composerRef: React.RefObject<PPComposer | null>;
  grain: GrainDitherEffect;
  look: Required<LookOverrides>;
  exposure: ExposureEffect;
}> = React.memo(({ accum, smaaRef, composerRef, grain, look, exposure }) => {
  const renderPass = useCallback(() => accum, [accum]);
  const hue = useMemo(() => new HuePreservingToneEffect({ exposure: 1, knee: 0.6, white: 0.7, whiteStart: 4, whiteEnd: 20 }), []);
  return (
    <EffectComposer ref={composerRef} multisampling={0} frameBufferType={HalfFloatType} renderPass={renderPass}>
      <N8AO
        halfRes
        aoRadius={LOOK2.ao.radius}
        intensity={LOOK2.ao.intensity}
        distanceFalloff={LOOK2.ao.distanceFalloff}
        aoSamples={LOOK2.ao.samples}
        denoiseSamples={4}
        denoiseRadius={8}
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={LOOK2.bloom.threshold}
        luminanceSmoothing={LOOK2.bloom.smoothing}
        intensity={LOOK2.bloom.intensity}
        radius={LOOK2.bloom.radius}
        levels={LOOK2.bloom.levels}
      />
      <primitive object={exposure} />
      {look.tone === "HUE" ? <primitive object={hue} /> : <ToneMapping mode={ToneMappingMode[look.tone]} />}
      <Vignette offset={LOOK2.vignette.offset} darkness={LOOK2.vignette.darkness} />
      <SMAA ref={smaaRef} preset={SMAAPreset.ULTRA} />
      <primitive object={grain} />
    </EffectComposer>
  );
});
Post.displayName = "Post";

// ---------------- scene ----------------
const SceneV2: React.FC<{ cameraKeys: CamKey[]; frame: number; look: Required<LookOverrides> }> = ({ cameraKeys, frame, look }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  const dpr = gl.getPixelRatio();
  const bufW = Math.round(size.width * dpr);
  const bufH = Math.round(size.height * dpr);
  const layout = useMemo(() => buildLayout(), []);
  const ppu = useCallback((d: number) => bufH / (2 * Math.tan((FOV * Math.PI) / 360) * d), [bufH]);
  const maxTex = Math.min(gl.capabilities.maxTextureSize, 8192);
  const world = useMemo(() => buildWorld(layout, ppu, maxTex, bufH), [layout, ppu, maxTex, bufH]);

  // shared transmission buffers (mipmapped; the glass reads them at an explicit LOD)
  const { b1, b2, b3, lod } = useMemo(() => {
    const mk = (w: number, h: number) =>
      new WebGLRenderTarget(Math.max(16, w), Math.max(16, h), {
        type: HalfFloatType,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        depthBuffer: true,
      });
    const B1 = mk(Math.round(bufW / 2), Math.round(bufH / 2));
    const B2 = mk(Math.round(bufW / 2), Math.round(bufH / 2));
    const B3 = mk(Math.round(bufW / 2), Math.round(bufH / 2));
    const l = (frac: number, w: number) => new Uniform(Math.log2(Math.max(1, frac * w * 2)));
    return {
      b1: B1,
      b2: B2,
      b3: B3,
      lod: {
        hero: l(LOOK2.frost.hero, B1.width),
        mid: l(LOOK2.frost.mid, B1.width),
        cheap: l(LOOK2.frost.mid * 1.4, B1.width),
        near: l(LOOK2.frost.mid * 0.4, B2.width),
      },
    };
  }, [bufW, bufH]);

  const nearSpheres = useMemo(
    () =>
      layout
        .filter((s) => s.tier === "near")
        .map((s) => new Sphere(new Vector3(s.x, s.y, s.z), Math.hypot(s.w, s.h) / 2)),
    [layout],
  );
  const accum = useMemo(() => new LayeredDofPass(scene, camera, LOOK2.dof), [scene, camera]);
  accum.pxScale = bufH / 1080;
  const roots = useMemo(() => new Map<number, Object3D>(), []);
  const smaaRef = useRef<SMAAEffect | null>(null);
  const composerRef = useRef<PPComposer | null>(null);
  const grain = useMemo(() => new GrainDitherEffect(LOOK2.grain), []);
  const exposure = useMemo(() => new ExposureEffect(look.exposure, LOOK2.grade), [look.exposure]);

  // camera placement for a time (sub-frames of the motion blur use it too)
  const place = useCallback(
    (t: number) => {
      const c = cameraAt(cameraKeys, t);
      camera.position.copy(c.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(c.target);
      camera.rotateZ(c.roll);
      camera.updateMatrixWorld();
      // glass highlight sweep follows the camera's push and drift
      world.sweep.value = 7.5 - 9.0 * (12.2 - c.pos.z) + 25 * (c.pos.x - 0.16) + 12 * c.pos.y;
    },
    [camera, cameraKeys, world],
  );
  const prepare = useCallback(
    (renderer: WebGLRenderer) => {
      const mask = camera.layers.mask;
      camera.layers.set(L_B1);
      renderer.setRenderTarget(b1);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      camera.layers.set(L_B3);
      renderer.setRenderTarget(b3);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      const fr = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (nearSpheres.some((sp) => fr.intersectsSphere(sp))) {
        camera.layers.set(L_B2);
        renderer.setRenderTarget(b2);
        renderer.clear(true, true, false);
        renderer.render(scene, camera);
      }
      camera.layers.mask = mask;
    },
    [b1, b2, b3, camera, scene, nearSpheres],
  );
  accum.place = place;
  accum.prepare = prepare;
  // focus: view depth of the hero plane (z = 0) for the current camera
  accum.focus = () => {
    const fwd = new Vector3();
    camera.getWorldDirection(fwd);
    return new Vector3(0, 0, 0).sub(camera.position).dot(fwd);
  };
  // depth-of-field units: each panel (glass + content + coat), its warnings, each code column
  const collectUnits = () => {
    const units: DofUnit[] = [];
    const add = (meshes: Object3D[], center: Vector3, kind: DofUnit["kind"]) => {
      if (meshes.length) units.push({ meshes, masks: meshes.map((m) => m.layers.mask), center, kind });
    };
    layout.forEach((s) => {
      if (s.tier === "code") return;
      const root = roots.get(s.id);
      if (!root) return;
      const body: Object3D[] = [];
      const alerts: Object3D[] = [];
      root.traverse((o) => {
        if (!(o as Mesh).isMesh) return;
        (o.userData.alert ? alerts : body).push(o);
      });
      const c = new Vector3(s.x, s.y, s.z);
      add(body, c, "body");
      add(alerts, c, "alert");
    });
    world.code.children.forEach((m) => add([m], m.position.clone(), "body"));
    world.backdrop.layers.enable(L_BACK);
    return units;
  };

  // ---- everything that changes per frame, from the frame number only ----
  useLayoutEffect(() => {
    const fps = FPS;
    const t = frame / fps;
    const dt = 1 / fps;
    const p2 = cameraAt(cameraKeys, t + dt * 0.5).pos;
    const p1 = cameraAt(cameraKeys, t - dt * 0.5).pos;
    const mb = LOOK2.motionBlur;
    accum.centerTime = t;
    accum.subTimes = p2.distanceTo(p1) > mb.minSpeed ? Array.from({ length: mb.samples }, (_, i) => t + (i / (mb.samples - 1) - 0.5) * mb.shutter * dt) : [];
    applyFrameState(world, t, cameraKeys);
    // exposure: the round-2 level through the fly-in (deep darks), +0.35 EV once settled
    const e = LOOK2.exposureRamp;
    const u = clamp((t - e.t0) / (e.t1 - e.t0));
    exposure.setExposure(look.exposure * Math.pow(2, -e.ev * (1 - u * u * (3 - 2 * u))));
    grain.setFrame(frame);
    place(t);
  }, [frame, accum, cameraKeys, world, grain, place, exposure, look.exposure]);

  // ---- readiness: composer built, DOF patched, SMAA lookup images loaded ----
  useLayoutEffect(() => {
    const handle = delayRender("v2 scene: post-processing ready");
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const poll = () => {
      if (!alive) return;
      const smaa = smaaRef.current as unknown as { weightsMaterial?: { searchTexture: unknown; areaTexture: unknown } } | null;
      const comp = composerRef.current;
      const smaaOk = !!smaa?.weightsMaterial?.searchTexture && !!smaa?.weightsMaterial?.areaTexture;
      const built = !!comp && comp.passes.some((ps) => ((ps as unknown as { effects?: unknown[] }).effects ?? []).includes(smaa));
      if (smaaOk && built && roots.size > 0) {
        accum.units = collectUnits();
        place(frame / FPS);
        // warm-up: the very first composer render differs slightly from every later one
        // (SMAA's first edge/weight pass, buffer mip chains); draw the same frame once and
        // throw it away, so a frame rendered alone matches the same frame inside a sequence
        advance(performance.now());
        invalidate();
        continueRender(handle);
        return;
      }
      timer = setTimeout(poll, 25);
    };
    poll();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      continueRender(handle);
    };
    // once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rot = LOOK2.envRotationY;
  return (
    <>
      <Environment
        files={staticFile(`hdri/${look.hdri}.exr`)}
        background={false}
        environmentIntensity={LOOK2.envIntensity}
        environmentRotation={[0, rot, 0]}
        resolution={256}
      >
        {/* KEY: large softbox upper-left */}
        <Lightformer form="rect" color={LOOK2.key.color} intensity={LOOK2.key.intensity} position={[-7, 6, 7]} scale={[9, 5, 1]} target={[0, 0, 0]} />
        {/* RIM: two thin vertical strips behind left and right */}
        <Lightformer form="rect" color={LOOK2.rim.color} intensity={LOOK2.rim.intensity} position={[-9, 0, -5]} scale={[0.7, 12, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" color={LOOK2.rim.color} intensity={LOOK2.rim.intensity} position={[9, 0, -5]} scale={[0.7, 12, 1]} target={[0, 0, 0]} />
        {/* TOP FILL */}
        <Lightformer form="rect" color={LOOK2.top.color} intensity={LOOK2.top.intensity} position={[0, 10, 0]} scale={[16, 7, 1]} target={[0, 0, 0]} />
        {/* BLUE BOUNCE: large, low, in front */}
        <Lightformer form="rect" color={LOOK2.bounce.color} intensity={LOOK2.bounce.intensity} position={[0, -6, 8]} scale={[16, 6, 1]} target={[0, 0, 0]} />
      </Environment>
      <directionalLight
        position={[-7, 6, 7]}
        intensity={LOOK2.keyLight}
        color={LOOK2.key.color}
        ref={(l) => {
          if (l) l.layers.enableAll(); // the scene is drawn per layer (B1, B2, DOF bins): light every one
        }}
      />
      <primitive object={world.backdrop} />
      <primitive object={world.code} />
      {layout
        .filter((s) => s.tier !== "code")
        .map((s) => (
          <GlassSlab key={s.id} s={s} extras={world.extras.get(s.id)!} b1={b1.texture} b2={b2.texture} b3={b3.texture} lod={lod} roots={roots} />
        ))}
      <Post
        accum={accum}
        smaaRef={smaaRef}
        composerRef={composerRef}
        grain={grain}
        look={look}
        exposure={exposure}
      />
    </>
  );
};

// ---------------- composition component ----------------
export const CyberV2: React.FC<{ cameraKeys: CamKey[]; frameOverride?: number; look?: LookOverrides }> = ({ cameraKeys, frameOverride, look }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const { width, height } = useVideoConfig();
  const [fontReady, setFontReady] = useState(false);
  useLayoutEffect(() => {
    const handle = delayRender("v2: font");
    loadFontsV2(staticFile("fonts/JetBrainsMono-500.woff2"))
      .then(() => {
        setFontReady(true);
        continueRender(handle);
      })
      .catch((e) => {
        throw e;
      });
    return () => continueRender(handle);
  }, []);
  const lookFull = useMemo(
    () => ({ tone: look?.tone ?? LOOK2.tone, hdri: look?.hdri ?? LOOK2.hdri, exposure: look?.exposure ?? LOOK2.exposure }),
    [look?.tone, look?.hdri, look?.exposure],
  );
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  if (!fontReady) return null;
  return (
    <ThreeCanvas
      width={width}
      height={height}
      dpr={dpr}
      flat
      gl={{ antialias: false, alpha: false, preserveDrawingBuffer: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: FOV, near: 0.1, far: 260, position: [0, 0, 35] }}
      style={{ background: COLORS2.bgTop }}
    >
      <SceneV2 cameraKeys={cameraKeys} frame={frame} look={lookFull} />
    </ThreeCanvas>
  );
};

