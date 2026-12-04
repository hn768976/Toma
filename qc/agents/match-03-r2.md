# Visual match, video 03 (V1 ticker-table), round 2

A new fresh sub-agent compared the video re-rendered after the round-1 fixes
(`qc/match/03-r2/`). It got the same instruction, verbatim.

## What it said matches now

- **Timing and motion:** "effectively the same". The middle frame is offset by about one row and
  the end frame returns to the start position, in both. All numbers change between frames in both.
- **Layout:** camera angle, perspective, column slant, number of visible rows (13–14) and row
  height "all match closely". The % and $ columns are within 10–20 px.
- **Framing:** both fill the frame edge to edge, and both have defocus in the bottom-right corner.

## Its remaining differences, by impact (condensed)

1. **Tone.** Ours is darker, harsher and less hazy. The reference is milky and low-contrast, with
   nothing near black. Ours also has a darker top-left corner and left edge.
2. **Dark rows.** Ours read as deep navy (about 25/40/70) where the reference is steel blue
   (about 55/85/125). Text on them has low contrast.
3. **Two heavy dark column seams** (% | $ and $ | arrows). The reference's seams are thin, light
   silver bevels.
4. **The right column runs off the frame** ("138", "57.", "503.2"). The reference's values end at
   about x 950.
5. **Distance shows as fading, not blur.** Our far text goes pale grey but stays sharp. The
   reference's far text is blurred but stays dark, and the top of its % column is crisp black.
6. **Particles.** Ours has dozens of tiny hard specks. The reference has 10–15 soft glowing dots
   (3–6 px) and a larger faint orb.
7. **Light rows.** Ours are slightly lavender, with a heavy dark band along the bottom (chunky
   raised bars). The reference's are flatter, with a crisp top highlight.
8. Ours has dark text on the far-left dark rows; the reference's looks light from haze.
9. Our arrows on light rows are washed out; the reference's are a clear steel blue.
10. Our right-column text is slightly bolder.
11. The right column copies the $ value of the row below more mechanically than the reference does.

## Checked and fixed

- **(2, 3) Measured before changing anything.** Median tile colours in the centre already matched
  the reference (dark: reference `#2b4967`, ours `#304460`). At the left and right edges our dark
  cluster was much darker (`#193658` against `#304a68`), while light rows matched everywhere.
  - The cause was the dark column seams. They are now thin light-silver bevels (`PALETTE.seam`),
    and the rows keep a dark shadow line, as in the reference.
- **(5) Pale far text.**
  - The cause: the glossy sheen was added equally over the black print, so text on dark rows turned
    grey. The sheen is now scaled by the print's brightness, so text stays dark.
  - Thin regular-weight text also averages away when minified. All text now has a little extra
    weight (a stroke of 3–4.5 % of the font size).
  - Focus moved slightly further out (16.8, range 5.0), so the top of the % column is in the sharp
    band.
- **(4, 10) Right column.** The values are right-aligned at 60 % of the column (was 93 %) and
  slightly smaller (0.42 of a row), so they sit inside the frame as in the reference. The arrows
  moved with them.
- **(6) Particles.** 70 larger, softer motes (was 150 small).
- **(7) Tile shading.** The bottom shadow is softer (alpha 0.6 → 0.35).
- **(9) Arrows on light rows.** A clearer steel blue (`#4f6f97`).
- **(1) Haze.** More veil (0.035 → 0.06) and bloom (0.35 → 0.5).
- **(8, 11) Not changed.** They are minor; the ticker logic is part of the design.

Look-dev after round 2: 6 of 23 measures out of range. They are mostly ones a CG table without a
hot spot can't hit, such as hi90 and glow_r50 (see the report).
