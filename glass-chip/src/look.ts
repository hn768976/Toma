// Look settings shared by V1 and V2: exposure, light, atmosphere, glow, texture, lens.
// Colours are given as DISPLAY values (0..255 as measured on screen); D() converts
// them to the scene-linear value that lands on that display value after tone mapping.
import { D } from "./engine/tone";

export const LOOK = {
  exposure: 1.18,

  // --- surfaces (display targets, before glow/fog/DOF)
  ground: {
    base: D(100), // bare board (at the chip; brighter far away, darker near)
    trace: D(9), // copper traces
    mottle: 0.07, // large-scale brightness variation (multi-scale noise)
    // soft light spilled from the glowing pins onto the board
    glowNear: 0.3, glowNearRadius: 0.05,
    glowWide: 0.14, glowWideRadius: 0.3,
    underChip: 0.08,
    // light comes from behind the chip: board brightens with distance
    backLight: 3.8, backLightStart: 0.3, backLightEnd: 4.5,
    nearDarken: 0.58, // board darkens towards the lens
  },
  substrate: {
    darkSide: D(24), // glass looking into the dark half of the studio
    brightSide: D(190), // glass reflecting the bright half
    band: D(78), // darker reflection strip at the split
    split: 0.44, // screen x of the reflection split (0..1)
    splitSoftness: 0.05, // wide, soft transition (no hard 'light shaft')
    bandWidth: 0.018,
    printDark: D(188), // white print over the dark side
    printBright: D(150), // print over the bright side (slightly darker)
    alphaDark: 0.82,
    alphaBright: 0.42,
    rim: D(215),
    side: D(70), // side walls: mostly see-through
    sideAlpha: 0.16,
  },
  die: { darkSide: D(26), brightSide: D(140), print: D(215), side: D(185), leg: D(225) },
  pins: { core: 1.55, gap: D(60) },
  particles: { color: D(28), blur: 20.0 }, // blur: defocus radius in px (1080p) per unit of distance from the focus band

  // --- atmosphere
  // haze starts `start` units from the camera (just behind the chip) and thickens with distance
  fog: {
    color: D(232),
    start: 6.0,
    density: 0.06,
    sideFalloff: 0.32, // haze/back light dims towards the frame sides
    lightCentre: 0.6, // screen x of the hidden back light
    farTraceFade: [3.0, 6.5] as [number, number], // far traces melt into the haze
  },

  // --- glow
  bloom: { threshold: 0.95, smoothing: 0.2, intensity: 0.15, radius: 0.45, levels1080: 6 },

  // --- lens
  dof: { focusDistance: 6.05, focusRange: 1.1, bokeh1080: 16.0 },
  vignette: 0.13,

  // --- texture
  grain: 0.0045, // display-space amplitude
};
