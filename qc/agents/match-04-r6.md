# Visual match, video 04 (V2 ticker-table, camera angle change), round 6 (final)

A new fresh sub-agent checked the final 04 video (`qc/match/04-r6/`). It got the step 8 instruction
and the V2 camera-angle clause, verbatim.

## Its answers

- **Is the camera change clearly visible? Yes.** "You see that at once."
- **Is everything else the same concept and quality? No.** "The concept is the same: an
  alternating-row 3D data table with changing figures, depth of field, sparse dust and a looping
  drift." It said the look and finish differ in colour, cell shading, text, blur and particles.

## Its differences (condensed) and what they amount to

1. **"Darker, more saturated navy" dark rows.**
   - Every V2 round made this claim. Measured in rounds 3 and 5 on the same kind of frame, our
     luminance distribution and blue-row colours match the reference closely. Ours has fewer
     pixels below 50, not more.
   - The sub-agents' estimated hex values for the reference itself (`#3e5f8a` here) are far
     brighter than the measured median of about 42 67 95.
   - Not changed again.
2. **Glossy sheen** on the light cells is weaker. In the overhead V2 view the key light grazes
   the tiles less than in the reference's low angle, so the sheen is a consequence of the new
   camera.
3. **Depth of field.** The left-middle is sharp, and the reference's left third is blurred. The V2
   focus band was placed diagonally through the middle, which suits its angle.
4. **Grey text.** Far, out-of-focus cells fade into the depth haze, as the reference's far columns
   do.
5. **Particles.** It says the 2 near-lens bokeh motes are too prominent. The round-3 and round-4
   sub-agents said the soft bokeh discs were missing. The motes were added in round 4 and halved in
   round 5, so the two rounds pull in opposite directions.
6. **Scale and column count.** These come from the camera change.
7. **Groove depth:** minor.
8. **Arrows:** minor.
- Empty space and timing: "match".

## Outcome

- The camera change was clearly visible in every round.
- The quality answer stayed **no** through six rounds. Measurable claims were checked each time and
  either fixed or measured as already matching:
  - the arrow column copying the price column (fixed);
  - the missing bokeh (added);
  - the depth of field (V2 now has its own focus range);
  - the colours (measured to match).
- What remains is the sub-agent's overall judgment of finish, which kept shifting between rounds.
  It is listed under "Could not be matched".
