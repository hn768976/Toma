**What the review said.** After the first delivery the reviewer's verdict on the bubble videos was: "1 and 2 like isnt like
ref" — 01 and 02 did not look like reference A. The fluted-glass videos were accepted as they were.

**Why the first version missed.** It drew the interior from one keyframed colour plus a single soft highlight, and the rim
as one crisp line with a few glints. The reference's light is much richer: several coloured lights wash across different
parts of the bubble at once and flicker every few frames, and its rim is a smeared, doubled band of film strands. The
first version had the right average colours, so the measures looked acceptable, but the picture did not.

**What changed.**

1. **Measured light map.** The interior and rim light now come straight from the reference. For every reference frame the
   bubble is located and the median colour of 9 rings × 24 sectors around its centre is measured
   (`scripts/measure-lightgrid.py` → `src/lightgrid.ts`). Each video frame interpolates the map in time, expands its
   contrast slightly around the frame's mean luminance (hues kept) and paints it onto the sphere by view angle. The
   reference's flicker and colour washes are therefore in the right place at the right time. The camera move of V2 keeps
   the map in view space, so the same light falls on the bubble from every angle.
2. **Watermark masked.** The finer 9 × 24 map first picked up the stock watermark as a faint bow-tie shape in the middle.
   The watermark is static, so it is the sharp detail in the clip's temporal median: those pixels (inside the text box,
   dilated) are left out of every cell's median. Nothing of it reaches the video.
3. **Rim rebuilt.** Eight thin film strands, from just inside the silhouette in to about 0.83 R. Each wanders slowly in
   radius, so strands cross, merge and double; each is gated into long arcs and changes thin-film colour along its length.
   The inner ones are the faint crescent reflections inside the edge. A soft pale sheen sits under them, with short
   streak highlights and drifting glints on top, a cyan/teal colour bias as in the reference, and a slightly darker gap
   just inside the rim. Strength varies in long arcs around the circle, so parts of the rim drop out as they do in the
   reference.
4. **Edge and size.** A soft, cyan-tinted fringe just outside the silhouette (a shell 8% larger than the bubble), a
   slightly lumpy outline (wobble 0.012) and a swell matched to the reference: the measured radius is within 2 px of the
   reference's at five moments.

**How it was checked.** Every round used two new sub-agents that saw only the reference and candidate frames: one for V1,
one for V2 with the camera-movement clause. Eleven rounds in total; the notes are in section 4 (`A-revision-round1` …
`round11`). V1 went from "about 60%" (first delivery) to "about 75%" (rounds 1–4) and "about 85%" (rounds 5, 10 and 11).
V2 was YES / NO from round 3 to round 10, mostly about the rim (too thin, too even, too soft, then too wide, then too
speckled), and YES / YES in round 11: "Everything else matches closely... The leftover gaps are small polish items, not a
different concept."

| | first delivery | revised (delivered) |
|---|---|---|
| V1 visual match (fresh sub-agent) | ≈ 60% | ≈ 85% |
| V2 visual match, camera clause | YES / YES (round 4) | YES / YES (revision round 11) |
| V1 look over time (5 frames, ±10%) | 81/115 | 89/115 |
| look-dev moments (frames 0 / 210 / 360, of 23) | 13 / 18 / 17 | 16 / 20 / 20 |
| V1 rim annulus p90 at 7 s / end (reference 196 / 209) | — | 196 / 209 |
| 1080p render time per frame | ≈ 0.85 s | ≈ 1.1 s |

Images: `work/qc/revision-before-after.png` (reference, first delivery and revised V1 at the same 10 moments), with the
separate rows in `revision-ref-crops.png`, `revision-old-V1-crops.png` and `revision-new-V1-crops.png`.

![before / after](../work/qc/revision-before-after.png)
