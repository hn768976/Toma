# Visual match, video 02 (V2 hud-tunnel, palette change), round 3

A new fresh sub-agent compared the video re-rendered after the round-3 V1 fixes (`qc/match/02-r3/`).
It got the step 8 instruction plus the V2 palette clause, verbatim.

## Its answers

- **Is the palette change clearly visible? Yes.** "Monochrome grey and white" becomes "teal
  linework and an amber/orange glow, background and particles. You can see this immediately."
- **Is everything else the same concept and quality? No.** The concept is broadly the same: a
  tilted HUD disc of rings, three floating rings, a light at the top right and dust. The quality is
  flatter and sparser.

## Its differences, by impact (condensed)

1. **Centre.** A large dark recessed well (about x 380–640), where the reference has a bright,
   tiered cone filled with dense detail. The chunky segmented ring sits at about 65–70 % of the
   reference's radius.
2. **Glow.** It doesn't spill over the disc, and there is no milky haze over the disc.
3. **Brightness.** The teal lines are mid-bright on near-black. The amber background stays bright
   all the way down the right side.
4. **Detail** is coarser and sparser than the reference.
5. **Depth of field.** The strong foreground blur is missing.
6. **Panels.** The out-of-focus panels beyond the disc edge on the right are missing.
7. **Empty frame.** About 35 % against about 20 %.
8. **Particles.** Slightly too many, plus a few bright glowing ones over the disc.
9. **Floating rings** are the closest match: same three rings, same area, slightly dimmer.
10. **Line weight** is slightly heavier.
11. **Motion.** The outer layers move 40–60 px by mid-clip; the reference barely moves.
12. Dither noise at the disc edge.

## What was fixed (shared by V1 and V2 unless marked)

- **(1) Centre.** The core tiers were widened by 1.3× (out to r 2.11), so the slab band now sits at
  r 2.25–2.60, about where the reference's bright band is.
  - The tiers step from z −0.55 at the rim down to −1.11 at the centre.
  - Their tick and circuit rings have shaded backings, so the cone reads as stepped surfaces, not a
    hole.
  - Densities were raised by 1.5×.
- **(2) Haze.** The veil was raised (0.10 → 0.15), so the key light hazes over the disc.
- **(3) V2 palette only.** Brighter lines (`#7fe6ff` → `#a6f0ff`) and a darker amber mid-background
  (`#5a3a26` → `#3e2819`), so the background falls off toward the bottom right.
- **(4, 11) Detail and motion.** `FOLDS_PER_UNIT` 6 → 10. Each ring's pattern repeats more often, so
  the detail is finer. Each ring still turns by exactly one repeat per clip, so the motion is
  smaller and slower (the loop is unchanged).
- **(5) Foreground blur.** The focus range was narrowed (2.4 → 1.6).
- **(8) Particles.** The near bokeh motes were reduced from 9 to 4.
- **(6, 7, 10, 12) Not changed separately.**
  - The larger core and the finer rings fill more of the disc.
  - The dither (±1/255) is required by the spec.

A fourth sub-agent checks the re-rendered video (`match-02-r4.md`).
