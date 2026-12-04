import { PRE_FRAMES } from "./config";
import { FlareParams } from "./flareModel";
import { FLARES } from "./flares.data";

export type FlareState = { index: number; params: FlareParams; intensity: number } | null;

/** Which flare is visible at a frame, in which state, and how bright. */
export const flareAt = (frame: number): FlareState => {
  for (let i = 0; i < FLARES.length; i++) {
    const e = FLARES[i];
    if (frame < e.start || frame > e.end) continue;
    const d = frame - e.start;
    if (d < PRE_FRAMES) return { index: i, params: e.pre, intensity: e.preCurve[d] };
    const k = d - PRE_FRAMES;
    return { index: i, params: e.main, intensity: k < e.mainCurve.length ? e.mainCurve[k] : 0 };
  }
  return null;
};
