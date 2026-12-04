# Visual match, video 03 (V1 ticker-table), round 1

Fresh sub-agent. It saw only `qc/match/03-r1/reference-{1,2,3}.png` and `attempt-{1,2,3}.png`
(0.0 / 5.0 / 9.9 s) and was given the step 8 instruction verbatim.

## Its findings, by impact (condensed; wording and numbers kept)

1. **Dark rows.** Ours are too dark and too navy: about #2d4670 to #1c2c4a, against the
   reference's mid steel blue of about #3c5f8e. Ours also have a strong top-to-bottom gradient.
   The text on them nearly disappears.
2. **Thick black bar** (about 10–15 px) before the right column. All of our column seams are dark
   lines, where the reference has thin, light silver bevelled seams.
3. **Cushioned tiles.** Our light rows have a strong vertical gradient, near-white to blue-grey.
   The reference tiles are flat silver (about #cdd4de) with a crisp top highlight.
4. **Perspective too weak.** In the reference the rows fan out from a vanishing point off-frame
   left. Lower rows drop about 100 px across the frame, and row height grows from about 40 px
   (left) to 60 px (right). Ours are nearly parallel: about 30–35 px drop, 48 to 52 px height.
5. **Right column.** Our numbers are cut off by the frame edge. Our arrows are large and black; the
   reference's are small and light (white on dark rows, light grey-blue on light rows).
6. **Depth of field.** In the reference, the far upper-left is heavily blurred and the near
   lower-right is also soft, with only a diagonal band sharp. Ours has a mildly soft upper-left and
   a sharp lower-right.
7. **Timing.** In the reference every number differs between start, middle and end. Our end frame
   repeats the start frame's numbers apart from about 8 cells.
8. **Drift.** At mid-clip the reference has moved up by about 25 px and slightly left; ours has
   moved down by about 15 px. Both return to the start by the end.
9. **Dark areas.** Ours are darker in the top-left and corners (close to #101a2c). The reference's
   darkest areas stay blue (about #1f3550).
10. **Particles.** Ours has about 10–14 specks, which are crisper; the reference has about 15–20
    softer specks plus a few large faint bokeh discs. The discs are missing from ours.
11. **Type.** Our letters are spaced slightly wider. The reference's 4-digit price column mixes 3-
    and 4-digit integer parts.

## What was checked and fixed

- **(4) Perspective: confirmed, and the biggest error.** The old fit used landmarks along only three
  column edges, so it left the row convergence and the column proportions free.
  - The camera was re-solved from 5 row edges detected across the whole frame (rms 1.3 px).
  - The column widths were measured through that camera: the reference's columns are about 4.0–4.3
    row heights wide, against our 2.2–3.4.
  - New camera: fov 30.5° (was 11.9°), with no lens distortion, since the reference's rows are
    straight.
  - Rows and seams now overlay the reference's exactly.
- **(7) Timing: confirmed.** It came from forcing a seamless loop, which the reference does not do.
  Values now run without wrapping, so the last frame shows new numbers. The drift still returns to
  its start, as in the reference.
- **(8) Drift: measured by phase correlation.** The vertical drift already matched in direction and
  size (the sub-agent misread it). The reference also moves up to about 12 px horizontally, which
  ours did not, so `DRIFT_X_FOURIER` was added.
- **(1, 3, 9) Tile colours.** Fixed against median tile colours measured on frame 0, centre region:
  - reference light `#93a5b8` / dark `#2c4a68`;
  - now light `#919eae` / dark `#344967` (before: `#8392a4` / `#3a547e`).
  - The tile gradients are flatter. The haze is a lighter blue.
- **(2) Groove.** The channel before the ticker column was narrowed (0.12 → 0.05) and given the
  seam colour. The tile left bevels are brighter.
- **(5) Arrows.** They are now small and light, as in the reference. The cut-off right-column
  numbers came from the old framing; with the new camera the column falls where the reference's does.
- **(6) Depth of field.** Re-tuned for the closer camera: focus 15.6, range 4.0, bokeh 5. The far
  upper-left and the very near rows are now soft, with a broad sharp band through the middle.
- **(11) Type.** The ID and price4 text is larger (0.34 / 0.38 of a row), matching the reference
  more closely.
- **(10) Particles.** Not changed. The bokeh discs are faint and add little to the overall
  impression.

The look-dev measures went from 11 to 5 out of range after these changes.
