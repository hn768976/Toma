# Visual match, video 04 (V2 ticker-table, camera angle change), round 4

A new fresh sub-agent (`qc/match/04-r4/`), with the step 8 instruction and the V2 camera-angle
clause, verbatim.

## Its answers

- **Is the camera change clearly visible? Yes.** The rows run steeply down to the right, and the
  table is seen more from above.
- **Is everything else the same concept and quality? No.** "The concept is the same: same table
  layout, cell types, arrows, depth of field, particles and number updates. The look and finish
  are not."

## Its differences, by impact (condensed)

1. The dark rows are "much too dark" (it estimated `#2c3c58` against `#4a6d96`).
2. The light rows are slightly lavender and flatter.
3. Less metallic bevel; the column gaps are light, not dark grooves.
4. The blur sits at the bottom band, not at the far side.
5. The text weight is uneven, and the nearest $ column reads bold.
6. No corner vignette.
7. **The large soft out-of-focus blobs are missing.**
8. The particles are sharper pinpoints, and a few line up along a column gap.
9. **The arrow column visibly copies the $ column, shifted two rows.**
10. The cells are smaller and there is one more column, from the camera.
11. Slight aliasing on cell edges.
- Timing and the filled frame "match".

## Checked and fixed

- **(1, 2) Measured again: no change.** The round-3 measurement on the same render showed median
  dark rows 40 60 83 in both and light rows within 3 levels. Every V2 sub-agent has estimated the
  dark rows darker than they measure.
- **(9) Confirmed, and fixed in both versions.** The ticker column used to repeat the price3 value
  of the row below, a reading of the reference that was too literal. It now has its own values, and
  its arrow compares them with the price3 value next to it.
- **(7) Confirmed, and fixed in both versions.** The first 4 of the 30 dust motes now float 6–10
  units from the lens, well in front of the focus. They render as large, faint, soft bokeh discs, as
  in the reference.
- **(5) Text weight.** The $ column's extra stroke now matches the other columns (2 % of the font
  size), so the nearest column no longer reads bold.
- **(4) Kept.** Since round 3 the near bottom-right is blurred on purpose, as in the reference
  (its foreground at the bottom right is soft). The far top-left is softened by haze and depth of
  field.
- **(3, 6, 8, 11) Not changed.** These were handled in the V1 rounds. The texture already uses
  mipmaps and maximum anisotropy; the slight stair-stepping is in the 960 px downscale used for
  the comparison.

The 03 and 04 finals were re-rendered (the ticker and bokeh fixes apply to both). A fifth
sub-agent checks 04 (`match-04-r5.md`).
