# Visual match, video 04 (V2 ticker-table, camera angle change), round 5

A new fresh sub-agent (`qc/match/04-r5/`), with the step 8 instruction and the V2 camera-angle
clause, verbatim.

## Its answers

- **Is the camera change clearly visible? Yes.** "You notice it straight away."
- **Is everything else the same concept and quality? No.** "The concept is the same … But the
  colours, the contrast of the dark rows, the text contrast, the particle look and the scale are
  all clearly different." It also said: "**Nothing missing outright.** Every feature in the
  reference also appears in the attempt in some form."

## Its differences, by impact (condensed)

1. Dark rows "much darker, greyer slate navy".
2. Light rows cooler, flatter, washed out near the top.
3. Text contrast is low on the dark rows, and some text on the light rows is grey.
4. Smaller cells and one more column, from the camera.
5. Flatter bevels, and slight stair-stepping on top edges.
6. More, brighter particles, with 6–10 px bokeh dots that draw attention.
7. The depth of field is a little weaker.
8. A stronger brightness gradient: brighter top left, darker bottom right.
9. Timing and motion are "the closest match".
10. The arrows are smaller and lower in contrast.

## Checked and fixed

- **(1, 8) Measured, as every V2 sub-agent has raised the dark rows.** These are luminance
  percentiles of frame 1 (5/20/35/50/65/80/95), plus blue-row pixels (blue minus red > 25,
  luminance < 110) at p25 / p50 / p75:

  | | luminance percentiles | blue rows p25 / p50 / p75 | share < 50 |
  |---|---|---|---|
  | reference | 33 52 69 101 144 158 186 | 37 55 76 / 42 67 95 / 51 82 115 | 18 % |
  | 04 | 38 53 73 112 142 158 185 | 31 51 74 / 41 62 87 / 60 81 105 | 15 % |
  | 03 | 38 56 74 110 144 159 184 | 34 54 77 / 44 65 89 / 61 82 107 | 12 % |

  - The tonal distribution matches closely, and ours has fewer dark pixels, not more.
  - The one real difference is that our blue rows are slightly less saturated: the median blue
    channel is 87–89 against 95.
  - The blue tiles were nudged bluer (`#4b6684` / `#415c7a`) in both versions.
- **(6) Confirmed.** The near-lens bokeh motes added in round 4 read too strongly, so there are now
  2 instead of 4.
- **(3, 10)** Grey text on the light rows is the far, out-of-focus part of the table, as in the
  reference's far columns.
- **(2, 4, 5, 7) Not changed.** They come from the camera, or are shared look values tuned in the
  V1 rounds.

The 03 and 04 finals were re-rendered with these two changes. The sub-agent's answer to "same
concept and quality" stayed **no** through five rounds, while its measurable complaints were
fixed or measured as already matching. See the report's "Could not be matched" section.
