# 01-V1-cpu-circuit visual check, round 3 (fresh sub-agent, frames at 1.0 / 5.0 / 9.0 s)

1. **Background colour.** Ours shows a lifted blue-purple haze (about #2a2a3a) with fine speckle; the reference is near-black warm charcoal (about #15–1c). Worst at 1.0 s. At 9 s the reference's top-left is almost black, while ours has orange/blue bokeh there.
2. **Trace shape and routing at 5 s.**
   - Ours are evenly spaced zig-zag bundles; the reference has thin, smooth, fanning curves.
   - The top-right and bottom-right corner blue bundles are missing, and the wide 15-line blue fan to the octagon chip is only about 6 lines in ours.
   - There is an extra blue bundle at the lower left.
3. **Traces at 9 s.**
   - The reference upper traces are crisp thin white+orange pairs; ours are wide, blurry beige "tubes" because they are out of focus.
   - The five-line blue bundle on the right is missing.
4. **Fan.** Ours is now too pale (white-peach blades with thin dark gaps) and its hub is light. The reference fan is about 10 broad deep red/orange blades with a hot core and a dark glossy hub. Size and position match.
5. **CPU package.**
   - Ours is axis-aligned, where the reference is rotated 2–3°.
   - Ours has a dotted pin ring and a lighter brown lid.
   - Ours has a reddish halo at 1 s.
   - The pins at 9 s are softer.
   - The blue strips are thinner and whiter. Bounds match.
6. **Octagon chip.** A flat saturated salmon slab, much too bright. The reference has a dark body with an orange petal glow.
7. **Board density.** Sparser; the blue grid is more prominent.
8. **Blue tile chips.** Finer tile grid, black body vs grey bevel, weaker orange under-glow, and an extra bottom chip at 5 s.
9. **Depth of field at 9 s.** The background bokeh is denser and brighter, and the foreground parts are reddish where the reference's are grey.
10. **Particles.** Ours are smaller, sharper and whiter, with fewer large soft discs.
11. **Grade.** Ours is flatter and brighter, with a more mid-tone haze.
12. **Camera and timing.** Match well.

Verdict: composition, camera move and timing are fairly close. Colour/contrast, fan, octagon chip and trace styling differ. About 60–65%.

## Fixes after round 3 (last round; no further sub-agent check)

| Item | Fix |
|---|---|
| 1, 11 | Board colour `#1e1b23` → `#1b191b` (neutral charcoal, no blue), board line glow 0.45 → 0.38, grain 0.015 → 0.012 (less speckle). Test stills: shadow colour at 1 s is now (22.7, 21.5, 23.4) vs reference (20.7, 19.1, 23.1). Means are 39.9 / 63.5 / 81.9 vs 43.7 / 66.2 / 88.7, within 10%. |
| 4 | Blade gradient set midway between rounds 2 and 3 (cream core → peach → orange-red → deep red rim). Hub darker and glossier (`#262c36`, metalness 0.6). |
| 6 | Octagon chip body emissive cut to about a third (0.22 → 0.07 red), so the body reads dark red-black and the octagon carries the glow. |

Not changed, and documented in the QC report section 7:

- **Trace routing and style (2, 3).** Our traces are an original procedural routing on a grid with 45° bends. Copying the reference's exact routing would reproduce its design, not its look.
- **Out-of-focus upper traces at 9 s.** These follow from our physically based DOF. In the reference those traces are in focus, which would need a second focus plane.
- **Board density, chip layout and tile chips (5, 7, 8).** These are layout and design differences.
- **Particle size (10).** It was already reduced in round 1. The round-3 look check had asked for the opposite (softer and fewer large discs), so it was left between the two.
