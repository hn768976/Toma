V1 iridescent-bubble visual match, round 2 (fresh sub-agent; same 3 reference frames vs the re-rendered V1).
Verdict: "moderate match". Size, position, black background, no particles and colour order all close.
Differences listed:
1. Interior reads as cloudy blotches (smoke / hazy planet) instead of glass: smooth shading plus a soft reflected highlight.
2. Rim soft, even and 2-3x too wide with colour blotches; ref rim thin and crisp with many short sharp glints (white/cyan/green/magenta), brightest upper-left and right.
3. Dimmer and flatter (interior p99 187 vs 238; typical 60 vs 93 at the start); ref start centre violet-blue (82,108,190) vs navy.
4. Rim leans lilac/lime; ref rim mostly cyan and white. Middle frame murky teal vs ref blue-to-green gradient.
5. Halo wider than the ref's tight edge glow.
6. Outline lumpy (dents, flat spots); ref near-perfect circle with a ragged, sparkly edge.
7. Size/position match (~31% of width); 12-14% of the frame lit in both.
Fixes applied:
- Highlight wash rebuilt as a smooth tangentially-stretched reflection (no noise warp).
- caustics 0.4 -> 0.25, spotAmount 14 -> 9, shadeOpposite 0.5 -> 0.35.
- Rim: width 0.032 -> 0.021, added short sharp glints, white threshold lowered, rimSaturation 0.62 -> 0.45, rimGain 0.95.
- Bloom 0.16 with mips [1, 0.3, 0.05].
- Wobble 0.016 -> 0.008.
- innerGain 0.8, saturation 1.15 -> 1.3.
Per-second series after the fix: rim 103/130/149 vs ref 101/128/139; interior 95/120/137 vs ref 85/101/114 (the ref interior includes its grey watermark).
