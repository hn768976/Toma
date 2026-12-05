V2 iridescent-bubble visual match, round 1 (fresh sub-agent; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (obvious push-in plus a left-to-right drift, the bubble nearly doubles in size). Same concept and quality: NO.
Differences (shared with V1, i.e. look issues, not camera issues):
1. Interior milky/opaque rather than glassy (ref: dark see-through centre and edges, soft inner glow). Hard horizontal "horizon" band at 7 s, grey fog blob at the end.
2. Rim weaker: ref rim reaches pure white with streaky blown-out highlights that bloom outward; V2 rim even pastel, crisp edge, little outer glow; small four-point star sparkles.
3. Rim colours over-saturated pink/green at the end (ref mostly white/cyan/teal).
4. Start frame darker and duller (no bright spot).
5. Colour progression over time matches.
Fixes (applied to the shared look, so V1 gets them too):
- innerEdgeLift 0.15 -> 0.6 (darker see-through centre, light toward the edge); innerMottle 0.12 -> 0.06.
- Removed the short-glint noise (the star sparkles).
- Rim hot streaks blend smoothly to white (x1.35); rimSaturation 0.58 -> 0.45.
- Highlight wash strength now follows the light level with a saturating curve (0.9 * L / (L + 0.08)): visible in dim moments, never a clipped plateau.
- caustics 0.25 -> 0.08.
- Found the cause of the hard "horizon" contour: UnrealBloomPass's luminance high-pass uses a 0.01-wide threshold knee, so bloom switched on along a hard contour across the highlight. The knee is now 0.5 wide (LOOK.bloomKnee). Bloom 0.22 with mips [1, 0.45, 0.12].
