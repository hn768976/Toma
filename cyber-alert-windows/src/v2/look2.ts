// Look settings for the _v2 compositions (shared by V1_v2, V2_v2 and the path-traced still).
export const COLORS2 = {
  bgTop: "#06101F",
  bgBottom: "#0B1F3A",
  code: "#5FD0FF",
  alert: "#FF3A34", // orange-red like the ref strokes (≈255,92,84); #FF3B4F read coral/pink after bloom
  glass: "#9FDBFF",
  attenuation: "#5FC8FF",
  rim: "#8FF0FF",
  glassEmissive: "#38a2cc", // cyan-teal (review: the navy/azure body read royal blue next to the ref) // frosted body glow (the ref's panels read as lit cyan glass, not dark see-through)
};

export type HdriName = "studio" | "warehouse" | "hall" | "lobby" | "workshop";
export type ToneName = "AGX" | "ACES_FILMIC" | "NEUTRAL" | "HUE";

export const LOOK2 = {
  hdri: "warehouse" as HdriName, // tested studio, warehouse, hall, lobby at f270: warehouse closest to the ref (hero-region mean abs diff 14.8 vs 16.1 studio)
  envIntensity: 0.7,
  envRotationY: 0.6,
  // Lightformers (inside <Environment>)
  key: { color: "#EAF2FF", intensity: 2.5 },
  rim: { color: "#CFE6FF", intensity: 5.0 },
  top: { color: "#ffffff", intensity: 0.8 },
  bounce: { color: "#1E5BFF", intensity: 0.8 },
  keyLight: 0.5, // the one real directional light (matches the KEY Lightformer direction)
  // glass
  mtm: {
    transmission: 1,
    thickness: 0.4,
    roughness: 0.25,
    heroRoughness: 0.15,
    ior: 1.45,
    chromaticAberration: 0.03,
    anisotropicBlur: 0.2,
    distortion: 0,
    temporalDistortion: 0,
    samples: 8,
    attenuationDistance: 1.2,
  },
  far: { transmission: 0.9, roughness: 0.4, thickness: 0.25, ior: 1.45, color: "#d6f0ff", attenuationDistance: 4.0 },
  // (lighter tint on the cheap glass: through the full #9FDBFF tint the red warnings of a window
  // behind were absorbed and their tops looked cut off when defocused)
  // blur of what is seen through the frosted glass, as a fraction of the frame width
  frost: { hero: 0.0016, mid: 0.0028 },
  emissive: { hero: 0.7, mid: 0.85, near: 2.1, flythrough: 0.55, far: 1.5 }, // near = hand-placed corner panels
  rimHDR: 1.7, // thin emissive edge (1.5–2.5×)
  fresnel: 0.5,
  sweep: 0.05, // glass highlight sweep strength
  // warnings
  // emissive multiplier of the strokes: 3.4× here (with exposure 1.22 ≈ 4.1× into the tone curve);
  // higher pushed the core into the curve's white roll-off and read pale pink
  alertHDR: 3.4,
  alertSmall: 3.4,
  alertField: 3.0, // big triangles on the fly-through windows (defocused: must stay hollow red rings)
  alertGlow: { alpha: 0.5, radius: 0.04, core: "#ff4240" }, // halo ≈ 6–10 px at 960 wide around the strokes; hot core
  alertThroughGlass: 1.8,
  flybyBoost: 1.3, // the fly-by alert windows run a little hotter (big defocused red blooms in the fly-in)
  // code columns, 3 depth layers (near → far): opacity 40–90% by depth, pre-blur in px at 1080p
  // (scaled with the drawing buffer), glyph size on screen at 1080p, column width per text column
  codeLayers: [
    { z: [-0.7, -1.2], opacity: 0.9, gain: 1.8, preBlur: 0.6, glyph: 7.0, colW: 1.4, density: 0.85, count: 0, x: [0, 0], y: [0, 0], w: [0, 0], h: [0, 0] },
    { z: [-3.0, -4.2], opacity: 0.62, gain: 4.2, preBlur: 0.8, glyph: 7.5, colW: 1.1, density: 0.92, count: 42, x: [-15, 19], y: [-8.5, 8.5], w: [1.5, 2.6], h: [2.8, 5.5] },
    { z: [-8.0, -10.5], opacity: 0.45, gain: 6.0, preBlur: 1.2, glyph: 12.0, colW: 1.8, density: 0.92, count: 56, x: [-20, 26], y: [-11, 11], w: [2.8, 4.6], h: [4.5, 8.5] },
  ] as {
    z: [number, number]; opacity: number; gain: number; preBlur: number; glyph: number; colW: number; density: number;
    count: number; x: [number, number]; y: [number, number]; w: [number, number]; h: [number, number];
  }[],
  codeBehindGlass: { glyph: 10, gain: 3.2 },
  codeScroll: 0.018, // texture heights per second
  // post
  ao: { radius: 0.45, intensity: 0.9, distanceFalloff: 0.35, samples: 12 },
  bloom: { threshold: 1.0, smoothing: 0.15, intensity: 0.4, radius: 0.4, levels: 6 },
  // layered depth of field (src/v2/LayeredDofPass.ts): radii in 1080p px
  dof: {
    tol: 0.05,
    gain: 2.6,
    nearMax: 26,
    farMax: 18,
    alertCap: 5,
    farBins: [3, 6, 11, 18],
    nearBins: [3.5, 8, 15, 26],
    sharpBelow: 1.6,
  },
  tone: "HUE" as ToneName, // AgX: red → salmon, glass greyed; ACES/Neutral: red → pink (tested at f270)
  exposure: 1.22,
  grade: [1.0, 1.07, 1.05] as [number, number, number], // slight cyan-teal grade (linear, before the tone curve)
  vignette: { offset: 0.35, darkness: 0.2 },
  grain: 0.008,
  motionBlur: { samples: 10, shutter: 1.0, minSpeed: 0.25 },
};
