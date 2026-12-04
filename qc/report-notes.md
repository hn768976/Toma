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
__VIDEO_ROWS__
