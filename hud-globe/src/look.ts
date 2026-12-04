// hud-globe — every "look" setting in one place (shared by V1 and V2; V2 only swaps the palette).
export const look = {
  // ---------- exposure / tone (three.js linear HDR → ACES Filmic → sRGB)
  exposure: 1.0,
  // ---------- globe light
  keyDir: [-0.65, 0.58, 0.5] as [number, number, number], // upper-left, toward camera
  keyStrength: 1.25,
  keyWrap: 0.0, // soft terminator
  fillDir: [0.75, -0.45, 0.35] as [number, number, number], // lower-right cool fill
  fillStrength: 0.22,
  ambient: 0.05,
  rimPower: 1.8,
  rimStrength: 0.9,
  rimTopBias: 0.9, // rim brightest on the top edge
  innerHaze: 0.03, // broad fresnel haze over the disc
  landContrast: 1.0,
  globeGhost: 0.45, // globe opacity once the HUD is built (it turns glassy between 3 s and 7 s)
  // ---------- atmosphere / halo (screen-space, around the globe)
  haloStrength: 0.22,
  haloWidth: 0.045, // fraction of frame height
  haloWide: 0.3, // second, wider halo
  haloWideStrength: 0.03,
  ringStrength: 0.025, // faint outer glass ring
  // ---------- background
  nebulaStrength: 1.35,
  bottomDarken: 0.4, // background falls off toward the bottom edge
  starDensity: 1.0,
  starBrightness: 0.75,
  // ---------- HUD
  hud: { lineWidth: 1.5, alpha: 1.0, opacity: 0.95, bottomFade: 0.0, fill: 2.4, glow: 0.9 },
  // ---------- bloom (pmndrs postprocessing, mipmap blur on half-float buffers)
  bloom: { threshold: 0.34, smoothing: 0.3, intensity: 0.38, radius: 0.5 },
  // ---------- lens / finish (after tone mapping)
  vignette: { strength: 0.75, radius: 0.5, softness: 0.5 },
  grain: 0.016, // film-grain amplitude (sRGB), faded out toward pure black
  lensSoftness: 0.6, // mix of an 8-tap blurred copy (the reference is soft)
  blackLift: "#040708", // sRGB floor added after the vignette (tinted teal-blue, ≈ 3% luma)
  dither: 1.0 / 255.0,
};
export type Look = typeof look;
