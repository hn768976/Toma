// V2 look: V1's look (navy palette, shallow depth of field) plus the V2 revision settings.
// Layout-affecting values (traceDim, strayGain) are V1's, so the board and traces are identical.
import { LOOK as V1 } from "../look";
import type { PostLook } from "../engine/post";

export const LOOK = {
  ...V1,
  post: {
    ...V1.post,
    exposure: 1.05,
    // tight core + medium glow + wide soft halo (mipmap bloom); only HDR values above 1.0 bloom
    bloom: { threshold: 1.0, smoothing: 0.2, intensity: 1.0, radius: 0.8, levels: 7 },
    grain: 0.006,
    lift: [0.0012, 0.0018, 0.003],
  } satisfies PostLook as PostLook,
  nearBlur: 0.4, // near-field (foreground) blur relative to V1; the far blur is unchanged
  // data flow
  traceBase: 0.2, // faint blue edge of an idle trace
  pulseGain: 9.0,
  pulseCyan: "#6fd8ff", // pulse colour (the head goes near white) // HDR multiplier of a pulse head (3-10x)
  pulseTail: 0.22, // world-units length of a pulse's fading tail
  pulseHeadLen: 0.035,
  warmPulseFraction: 0.0, // no warm/pink pulses (V1: 0.15): cyan-white only
  pulsesPerTrace: 2, // fewer, clearer pulses (V1: 3)
  nodeGain: 2.6, // static glowing nodes at trace junctions
  nodes: 12,
  // chip
  edgeLightGain: 0.9,
  wallLight: 0.7, // cool low light from the camera side onto the lid walls
  edgeLightColor: "#4fb4ff", // cool cyan-blue
  edgeHalo: 0.16, // soft glow on the board around the package // faint cool edge light around the package (emissive, HDR)
  rimGain: 0.2, // faint emissive edge; the lid's bevel itself catches the light
  lidReflection: 1.0,
  // background depth
  specks: 10, // a sparse handful of soft out-of-focus specks far behind
  speckGain: 2.0,
  hazeTop: 0.05, // cool haze over the far board (top of frame)
  // 04 (orbit) variant only
  orbitTweaks: {
    nearBoost: 1.5,
    pulseGain: 1.5, // brighter heads
    pulseTail: 1.35, // longer fading tails
    traceBase: 0.7, // dimmer idle traces: more pulse/trace contrast
    bloom: { intensity: 1.15, radius: 0.86 }, // wider soft halo
    nearBlur: 0.7, // more foreground blur (closer to V1)
    noCornerParts: true, // pulses within ~2 chip widths: 1.5x brighter and longer
    nodes: 9,
    nodeGain: 1.4, // cyan, calmer
    edgeLight: 0.45, // package edge glow and halo (faint)
    underGlow: 0.0, // no soft blue pool on the board in front of the chip (the head-on view sees it directly)
    lidColor: "#2c3138", // darker heat spreader
    lidReflection: 0.6, // the head-on view sees the whole reflection card: keep the lid dark
    underLight: 0.4, // front point light: no light pool in front of the chip
  },
};
