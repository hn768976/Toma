# Visual match, video 04 (V2 ticker-table, camera angle change), round 3

A new fresh sub-agent compared the video re-rendered with the new overhead camera
(`qc/match/04-r3/`). It got the step 8 instruction and the V2 camera-angle clause, verbatim.

## Its answers

- **Is the camera change clearly visible? Yes.** "Even a quick glance shows the change."
- **Is everything else the same concept and quality? No.** "The concept is the same", but it judged
  colour, lighting, material and depth of field to differ.

## Its differences, by impact (condensed)

1. **Colour.** Blue rows "darker, greyer navy (about 35/50/75)" against "mid steel blue (about
   55/90/130)".
2. **Finish.** Light rows are matte, without the reference's glossy sheen gradient.
3. **Haze.** A milky haze over the upper left; no darker corner vignette.
4. **Depth of field.** The foreground defocus is missing; almost everything is crisp.
5. **Text contrast.** Low on the dark rows.
6. **Column gaps.** Wider and lighter than the reference's.
7. **Type.** The near $ column at the right reads bold. There is one more column in view.
8. **Data.** Arrow-column values repeat $ values from nearby rows.
9. **Particles.** Sharper pinpoints, and no large soft bokeh discs.
10. **Arrows.** Smaller.
11. **Finish.** Cleaner and more digital.
- Timing, drift and value changes "match".

## Checked and fixed

- **(1, 5) Measured. No change needed.** Median colours over the middle 70 % of frame 1:

  | | dark rows | light rows | frame mean |
  |---|---|---|---|
  | reference | 40 60 83 | 150 168 188 | 88 107 129 |
  | ours | 40 60 83 | 151 168 185 | 90 109 128 |

  The colours match to within 3 levels. The sub-agent's estimated hex values were off.
- **(4) Depth of field: confirmed, and fixed.** Each camera can now set its own focus range
  (`range` in `CAMERAS`). V2 focuses at the middle of the frame (20.5) with a narrower range (2.8),
  so the near rows at the bottom right and the far top left both blur, and a diagonal band stays
  sharp, as in the reference.
- **(7) Bold type: an effect of distance.** The right-hand $ column is the nearest to the camera,
  so its text is the largest and its stroke reads heavier. The narrower focus now softens it.
- **(2, 3, 6, 9, 10, 11) Shared with V1.** These were handled in the V1 rounds (sheen, veil,
  seams, motes). The overhead angle naturally shows less of the grazing sheen.
- **(8) Kept.** The ticker logic is part of the design.

The 04 final was re-rendered, and a fourth sub-agent checks it (`match-04-r4.md`).
