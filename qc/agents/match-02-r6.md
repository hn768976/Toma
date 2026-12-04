# Visual match, video 02 (V2 hud-tunnel, palette change), round 6

A new fresh sub-agent (`qc/match/02-r6/`), with the step 8 instruction and the V2 palette clause,
verbatim.

## Its answers

- **Is the palette change clearly visible? Yes.** "Nobody would mistake the two palettes for each
  other."
- **Is everything else the same concept and quality? No.** "The broad concept is the same", but it
  judged the build different and the finish lower. It named first the missing depth of field, then
  the missing bloom and haze, then the blocky core.

## Its differences, by impact (condensed)

1. **No depth of field.** Almost everything is sharp. In the reference only the band around the
   centre is sharp, and the left edge, the lower-left foreground and the right panels are heavily
   blurred.
2. **The core** is a stepped well of chunky opaque tiles, where the reference has a fine,
   see-through wireframe funnel with a few thick bright arcs.
3. **Bloom and haze** around the rings are weak.
4. **The floating rings** are thin and faint, and no longer the brightest focal point.
5. **The detached blurred panels** off the right rim are missing. Our rim has a fine radial fringe
   instead.
6. **Contrast** is lower: muted pale teal highlights.
7. **The flare** is less hot at the core, and the right side is less dark.
8. **Framing.** The dial centre sits about 60 px left and 30 px down.
9. **Long radial spokes** are missing from the foreground.
10. **Specks** are mostly sharp, with few large soft ones.
- Motion and timing are comparable.

## Checked and fixed

- **(1) Confirmed, and the cause found.**
  - Depth of field measured along the view axis cannot blur the lower-left foreground. In this
    camera the outer rings there are about as far from the lens as the core. A focus distance moved
    further out, tried in round 5, blurred the core instead.
  - The circle of confusion is now measured as the 3D distance from the core (`LOOK.dof.focusPoint`).
    Everything within `sharpRadius` 2.0 is sharp, and the blur ramps up to full over a further
    `focusRange` 1.8, with bokeh scale 10. The patch goes into postprocessing's CoC shader, as
    the tilted focal plane does in ticker-table.
  - The core, the slab band and the floating rings stay sharp. The outer rings blur more and more
    toward the frame edges, including the lower-left foreground.
  - This is shared with V1 and fixes the same note from 01 round 3.
- **(2, 5, 8, 9) Not changed.** These are the geometry layout, shared with V1, whose three rounds
  are used up. They are listed under "Could not be matched".
- **(3, 4, 6, 7) Palette-related.** On a light-on-dark teal palette the highlights are less
  luminous than white. V2's lines and panels were already brightened in round 5.
- **(10) Not changed.**

Both hud-tunnel finals were re-rendered.
