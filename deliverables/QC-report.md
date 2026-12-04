# QC report: two references, four videos

| # | File | Project | Composition |
|---|------|---------|-------------|
| 1 | `01-V1-cpu-circuit.mp4` | cpu-circuit (3D, three.js) | `V1-cpu-circuit` (matches the reference) |
| 2 | `02-V2-cpu-circuit.mp4` | cpu-circuit | `V2-cpu-circuit` (camera movement changed) |
| 3 | `03-V1-stock-candles.mp4` | stock-candles (2D, SVG) | `V1-stock-candles` (matches the reference) |
| 4 | `04-V2-stock-candles.mp4` | stock-candles | `V2-stock-candles` (palette changed) |

ZIPs: `cpu-circuit-project.zip`, `stock-candles-project.zip`. The images this
report refers to are in `qc-assets/`.

All four videos are 1920×1080 (4K compositions rendered at `--scale=0.5`),
h264, yuv420p, 30 fps, 300 frames (10.000 s) and have no audio. They were
rendered with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
Every render also passed `--browser-executable=<installed chrome-headless-shell>`,
because this container cannot download Remotion's own browser. That flag
changes nothing in the output.

---

## 1. Analysis (step 2)

Both references are 898×506 h264 yuv420p previews at 25 fps, 250 frames and
10.000 s. A runs at about 1.3 Mb/s and B at about 0.29 Mb/s. Both carry a
stock-agency watermark, which was ignored. Our output is 30 fps and 300 frames.
Every motion is expressed in seconds, so timings carry over 1:1.

Reference contact sheets (1 frame/s): `qc-assets/ref-4122570633-contact.png`
and `qc-assets/ref-3955032793-contact.png`.

### A: cpu-circuit (4122570633)

- **Content:** a dark circuit board seen in CG. In the centre is a square
  processor whose lid holds an orange-glowing cooling fan, with gold pin rows
  and a blue-violet strip along the lid edge. Around it are smaller ICs: two
  with pale-blue "screen" tops and one with a red-orange hot core to the north.
  Thousands of tiny amber and cyan SMD lights sit on a grid of fine blue board
  lines, and soft dust motes float in front of the camera.
- **Motion:**
  - Orange trace bundles race out of the chip to the west and north, and blue
    ones to the south and east. They start at about 0.9 s and finish drawing by
    about 3 s. Their lanes have white-hot cores and travelling pulses.
  - The traces drain away from about 7 s.
  - The fan spins all the time.
- **Camera (one continuous move):**
  - It starts top-down and turns slowly clockwise from 0–3 s.
  - It then tilts down to a low angle, about 23° above the board, and pushes
    in on the chip from 4–10 s.
  - It ends on a close, low three-quarter view of the chip.
  - Depth of field grows over the shot, from sharp at the start to a shallow
    focus band with big bokeh at the end.
- **Look:**
  - Dark cool grey-violet board and warm emitters, with an ACES-like filmic
    roll-off.
  - Bloom on the traces, pins and fan.
  - Mild vignette.
  - Fine grain plus compression softness.
  - The mean luma rises from about 43 to about 78 as the camera closes in on
    the emitters.
- **Loop:** no. This is a one-way reveal, so loop checks don't apply.
- **Assumptions:**
  - The scene is built from scratch as an original procedural board. Chip
    layout, trace routes and the fan design are our own, and the camera path
    is fitted to the reference.
  - No brand marks were reproduced.
  - 3D with three.js (WebGL 2) was the right choice because the camera tilt,
    parallax and DOF are the shot.

### B: stock-candles (3955032793)

- **Content:**
  - On pure black, a defocused table of changing 5-digit numbers (bold sans,
    about 9 columns × 14 rows) with faint violet-grey grid rules, brighter in a
    soft hot-spot at upper-left and centre.
  - In front of it is a sharp candlestick chart: 87 candles, hollow white "up"
    candles and filled red "down" candles with long dim wicks.
  - Three polylines: two white and one dark red.
- **Motion:**
  - The lines draw on from the left (0.06 s, 0.5 s and 0.9 s) at about 800
    reference px/s.
  - The candles flicker in left to right from about 1.8 s. Each one shows
    random heights for about 0.2 s, then settles to rest over about 2.2 s, and
    some drift late in the shot.
  - The lines erase from about 6.1–6.9 s.
  - The candles are wiped left to right from about 8 s.
  - The numbers update constantly at different rates per cell.
- **Look:**
  - Exact black background (more than 60% of pixels at 0).
  - Strong Gaussian defocus on the numbers, and a crisp, thin, unglowing chart.
  - No grain, but heavy compression mush and chroma noise in the reference.
- **Loop:** the reference starts and ends on a near-empty chart, so we built
  ours as a seamless loop (frame 300 = frame 0).
- **Assumptions:**
  - The numbers are random values (seeded), not readable data.
  - The chart data is our own reconstruction of the candle shapes, extracted
    from the frames as rest positions plus settle/drift curves.
  - Font: Arimo Bold (OFL), a neutral substitute for the reference's bold
    grotesque.
  - 2D SVG was chosen because every element is flat and needs to stay razor
    sharp at 4K.

### Technology choice (step 3)

| | cpu-circuit | stock-candles |
|---|---|---|
| Renderer | three.js 0.178.0, WebGL 2, imperative engine in a Remotion component, rendered with `--gl=angle` | SVG in React (no WebGL) |
| Post | pmndrs `postprocessing` 6.39.6: DOF, mipmap bloom, chromatic aberration, vignette, ACES tone mapping, hue/sat, brightness/contrast, custom hashed grain with dither | SVG `feGaussianBlur` filters, radial-gradient mask |
| Assets | none: all textures are procedural canvas, generated synchronously | Arimo Bold woff2 (OFL) in `public/fonts`, loaded behind `delayRender` |
| Remotion | 4.0.548, React 19.3.1, zod 4.6.7, every version exact-pinned | same |

No WebGPU, no AI or stock imagery, and no MCP servers were used.

---

## 2. Look development (step 4A)

`scripts/measure-look.py` measures these quantities:

- luma percentiles and mean;
- the share of pixels above 90% and below 5%;
- saturation;
- hue in shadows, mids and highlights (saturation-weighted);
- glow radius and peak;
- contrast by band;
- far/near haze;
- grain;
- Laplacian variance (detail);
- vignette ratio.

`scripts/lookdev.sh` renders the `LookDev-*` composition (3 moments), writes
`lookdev/compare-<moment>.png` (reference | ours | difference ×4) and writes a
table. The look settings were tuned in `src/look.ts`. Each project then got 3
rounds of fresh sub-agent look checks (notes in section 5).

Compare images: `qc-assets/A-compare-{start,middle,peak}.png` and
`qc-assets/B-compare-{start,middle,peak}.png`.

### A: final look table (reference vs ours; target ±10%, hue ±10°)

| measure | start 0.4 s ref / ours / Δ | middle 5.0 s | peak 9.6 s |
|---|---|---|---|
| lum_p5 | 16.2 / 19.1 / +18.5% | 11.5 / 13.5 / +17.3% | 20.9 / 36.2 / +72.8% |
| lum_p50 | 36.0 / 30.6 / −15.2% | 43.7 / 39.4 / −9.8% ✓ | 59.8 / 57.9 / −3.1% ✓ |
| lum_p95 | 107.1 / 118.8 / +11.0% | 200.1 / 197.3 / −1.4% ✓ | 216.1 / 223.3 / +3.3% ✓ |
| lum_p99 | 191.3 / 192.9 / +0.8% ✓ | 237.5 / 227.9 / −4.1% ✓ | 246.5 / 249.0 / +1.0% ✓ |
| lum_mean | 43.1 / 41.1 / −4.6% ✓ | 64.0 / 65.9 / +3.0% ✓ | 77.9 / 79.1 / +1.6% ✓ |
| sat_mean | 0.267 / 0.257 / −3.8% ✓ | 0.437 / 0.326 / −25.5% | 0.347 / 0.281 / −18.9% |
| hue_shadows | 271° / 264° / −6.7° ✓ | 313° / 298° / −15.2° | 339° / 336° / −3.1° ✓ |
| hue_mids | 257° / 263° / +6.5° ✓ | 314° / 276° / −37.8° | 327° / 341° / +13.8° |
| contrast_top | 67.2 / 71.4 / +6.3% ✓ | 189.7 / 178.5 / −5.9% ✓ | 155.0 / 108.5 / −30.0% |
| contrast_mid | 108.9 / 130.2 / +19.6% | 186.1 / 195.5 / +5.0% ✓ | 222.1 / 210.0 / −5.4% ✓ |
| contrast_bot | 86.3 / 103.4 / +19.7% | 187.3 / 176.4 / −5.8% ✓ | 188.0 / 99.4 / −47.1% |
| glow_peak | 235.6 / 254.9 / +8.2% ✓ | 249.0 / 254.9 / +2.4% ✓ | 253.8 / 250.0 / −1.5% ✓ |
| haze far/near | 0.778 / 0.691 / −11.2% | 1.013 / 1.012 / −0.1% ✓ | 0.825 / 1.091 / +32.2% |
| vignette_ratio | 0.444 / 0.308 / −30.6% | 0.701 / 0.363 / −48.2% | 0.682 / 0.654 / −4.1% ✓ |

The full table, including grain, glow radii and lapvar, is in
`cpu-circuit/lookdev/look-table-final.txt`.

Exposure, mean, highlights and peak glow are matched at all three moments. The
remaining OFF rows are mostly composition and content differences rather than
grade, as explained in section 7.

### B: final look table

| measure | start 1.0 s ref / ours / Δ | middle 5.0 s | peak 8.4 s |
|---|---|---|---|
| lum_p5 / p1 | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ |
| lum_p50 | 3.0 / 4.6 (+1.6 levels) | 6.0 / 7.0 (+1 level) | 4.1 / 6.0 (+1.9 levels) |
| lum_p95 | 69.9 / 73.9 / +5.6% ✓ | 80.1 / 84.9 / +6.0% ✓ | 72.5 / 78.9 / +8.8% ✓ |
| lum_p99 | 96.9 / 99.9 / +3.1% ✓ | 171.3 / 168.6 / −1.6% ✓ | 112.6 / 114.6 / +1.8% ✓ |
| lum_mean | 15.4 / 15.5 / +0.8% ✓ | 19.8 / 20.2 / +2.0% ✓ | 17.1 / 17.7 / +3.5% ✓ |
| pct_below_5 | 64.4 / 66.3 / +2.9% ✓ | 60.3 / 61.2 / +1.6% ✓ | 62.3 / 63.7 / +2.1% ✓ |
| sat_mean | 0.285 / 0.120 / −57.8% | 0.322 / 0.170 / −47.4% | 0.315 / 0.152 / −51.8% |
| hue_mids | 289.7° / 290.0° / +0.3° ✓ | 311.4° / 310.7° / −0.7° ✓ | 308.3° / 304.4° / −3.9° ✓ |
| hue_highlights | 296.7° / 293.9° / −2.8° ✓ | 344.6° / 333.9° / −10.7° | 336.2° / 323.6° / −12.6° |
| contrast_top/mid/bot | +2.8 / +5.0 / +8.5% ✓ | +2.8 / +1.7 / +9.6% ✓ | +6.0 / +8.0 / +13.7% |
| detail_lapvar | +35.7% | −3.5% ✓ | −17.7% |
| vignette_ratio | −0.5% ✓ | −5.3% ✓ | −3.3% ✓ |
| haze far/near | −5.3% ✓ | −6.2% ✓ | −6.8% ✓ |

The full table is in `stock-candles/lookdev/look-table-final.txt`.

The p50 percentages are large only because the base is 3–6 levels out of 255.
The absolute error is 1–2 levels.

---

## 3. Step 8 checks

<!--STEP8-->

---

## 4. ZIP test (A9)

<!--ZIP-->

---

## 5. Sub-agent notes and fixes

Each check was done by a fresh sub-agent that was given only the images and the
instruction. Full notes are in `qc-notes/` in the repository.

### A: cpu-circuit look checks (step 4A, 3 rounds)

The sub-agent saw the reference and our frame side by side at 0.4, 5.0 and
9.6 s.

**Round 1.** Ours was brighter, cooler and more saturated, and too clean:

- no dust;
- no grain;
- hot chrome/gold rims;
- a blown-out top chip;
- a saturated fan with hard stripes.

*Fixes:*

- Lowered exposure and saturation.
- Duller IC frames, with smaller lid and environment reflections.
- Added floating dust motes and hashed film grain.
- Softened the fan texture (internally lit, darker blades).
- Lowered pin and strip emissive levels.

**Round 2.**

- Shadow colour was too warm.
- There was no light spill from the traces onto the board.
- No DOF in the middle shot.
- The fan was flat.
- At the peak, the blacks were lifted and the bokeh too big and bright.

*Fixes:*

- Trace spill point lights (`traceSpill`).
- The DOF curve starts earlier (0.3 at 3 s, 2.0 at 5 s).
- Fan floor and blade gradients with a hot core.
- Reduced bokeh brightness.

**Round 3.**

- The dust read as hard sparkles.
- DOF was too weak at the peak.
- Chromatic aberration was visible.
- The fan core needed more white.
- Our orange looked salmon and our blue periwinkle.
- The board was too dark and brown.
- An orange spill pooled around the chips at the start.
- The peak shadows were milky.
- The blue grid was too bright.

*Fixes (values before → after, from the saved settings):*

- Dust made larger and softer, with a 12% share of big out-of-focus discs at
  low intensity (`LOOK.dust`).
- Chromatic aberration 0.0007 → 0.0003.
- Fan light 11 → 6.5 (less orange pooling on the board), and fan emissive
  2.5 → 3.0 with a white → cream → coral blade gradient (hotter core).
- Bloom 0.6 → 0.85 (wider glow on traces and pins).
- Hemi sky `#3a2228` → `#3a3444` (cooler, greyer board), intensity
  0.08 → 0.12. Board `#1e1b23`.
- Orange `[1.0, 0.4, 0.08]` (golden amber) and blue `[0.0, 0.5, 1.0]`
  (electric cyan-blue). A brief test of a pinker orange was reverted after the
  sub-agent asked for amber.
- Board line glow 0.45.
- DOF end scale 8.5 → 7.5, a compromise between the strong DOF the sub-agent
  asked for and the shadow lift it causes.

The milky peak shadows were traced to the DOF pass. With DOF off the peak gives
p1 of about 1.5. DOF scale was kept high because the reference's shallow focus
matters more to the shot; see section 7.

### B: stock-candles look checks (step 4A, 3 rounds)

**Round 1.**

- Our highlights were brighter.
- Our reds were hotter and purer.
- The numbers were smoother and more legible.
- The grid rules were narrower and brighter.
- The reference has compression mush and red smear.

*Fixes:* lower white/red levels, heavier text blur plus a stroke to fatten the
digits, and wider, flatter rules.

**Round 2.**

- The reference highlight ceiling was higher.
- The reference reds were more luminous, with a soft halo.
- The reference strokes were slightly soft with a 1–2 px halo.
- Our whites were slightly pink.

*Fixes:* a chart glow layer (σ 2.2, opacity 0.3), a soft underlay plus sharp
layer for the chart, and a neutral white `#bebcbe`.

**Round 3.**

- Our highlights were slightly too bright.
- The reference reds had a wider bleed.
- The reference had ghost trails and compression mottling.

*Fixes:* none further. The highlight level matched the measured table (p95/p99
within ±9%), and the remaining items are codec artefacts we chose not to
imitate.

### B10: visual checks of the final videos

The sub-agent was given 3 reference frames (1.0, 5.0 and 9.0 s) and 3 of our
frames at the same times, with the step-8 instruction.

**03-V1-stock-candles, round 1.**

- Candles vanished out of order at 9 s.
- Red wicks were missing.
- The number grid was too legible.
- The lower white line shape was wrong at 5 s.
- The lines were slightly late at 1 s.
- Some candle bodies were 20–40 px off.

*Fixes:*

- Strict left-to-right wipe.
- Red wicks re-extracted with an R − max(G,B) > 10 mask.
- Text blur raised to 2.45.
- Line vertices refitted.
- Draw starts moved earlier.
- Candle geometry re-extracted as rest position plus per-candle settle and
  drift curves (the round-1 positions had been sampled mid-drift).

**03-V1-stock-candles, round 2.** "Very close overall." Remaining items:

- the grid had a purple tint;
- the polylines were slightly thin;
- the red line was crimson;
- the red wicks were short;
- the lines were slightly ahead at 1 s;
- one candle was gone early at 9 s.

*Fixes:* grid tint neutralised (`#e2dae3` / `#130f14`), red line `#a80a16`,
draw starts tuned, `CANDLE_VANISH_S` set to 7.98.

**03-V1-stock-candles, round 3.** "Very close match: layout, line paths, candle
positions, timing, grid and darkness line up. No timing differences; nothing
missing apart from the watermark." The remaining notes:

- the red bodies were a little flatter;
- our whites were crisper;
- a few right-edge line vertices were 20–30 px off;
- the horizontal rules were 3–4 px high.

These were accepted (see section 7).

**04-V2-stock-candles, rounds 1–3** (with the line "The second set
intentionally changes the colour palette … Ignore that change. Is the change
clearly visible, and is everything else the same concept and quality?"):

| Round | Palette change clearly visible? | Same concept and quality? |
|---|---|---|
| 1 | YES | YES for concept, "almost yes" for quality |
| 2 | YES | "YES (mostly)" |
| 3 | **YES** | **YES** |

Round 1 found the out-of-order vanish and the legible grid, both fixed as in
V1. Round 2 found short wicks, grid level and timing, also fixed as in V1.

<!--A-VISUAL-->


---

## 6. Render times

<!--TIMES-->

---

## 7. What could not be matched, and why

<!--UNMATCHED-->
