import { ARROWS, STACKS } from "../config";
// Fix-round (v2) settings: asset paths, the studio light rig, materials, post.
// Layout, stack heights, arrow positions, growth timing and the camera path are NOT here:
// they are shared with the first version and imported from ../config.

// ---------- assets (public/, loaded locally through staticFile) ----------
// The coin model is delivered by the model pipeline (Sculta → Hullyeah). Swapping the
// model is this one line; the loader normalises any coin (thin axis → Y, base at y=0,
// scaled to COIN.radius / COIN.thickness) and splits it into face / rim / edge groups.
export const COIN_MODEL = "coin_v2.glb";
export const COIN_MODEL_FALLBACK = "coin.glb"; // used only if COIN_MODEL is missing
export const COIN_SCRATCH_NORMAL = "textures/coin_scratch_normal.png"; // optional; procedural if missing

// Poly Haven CC0 studio HDRIs (512×256 EXR copies, see public/hdri/README.md).
export const HDRI_FILES = {
  studio: "hdri/studio.exr",
  warehouse: "hdri/warehouse.exr",
  hall: "hdri/hall.exr",
  lobby: "hdri/lobby.exr",
  workshop: "hdri/workshop.exr",
} as const;
export type HdriName = keyof typeof HDRI_FILES;

// ---------- palette: everything that differs between V1_v2 and V2_v2 ----------
export type RigPalette = {
  name: string;
  // background (direction-based sky, display-referred sRGB)
  skyTop: string;
  skyUpper: string;
  skyMid: string;
  skyHorizon: string;
  skyGlow: number; // brightness gain of the haze lobe behind the pedestal, right of centre
  skyBelow: string;
  fog: string;
  // pedestal
  pedTopFront: string;
  pedTopBack: string;
  pedSideTop: string;
  pedSideBottom: string;
  bevel: string;
  // coins
  coin: string;
  // light rig (Lightformers in the environment)
  key: string;
  rim: string;
  top: string;
  bounce: string;
  // arrows
  arrowTip: string;
  arrowStem: string;
  arrowBody: string;
};

export const RIG_V1: RigPalette = {
  name: "v1-blue",
  skyTop: "#00061a",
  skyUpper: "#001538",
  skyMid: "#002b6a",
  skyHorizon: "#0151a8",
  skyGlow: 0.6,
  skyBelow: "#0D3A8C",
  fog: "#0a4a9c",
  pedTopFront: "#3466a8",
  pedTopBack: "#2a5cb0",
  pedSideTop: "#1450c0",
  pedSideBottom: "#0a3594",
  bevel: "#3fb8ff",
  coin: "#C9D3E3",
  key: "#EAF2FF",
  rim: "#CFE6FF",
  top: "#E6F0FF",
  bounce: "#1E5BFF",
  arrowTip: "#2ae0ff",
  arrowStem: "#0a66f0",
  arrowBody: "#021238",
};

// Version 2: the one change is the palette (violet / magenta world, silver coins), mapped
// onto the same rig: bounce light, background, pedestal, bevel glow and arrows.
export const RIG_V2: RigPalette = {
  name: "v2-violet",
  skyTop: "#07020f",
  skyUpper: "#160630",
  skyMid: "#250b50",
  skyHorizon: "#4a1a96",
  skyGlow: 0.6,
  skyBelow: "#3a1474",
  fog: "#40187a",
  pedTopFront: "#4a1ab0",
  pedTopBack: "#160636",
  pedSideTop: "#3a1680",
  pedSideBottom: "#12052e",
  bevel: "#ff4ad0",
  coin: "#D3D5DE",
  key: "#F2EEF8",
  rim: "#E8DEFF",
  top: "#EEE8F8",
  bounce: "#8A2BFF",
  arrowTip: "#FF6AD8",
  arrowStem: "#D00A7C",
  arrowBody: "#4a0a3a",
};

// ---------- look (shared by both palettes) ----------
export const LOOK2 = {
  hdri: "studio" as HdriName,
  environmentIntensity: 0.6,
  environmentRotationY: 0.6, // radians
  hdriGain: 0.6, // HDRI share of the environment
  skyInEnv: 0.5, // the backdrop gradient is part of the world the coins reflect
  // Lightformer intensities (spec ranges)
  keyIntensity: 1.8, // spec 2–3: lower so the coin-edge key reflection does not blow out (review r3)
  rimIntensity: 5,
  topIntensity: 1.0,
  bounceIntensity: 0.5, // spec 0.8: lower so the coin undersides read grey-silver, not saturated blue (review r3)
  stripIntensity: 3.5, // narrow strip Lightformers (coin edge bands)
  sideFill: 0.7, // soft side fill cards: lift the coin-edge darks
  faceIntensity: 2.2, // low wide softbox behind the stacks: the coin top faces mirror it
  // the one real light: directional key for shadows, matched to the KEY Lightformer
  keyLightIntensity: 3.2,
  keyLightPos: [-3, 14, 7] as [number, number, number], // high: shadows fall under the stacks, no offset blob
  shadowMapSize: 4096,
  shadowRadius: 6,
  contactShadow: { opacity: 0.6, blur: 2.5, far: 0.8, resolution: 512, color: "#000a2a" },
  // coins (spec)
  coinRoughness: { face: 0.32, rim: 0.15, edge: 0.3 },
  coinRoughnessJitter: 0.03,
  coinVariants: 5,
  scratchNormalScale: 0.03,
  reedNormalSoften: 1, // geometry reeds shaded smooth; the reeds are drawn by an anti-aliased procedural normal
  coinWallBarrel: 0.22, // normal tilt at the top/bottom of the coin wall
  coinWobble: 0.26, // per-coin normal offset: reflection bands vary from coin to coin
  coinBodyScaleY: 0.985, // coin body height vs stacking pitch (COIN.thickness)
  reedCount: 120,
  reedNormalAmp: 0.14, // groove darkening (reeds are drawn in the colour, not the normal)
  coinTiltMax: (1.5 * Math.PI) / 180,
  topStrip: 7, // × stripIntensity: the thin overhead strip that puts a crisp line on each top lip
  coinOffsetMax: 0.02, // × radius
  envMapIntensityCoins: 1.5,
  // pedestal
  bevelRadius: 0.08,
  bevelLineRadius: 0.024, // thin emissive line on the bevel
  bevelEmissive: 2.4,
  bevelEmissiveDim: 1.6,
  // Satin reflection: a small reflection buffer blurred with one-texel steps (drei's blur
  // 'width/height' are the texel size of the Kawase kernel: [400,100] on a 512 buffer stepped
  // 5 texels vertically and printed stair-stepped copies of the stacks at 4K). Fully blurred
  // (mixBlur × roughness ≥ 1) and bilinearly magnified it stays smooth at every output size,
  // and the same buffer size at every --scale keeps the look scale-independent.
  reflector: { metalness: 0, envMapIntensity: 0.06, mixBlur: 3, mirror: 0.45, blur: [230, 200] as [number, number], mixStrength: 3.2, roughness: 0.35, resolution: 256 },
  // arrows
  arrowEmissive: 2.4, // HDR multiplier at the tip (6–8× washes the heads to pastel under any tone curve)
  arrowDepth: 0.25, // × head width
  arrowShade: 0.12, // left→right emissive falloff across the arrow face
  arrowRim: 0.16, // interior dip vs the rim just inside the arrow outline (bevel read)
  arrowBreath: 0.1, // ±10 % after growth
  arrowFacingOffset: 0, // face the camera: symmetric bevels
  // atmosphere
  fogDensity: 0.022,
  bgStartIntensity: 0.42, // backdrop brightness at frame 0, ramping to 1 by bgRampSeconds
  bgRampSeconds: 2,
  // post
  toneMapping: "NEUTRAL" as "AGX" | "ACES_FILMIC" | "NEUTRAL",
  exposure: 1.0,
  n8ao: { aoRadius: 0.5, distanceFalloff: 0.6, intensity: 0.8, aoSamples: 16, denoiseSamples: 8, denoiseRadius: 6 },
  bloom: { intensity: 1.6, threshold: 1.0, smoothing: 0.12, radius: 0.72, levels: 8 },
  vignette: { offset: 0.32, darkness: 0.32 },
  grain: 0.0, // the reference has no film grain: dither only
};

export const PATHTRACE_FRAME = 240;

// Arrow placement for the v2 compositions (user note): every arrow sits exactly on the centre of
// the coin stack below it (including the front-centre arrow, on the front coins), except the
// second arrow from the right (order 2), which rises out of the gap between two stacks.
// Approved by the user — do not change. The old compositions keep using ARROWS from ../config.
const KEEP_IN_GAP = new Set([2]);
const nearestStack = (x: number, z: number) =>
  STACKS.reduce((best, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(best.x - x, best.z - z) ? s : best));
// User note (follow-up): in the reference no arrow is dead centre on its stack; each sits a little
// to one side. Offsets measured from the reference frame (world units; a coin radius is 1):
// left two arrows slightly left, centre arrow slightly right, right arrow a touch left, front
// arrow slightly right. The gap arrow (order 2) is unchanged. Approved layout — do not change.
const SIDE_OFFSET: Record<number, { dx: number; dz: number }> = {
  0: { dx: 0.15, dz: 0 },
  1: { dx: -0.4, dz: 0 },
  3: { dx: -0.38, dz: 0 },
  4: { dx: -0.12, dz: 0 },
  5: { dx: 0.45, dz: 0 },
};
export const ARROWS_V2 = ARROWS.map((a) => {
  if (KEEP_IN_GAP.has(a.order)) return a;
  const s = nearestStack(a.x, a.z);
  const o = SIDE_OFFSET[a.order] ?? { dx: 0, dz: 0 };
  return { ...a, x: s.x + o.dx, z: s.z + o.dz };
});
