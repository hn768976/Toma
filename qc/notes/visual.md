#### 03-V1-graph-paper (3 rounds)

1. **Round 1.** Findings:
   - paper too smooth, with large drifting patches;
   - lines vary column to column (stripes), and some segments are broken;
   - slight lavender cast; dust too visible; drift larger than the reference;
   - grid phase off by about 9 px; the reference's dark strip along the bottom edge is missing.

   Fixes: grid origin re-measured on 1080p frames (first vertical line at x≈34, first horizontal at y≈11); bottom strip added (measured 220 → 196 → 172 → 163 levels over the last 3 rows); fine mottling; calmer lines; jitter 5 → 3 px; dust softened; tint neutralised.
2. **Round 2.** Findings: lines too dark, wide and uniform; lines and bottom strip purple; vertical banding; no fine paper grain; texture static between drawings.

   Fixes:
   - The purple came from the cool split-tone term acting on the darkest values. The edge strip is now applied as neutral grey after colour, the split tone is reduced, and the ink is a neutral warm grey.
   - The measured wash table is smoothed with a 3×3 binomial filter, which removes the banding.
   - Finer lines with a gentle waver; finer grain; mottling partly re-rolled per drawing.
3. **Round 3.** Findings: whole lines heavier than their neighbours (reading as stripes); lines slightly soft; even fine grain instead of cloudy texture.

   Fixes: line strength now varies only along each line (short wavelengths), so no whole line is heavier; lines crisper with more waver; more cloudy mid-scale mottle; less grain.

   Verdict after round 3: same content, grid, cell size, phase, drift and bottom strip. The remaining difference is that ours is cleaner than filmed, compressed paper (see section 4).

#### 04-V2-graph-paper: palette change

| Round | Change clearly visible? | Same concept and quality? | Notes and fixes |
|---|---|---|---|
| 1 | Yes | Mostly. Lines too prominent and crisp; broken lines; no fine grain; bottom strip missing. | The shared V1 fixes above; V2 line strength lowered |
| 2 | **Yes** | **Yes, mostly**: "quality is close"; lines a little strong and regular | Shared round-2 fixes |
| 3 | **Yes** | **Mostly yes**: lines about twice the reference's relative contrast | V2 ink lowered from 0.095 to 0.062 (vertical) and from 0.072 to 0.05 (horizontal), then re-rendered |

#### 01-V1-plexus-wave

1. **Round 1.** Findings:
   - dots too large and uniform, in separated rows ("corduroy");
   - a white rim on the crest;
   - plexus too sparse;
   - **foreground bokeh drawn as rounded squares**, and **out-of-focus lines drawn as hard-edged flat beams**;
   - sky cluttered with bokeh;
   - too blue and not magenta enough; depth of field too broad.

   Fixes:
   - **Two real bugs:** the sprite and line quads were sized to the disc radius, but the soft edge extends further, so large bokeh were clipped into squares and blurred lines got hard edges. The quads now cover the whole soft edge, blurred lines use a softer profile, and they fade faster.
   - Finer, denser dots with pink and cyan glints; crest sparkle reduced; denser plexus floating lower; fewer near bokeh, and their cores fade with blur; shallower focus; more magenta in the bloom; more fold relief.
2. **Round 2.** Findings:
   - **the sheet read as a thin ribbon**, with about half the frame empty, where the reference is a broad sheet filling the lower ~65%;
   - **rainbow-coloured dots and a dark hole** in the crease;
   - bokeh too large and glossy; network too sparse; electric-blue glow at the bottom.

   Fixes:
   - **A third real bug:** slope shading could go negative (−0.5 on unlit slopes), adding *negative light* that drew rainbow dots and holes. The shading is clamped and all emitted colour is clamped to ≥ 0.
   - The camera tilts down so the sheet fills the lower two thirds, and blurred near fabric keeps its light.
   - Denser plexus and brighter lines; smaller bokeh without hot cores; more violet low colour; magenta share up.
3. **Round 3 (the last allowed check).** Findings: the sheet still reads as a raised ribbon; the lower right lacks mesh and the big plexus triangles; foreground bokeh are glossy balls with white cores; dots are coarse; the soft haze strands are missing; there is an electric-blue pool at the bottom.

   Diagnosis from the rendered frames: the near half of the sheet was blurred into a smooth glow (blur capped at 40 px), so its dots and lines disappeared and only the crest read.

   Fixes, applied after the last check (rounds exhausted):
   - aperture 500 → 280, with lower blur caps for dots (24 px) and nodes (36 px), so near fabric rows and foreground triangles stay legible;
   - more near nodes kept; node cores halved;
   - camera tilted back up slightly, so the crest sits lower.

   These fixes were checked by me on the look-dev stills and the final frames, and V2 got one more independent check (below).

#### 02-V2-plexus-wave: camera movement (forward fly-over)

| Round | Change clearly visible? | Same concept and quality? | Notes and fixes |
|---|---|---|---|
| 1 | **Yes**: "the view swung well away" | **No**: ribbon instead of a broad sheet; sparse network; oversized orbs; electric blue; rainbow-dot artifact | The same render as V1 round 1. Its findings matched V1 round 2 exactly, so the same fixes apply (negative light, frame-filling sheet, density, bokeh). |
| 2 | **Yes** | **No**: ribbon rather than terrain; empty lower right; glossy oversized bokeh; sparse plexus; middle frame loses the glowing ridges | The same causes as V1 round 3; the same fixes |
| 3 (final) | **Yes**: "the middle frame is framed very differently" | **No**: "clean and well made", but a narrow twisting ribbon rather than a hazy terrain; **dark stripes in the blurred near body**; cored orbs; denser, sharper and more saturated | Not fixed: the three attempts are used up. The stripes come from the round-3 depth-of-field trade-off (see section 4). |
