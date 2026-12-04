I compared the left and right halves of all three pairs (start, middle, peak) by eye and with per-half pixel statistics. The differences are the same in all three, most important first:

1. **Glow and bloom (left has much more):** On the left, light from the lit dots spreads into a soft magenta-purple haze that fills the gaps, so each lit column reads as one continuous glowing band. On the right, each dot has only a tight halo, so the gaps stay dark and every cell reads separately. This is clearest in the peak frame.

2. **Highlight peak (left is brighter and whiter):** The left's brightest pixels hit about 243–251 out of 255, while the right's stop at about 234–235, so the right looks flattened and capped. In the peak frame the left's hottest areas are near-white (about 252,249,234), while the right's stay cream-yellow (about 250,238,210). So the right's highlights are warmer and yellower; the left's get whiter as they get brighter.

3. **Overall brightness (left is brighter at peak, about equal elsewhere):** At peak the left averages about 106 out of 255 against 95 on the right, with much brighter mid-tones. In the start and middle frames the two are within a few points of each other (start: right about 81 vs 79; middle: left about 86 vs 83).

4. **Shadow colour (left is more neutral, right is more purple):** The left's blacks are a near-neutral dark grey with a faint violet tint (about 15,11,19). The right's are more saturated purple, with less green (about 16,7,22). The left's dark areas also look smoky, with soft dark smears between columns.

5. **Half-lit dots (left is pink-magenta, right is cool lavender):** The right has many dots at a flat lavender or blue-violet (about 87,36,99). On the left, the equivalent dots are pinker and magenta-orange, carry visible orange filament streaks, and fade unevenly into the dark.

6. **Unlit grid:** The right shows a regular grid of unlit dots as dim, evenly lit purple-grey circles with visible rims. On the left the unlit dots mostly vanish into black, with only a few faint, uneven ghost dots.

7. **Variation and messiness (left has more):** The left has random per-dot brightness differences (some hotter, some dimmer), smearing and ghosting, compression blockiness and faint scratchy streaks. The right is uniform and clean.

8. **Sharpness (right is sharper):** The left looks slightly defocused or motion-blurred, with soft dot edges. The right has crisp, well-defined dot edges and grid.

9. **Grain and noise (left has more):** Fine high-frequency texture measures about 30% higher on the left overall (about 6.9–7.8 vs 5.3–5.9), and dark-area noise is 1.2–1.5 times the right's. The left reads as noisier and more video-compressed; the right is smooth and digital.

10. **Filament texture inside the lit dots:** Both show scribbled filament lines. On the left they are coarser, more orange-red and more chaotic. On the right they are finer, more regular and lower in contrast against the cream core.

11. **Vignette and edge falloff:** In the start and middle frames the left has darker edges, especially a dark band along the top and the outer columns. The right is close to evenly lit to the edges and has no vignette. (This is only partly measurable, because where the lit columns sit also affects edge brightness.)

12. **Light direction:** Neither side has a directional key light; the light is purely emissive. Neither has volumetric rays or depth fade. The left's haze gives it a faint sense of atmosphere that the right lacks.

**Summary:**
- **Brighter:** left, mainly at peak.
- **Whiter highlights:** left.
- **Warmer, creamier highlights:** right.
- **Hazier, with more bloom:** left.
- **Grainier, softer and more uneven:** left.
- **More saturated purple in shadows and half-lit dots:** right.

To move the right toward the left: add wide soft bloom, let highlights clip to near-white, desaturate the blacks toward neutral, add noise and blur with per-dot brightness variation, darken the top and side edges, and hide the unlit grid more.