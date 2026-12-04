# Visual match, video 02 (V2 hud-tunnel, palette change), round 4

A new fresh sub-agent (`qc/match/02-r4/`), with the step 8 instruction and the V2 palette clause,
verbatim.

## Its answers

- **Is the palette change clearly visible? Yes.** "Teal and amber clearly replace the reference's
  neutral grey and white."
- **Is everything else the same concept and quality? No.** "The broad concept matches", but it
  looks "dimmer, softer and less finished".

## Its differences, by impact (condensed)

1. **Floating rings** are dim grey-teal, less bright than the tiles, and read as a diagonal chain,
   not a column on the disc's axis.
2. **Centre.** A wide, empty, dark ring separates the outer slab ring from the inner tiers.
3. **Brightness.** No near-white highlights anywhere, so the frame looks flat and murky.
4. **Glow.** Smaller and weaker, and it barely lights the disc.
5. **Darks.** The background is near-black over most of the right side.
6. **Size.** About 35 % of the frame is empty, against about 20 %.
7. **Panels.** The large blurred panels at the far right are missing.
8. **Depth of field.** The focus pull is weaker.
9. **Detail.** Chunky matte tiles, few hairlines, no glyphs.
10. **Particles.** About 60–80 visible, against about 30.
11. Motion and timing are close.

## Checked and fixed

- **(1, 3) The cause was found in the shader.** Surfaces are lit as base colour × key colour. With
  V2's amber key, the cyan lines were multiplied by amber and came out a muddy mid-teal.
  - The key now passes its full brightness but only 30 % of its tint.
  - V1's key is neutral white, so V1 is unaffected (checked on a still).
  - V2's lines now come out as bright cyan.
- **(2) Dark ring.** A band of light tiles now sits on the rim of the cone (r 1.76–2.12), so no dark
  gap opens between the core and the slab band.
- **(4) Glow.** V2's glow core is lighter (`#ffc27a` → `#ffd9a6`).
- **(10) Particles.** Dust 200 → 140 motes (shared with V1).
- **(8, 9) Focus and detail (shared with V1).**
  - The focus range was widened (2.0 → 3.0) with smaller bokeh (9 → 7), so a broad band through
    the middle rings is crisp.
  - Long radial spokes are rarer (40 % → 25 % of rings) and use the old spacing.
  - The rim and slab blocks were toned down (level 0.7 and 1.0), so the core reads as lit tiers
    rather than chunky blobs.
- **(5, 6, 7, 8, 9) Shared with V1 and covered by the V1 rounds.** The remaining structural gaps
  are listed under "Could not be matched" in the report.

Both hud-tunnel finals were re-rendered, and a fifth sub-agent checks 02 (`match-02-r5.md`).
