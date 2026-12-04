# 01-V1-cpu-circuit visual check, round 2 (fresh sub-agent, frames at 1.0 / 5.0 / 9.0 s)

1. **Colour and shadows.** Ours has a navy/purple-blue cast and lifted blue-grey blacks with fine noise. The reference is neutral charcoal with a slight brown tint and near-black shadows. There is also a reddish halo above the CPU at 1 s.
2. **Fan.** The reference blades are pale pink-white and lit from inside, with dark red gaps, a red rim and a hot yellow-white bloom at the hub, plus motion blur at 9 s. Ours is a flat, saturated red-orange gradient with sharp brown swirl gaps.
3. **Traces at 5 s.**
   - The reference has thin 1–3 px organic lines with about 30–40% pure white lines.
   - Ours are thicker, evenly spaced ribbons with zigzags and pale-yellow cores.
   - The corner blue bundles are missing, and there is an extra blue bundle at the lower left.
4. **Secondary chips.** The reference has dark grey bodies and pale cyan-white screens. Ours have bright silver bezels, gold pins and saturated mottled-blue screens. The top chip is flat salmon-red, too bright.
5. **Chip layout at 5 s.** There is an extra bottom chip, and the top-left and top-right chips are smaller or closer in.
6. **Board density at 1 s.** Ours is about 40% sparser. The reference is rotated about 3° with slight perspective.
7. **Chip positions at 1 s.** The right chip is about 50 px high and the top chip a bit larger. The CPU matches.
8. **CPU edge lighting at 1 s.** The light strips are on different sides, and ours has a dotted pin ring.
9. **Close-up at 9 s.**
   - The lid is wider.
   - The left white/orange pair is missing.
   - The upper-right traces are thick, out-of-focus gold bars.
   - Only one double blue line runs right.
   - The small parts are reddish.
10. **Depth of field at 9 s.** The reference foreground is soft. Ours keeps the lower half sharp, and its top bokeh is still brighter and denser.
11. **Particles.** Similar count; ours are crisper and smaller.
12. **Timing.** The camera path and trace timing match.

Verdict: composition, camera move and timing are close. It reads cleaner, bluer and more graphic. About 60–65%.

## Measured before fixing

Mean colour of the darkest 30% and of the 40–70% luma band, reference vs ours:

| Time | Mids | Shadows |
|---|---|---|
| 1 s | (37,36,43) vs (33,30,37), ours darker | p5 16 vs 20 |
| 5 s | (59,44,53) vs (50,42,49) | — |
| 9 s | — | (42,28,34) vs (40,32,37), ours less red |

The blue cast is a perception of less red, warm light, not extra blue.

## Fixes after round 2

| Item | Fix |
|---|---|
| 1 | Exposure 0.67 → 0.70 and contrast 0.035 → 0.05 (deeper blacks). The fan light is now keyed over time (`LOOK.fanLight.intensityKeys`: 6.5 → 7.5 at 5 s → 11 at 10 s) so the close-up board is warm-lit, while the top-down start stays free of orange pooling. Test stills: means 43.4 / 66.5 / 84.5 vs reference 43.7 / 66.2 / 88.7. |
| 2 | Fan texture back to pale pink-white blades (white → blush → coral → red rim), with a hot cream-white floor ring around the hub. Blades have soft 5 px blurred edges (reads as slight motion blur) and there are 10 blades. |
| 3 | White-hot lanes now go to pure white in the shader (they were mixing toward pale orange). Traces are thinner (`TRACE_WIDTH` 0.014 → 0.011). |
| 4 | Secondary chips get a dark matte grey package and top (no metallic sheen). Pin/band glow 0.45 → 0.22. Screens are desaturated and lighter (pale cyan-white). |
| 10 | DOF focus range 1.5 → 1.1, so the foreground softens in the close-up. |

Not changed, because they are layout and design differences, not look:

- trace routing and the corner bundles (3, 9);
- chip layout and density (5, 6, 7);
- CPU edge-strip sides (8).
