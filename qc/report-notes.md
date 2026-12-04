## 5. Sub-agent reviews and fixes

Each review used a **new** sub-agent. Each one got only the images and a fixed instruction, with no history and none of our numbers.

### 5a. Look-dev checks (step 4A): lighting, atmosphere and texture only, 3 image pairs

**neon-coming-soon** (moments 2.0 / 6.0 / 8.0 s):

Three rounds were run. Their notes are combined below (per-round wording was not kept):

| Rounds | Main notes across rounds 1–3 | Fixes |
|---|---|---|
| 1–3 | The glow should be a cloudy, uneven oval, not a clean halo. Light along the tubes is too even (it should be uneven and hot in places). The glass fill should be darker, with bright edges. Remove the star spikes. Flare streaks too long. Image a little too crisp. Too much dust. Hue reads aqua rather than cyan-blue. | Cloudy smoke glow from a low bloom mip × fbm. Light varies along the letters, with hot spots near the flares. Glass fill = cloudy noise × edge proximity, gain lowered. Starburst removed; flares shortened. Softening mix with the half-res mip. Dust cut to 2 % strength at 7 % cell density. Glow and flare tint moved towards blue. One fix overshot (p95 0.88, detail 0.69): exposure, smoke and the hot term were pulled back, and the glass fill was taken out of the hot term (it looked milky). Final: within target 18/24, 17/24, 18/24. |

**satin-folds** (moments 1.0 / 10.0 / 7.0 s):

| Round | Main notes | Fixes |
|---|---|---|
| 1 | Too pastel and greyish (green in the sheen). Needs blue sheen at the top-left, crisp specular streaks along the folds, light pooling lower-right with a darker left and top, and grain. Highlights at 7 s are pink-magenta. | Saturated palette. Anisotropic satin BRDF aligned to the fold tangent. Key gradient towards the lower-right, cool fill from the top-left, left/top falloff, grain. Pink sweep colour. Fold spacing refitted with crest constraints on all four edges. |
| 2 | Highlights are thin and sharp; the reference has broad, soft, pale satin sheen. The upper-left should be darker, with less cyan on the rims. Slight overall softness wanted. At 7 s: big white-lavender patches in the lower-left and centre, and darker troughs. | Wider sheen lobe with a paler sheen colour. Broad soft "light pools" on the lower-right flanks. Wider normal footprint for softer edges. Cool fill and its rims reduced; left falloff deeper. Sweep narrowed, re-pathed and made more saturated. |
| 3 | Light is still too even across the folds; it should gather lower-right. Midtones about 10 % too bright. At 7 s the sweep was pale and washed out and lit too much of the frame. Add grain. | Key gradient made steeper (low end 0.12), pools ×0.9, exposure −8 %, sweep more saturated (#de86f2) with a tighter lobe and stronger intensity. Grain left as is: our measured grain already exceeds the reference, whose texture is compression noise. Final: within target 18/24, 16/24, 15/24. |

### 5b. Final video checks (step 8B): 3 reference frames and 3 of ours, fixed instruction

| Video | Round | Verdict | Notes | Action |
|---|---|---|---|---|
| 01-V1-neon-coming-soon | 1 | **fail** | Hard rectangular crop on the outer letters at 10 s (the reference fades them softly). "Doubled, offset copies" of letters at 2 s. Missing smoke texture. Paler colour and hollower letters. Type a little narrow at 2 s. | Debugged layer by layer: text layer and emission were clean. The "doubles" were each letter's inner and outer contour lit as separate thin slivers by a fine reveal mask, plus an early glass fill. Fixes: coarser reveal chunks, glass fill delayed to 2.4–3.2 s, edge glow switched from offset taps to a mip-mapped blur, smoke moved to a coarser mip (finer mips aliased into letter shapes), outro feathered with a blur ghost and smoke. |
| 01-V1-neon-coming-soon | 2 | **fail** | Hollow letters at 6 s (wants translucent glass fill). Dark blotches at 2 s (unlit segments pitch black). Outro still clips C and N. Colour should be more saturated. Haze. | Unlit tube segments get a dim floor (14 %). Outro feather widened to −0.20…+0.18 around the radius, with a wider blur ghost. Outro radius retimed to keep the measured brightness curve. Glass fill gain 0.38 → 0.52. |
| 01-V1-neon-coming-soon | 3 | **pass** | Remaining: the 2 s build-up should be more broken and glitchy, with smoke wisps. More smoke and turbulence through the letters. A brighter centre hot spot in the outro. Letter fill a little pale. Faint ring where the outer glow meets pure black. | None. Three rounds used; remaining items are listed in §8. |
| 02-V2-neon-coming-soon | 1 | **pass** | Palette change clearly visible; same concept. Polish: outro edge fade (later fixed in V1 round 2), stronger flare hot spot, more smoke, inner fill, flicker texture. | Shared fixes from the V1 rounds apply to V2 (same code). |
| 02-V2-neon-coming-soon | 2 (after the shared fixes) | **pass** | Palette change clearly visible; same concept and quality. Polish: more broken build-in, more glass volume, stronger flare hot spot, outer letters slightly too bright in the outro. | None. |
| 03-V1-satin-folds | 1 | **pass** ("only just") | Folds read a bit thinner and more numerous than the soft drapes. A small S-wiggle on the right-hand folds. Crisp dark gaps between folds. Not enough cobalt blue at the top-left. | Not changed; it passed. An automatic bright-crest count at 1 s does not agree well: x = 2 % → ref 9 / ours 12; x = 50 % → 13 / 4; x = 94 % → 10 / 3. The peak picker also counts sheen streaks, so these numbers are only a rough guide. Fold geometry is an approximation; recorded in §8. |
| 04-V2-satin-folds | 1 | **pass** | The camera change is clearly visible (tighter, tilted framing with perspective). Same concept and quality. Polish: sharper satin highlights, more blue at the top-left, fewer and wider folds. | None. |

**V1 vs V2 distinctness:** see `qc/neon-coming-soon-V1-vs-V2.png` and `qc/satin-folds-V1-vs-V2.png`.
- **neon:** the palette swap is obvious in every frame: cyan vs amber/red. The mean absolute difference is small (4–15/255) because most of the frame is black.
- **satin:** the framing diverges more and more as the camera moves (mean absolute difference 34 → 49 → 45/255 at 1 / 7 / 13 s). By 13 s the 30° tilt shows clear perspective.
