V2 iridescent-bubble visual match, round 2 (fresh sub-agent on the render made after the round-1 fixes; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (start 189 px wide, left of centre -> end 345 px wide, right of centre; push-in plus left-to-right drift). Same concept and quality: NO.
Differences listed:
1. No crisp white-hot glints on the rim (ref peaks 253-255, streaks and spikes); V2 highlights soft blobs, p99 inside the bubble 185/213/225 vs 238/231/241.
2. Softer overall (edge energy inside the bubble ~4-5 vs 9-13); rim a smooth pastel band with blotchy "cloud" patches on its inner edge instead of fine swirling bands.
3. End frame: flat hazy grey interior with a broad bright patch, no defined reflections (ref dark glassy interior with distinct reflected highlights).
4. Outer bloom weaker at the start and end (faint-halo pixel count 1.4k / 4.7k vs 8.1k / 9.9k).
5. Start darker and duller (mean 47,80,123 vs 71,109,144), weaker rim colour.
6. Colour progression over time matches (7 s teal 72,116,134 vs 79,125,140; end grey 79,91,93 vs 82,89,92).
7. Outline a smooth even line; ref broken up by flares, thicker and more luminous.
Fixes (shared look, so V1 gets them too):
- Rim rebuilt as a crisp main line (0.6x width) plus two thinner, broken, wavy arcs just inside it (gated by angular noise), so the silhouette reads doubled and streaky like the reference; the inner refraction arc is now a thin line, which removes the cloud patches. rimGain 0.85 -> 1.1 to keep the rim energy (the per-second series had it ~20% under the reference).
- Crisp rim glints: 5 short hot streaks along the circumference (config GLINTS, look glintGain 1.8) that drift and pulse slowly; they clip to white and bloom. (Square "window" reflections were tried first and rejected: they read as small artefacts inside the bubble.)
- Lens softness 0.3 -> 0.12 px.
- Bloom strength 0.22 -> 0.3, mip weights [1, 0.45, 0.12, 0, 0] -> [1, 0.55, 0.25, 0.08, 0] (wider halo).
- rimSaturation 0.45 -> 0.55.
- innerEdgeLift 0.6 -> 0.9 (darker see-through centre), highlight wash spotWhite 0.9 -> 1.2 with radius 0.28 -> 0.2 (a more defined reflection, not a broad haze).
