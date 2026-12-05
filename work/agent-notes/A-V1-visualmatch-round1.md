V1 iridescent-bubble visual match, round 1 (fresh sub-agent; reference frames at 0 s / 7 s / 14 s vs V1 at the same times).
Verdict: "moderately close, about 55-60%": layout, size, black background (about 87% empty in both), no particles, and the colour progression over time all match.
Differences listed:
1. Rim: ref is a glossy, uneven band of smeared white/cyan/pink/green reflection streaks (mostly right and top, dark gaps, clipping to white); V1 a thin even band of fine net-like noise, lilac/green, max ~210-225.
2. Highlight: ref broad diffuse washes; V1 a compact round disc that moves around, and a large blown-out white disc at the end with no counterpart.
3. No outer glow in V1 (ring just outside: 3-7 in ref vs <1); V1 outline perfectly round, ref slightly wobbly.
4. Interior duller at start (V1 ~30% darker, slate vs royal blue) and flatter teal in the middle (ref cyan->blue->green gradient).
5. Purple/green/red blotches inside the V1 sphere at the start (film reflections).
6. Ref bubble swells ~7% over the clip and is slightly non-round; V1 fixed circle.
7. Ref rim bright from the start; V1 rim only comparably bright at the end.
Also found by comparing contact sheets (1 frame/s) myself: in the darker moments the ref rim is the dominant, bright rainbow element.
Fixes applied:
- Interior gain 1.0 -> 0.66 and rim retuned after a per-second colour series of both clips (work/bubble_series.py). Overall interior 89/110/125 vs ref 85/101/114, which the ref's watermark inflates.
- Rim rebuilt as long smeared streaks along the circumference, brighter upper right, hottest streaks going white. rimGain 0.75, rimSaturation 0.62, rimWidth 0.032. The fine 3D net noise was removed.
- White highlight wash now scales with the current key luminance (it had a fixed strength, which caused the blown disc in dark frames). It is broader (radius 0.22) and warped by slow noise so it reads as a wash, not a disc. spotRadius 0.65.
- Bloom 0.22 with wider mips [1, 0.45, 0.12] for a soft outer glow.
- Wobble 0.016 at lower frequency, plus a slow eased swell of 0.975 -> 1.02 over the clip.
- specGain 0.5 -> 0.3 (fewer interior film blotches).
Result: mean frame luminance over the clip 15.33 vs 15.15 for the ref.
