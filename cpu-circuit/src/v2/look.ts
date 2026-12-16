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
    bloom: { threshold: 1.0, smoothing: 0.2, intensity: 0.85, radius: 0.7, levels: 7 },
    grain: 0.006,
    lift: [0.0012, 0.0018, 0.003],
  } satisfies PostLook as PostLook,
  // data flow
  traceBase: 0.32, // faint blue edge of an idle trace
  pulseGain: 8.0, // HDR multiplier of a pulse head (3-10x)
  pulseTail: 0.24, // world-units length of a pulse's fading tail
  pulseHeadLen: 0.03,
  nodeGain: 3.2, // static glowing nodes at trace junctions
  nodes: 70,
  // chip
  edgeLightGain: 2.6, // faint cool edge light around the package (emissive, HDR)
  rimGain: 1.1, // thin bright edge on the lid
  lidReflection: 1.0,
  // background depth
  specks: 26, // a sparse handful of soft out-of-focus specks far behind
  speckGain: 2.2,
  hazeTop: 0.05, // cool haze over the far board (top of frame)
};
