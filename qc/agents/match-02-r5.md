# Visual match, video 02 (V2 hud-tunnel, palette change), round 5

A new fresh sub-agent (`qc/match/02-r5/`), with the step 8 instruction and the V2 palette clause,
verbatim.

## Its answers

- **Is the palette change clearly visible? Yes.** "The change is obvious at a glance."
- **Is everything else the same concept and quality? No.** "The broad idea is the same", but it
  found it "much darker and lower in contrast", with a different surface build. It said the rings
  are no longer the focal point and the depth of field is weaker.
- **Matches well:** the camera angle and tilt, the disc placement, the position and size of the
  ring stack, and the position and core size of the light.

## Its differences, by impact (condensed)

1. Brightness: about half the reference's; the gaps between lines are near pure black.
2. Fewer of the long, thin, bright concentric arcs and radial spokes; more chunky tiles and
   glyph-like texture.
3. The floating rings are dim and thin, with no bloom.
4. The rings sit slightly off the axis of the disc's centre.
5. The lower right is empty; the large blurred outer blocks are missing.
6. A heavier vignette on the right.
7. Weaker foreground blur.
8. Less glowing haze on the rim.
9. Less bloom on the elements.
10. Particles: similar count, but sharper.
11. Frames 1, 2 and 3 look almost identical (the 2-cycle loop puts 0 s and 5 s at the same phase).

## Checked and fixed

- **(1) Measured.** Luminance of the middle frame, encoded 960 px:

  | | mean | p50 | p90 | p99 |
  |---|---|---|---|---|
  | reference | 77.3 | 62.8 | 168.0 | 221.5 |
  | 01 before | 57.5 | 40.1 | 150.4 | 214.3 |
  | 02 before | 44.3 | 29.6 | 114.4 | 186.0 |

  V1 was too dark in the mid-tones as well, so the fix is shared. The grade gamma went 1.0 → 0.82
  and the ambient 0.14 → 0.20. On a still at the same frame this gives:

  | | mean | p50 | p90 | p99 |
  |---|---|---|---|---|
  | V1 after | 75.0 | 62.9 | 172.6 | 221.9 |
  | V2 after | 66.9 | 55.0 | 145.0 | 196.8 |

  V2's lines and panels were also brightened (`#a6f0ff` → `#c4f6ff`, `#123441` → `#1b4a5a`). The
  rest of V2's gap to the reference is the palette itself: teal on dark has a lower luminance than
  white on grey.
- **(2) Line work.** Continuous concentric lines 0.16 → 0.26 of the ring mix; long spokes back up to
  35 % of rings.
- **(3) Rings.** They are brighter through (1).
- **(7) Foreground blur. Tried, and reverted.**
  - A focus further out (10.0, range 2.2) blurred the core and the rings but left the lower-left
    rings sharp. In this camera those rings are about as far from the lens as the core is.
  - The reference's lower left is closer to its lens; a matching camera would need a different
    geometry layout. Listed under "Could not be matched".
- **(4, 5, 6, 8, 9) Not changed.** Listed under "Could not be matched".
- **(11) Expected.** This is the loop design.

The hud-tunnel finals were re-rendered, and a sixth sub-agent checks 02 (`match-02-r6.md`).
