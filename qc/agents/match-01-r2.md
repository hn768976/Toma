# Visual match, video 01 (V1 hud-tunnel), round 2

A new fresh sub-agent compared the video re-rendered after the round-1 fixes (`qc/match/01-r2/`),
with the same instruction, verbatim.

## What it said matches

- The concept: a tilted HUD disc of concentric technical rings, two floating notched rings over the
  centre, a soft white key at the top right, dust, a monochrome grade and shallow depth of field.
- The timing: slow, steady rotation with no events, in both.

## Its remaining differences, by impact (condensed)

1. **Form.** Ours reads as a flat disc with a dark pit at the centre. The reference is a tiered,
   tower-like stack with visible side walls.
2. **Slab ring.** Ours reads as about 20 rounded beads in a full ellipse. The reference has long,
   thin, slanted slabs along part of the arc.
3. **Size.** Our disc is too large. The dark empty wedge at the upper right (30–35 % of the
   reference frame) is light haze in ours.
4. **Fill.** Mid-grey mottled fill, where the reference has deep blacks between the lines.
5. **Round bokeh discs** on the right, from the dot and dot-grid elements.
6. **Foreground.** The reference's lower-left foreground is blurred; ours is sharp.
7. **Rings.** Ours look beaded and glowy, not crisp, stacked bands with gaps.
8. **Line work** is too regular, with large continuous circles.
9. The glow sits too far right (the reference's is at about x 700–760 of 960).
10. Particles band along the disc edge; no glyphs.

## What was fixed

- **(1) Form.** The funnel is steeper (slope −0.10 → −0.16), so the centre rises in tiers. The
  camera was pulled back and narrowed (fov 52° → 40°) to keep the framing.
- **(2) Slab ring.** A thinner band (1.85–1.97), one slab per segment, spread 0.4 and a lower level
  (0.55), so the slabs read as long, thin and shaded rather than as beads.
- **(3) Size.** The rings end at 7.8 instead of 11, which opens the dark upper-right area.
- **(4) Fill.** Panel noise 0.35 → 0.15 and ambient 0.20 → 0.14, for deeper blacks.
- **(5) Bokeh.** Dot grids 0.08 → 0.02 of the ring mix, loose dots removed.
- **(6) Foreground.** Focus moved to the core (11.0) with a narrower range (1.9), so the near rings
  blur.
- **(7) Rings.** Floating rings at z 1.0 and 0.45, with less glow (level 1.4 / 1.2).
- **(8) Line work.** Continuous lines 0.32 → 0.16 of the mix, tick rings 0.12 → 0.26.
- **(9) Glow.** Moved left (glow x 0.78 → 0.76).
- **(10) Not changed.** The edge particles and the missing glyphs are minor.
