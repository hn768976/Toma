# Visual match, video 01 (V1 hud-tunnel), round 3 (the last V1 round)

A new fresh sub-agent compared the video re-rendered after the round-2 fixes (`qc/match/01-r3/`),
with the same instruction, verbatim. Its verdict: "The layout, camera angle and floating-ring
placement are fairly close, but the attempt reads clearly different … roughly 50–60 %."

## What it said matches

- The camera angle (a steep oblique view from the lower left) and the outer edge of the disc.
- The placement of the floating rings: within 10–15 px.
- The square outline shapes at the left and bottom left.
- Neutral greyscale colour and deep darks.
- The motion: mostly still, with a slow drift.

## Its differences, by impact (condensed)

1. **Centre.** A flat, near-black recessed plate, where the reference has a stack of bright rings
   dropping into a deep cone.
2. **Overall darkness.** The disc is mostly mid-grey lines; the reference has many thick
   light-grey to white blocks against black.
3. **Bright band missing.** The wide arc of thick, bright segmented blocks around the core is only
   a thin, dim rim in ours.
4. **Pattern.** Long straight lines and grid-like traces (a circuit-board look) instead of radial
   bars and barcode ticks.
5. **Right side.** The reference fills it with out-of-focus panels; ours dissolves into fog, and
   35–40 % of the frame is haze.
6. **Fog.** Too much grey smoke over the right half.
7. **Glow.** It is larger and softer, and the haze reaches about y 300.
8. **Particles.** Too many, too small and too sharp, with a few bright dots sitting on the disc.
9. **Third ring.** The reference has a third stacked ring going down into the tunnel, and ours does
   not. Our rings are thinner.
10. **Focus.** Thin sharp lines over the blurred foreground; the right side softens early.
11. **Tones.** Compressed into the mid-greys.
12. **Motion.** Larger motion of the outer foreground (the 2-cycle elements).

## What was fixed

- **(1, 9) Centre.** The core tiers now step down into a cone (z −0.39 at the rim to −0.90 at the
  centre), 40 % brighter, with the floor opened under them. A third notched ring sits lower, going
  into the tunnel.
- **(2, 3) Bright band.** The slab band is wider (1.80–2.12), brighter (level 1.1), denser and set
  at the disc surface.
- **(4) Pattern.** Circuit traces 0.36 → 0.22 of the ring mix, blocks 0.07 → 0.12.
- **(5, 6, 7) Fog and glow.** Smoke 0.45 → 0.20, depth fog 0.08 → 0.06, and a tighter glow (radius
  0.055 → 0.045, mid radius 0.35 → 0.28).
- **(8) Particles.** Dust 320 → 200 motes, slightly larger; sparkle 160 → 80.
- **(10, 11, 12) Not changed.**
  - The focus was tuned in round 2.
  - The tones follow from 2–3 above.
  - The motion is the loop design, and the clip as a whole still reads as steady rotation.

This was the third and last V1 round, as step 8 allows. The final video was re-rendered with these
fixes. What is left over is listed under "Could not be matched" in the report.
