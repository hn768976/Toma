# Visual match, video 04 (V2 ticker-table, camera angle change), round 1

Fresh sub-agent with the six-frame setup (`qc/match/04-r1/`). It got the step 8 instruction plus
the V2 clause verbatim: "The second set intentionally changes the camera angle. Ignore that change.
Is the change clearly visible, and is everything else the same concept and quality?"

## Its answers

- **Is the camera change clearly visible? Yes.**
  - The reference looks down onto a table that recedes to the left.
  - Ours looks up at a wall-like table that recedes up and to the right, and the rows climb steeply.
- **Is everything else the same concept and quality? No.** The concept matches: the same grid,
  rows, columns, particles, depth of field, drift and changing numbers. The finish does not.

## Its differences, by impact (condensed)

1. Ours is cleaner and higher in contrast, with no haze or bloom.
2. **Tiles and seams.** The tiles look less separate, and the seams are light-grey strips 5–8 px
   wide, not dark grooves.
3. **Blue rows** are a more saturated royal blue (about 38 62 92) than the reference's grey slate
   (about 42 62 85).
4. **Pale rows** are a more neutral grey-white than the reference's pale blue.
5. **Corners.** No dark falloff at the corners; the far top-right fades to pale haze instead.
6. **Text.** The near columns are bold and large, so the numbers dominate.
7. **Arrows.** They are in the far column, so they blur into dots.
8. **Depth of field.** The near and middle columns are almost all sharp.
9. **Particles.** The large soft bokeh discs are missing.
10. **Layout.** Many tiny cells are compressed into the top-right corner, and the near cells are
    larger.
- **Motion and timing:** "These match well."

## What was fixed

- **(1, 2, 3, 4, 9) Shared with V1,** because V2 shares every look setting. The round-3 fixes for
  03 cover them:
  - a greyer steel blue and cooler pale tiles;
  - darker silver seams;
  - more veil;
  - fewer, larger and softer particles.
- **(6) Text.** The stroke weight was reduced (shared with V1).
- **(8) Depth of field.** The V2 lens now focuses further out (16.5 → 18.5), so the near rows at the
  bottom left are soft, the middle columns are sharp and the far top-right is blurred, as in the
  reference.
- **(5, 7, 10) Kept.** They follow from the new angle itself:
  - The far top-right is the far end of the table, so it is hazed by depth.
  - The arrow column is the farthest column.
  - Perspective compresses the far cells.

A second sub-agent checks the re-rendered video (`match-04-r2.md`).
