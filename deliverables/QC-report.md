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
    ones to the south and east. The first single trace appears at about 1.2 s,
    and the bundles are fully drawn by about 3 s. About a third to a half of
    the lanes are white-hot, and pulses travel along them.
  - The traces are still lit at 8.5 s and drain away by about 9.9 s.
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

### Version 2 choices

- **cpu-circuit: camera movement.** A steady low-angle orbit of about 150° with
  a slow push-in replaces the top-down turn and tilt reveal (`CAMERA_V2` in
  `src/config.ts`).
  - *Why:* the shot's identity is a 3D chip on a board, and the reference's
    flat top-down opening hides that for 4 s. The orbit shows the fan depth,
    pins and lid from the first frame and suits a product or tech reel. It
    keeps the same beats (traces fire, drain, DOF closes in), so it cuts
    against V1.
- **stock-candles: palette.** Hollow candles go teal-green, filled candles
  amber, the lines cyan and orange, and the grid blue-grey (`PALETTES.v2`).
  - *Why:* a brand or "bull market" colourway is the most likely change a chart
    template needs. A camera change makes little sense for a flat, full-frame
    2D layout.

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

The table is regenerated with the final settings, after the three visual-check
rounds of step 8.

| measure | start 0.4 s ref / ours / Δ | middle 5.0 s | peak 9.6 s |
|---|---|---|---|
| lum_p5 | 16.150 / 16.370 / +1.4% ✓ | 11.500 / 12.000 / +4.3% ✓ | 20.920 / 20.710 / -1.0% ✓ |
| lum_p50 | 36.020 / 29.500 / -18.1% | 43.690 / 36.690 / -16.0% | 59.750 / 53.380 / -10.7% |
| lum_p95 | 107.060 / 97.030 / -9.4% ✓ | 200.070 / 203.110 / +1.5% ✓ | 216.070 / 216.600 / +0.2% ✓ |
| lum_p99 | 191.280 / 203.870 / +6.6% ✓ | 237.500 / 227.620 / -4.2% ✓ | 246.460 / 249.110 / +1.1% ✓ |
| lum_mean | 43.070 / 38.320 / -11.0% | 64.000 / 62.520 / -2.3% ✓ | 77.880 / 69.850 / -10.3% |
| sat_mean | 0.267 / 0.239 / -10.6% | 0.437 / 0.302 / -30.9% | 0.347 / 0.310 / -10.6% |
| hue_shadows | 271.10 / 279.50 / +8.4° ✓ | 313.40 / 316.50 / +3.1° ✓ | 339.20 / 340.50 / +1.3° ✓ |
| hue_mids | 256.80 / 271.50 / +14.7° | 314.10 / 276.00 / -38.1° | 327.30 / 333.80 / +6.5° ✓ |
| hue_highlights | 254.30 / 329.40 / +75.1° | 331.10 / 13.70 / +42.6° | 356.00 / 11.10 / +15.1° |
| contrast_top | 67.150 / 60.330 / -10.2% | 189.690 / 187.250 / -1.3% ✓ | 155.010 / 99.680 / -35.7% |
| contrast_mid | 108.860 / 124.800 / +14.6% | 186.120 / 199.200 / +7.0% ✓ | 222.120 / 209.340 / -5.8% ✓ |
| contrast_bot | 86.330 / 66.370 / -23.1% | 187.300 / 189.250 / +1.0% ✓ | 187.980 / 102.120 / -45.7% |
| glow_peak | 235.600 / 255.000 / +8.2% ✓ | 249.000 / 255.000 / +2.4% ✓ | 253.800 / 250.800 / -1.2% ✓ |
| haze_far_near_ratio | 0.778 / 0.909 / +16.8% | 1.013 / 0.989 / -2.4% ✓ | 0.825 / 0.976 / +18.3% |
| vignette_ratio | 0.444 / 0.315 / -29.1% | 0.701 / 0.379 / -45.9% | 0.682 / 0.355 / -47.9% |

The full table, including grain, glow radii and lapvar, is in
`cpu-circuit/lookdev/look-table-final.txt`.

Black level (p5), highlights (p95/p99), peak glow and shadow hue are within
tolerance at all three moments. Before the step-8 fixes the peak p5 was +73%;
the animated depth fog fixed it. The mean is within about 11%. The remaining
OFF rows are mostly composition and content differences rather than grade; see
section 7.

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

Tools: `scripts/verify.py` covers A1–A4, A7 and A8. A5 and A6 used separate
renders, and A9 used a fresh unzip. All four videos were checked as final
deliverables.

| Check | 01-V1-cpu-circuit | 02-V2-cpu-circuit | 03-V1-stock-candles | 04-V2-stock-candles |
|---|---|---|---|---|
| A1 specs (1920×1080, h264, yuv420p, 30/1, 300 frames, no audio) | PASS | PASS | PASS | PASS |
| A2 duration vs reference (10.000 s) | 10.000 s, Δ 0.000 PASS | 10.000 s, Δ 0.000 PASS | 10.000 s, Δ 0.000 PASS | 10.000 s, Δ 0.000 PASS |
| A3 full decode (`ffmpeg -f null`) | no errors PASS | no errors PASS | no errors PASS | no errors PASS |
| A4 frame scan: black / frozen (≥5) / flicker | none / none / none PASS | none / none / none PASS | none / none / none PASS | none / none / none PASS |
| A4 max frame-to-frame mean jump (ref) | 1.70 (1.19) | 1.76 (1.19) | 0.28 (0.18) | 0.59 (0.18) |
| A4 median motion (ref) | 12.70 (12.54) | 14.18 (12.54) | 0.33 (0.37) | 0.35 (0.37) |
| A4 mean luma range (ref) | 38.8–88.3 (43.4–92.9) | 44.8–82.3 | 15.1–20.9 (15.1–20.2) | 15.5–24.2 |
| A4 contact sheet | `qc-assets/01-…-contact.png` | `02-…-contact.png` | `03-…-contact.png` | `04-…-contact.png` |
| A5 loop | n/a, one-way move like the reference | n/a | frame 300 ≡ frame 0, byte-identical PNG; MP4 seam f299→f0 0.47 vs median step 0.34, p95 0.76 PASS | seam 0.48 vs median 0.36, p95 0.96 PASS |
| A6 determinism (cold still = full render) | frame 150 byte-identical: cold ×2 and sequence render PASS | same engine and code path | frame 150 byte-identical: cold vs sequence PASS; 4K still repeat byte-identical | same code path |
| A7 look over time (5 frames, Δ vs ref) | see below | camera changed: composition differs, informative only | see below | palette changed: luma/contrast only |
| A8 banding, levels ×4 | smooth gradients, no steps (half-float buffers plus dithered grain) PASS | PASS | flat black, smooth blurs; black exact at 0 (25% of pixels in frame 150) PASS | PASS (24% exact black) |
| A9 ZIP test | see section 4: PASS | PASS | PASS | PASS |
| B10 sub-agent | 3 rounds, fixed (section 5) | round 1: YES / YES | 3 rounds, fixed | round 3: YES / YES |
| B11 V1/V2 distinct | `qc-assets/B11-cpu-circuit-V1-vs-V2.png`: top-down vs low-angle orbit, mean abs diff 25 / 61 / 51 at 1/5/9 s PASS | ← | `qc-assets/B11-stock-candles-V1-vs-V2.png`: red/white vs green/amber/cyan, 1.3–9.9% of pixels changed by more than 20 levels (the chart only) PASS | ← |

### A7: look over time, V1 (Δ vs reference at 0.5 / 2.5 / 5 / 7.5 / 9.5 s)

| measure | 01-V1-cpu-circuit | 03-V1-stock-candles |
|---|---|---|
| lum_mean | −13.1 / +16.2 / −4.1 / −11.3 / −11.1 % | −1.5 / −3.1 / −0.5 / −0.8 / −0.5 % |
| lum_p5 | −0.4 / +21.8 / −4.3 / −7.0 / −2.9 % | 0 / 0 / 0 / 0 / 0 (exact black) |
| lum_p95 | −9.8 / +18.7 / +0.8 / −5.4 / −0.9 % | +5.7 / +1.9 / +4.8 / +3.9 / +7.9 % |
| contrast_mid | +13.2 / +27.6 / +6.1 / −6.1 / −6.0 % | +3.8 / +1.0 / +0.6 / +2.0 / +6.8 % |
| sat_mean | −5.1 / −13.9 / −27.8 / −9.2 / −8.2 % | −66 / −57 / −51 / −52 / −67 % (see section 7) |
| hue_mids | +13.5 / +27.4 / −36.2 / +33.4 / +1.7 ° | −5.4 / −7.2 / −5.8 / −8.4 / −7.0 ° |

The 2.5 s frame of cpu-circuit is brighter because our traces are fully drawn
slightly earlier in the tilt than the reference's. Full JSON is in
`qc/*-verify.json` in the repository.

---

## 4. ZIP test (A9)

Each ZIP was unzipped into a new empty folder, then `npm ci` was run and one
4K frame (`npx remotion still <Id> --frame=150 --scale=1`) was rendered per
composition.

| ZIP | Size | `npm ci` | V1 4K still | V2 4K still | Check |
|---|---|---|---|---|---|
| stock-candles-project.zip | 3.6 MB, 450 files | OK, 340 packages, 5.4 s | 3840×2160 OK, 4.1 s | 3840×2160 OK, 4.9 s | Downscaled to 1080p vs MP4 frame 150: mean abs diff 1.3 / 1.7 (codec + resample), so it is the same picture. A repeat 4K still is byte-identical. |
| cpu-circuit-project.zip | 7.4 MB, 494 files | OK, 349 packages, 7.2 s | 3840×2160 OK, 11.6 s | 3840×2160 OK, 11.6 s | Same picture. Mean abs diff 7.0 / 9.0, because 4K is about 6% darker on trace-heavy frames (see below). |

Contents:

- source with both 4K compositions plus the LookDev composition;
- `package.json` and `package-lock.json`, with exact versions;
- `remotion.config.ts`;
- `public/` assets (the Arimo font plus its OFL licence);
- README;
- `scripts/` (measure-look, lookdev);
- `lookdev/` compare images and tables;
- the installed agent skills.

Excluded: `node_modules`, `.git`, `out/`, the reference clips and intermediate
look-dev frames. After the ZIP test, only the README render-time rows were
updated and the ZIPs repackaged; the file list is otherwise identical.

**cpu-circuit at 4K.** The mean luma of frame 150 at 540p, 1080p and 4K is
67.8, 63.5 and 58.8. With bloom off the gap remains, and at frame 12 (before
any trace exists) 540p and 1080p differ by only 0.6. The cause is the thin HDR
trace cores. At higher resolution they cover fewer, brighter pixels, which
clip harder in the ACES tone mapping. The README says so and suggests raising
`LOOK.exposure` by about 5% for a 4K master.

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

**01-V1-cpu-circuit, round 1** (about 60%):

- no traces left at 9 s;
- the 9 s bokeh far too busy;
- no white lanes;
- a trace already visible at 1 s;
- the fan was thin spiral lines;
- the dust was too big;
- the CPU was too big at 9 s.

*Fixes* (checked against reference frames at 0.6–1.5 s and 6.5–9.9 s first):

- traces drain 1.0 s later with a 40% shorter stagger;
- animated depth fog (0.04 → 0.095);
- orange `whiteFraction` 0.5;
- bundle W starts at 1.05 s;
- 9 broad fan blades;
- smaller, dimmer dust;
- end camera distance 3.95 → 4.25.

The fog change also fixed the milky peak shadows (p5 +67% → +11%).

**01-V1-cpu-circuit, round 2** (60–65%):

- a "navy" cast with lifted blacks (measured: our mids 8–10% darker, start p5
  20 vs 16, end shadows less red);
- a flat saturated fan;
- pale-yellow rather than white hot lanes;
- silver bezels on the side chips;
- the foreground too sharp at 9 s.

*Fixes:*

- exposure 0.70;
- contrast 0.05;
- fan light keyed 6.5 → 11 over the shot (a warm-lit close-up, no pooling from
  above);
- pale soft-edged 10-blade fan;
- white-hot lanes go to pure white;
- `TRACE_WIDTH` 0.014 → 0.011;
- matte dark side chips with pale screens;
- DOF focus range 1.5 → 1.1.

**01-V1-cpu-circuit, round 3** (60–65%):

- a bluish haze and speckle in the darks;
- the fan now too pale;
- the octagon chip a flat saturated salmon slab;
- the trace routing and style differ (zig-zag vs organic);
- a sparser board.

*Fixes:*

- neutral charcoal board `#1b191b`;
- grid glow 0.38 and grain 0.012;
- fan gradient midway between rounds 2 and 3, with a glossy dark hub;
- octagon chip body emissive cut to a third.

This was the last of the three allowed rounds, so these fixes were checked by
measurement (means within 10%, shadow colour (22.7, 21.5, 23.4) vs
(20.7, 19.1, 23.1)) and not by a fourth sub-agent. All three rounds pointed at
the same design differences (trace routing, board density, chip detailing).
These were deliberately left; see section 7.

**02-V2-cpu-circuit, round 1** (with "The second set intentionally changes the
camera movement … Ignore that change."):

- **Change clearly visible: YES.** "Opens on an oblique perspective view
  instead of the reference's flat top-down view, and frames the 9.0 s shot
  differently, which is obvious at once."
- **Same concept and quality: YES.** "The scene, elements, colour scheme and
  top-to-close-up depth-of-field arc are the same at comparable render
  quality."

The remaining items were the shared V1 design differences.


---

## 6. Render times

Measured in this cloud container: 4 vCPU, no GPU, SwiftShader/ANGLE software
WebGL. Each run timed the full `npx remotion render`, including bundling.

| Video | 1080p render (`--scale=0.5`, 300 frames) | Per frame | 4K estimate (`--scale=1`) |
|---|---|---|---|
| 01-V1-cpu-circuit | 500.8 s | ≈1.67 s | ≈6.3 s/frame (ZIP-test still 11.6 s minus ≈5.3 s fixed start-up) → ≈30–35 min |
| 02-V2-cpu-circuit | 484.1 s | ≈1.61 s | ≈30–35 min |
| 03-V1-stock-candles | 65.6 s | ≈0.22 s | ≈0.6–0.9 s/frame (4K still 2.7 s warm vs 2.3 s at 1080p) → ≈3–5 min |
| 04-V2-stock-candles | 66.9 s | ≈0.22 s | ≈3–5 min |

Only the single ZIP-test frames were rendered at 4K, as instructed. With a GPU,
cpu-circuit would be many times faster.

---

## 7. What could not be matched, and why

**Both projects**

- **Watermark.** Left out on purpose, as instructed.
- **Compression character.** Both references are low-bitrate 898×506 previews
  (1.3 and 0.29 Mb/s) with macroblocking, chroma smear and mush. We render
  clean 4K and did not imitate codec damage. That is why every sub-agent called
  ours "crisper" or "cleaner", and why texture measures differ: lapvar is
  −17% to −74%, and grain_std differs by up to ±50%.
- **Saturation and hue metrics.** `sat_mean` and the saturation-weighted hue
  are dominated by chroma noise in the low-bitrate reference. Examples:
  - B's grey grid measures sat 0.29 in the reference against 0.12–0.17 for our
    neutral grey, even though the grid looks neutral grey.
  - Highlight hue swings 40–75° in A wherever a few saturated pixels flip
    between orange and violet.
  
  We matched the hues by eye and with the sub-agents, and treated these rows as
  informative rather than targets.

**A: cpu-circuit**

- **Trace routing and style.** The reference traces are hand-modelled, organic,
  fanning light trails. Ours are original procedural bundles on the board grid
  with 45° bends. Copying the reference's exact routing would reproduce its
  design rather than its look. The trace timing, colours, white-hot lanes,
  coverage and draw/drain arc do match.
- **Board density and chip detailing.** The reference board is a denser
  "blueprint" of outlined parts. Ours uses solid 3D ICs with SMD lights, at
  about 60% of the reference density. The CPU is axis-aligned rather than
  rotated 3°, and the pin rings and strip sides differ. These are design
  details, not look.
- **The 9 s focus.** The reference keeps distant upper traces sharp while
  blurring the near foreground. That is a stylised focus that a physically
  based single-plane DOF cannot produce, so our distant traces go soft. The
  final shot keeps strong DOF, as the look checks asked, and the animated fog
  darkens the far board.
- **Midtones and vignette.** The board midtones (p50) sit 11–18% below the
  reference while black level, highlights and mean are matched. The reference
  board is denser and so brighter on average in its mids. `vignette_ratio`
  (corners/centre) is lower in ours because our bright CPU stays centred.
- **4K vs 1080p.** About 6% darker on trace-heavy frames at 4K (section 4),
  and documented in the README.

**B: stock-candles**

- **Pure black vs lifted black.** The reference "black" is lifted and
  magenta-tinted by compression in places (median 3–6). We kept the background
  exactly black as required, so p50 sits 1–2 levels higher or lower, which is a
  large percentage of a tiny base.
- **Ghost trails and red bleed.** The reference shows faint motion echoes and
  3–6 px red smear around candles. These are codec artefacts, so we left them
  out. The chart glow layer gives a subtle, clean halo instead.
- **Detail at 9.5 s.** lapvar −43%, because the reference's dark empty half is
  full of compression mottling and ours is clean.
- **A few line vertices at the right edge.** About 20–30 px off at 5 s, with
  rows within about 4 px. The polylines were reconstructed from the frames;
  the remaining error is below what the round-3 sub-agent considered
  noticeable ("very close match").
- **Number values.** Random by design. The reference digits are unreadable
  anyway, and font, size, weight and blur match.
