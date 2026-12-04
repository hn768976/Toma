import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { DURATION_FRAMES, Palette } from "./config";
import { LedMatrix } from "./LedMatrix";
import { levelsAt } from "./levels";
import { LOOK } from "./look";
import lookdev from "./lookdev-levels.json";

/** The animated wall: LED levels come from the seeded noise field at this frame. */
export const LedWall: React.FC<{ palette: Palette; frameOverride?: number }> = ({ palette, frameOverride }) => {
  const current = useCurrentFrame();
  // the field is periodic in DURATION_FRAMES; wrapping makes frame N exactly frame 0
  const frame = (frameOverride ?? current) % DURATION_FRAMES;
  const levels = useMemo(() => levelsAt(frame), [frame]);
  return <LedMatrix levels={levels} palette={palette} look={LOOK} frame={frame} />;
};

/** Look-dev still: LED levels fitted to one of the three reference key frames,
 *  so the look (glow, exposure, colour) can be compared like for like. */
export const LedLookDev: React.FC<{ moment: number; palette: Palette }> = ({ moment, palette }) => {
  const levels = useMemo(() => Float32Array.from(lookdev.levels[moment]), [moment]);
  return <LedMatrix levels={levels} palette={palette} look={LOOK} />;
};
