# QC report: two references → four videos

| # | file | composition | what |
|---|---|---|---|
| 1 | `01-V1-hud-tunnel.mp4` | `V1-hud-tunnel` | Reference A, matched |
| 2 | `02-V2-hud-tunnel.mp4` | `V2-hud-tunnel` | Reference A, **palette** changed |
| 3 | `03-V1-ticker-table.mp4` | `V1-ticker-table` | Reference B, matched |
| 4 | `04-V2-ticker-table.mp4` | `V2-ticker-table` | Reference B, **camera angle** changed |

All deliverables are in `deliverables/`: the four MP4s above and the projects
`hud-tunnel-project.zip` and `ticker-table-project.zip`. Both projects use Remotion 4.0.548,
three 0.178.0 (WebGL2) and postprocessing 6.39.6, with exact versions pinned. Compositions are
3840×2160 at 30 fps. The finals were rendered at 1080p with the required command.

<!--ANALYSIS-->
## 1. Step 2 analysis

Measured on the two attached clips (`refs/refA.mp4`, `refs/refB.mp4`). Both are 898×506 H.264
yuv420p previews at **25 fps** with a stock-agency watermark, which is ignored.

### Reference A → `hud-tunnel`

- **Duration.** ffprobe gives 10.04 s (251 frames at 25 fps), so 10.04 × 30 = 301.2 → **301 frames**
  (10.033 s). The difference is 0.007 s, under one frame.
- **2D or 3D.** **3D.** The tunnel is a cone of concentric rings seen in perspective from below
  and off-axis. Ring spacing, line width and blur all change continuously with depth, and floating
  rings pass in front of the core with parallax. Faking this in 2D would need a hand-built
  perspective for every ring. A real camera and depth-based defocus give it for free.
- **Does it loop?** Not exactly. Frame 250 differs from frame 0 by 4.3/255 mean, against
  2.1/255 between consecutive frames. Its motion is steady (the rings turn, dust drifts) and has
  no beats, so it is built as a loop: every ring turns exactly one repeat of its own pattern over
  the clip, and the dust and smoke run two 5 s cycles. Frame 301 equals frame 0.
- **What it shows.**
  - A HUD/sci-fi "funnel": stepped rings of circuit traces, tick marks, small blocks, dot grids
    and radial spokes: a wide disc whose centre steps down in bright tiers into a cone (the tunnel).
  - Notched rings float above the core.
  - Around them: fine dust, sparkle, a few soft bokeh discs and thin smoke.
  - The clip is near-monochrome cool grey. The hex values are sampled from frame 0:
    - darkest 2 %: `#040404`
    - shadows (p20–30): `#1d1d1e`
    - mid-grey panels (p45–55): `#3f4042`
    - light (p75–85): `#838385`
    - line highlights (p97–99): `#d7d7d9`
    - core: `#e7e8e9`
  - The background runs from `#1a1a1a` (top-left corner) to `#7e7e7e` (top-right, inside the glow).
  - Motion is slow and constant: the rings rotate (inner ones faster in angle), the dust drifts
    and the smoke breathes. There are no events or cuts, so there are no timing beats.
- **Light, atmosphere and texture.** Measured with `measure-look.py` on 5 frames; the numbers are in
  `qc/ref-A-look.txt` and the table below.
  - **Light.** One soft white key light sits above and right of the core, at about 72 % / 12 % of
    the frame. It is slightly blue: shadow hue ≈ 246–252°, highlight hue ≈ 228°, mean saturation
    only 0.04.
  - **Glow.** A wide glow falls to half its peak 0.17 frame widths from the hot spot and to 10 %
    at about 0.69 widths. The top half of the frame is lifted into haze (haze_top contrast 0.78,
    haze_bot 0.47). Brightness and contrast fade with depth.
  - **Shadows.** Deep but not crushed: p1 ≈ 0.016 and about 8 % of pixels are below 0.05.
  - **Texture.** Fine, low-amplitude film grain (1.6 on the block-std metric). The image is
    slightly soft overall, with a shallow depth of field: the mid rings are sharp and the near and
    far rings blurred.
- **Technology.** Remotion with raw three.js (WebGL2):
  - Procedural line, ring and particle geometry.
  - A postprocessing chain with depth of field, bloom, tone mapping, grade, grain and a ±1/255
    dither, rendered synchronously from `useCurrentFrame()`.
  - No textures or models: the design is lines and dots, which geometry draws crisply at any
    resolution.
- **Version 2 choice: palette.** The piece is defined by its structure and its soft key light, not
  by colour, which is almost grey. A complementary cyan-line / amber-light palette at full
  saturation changes the mood at a glance and keeps the design whole. A camera change would hide
  the funnel composition that makes the piece recognisable.

### Reference B → `ticker-table`

- **Duration.** ffprobe gives 10.00 s (250 frames at 25 fps), so **300 frames**, with no
  difference.
- **2D or 3D.** **3D.** The table is seen in steep perspective with roll: the rows fan out toward a
  vanishing point off-frame to the left. A depth of field band crosses the table diagonally, and the
  cells have bevels and sheen that respond to the light.
  - A real camera gives exact foreshortening and the depth of field band. It is solved from the
    reference with `scripts/fit-camera-B.py`: 5 detected row edges (rms 1.3 px) plus the price-column
    edge.
  - The column widths were measured through the same camera: about 4.0, 4.15, 4.15 and 4.3 row heights.
- **Does it loop?** No. Frame 249 differs from frame 0 by 5.2/255 mean, against 1.7/255 between
  frames. The camera drift returns to its start position, but every number is different by the
  end. The composition does the same: the measured drift (a Fourier fit, vertical and horizontal)
  returns to its start, and the values keep changing without wrapping. It is therefore not a
  seamless loop, which the spec requires only when the reference loops.
  - An earlier build wrapped the values to force a loop. The first visual-match sub-agent caught
    the cost: the end frame repeated the start frame's numbers. The wrap was removed (see section 4).
- **What it shows.**
  - A glossy table of financial-style numbers: three ID columns, prices, percentages and a ticker
    column with up and down arrows.
  - Silver and steel-blue tiles alternate row by row, with dark navy gaps.
  - Sampled on frame 0:
    - darkest: `#030b1a`
    - navy gaps and shadows (p20–30): `#2a3d56`
    - steel-blue tiles (p45–55): `#526b87`
    - silver tiles (p75–85): `#91a3b7`
    - highlights: `#b4c6d8` to `#cedeed`
  - Corners: `#4c586a` top-left, `#2d3848` bottom-right.
  - Motion: individual cells change value every 0.1–0.6 s at random, and the camera drifts slowly.
    There are no larger events.
- **Light, atmosphere and texture.** Numbers are in `qc/ref-B-look.txt` and the table below.
  - **Light.** A broad, soft, cool key from the upper left gives a gentle sheen gradient across
    the tiles. There is no hot spot: hi90 is 0.1 % and p99 is only 0.78.
  - **Colour.** Even colour throughout: hue ≈ 211–215° and saturation 0.35.
  - **Haze.** A light veil reduces contrast toward the far top-left (haze_top 0.61, haze_bot 0.49).
  - **Texture.** A clean CG surface with mild grain (1.3–1.5) and sharp text inside the focus
    band. The depth of field softens the near and far ends strongly, and there is faint dust.
- **Technology.** Remotion with raw three.js (WebGL2):
  - The table is painted into a canvas texture with the bundled Liberation Sans font (OFL), only
    when a value changes.
  - A single plane is lit by a custom shader for the bevel, sheen and veil.
  - Post-processing adds a depth of field patched to a diagonal (tilted) focus plane, bloom, tone
    mapping, grade, grain, sharpening and dither.
- **Version 2 choice: camera angle.** Its character is the steep perspective and the diagonal
  sweep of the rows. Moving the camera up to look steeply down onto the table, with the rows
  sloping the other way, gives a clearly different composition while the ticker column stays in
  view. Cells, colours, light and data stay identical. A
  palette change would lose the silver-blue look that defines it, and a different camera movement
  would barely show against the reference's very slow drift.
<!--/ANALYSIS-->

## 2. Look-dev (step 4A)

- **Method.** Each project has a `LookDev` composition that renders three stills at the
  reference's key moments: hud-tunnel at 0 / 2.0 / 3.6 s and ticker-table at 0 / 4.4 / 7.6 s.
  - `scripts/measure-look.py` measures the stills and the reference frames at the same moments:
    tone percentiles, highlight and shadow share, saturation, hue by tone, glow falloff, haze
    contrast by region, grain, detail and vignette.
  - The hud-tunnel stills are measured after the same H.264 round trip the finals get, because
    4:2:0 chroma shifts the hue of a near-grey image.
  - The target was within ±10 % (hue ±10°).
- **Look checks.** Three rounds per project, each by a fresh sub-agent comparing reference and
  look-dev pairs (`qc/agents/lookcheck-*.md`). Each round's list was fixed before the next one.
- **Images.** Reference | ours, side by side:
  - hud-tunnel: `hud-tunnel/lookdev/compare-0.png`, `compare-1.png` and `compare-2.png`;
  - ticker-table: `ticker-table/lookdev/compare-0.png`, `compare-1.png` and `compare-2.png`.
  - The compare images embed reference frames, so they stay in this repository and are left out
    of the ZIPs.
  - Our stills alone are `lookdev/ld-*.png` in each project.

### Look table: look-dev stills against the reference (final state)

| measure | A reference | A ours | B reference | B ours |
|---|---|---|---|---|
| p1 | 0.017 | 0.0116 (-31.9 %) **off** | 0.0451 | 0.0621 (+37.7 %) **off** |
| p5 | 0.0359 | 0.0314 (-12.5 %) **off** | 0.1379 | 0.1634 (+18.5 %) **off** |
| p50 | 0.2392 | 0.296 (+23.7 %) **off** | 0.3952 | 0.4431 (+12.1 %) **off** |
| p95 | 0.7679 | 0.7438 (-3.1 %) | 0.7359 | 0.728 (-1.1 %) |
| p99 | 0.8712 | 0.8738 (+0.3 %) | 0.778 | 0.7845 (+0.8 %) |
| hi90 | 0.3272 | 0.5069 (+54.9 %) **off** | 0.0962 | 0.0108 (-88.8 %) **off** |
| lo05 | 9.046 | 7.789 (-13.9 %) **off** | 1.111 | 0.7645 (-31.2 %) **off** |
| sat | 0.0389 | 0.0273 (-29.9 %) **off** | 0.3524 | 0.3552 (+0.8 %) |
| hue_sh | 247 | 242.9 (-4.1°) | 215.3 | 213.2 (-2.1°) |
| hue_mid | 239.2 | 235.5 (-3.7°) | 212.2 | 211.5 (-0.7°) |
| hue_hi | 228.8 | 226.1 (-2.7°) | 211.2 | 208.4 (-2.8°) |
| glow_r50 | 0.1671 | 0.2005 (+20.0 %) **off** | 0.1168 | 0.2598 (+122.4 %) **off** |
| glow_r25 | 0.4995 | 0.5047 (+1.0 %) | 0.7498 | 0.7508 (+0.1 %) |
| glow_r10 | 0.6932 | 0.8806 (+27.0 %) **off** | 0.8213 | 0.7854 (-4.4 %) |
| haze_top | 0.7817 | 0.7189 (-8.0 %) | 0.6062 | 0.5547 (-8.5 %) |
| haze_mid | 0.7347 | 0.6581 (-10.4 %) **off** | 0.5694 | 0.5209 (-8.5 %) |
| haze_bot | 0.4727 | 0.5294 (+12.0 %) **off** | 0.4972 | 0.4839 (-2.7 %) |
| haze_left | 0.3371 | 0.4414 (+30.9 %) **off** | 0.5728 | 0.5598 (-2.3 %) |
| haze_ctr | 0.7508 | 0.6928 (-7.7 %) | 0.6176 | 0.5723 (-7.3 %) |
| haze_right | 0.7458 | 0.8099 (+8.6 %) | 0.5137 | 0.4961 (-3.4 %) |
| grain | 1.591 | 1.524 (-4.2 %) | 1.626 | 1.727 (+6.2 %) |
| detail | 10.88 | 14.46 (+32.9 %) **off** | 11.42 | 13.09 (+14.7 %) **off** |
| vignette | 0.5251 | 0.3316 (-36.8 %) **off** | 0.86 | 0.8676 (+0.9 %) |

In range: A 10/23, B 16/23.

Raw tables: `qc/lookA-final.txt` and `qc/lookB-final.txt`.

- **hud-tunnel (10/23).**
  - Matched: the highlight tones (p95, p99), hue, the half-glow radius, grain, and the haze at
    the top, centre and right.
  - Off: the share of bright pixels (hi90 +55 %), the midtone (p50 +24 %), detail (+33 %), the
    outer glow falloff and the vignette.
  - These follow from the build: our disc has more solid light tiles and less black between
    hairlines than the reference (see "Could not be matched").
- **ticker-table (16/23).**
  - Matched: colour (saturation and hue all within 3°), all haze regions, grain, the vignette and
    the highlights.
  - Off:
    - The deepest shadows are slightly lifted (p1 and p5).
    - There is almost no near-clipping sheen (hi90 0.01 against 0.10), which is the missing
      glossy sheen.
    - The half-glow radius: the reference's light falls off faster from its top-left corner.

## 3. Step 8 checks

All four finals were checked by `scripts/qc-video.py` (specs, decode, frame scan, contact sheet,
look over time, banding) and `scripts/qc-loop-det.sh` (loop, determinism). The JSON results are
in `qc/videos/*-qc.json` and `qc/loopdet-*.json`.

| check | 01-V1-hud-tunnel | 02-V2-hud-tunnel | 03-V1-ticker-table | 04-V2-ticker-table |
|---|---|---|---|---|
| resolution | 1920x1080 | 1920x1080 | 1920x1080 | 1920x1080 |
| fps | 30.000 | 30.000 | 30.000 | 30.000 |
| codec / pixel format | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p |
| frame count | 301 | 301 | 300 | 300 |
| duration (ref) | 10.0333 s (10.0400 s) | 10.0333 s (10.0400 s) | 10.0000 s (10.0000 s) | 10.0000 s (10.0000 s) |
| duration within 1 frame | PASS (-6.7 ms) | PASS (-6.7 ms) | PASS (+0.0 ms) | PASS (+0.0 ms) |
| full decode | PASS (no errors) | PASS (no errors) | PASS (no errors) | PASS (no errors) |
| black / blank frames | PASS (none) | PASS (none) | PASS (none) | PASS (none) |
| frozen runs | PASS (none) | PASS (none) | PASS (none) | PASS (none) |
| flicker (brightness jumps) | PASS (max jump 0.17/255) | PASS (max jump 0.15/255) | PASS (max jump 0.15/255) | PASS (max jump 0.15/255) |
| mean frame-to-frame change | 1.65/255 (min 1.58) | 1.32/255 (min 1.25) | 1.14/255 (min 0.09) | 1.17/255 (min 0.12) |
| loop: frame after last == frame 0 | PASS (identical) | PASS (identical) | n/a (reference does not loop; see analysis) | n/a (reference does not loop; see analysis) |
| determinism: cold == warm (middle frame) | PASS (identical); vs MP4 41.59 dB | PASS (identical); vs MP4 40.83 dB | PASS (identical); vs MP4 41.1 dB | PASS (identical); vs MP4 40.89 dB |
| look over time in range | 10/23 | 9/19 | 16/23 | 7/13 |
| stability p50 / grain (std over 1 s) | 0.0028 / 0.013 | 0.0010 / 0.011 | 0.0006 / 0.014 | 0.0003 / 0.011 |


- **Contact sheets.** One frame per second: `qc/videos/*-contact.png`. Checked by eye: no glitches,
  pops or empty frames.
- **Loop.** Reference A is built as a loop (see the analysis). Frame 301 (the frame after the
  last, rendered by `QC-V*-hud-tunnel-loop`) is pixel-identical to frame 0 in both versions.
  - The first check found a difference of up to 2/255 everywhere. It came from the film grain,
    which was seeded by the raw frame number.
  - The grain seed now wraps at 301. Frames 0–300 are unchanged, so the delivered files are
    unchanged too.
  - Reference B does not loop, so there is no loop check for it.
- **Determinism.** The middle frame rendered cold (a fresh `remotion still`) is pixel-identical to
  the same frame rendered warm inside a sequence. Against the H.264 final it is 40.8–41.6 dB,
  which is encoding loss only.
- **Banding (×4).** `qc/videos/*-banding.png` stretch the darkest soft gradients four times.
  There are no contour steps. A faint H.264 blockiness shows in the hud-tunnel glow, and only at
  ×4. A half-float pipeline and a ±1/255 dither feed the encoder.
- **Look over time.** The table in section 5 measures 5 frames per video against the
  reference at the same moments.
  - Stability shows no pumping: p50 std over 1 s is 0.0003–0.0028, and grain std 0.011–0.014.
  - V2 measures that the intended change moves are skipped: colour for 02, and the regional
    glow, haze and vignette measures for the new framing of 04.

## 4. Visual comparison by fresh sub-agents (step 8)

Each round used a new sub-agent with no earlier context. It got 3 reference frames and the same
3 moments of our video (0 / 5 / 9.9 s, 960 px wide, in `qc/match/<round>/`) and the step 8
instruction, verbatim. For V2, the instruction also had the clause for that video's change,
verbatim. Every round's full answer and
what was done about it is in `qc/agents/match-<video>-r<round>.md`.

| video | rounds | final answer | notes |
|---|---|---|---|
| 01 V1 hud-tunnel | 3 (the maximum) | "fairly close … but clearly different", about 50–60 % | `match-01-r1..r3` |
| 02 V2 hud-tunnel (palette) | 8 | change clearly visible: **yes** (8/8); same concept and quality: **no** (8/8) | `match-02-r1..r8` |
| 03 V1 ticker-table | 3 (the maximum) | "layout, perspective and motion a near-exact match … look clearly off", about 65–70 % | `match-03-r1..r3` |
| 04 V2 ticker-table (camera angle) | 6 | change clearly visible: **yes** (6/6); same concept and quality: **no** (6/6) | `match-04-r1..r6` |

**What the rounds fixed.**

- **hud-tunnel (shared by V1 and V2).**
  - The core: a stepped cone of block tiers, brighter, with a third notched ring dropping into it.
  - The bright slab band and the tick ring at the rim; long radial spokes.
  - Less fog, a tighter glow, fewer and larger dust motes, and less sparkle.
  - The line mix: fewer circuit traces, more lines and ticks.
  - A see-through disc: the floor and the tile backings removed.
  - Depth of field: a focus sphere around the core (a CoC patch), so the outer rings blur toward
    the frame edges, including the lower-left foreground.
  - V2 only: the amber key light no longer muddies the cyan lines (the key passes 30 % of its
    tint).
- **ticker-table (shared by V1 and V2).**
  - Tile colours, set from measured medians.
  - Thin, light column seams; text weight; value alignment.
  - A focus band tuned to the reference; the arrow column no longer copies the price column.
  - Two soft near-lens bokeh motes.
  - V2 only: its own focus range for the overhead camera.

**Why the V2 rounds stopped at "no".** Every V2 round answered "clearly visible: yes". The
"same quality" answer stayed "no" while the specific, measurable points were fixed, or measured
and found to match already. What each round still named:

- **02:** the procedural ring geometry (see "Could not be matched"). It is shared with V1, whose
  three rounds are used up.
- **04:**
  - Colour claims that the measurements contradict. Its "darker, more saturated navy" rows: the
    measured blue-row median is 41 62 87 against the reference's 42 67 95, and ours has fewer
    pixels below 50 (15 % against 18 %).
  - Effects of the new camera: sheen, scale and column count.
  - Particle advice that reversed between rounds (bokeh missing in round 3 and 4, too prominent in
    round 6).

The rounds were stopped there rather than run on without a measurable target.

## 5. Look over time (final videos)

### Look table: final videos (mean of 5 frames at 0 / 2.5 / 5 / 7.5 / 9.9 s; skipped measures are the ones the V2 change is meant to move)

| measure | ref 01 | 01-V1-hud-tunnel | ref 02 | 02-V2-hud-tunnel | ref 03 | 03-V1-ticker-table | ref 04 | 04-V2-ticker-table |
|---|---|---|---|---|---|---|---|---|
| p1 | 0.01725 | 0.01176 (-31.8%) **off** | 0.01725 | 0.009199 (-46.7%) **off** | 0.04471 | 0.05768 (+29.0%) **off** | 0.04471 | 0.06204 (+38.8%) **off** |
| p5 | 0.03787 | 0.03244 (-14.4%) **off** | 0.03787 | 0.03186 (-15.9%) **off** | 0.1384 | 0.1578 (+14.0%) **off** | 0.1384 | 0.1568 (+13.3%) **off** |
| p50 | 0.2447 | 0.2965 (+21.2%) **off** | 0.2447 | 0.2475 (+1.1%) | 0.3969 | 0.4386 (+10.5%) **off** | 0.3969 | 0.4465 (+12.5%) **off** |
| p95 | 0.769 | 0.7426 (-3.4%) | 0.769 | 0.637 (-17.2%) **off** | 0.736 | 0.7228 (-1.8%) | 0.736 | 0.7288 (-1.0%) |
| p99 | 0.8706 | 0.8719 (+0.2%) | 0.8706 | 0.7745 (-11.0%) **off** | 0.778 | 0.7799 (+0.2%) | 0.778 | 0.7852 (+0.9%) |
| hi90 | 0.322 | 0.5075 (+57.6%) **off** | 0.322 | 8.82e-05 (-100.0%) **off** | 0.1018 | 0.009173 (-91.0%) **off** | 0.1018 | 0.0101 (-90.1%) **off** |
| lo05 | 8.553 | 7.58 (-11.4%) **off** | 8.553 | 8.111 (-5.2%) | 1.115 | 0.8477 (-24.0%) **off** | 1.115 | 0.7986 (-28.4%) **off** |
| sat | 0.03983 | 0.02684 (-32.6%) **off** | - | skipped | 0.3518 | 0.3602 (+2.4%) | 0.3518 | 0.3656 (+3.9%) |
| hue_sh | 249.1 | 253.6 (+4.4°) | - | skipped | 215.5 | 214.3 (-1.2°) | 215.5 | 214.4 (-1.1°) |
| hue_mid | 240.9 | 237.9 (-3.0°) | - | skipped | 212.3 | 212.3 (-0.0°) | 212.3 | 212.4 (+0.1°) |
| hue_hi | 228.9 | 227.3 (-1.6°) | - | skipped | 211.3 | 209.6 (-1.8°) | 211.3 | 209.5 (-1.8°) |
| glow_r50 | 0.1669 | 0.2008 (+20.3%) **off** | 0.1669 | 0.1777 (+6.5%) | 0.1638 | 0.2621 (+60.0%) **off** | - | skipped |
| glow_r25 | 0.518 | 0.5049 (-2.5%) | 0.518 | 0.4993 (-3.6%) | 0.7439 | 0.752 (+1.1%) | - | skipped |
| glow_r10 | 0.6941 | 0.8653 (+24.7%) **off** | 0.6941 | 0.8547 (+23.1%) **off** | 0.8247 | 0.7903 (-4.2%) | - | skipped |
| haze_top | 0.782 | 0.715 (-8.6%) | 0.782 | 0.6341 (-18.9%) **off** | 0.6046 | 0.5561 (-8.0%) | - | skipped |
| haze_mid | 0.7338 | 0.6585 (-10.3%) **off** | 0.7338 | 0.5528 (-24.7%) **off** | 0.5681 | 0.5216 (-8.2%) | - | skipped |
| haze_bot | 0.4676 | 0.5286 (+13.1%) **off** | 0.4676 | 0.4359 (-6.8%) | 0.4959 | 0.4871 (-1.8%) | - | skipped |
| haze_left | 0.3451 | 0.442 (+28.1%) **off** | 0.3451 | 0.3668 (+6.3%) | 0.5719 | 0.5604 (-2.0%) | - | skipped |
| haze_ctr | 0.7493 | 0.6869 (-8.3%) | 0.7493 | 0.5839 (-22.1%) **off** | 0.6185 | 0.5698 (-7.9%) | - | skipped |
| haze_right | 0.7455 | 0.8065 (+8.2%) | 0.7455 | 0.7065 (-5.2%) | 0.5139 | 0.4978 (-3.1%) | - | skipped |
| grain | 1.625 | 1.686 (+3.8%) | 1.625 | 1.631 (+0.4%) | 1.637 | 1.569 (-4.1%) | 1.637 | 1.65 (+0.8%) |
| detail | 10.7 | 14.53 (+35.8%) **off** | 10.7 | 11.2 (+4.6%) | 11.45 | 12.78 (+11.6%) **off** | 11.45 | 14.81 (+29.4%) **off** |
| vignette | 0.5305 | 0.3266 (-38.4%) **off** | 0.5305 | 0.3046 (-42.6%) **off** | 0.8841 | 0.8893 (+0.6%) | - | skipped |

In range (±10 %, hue ±10°): 01-V1-hud-tunnel: 10/23, 02-V2-hud-tunnel: 9/19, 03-V1-ticker-table: 16/23, 04-V2-ticker-table: 7/13


- **01** follows its look-dev (see section 2).
- **02**, by design:
  - V2's amber light and cyan lines put less pixel area near white (hi90, p95, p99) and change the
    haze contrast.
  - Its p50, grain, detail, lo05, glow radius and three haze regions are within range.
- **03** matches its look-dev.
- **04** shares 03's tonal and colour results, which is the intent: only the camera changed. Its
  detail is higher because the overhead view shows more, smaller cells.

## 6. V1 / V2 distinctness

- `qc/distinct-hud-tunnel.png` and `qc/distinct-ticker-table.png` show V1 (left) and V2 (right) at
  0, 5 and 9.9 s.
  - **hud-tunnel.** Grey structure under a white key becomes cyan-grey under an amber key. The
    geometry, motion and framing are identical.
  - **ticker-table.** The low, steep diagonal becomes an overhead view: the rows slope the other
    way and more columns are visible. The cells, data, colours, light and motion are identical.
- In every V2 round, a fresh sub-agent judged the change "clearly visible" (section 4).

## 7. ZIP test

Each ZIP was unzipped into a new empty folder (`/tmp/ziptest/<project>-fresh`), with no
`node_modules`. Then `npm ci` ran there, and one 4K frame of each composition was rendered with the
README command:
`npx remotion still <id> out/<id>-frame150-4k.png --frame=150 --scale=1 --gl=angle`

| project | files in ZIP | `npm ci` | V1 4K still (3840×2160) | V2 4K still (3840×2160) |
|---|---|---|---|---|
| hud-tunnel | 32 entries (26 files) | OK, 6 s | OK (mean 88.8, std 56.4), 9 s | OK (mean 72.5, std 47.8), 8 s |
| ticker-table | 38 entries (30 files) | OK, 6 s | OK (mean 115.7, std 53.3), 9 s | OK (mean 115.7, std 54.0), 7 s |

- **Log.** `qc/ziptest.txt` (`scripts/ziptest.sh`).
- **Frames.** The four frames, downscaled, are in `qc/ziptest-4k-frames.png`. All four show the
  expected image.
- **`npm ci` timing.** It was fast because the npm cache was warm on this machine. It installs
  the exact versions pinned in each `package-lock.json`.
- **What the ZIPs hold.** Source, `package.json`, `package-lock.json`, config, the font with its
  licence text, the look-dev stills, the README and `RENDER-TIMES.md`. They leave out
  `node_modules`, `.git`, `out/`, the reference clips and anything that embeds a reference frame.

## 8. Render times

1080p times are wall clock for the delivered finals, measured with the required command
(`scripts/render-finals.sh` → `qc/render-times.txt`). The 4K times are estimates: frames 0–29 of
V1 were rendered at `--scale=1` and at `--scale=0.5` on the same machine, and each 1080p time was
multiplied by that ratio (hud-tunnel 3.94, ticker-table 3.45). The machine is a 4-core cloud
container with no GPU, so WebGL ran through ANGLE/SwiftShader.

| video | 1080p, measured | 4K, estimated |
|---|---|---|
| `01-V1-hud-tunnel.mp4` | 4 min 47 s (0.95 s/frame) | about 18 min 52 s |
| `02-V2-hud-tunnel.mp4` | 4 min 46 s (0.95 s/frame) | about 18 min 48 s |
| `03-V1-ticker-table.mp4` | 4 min 52 s (0.97 s/frame) | about 16 min 49 s |
| `04-V2-ticker-table.mp4` | 5 min 04 s (1.01 s/frame) | about 17 min 30 s |

Each project's `RENDER-TIMES.md` has the same numbers. On a machine with a GPU, expect both to
be several times faster.

## 9. Could not be matched

- **hud-tunnel: line density and build (01, 02).** The reference's disc is a see-through
  wireframe of 1–2 px hairlines (at 1080p) with micro text, many separate tiers at different
  heights, and blurred panels floating beyond the rim on the right.
  - Ours is procedural: concentric rings filled with a mix of lines, ticks, blocks and circuit
    traces. Its marks are thicker (about 3–15 px) and it has fewer tiers. There is no text and
    there are no detached panels.
  - The sub-agents estimated about 30–35 % of our frame as empty, against 20–25 % in the
    reference.
  - The sub-agents named this in every round, for V1 and V2. Closing the gap means a new
    generator (hairline rings, text, separate tier and panel objects), not a tuning change, and it
    did not fit the remaining time.
- **The V2 "same concept and quality" answer stayed "no"** for both V2 videos (02: 8 rounds, 04: 6
  rounds), while "change clearly visible" was "yes" every time. See section 4 for what was fixed and
  what was measured and found to match.
- **ticker-table: sheen.** The reference has a glossy grazing sheen on the light tiles. Ours is
  softer in V1, and weaker again in V2, where the overhead camera sees less of the grazing key.
- **Look measures out of range.** See sections 2 and 5. Within ±10 %:
  - hud-tunnel: 10/23 at look-dev and 10/23 over time (V1);
  - ticker-table: 16/23 and 16/23.
  - In hud-tunnel most misses follow from the build difference above: the near-white share
    (hi90), the midtone (p50), detail, the outer glow falloff and the vignette.
  - In ticker-table they are the deepest shadows (p1, p5, lo05), the missing near-clipping sheen
    (hi90) and the glow radius.
- **Frame rate.** The references are 25 fps and the brief asks for 30 fps. The durations match to
  within one frame, and the motion is re-timed to the same seconds, not the same frame numbers.
