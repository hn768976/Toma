Round 2 look check (fresh sub-agent, pairs agentpairs/A_lookdev_r2_pair{1..3}.png). Ref = left.
1. No clipped white specular hot spots in attempt (ref: 8.5k px >200 upper-left on pair 1, white blowout right side on pair 3; attempt tops ~201).
2. Lower hemisphere too dark (pair 1 lower-left 135 ref vs 64; pair 2 lower half ~105 vs ~60); attempt has a hard-edged bright cap, ref light wraps gradually.
3. Core too dark/grey on pairs 1-2 (ref (87,130,192) vs (44,82,132)); pair 3 matches.
4. Iridescence: ref thin crisp rim with fine streaks; attempt wide wavy saturated band and large magenta/olive/green blotches inside.
5. Glow outside the edge wider on pair 2 (attempt 49 at 1.05R vs 6).
6. Less fine detail inside (Laplacian 1.6 vs 3-4; partly ref JPEG + watermark).
7. Ref rim uneven/broken and brighter on the right; attempt even.
8. Background pure black in both; no haze, rays, vignette or visible grain in either.
Fixes applied: white specular core added to the highlight (spotWhite), shadeOpposite 0.85->0.5, spotRadius 0.33->0.45, innerEdgeLift 0.5->0.15, specGain 1.1->0.5, rimSaturation 0.45->0.35, rimWidth 0.034->0.026, rim noise frequency x1.8, bloomStrength 0.22->0.14.
