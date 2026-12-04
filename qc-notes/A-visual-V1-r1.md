# 01-V1-cpu-circuit visual check, round 1 (fresh sub-agent, frames at 1.0 / 5.0 / 9.0 s)

1. **No traces at 9.0 s.** The reference still has white/orange pairs running up-right and to the left edge, and blue lines running lower-left and curving right.
2. **9.0 s background too busy.** The top 40% is packed with bright, saturated orange/blue bokeh dots. The reference is dark and soft, with sparse dim bokeh and an almost black upper-left.
3. **Traces at 5.0 s.**
   - No white lanes in the orange bundles; the reference has about 1/3–1/2 white.
   - Ours are rigid, evenly spaced parallel bundles with zigzag corners; the reference has thin, organic, fanning lines.
   - The blue bundles at the top-right and bottom-right corners are missing.
   - There is an extra blue bundle at the lower left.
4. **Trace visible at 1.0 s.** The reference has none yet.
5. **Board.** Ours is cooler navy with fine grain and solid black chips, and about 30–40% emptier. The reference is warm charcoal, dense with outlined chips and LED dot pairs.
6. **Fan.** Ours has about 16 thin dark spiral lines on a flat peach disc with a weak core. The reference has about 10 broad curved deep-red blades with white-orange highlights and a hot yellow-white core.
7. **Side chips at 1.0 s.** Ours have bright silver frames with orange pins and saturated blue mosaic screens, and the right chip sits about 50 px high. The reference has dark grey frames and pale washed-out screens. The top chip is larger and salmon-framed.
8. **CPU at 1.0 s.** Ours is square to the frame with pin dots and casts a reddish board glow. The reference is rotated about 3°, with a beveled orange frame and no pin dots.
9. **Particles.** Ours are brighter and larger (6–12 px), with big 40–80 px blurred balls. The reference has small dim specks (3–8 px) and a few faint 30 px discs.
10. **Chip layout at 5.0 s.** The upper-left and upper-right chips are smaller and shifted. There is an extra large blue chip at the bottom.
11. **CPU at 9.0 s.** Ours is about 150 px wider and its lid sits higher. There is a part with orange pins at the lower left where the reference has a blurred blue screen, plus extra reddish parts in the foreground.
12. **Edge glows.** Similar; the reference blooms a little more and softer.
13. **Focus.** Similar overall; ours is slightly sharper at 5 s.

Verdict: camera path, main layout and palette are close. Board density, fan, trace styling and timing, and the 9 s finish fall short. Roughly 60%.

## Fixes after round 1

Checked first against the reference at 0.6/0.9/1.2/1.5 s and 6.5/7.5/8.5/9.9 s:

| Item | Fix |
|---|---|
| 1 | All trace bundles drain 1.0 s later with a 40% shorter stagger (`BUNDLES[].retractStart/retractStagger`). The spill lights follow. Traces are now present at 8.5–9 s and gone by 9.9 s, as in the reference. |
| 2 | Fog density now animates (`LOOK.fog.densityKeys`): 0.04 until 4 s, then 0.065 at 7 s and 0.095 at 10 s. The far board and its out-of-focus lights sink into darkness as the camera drops. |
| 3 | `whiteFraction` of the orange bundles raised to 0.5. |
| 4 | Bundle W starts at 1.05 s instead of 0.9 s, so the first trace appears at about 1.2 s as in the reference. |
| 6 | Fan texture: 9 broad blades instead of 12, more sweep, deep-red/orange blade gradient with a cream-white core. |
| 9 | Dust smaller and dimmer (size 0.17, intensity 0.75, 10% big discs at size 0.5 and intensity 0.2). |
| 11 | End camera distance 3.95 to 4.25 (and 4.6 to 4.8 at 8.5 s), so the CPU fills less of the frame. |

Not changed, because they are content or design differences, not look:

- exact trace routing and organic lane spacing (3);
- board chip density (5);
- side-chip and CPU detailing (7, 8, 10).

Board colour was left as tuned in look-dev: the look-check sub-agent had asked for a cooler grey-blue board, the opposite of item 5.
