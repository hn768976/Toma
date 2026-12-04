# 02-V2-cpu-circuit visual check, round 1 (fresh sub-agent, camera-movement change declared)

1. **Trace style.** Thick, evenly spaced zig-zag bands with white cores, covering about 45% of the frame at 5 s against 30–35% in the reference. The reference has thin, irregular, gently curving light trails, and at 9 s only a few fading streaks.
2. **Components.** Ours are solid black 3D boxes, dense in the upper half and sparse below. The reference uses light-grey outlined chips evenly across the board.
3. **Board.** Ours is cooler navy, darker and more contrasty, with a reddish pool around the main chip. The reference is warmer brownish grey.
4. **Chip glow at 1 s.** Ours shows the full gold pin ring and lavender bars at 1 s; the reference has only a thin outline. They are similar from 5 s.
5. **Fan.** Thinner, more spiral blades, a dark hub and a deeper recess. The reference has broad blades, a metallic hub with a highlight and a white-hot side glow.
6. **Particles.** Fewer (20–25 vs 40+), brighter and harder-edged.
7. **Depth of field at 9 s.** Ours has dense, hard-edged saturated bokeh; the reference has soft brownish smudges and a stronger foreground blur.
8. **Side-chip layout.** Different, which follows from the camera change. The octagon core is a smaller, sharper dot.
9. **Finish.** Ours is cleaner CG with some aliasing on distant traces; the reference is softer and more filmic, partly from compression.
10. **Empty space.** Neither has empty areas.
11. **Timing.** Matches: no traces at 1 s, full bundles at 5 s, a low close-up with heavy DOF at 9 s.

**Change clearly visible: YES.** It opens on an oblique perspective instead of the flat top-down view, and the 9 s framing differs.
**Same concept and quality: YES.** The same scene, elements, colour scheme and depth-of-field arc, at comparable render quality.

## Fixes

Both answers are YES in round 1, so no V2-specific fix was needed. Items 1–7 and 9 are the shared V1 look and design differences, already worked through in the three V1 rounds (see `A-visual-V1-r1..r3.md`). The rest are recorded in QC-report section 7.
