# Visual match, video 04 (V2 ticker-table, camera angle change), round 2

A new fresh sub-agent with the six-frame setup (`qc/match/04-r2/`), the step 8 instruction and the
V2 camera-angle clause, verbatim.

## Its answers

- **Is the camera change clearly visible? Yes.** "Nobody would mistake the two for the same shot."
- **Is everything else the same concept and quality? No.** The concept is close. The colour, the
  tile styling, the far-side haze, the particles and the missing arrow column make it read as a
  flatter, greyer piece.

## Its differences, by impact (condensed)

1. **Colour.** It reads the dark rows as a dull grey slate and the light rows as flat blue-grey.
2. **Far-side haze.** The top-right quarter fades into pale haze, with almost no information there.
3. **Tiles.** Each row reads as one continuous bar; the column grooves are wide.
4. **Arrow column.** The reference's most prominent column only shows as hazy fragments at the
   frame's right edge.
5. **Particles.** Bright, hard-edged motes, some lined up on cell corners like rivets.
6. **Text.** The near text goes soft and grey while neighbouring rows are bold black, so the weight
   looks uneven.
7. **Darks.** The darkest areas are only medium slate, with no vignette.
- Timing and drift "match closely".

## Checked and fixed

- **(1) Measured first,** on the V1 final (`qc/match/03-final`), which shares every look value with
  V2. The median row colours now match the reference within a few levels in all three regions:

  | region | ours dark | reference dark | ours light | reference light |
  |---|---|---|---|---|
  | centre | 49 68 91 | 39 60 82 | 157 173 188 | 159 179 197 |
  | left | 42 66 91 | 46 67 91 | 160 178 193 | 153 172 193 |

  So the grey cast in 04 came from the angle: a long receding view through the depth haze. It did
  not come from the palette.
- **(2, 4, 6) The camera itself.** The round-1 angle looked up a long receding table, so the ticker
  column ended up far away, small and hazed. Two new angles were tested as stills.
  - The chosen one rises above the table and looks steeply down onto it: fov 30°, roll 24°, focus
    19.5.
  - The rows now slope down to the right in a flatter, overhead perspective. The ticker column with
    its arrows sits right of centre and is readable.
  - Less of the table recedes into haze, and the text darkness is even across the sharp band.
- **(3, 5, 7) Not changed separately.** The tiles, particles and look values are shared with V1
  and were tuned in the V1 rounds. With the new angle the cells read as separate tiles again.

The 04 final was re-rendered with the new camera, and a third sub-agent checks it
(`match-04-r3.md`). The V2 rationale in the README and the report was updated to describe the new
angle.
