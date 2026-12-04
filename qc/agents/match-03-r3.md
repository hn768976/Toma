# Visual match, video 03 (V1 ticker-table), round 3 (the last V1 round)

A new fresh sub-agent compared the video re-rendered after the round-2 fixes (`qc/match/03-r3/`),
with the same instruction, verbatim. Its verdict: "the layout, perspective and motion are a
near-exact match, but the look is clearly off … about 65–70 % of the way there."

## What it said matches

- Perspective and tilt, row height and pitch, column count and positions, font size.
- The cropping, with the frame filled edge to edge in both.
- The scroll timing (about 15 px down and 10–15 px left at mid-clip, back at the end), the arrows,
  and every value changing between frames.

## Its differences, by impact (condensed)

1. **Blue rows too dark and saturated:** deep navy (about `#1E3558`–`#2A4266`) against a mid steel
   blue (about `#3F6189`–`#4A6A90`).
2. **Haze and distance fade too weak**, mostly toward the far top-left.
3. **Column dividers too bright:** they read as a pale grid drawn on top, worst between the $ and
   arrow columns. The reference has narrow recessed seams with a faint edge highlight.
4. **Less bevel relief:** our light rows are flatter, with a soft shadow below rather than a crisp
   lower edge.
5. **Particles:** 30–40 tiny sharp pinpricks against 10–15 small soft specks plus a few large soft
   bokeh blobs.
6. **Depth of field:** our near-right blur starts a little higher.
7. **Text:** crisper and slightly bolder than the reference; far text fades to pale grey.
8. **Colour temperature:** our light rows lean slightly lavender; the reference's are cool silver
   with a faint cyan tint.
9. Minor: the arrows sit slightly closer to the numbers.

## Checked and fixed

- **(1, 8) Measured first,** as median colours of the dark and light rows in three regions of
  frame 1 (`qc/match/03-r3`). The sub-agent's numbers overstated the darkness, but the direction
  was right:

  | region | reference dark | ours dark | reference light | ours light |
  |---|---|---|---|---|
  | left | 46 67 91 | 25 53 87 | 153 172 193 | 162 174 187 |
  | centre | 39 60 82 | 34 56 84 | 159 179 197 | 159 169 182 |
  | right | 35 52 70 | 23 45 73 | 132 150 169 | 136 147 162 |

  Our dark rows were too saturated (red too low), and our light rows too grey (green and blue too
  low).
  - The blue tiles are now a greyer steel (`#4d637b` / `#43586f`).
  - The silver tiles are cooler and slightly cyan (`#b0cae0` / `#a2bcd4`).
- **(3) Seams.** They are now a darker silver (`#7a8da4`), so they read as a thin bevel, not a drawn
  line.
- **(2) Haze.** The veil was raised from 0.06 to 0.09.
- **(5) Particles.** 30 larger, softer motes (were 70).
- **(7) Text.** The extra stroke weight was reduced (3 % / 2 % of the font size, was 4.5 % / 3 %).
- **(4, 6, 9) Not changed.** They are small next to the colour changes.

This was the third and last V1 round, as step 8 allows. The final video was re-rendered with these
fixes. Anything left over is listed under "Could not be matched" in the report.
