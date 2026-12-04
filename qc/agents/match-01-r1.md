# Visual match, video 01 (V1 hud-tunnel), round 1

Fresh sub-agent. It saw only `qc/match/01-r1/reference-{1,2,3}.png` and `attempt-{1,2,3}.png`
(0.0 / 5.0 / 9.9 s) with the step 8 instruction verbatim.

## Its findings, by impact (condensed)

1. **The centre is wrong.** The reference centre is busy and bright: fine concentric lines, radial
   ticks and small glyphs. Ours is a large smooth black oval hole ringed by rounded light tiles.
2. **The structure is wrong.** The reference is radial and concentric, with many tight rings,
   barcode blocks along arcs and a broad band of light-grey slabs. Ours reads as a circuit board
   with a few wide translucent circles, and has no slab band.
3. **The empty space is bright instead of dark.** The reference has a small intense hotspot at the
   top edge (x 650–850) that falls off quickly to a dark right side. Ours has a broad light wash
   over the whole top right.
4. **The disc outline.** The reference's right edge breaks up into floating blurred panels; ours
   has a clean dome edge. The reference also has darker corners.
5. **Depth of field.** The reference's lower-left foreground is strongly blurred. In ours, lines
   are sharp everywhere and blocks are evenly soft.
6. **Floating rings.** The reference's are crisp, smaller and flatter, like a funnel. Ours are
   larger, about 50 px higher, more upright and glowier.
7. **Particles.** The reference has about 30–50 soft specks. Ours has hundreds of fine pinpoints
   in a dense band along the edge.
8. **Darks.** Ours has near-black gaps and a black hole; the reference is mid-grey and light-washed.
9. **Large outlined panels** at the left and bottom-left edges are missing.
10. **Line character.** The reference's lines are short, dense and varied; ours are long,
    uniform and translucent.
11. **Motion.** The reference turns slowly and its central glyphs change. Our three frames look
    identical.
12. **Framing balance.** The reference reads dark at the top right and bright on the disc; ours
    has a bright top right and a black centre.

## What was checked and fixed

- **(1, 2, 8) Centre and structure.** Fixed.
  - The floor now starts at r = 0.05 (was 0.6), and the dark-backed bead rings were removed, so
    there is no hole.
  - The core (r 0.2–1.6) is filled with fine concentric lines, tick "glyph" rings and a circuit
    band.
  - A band of flat light-grey slabs sits at r 1.85–2.08, about twice the floating-ring radius, as
    in the reference.
  - Generated ring detail is finer: `DETAIL` 2.4 → 3.2.
- **(6) Floating rings.** Smaller (r 1.02 / 0.88, was 1.3 / 1.16) and lower (z 0.85 / 0.5, was
  1.15 / 0.72). They now match the reference's size and position.
- **(3, 12) Light.**
  - The glow centre moved to the top edge, where the reference's hotspot is (uv 0.78 / 1.03, was
    0.72 / 1.12), with less stretch.
  - The broad glow component is narrower, the mid background darker, and the glow gain lower so
    the hotspot doesn't clip.
- **(5) Depth of field.** Shallower: range 2.5 (was 2.8), bokeh 12 (was 10). The lens softening
  was reduced (−0.25 → −0.1), so the focus band is crisper.
- **(7) Particles.** Dust 700 → 320 and slightly larger; surface sparkle 900 → 160.
- **(11) Motion: checked, not changed.**
  - Phase correlation shows no global shift in the reference: its rings turn in place.
  - Its frame-to-frame correlation repeats with a 5 s cycle.
  - Ours turns each ring by one pattern repeat per clip, so frames at 0, 5 and 9.9 s look alike.
  - The motion speed is comparable; the sub-agent's "static" impression comes from the
    repeating pattern.
- **(4, 9) Not done.** The breaking-up disc edge and the large outlined foreground panels would
  need new scene elements. They are left as unmatched items in the report.

Look-dev after the fixes: 12 of 23 measures out of range (13 before). The changes were structural,
and the 3-frame look table moved little.
