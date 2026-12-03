# QC report: two references → four videos

| # | File | Composition (4K source) | What it is |
|---|---|---|---|
| 1 | `out/01-V1-glass-chip.mp4` | `V1-glass-chip` (glass-chip project) | Version 1: matches reference A |
| 2 | `out/02-V2-glass-chip.mp4` | `V2-glass-chip` | Version 2: palette change (indigo / cyan / amber) |
| 3 | `out/03-V1-asteroid-tumble.mp4` | `V1-asteroid-tumble` (asteroid-tumble project) | Version 1: matches reference B |
| 4 | `out/04-V2-asteroid-tumble.mp4` | `V2-asteroid-tumble` | Version 2: camera movement (dolly in and out with a slight drift) |

Projects: `glass-chip-project.zip` and `asteroid-tumble-project.zip`. Each was created with
`npx create-video@latest` (blank template), with the Remotion skills (`npx remotion skills add`) and
`CloudAI-X/threejs-skills` installed. No MCP servers were used.

Stack, with pinned exact versions: Remotion 4.0.548, three.js 0.181.2 (WebGL 2), postprocessing
6.38.0 and React 19.3.1. R3F was not used, because its `useFrame` clock is not allowed. Every
frame is rendered synchronously inside `useLayoutEffect` behind `delayRender`, from
`useCurrentFrame()` only.

All finals were rendered with:
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`

---

## 1. Step 2: Analysis of the references

### Reference A: `glass-chip` (854a2c6c-4153577363-preview.mp4)

| Item | Finding |
|---|---|
| ffprobe | 898×506, H.264, 25 fps, **250 frames, 10.000 s** |
| Our comps | 3840×2160, 30 fps, **300 frames = 10.000 s** (exact) |
| 2D or 3D | **3D**: a perspective camera with parallax, depth of field, a glass object and a reflective ground |
| Loop | Near loop. The last→first frame difference is 12.36, against 5–6.7 for normal adjacent frames. The camera returns to its start pose, but the dust is not continuous across the cut. **Made exactly seamless** in our version. |
| Elements | A large glass chip package, split diagonally: the left half is a dark printed substrate, the right half clear glass. It has a glowing white pad row along the front edge and a pad row along the back. There is a smaller inner die on top, also split dark/clear, with metal legs. The ground is a circuit board: dark traces fan out from the chip toward the camera and to the sides. There is a bright milky haze in the distance and sparse dark dust specks (some sharp, some heavily defocused) that drift. |
| Motion | The camera makes a slow orbit and sway. The chip swings toward the right at mid-clip and comes back by the end. The dust drifts slowly. |
| Camera | Long lens with a very shallow focus band through the middle of the chip. The foreground pins and traces and the far background are strongly blurred. |
| Light | Backlit from behind and above. The bright distance fades to near-white. Bright rim highlights sit on the glass edge, and pad glow spills onto the board under the front edge. |
| Colour | **Pure greyscale** (mean saturation 0.000). Luma at percentiles: p0.5 `#292929`, p5 `#373737`, p25 `#585858`, p50 `#838383`, p75 `#AAAAAA`, p95 `#D2D2D2`, p99.5 `#F1F1F1`. Pads are about `#FFFFFF`, the dark substrate about `#1A1A1A`–`#2A2A2A`, the haze about `#E0E0E0`–`#E8E8E8`. |
| Atmosphere and texture (measure-look, 5 frames) | p1 40.8, p50 131, p99 234. glow50 1.85% of width. haze_top 120, haze_bot 139 (far/near 0.86). grain 0.87. Vignette 0.93, so almost none. |
| Technology choice | three.js scene (WebGL 2) with a custom grade pass and pmndrs DOF and bloom. Real depth of field and glass need 3D. 2D layers could not produce the parallax of the orbit. |
| **V2 choice** | **Palette.** The reference is monochrome and its camera already moves, so a new palette is the clearest single change: a gradient map of deep indigo `#0B103A` → cyan `#1F9CB4` → warm amber `#FFE0A8` applied to the same luminance. The amber is kept for the glow so the pads still read as the light sources. |

### Reference B: `asteroid-tumble` (a316be64-3829323539-preview.mp4)

| Item | Finding |
|---|---|
| ffprobe | 898×506, H.264, 25 fps, **251 frames, 10.040 s** |
| Our comps | 3840×2160, 30 fps, **301 frames = 10.033 s**. That is 0.007 s short, under a quarter of a frame, and the nearest whole number of frames. |
| 2D or 3D | **3D**: a lit, self-shadowing rock rotating in depth |
| Loop | Loops. The last→first frame difference is 3.32, against about 3.8 for adjacent frames. |
| Elements | One cratered, potato-shaped asteroid, about 55% of frame width, slightly left of centre. Pure black space with no stars, dust or glow. |
| Motion | Slow tumble of about **11.5°/s** about the axis (−0.23, 0.88, 0.43), fitted from tracked features. That is about 116° in 10 s. The camera is **locked off**. |
| Light | Hard key from the right and slightly behind, giving a lit crescent. The night side is near black with a faint fill. There is no bloom. |
| Colour | **Pure greyscale** on **pure black `#000000`** (the background is black up to the p75 of the frame). Luma at percentiles: p95 `#606060`, p99.5 `#ADADAD`. The lit rock is about `#9A9A9A`–`#D0D0D0`. |
| Atmosphere and texture (measure-look, 5 frames) | p50 0 (the frame is mostly black), p95 88, p99 163. dark05 89% of pixels. No haze, glow or vignette. grain 1.76 (video noise on the rock). |
| Technology choice | three.js (WebGL 2): a procedural rock mesh (seeded noise, power-law craters and fine grit), a shadow-casting key light, and a grade pass that leaves pure black untouched. |
| **V2 choice** | **Camera movement.** The reference camera is locked off and the image is a neutral grey rock on black, so a palette change would only tint grey. A slow **dolly** goes from a wide shot to a tight close-up at mid-loop and back, with a ±12° drift and ±6° lift. It is obvious at a glance and keeps the raking light. A wide orbit was tried first and dropped because it front-lit the rock (see section 4). |

### Assumptions (stated rather than asked)

- 25 fps → 30 fps: duration is kept, not frame count (A has 300 frames; B has 301, the closest to 10.04 s).
- Both outputs are made exactly seamless loops, although A only nearly loops.
- The watermark on the stock clips was ignored. All content is original procedural geometry: no AI
  imagery, stock footage or traced frames.

---

## 2. Step 4A: Look development and the look table

Three look-dev moments were tuned per project in the `LookDev-<short>` composition (t = 0, 2.5 and
5.0 s). They were tuned in order: exposure → light → atmosphere → glow → texture → lens. All look
values live in `src/look.ts`.

Look-dev images (reference on the left, ours on the right, with the measure-look numbers):

- glass-chip: `glass-chip/lookdev/compare-round1-m*.png`, `compare-round2-m*.png`, `compare-round3-m*.png` → **final:** `glass-chip/lookdev/compare-final-m0.png`, `-m1.png`, `-m2.png`
- asteroid-tumble: `asteroid-tumble/lookdev/compare-round1-m*.png` … `compare-round3-m*.png` → **final:** `asteroid-tumble/lookdev/compare-final-m0.png`, `-m1.png`, `-m2.png`

(The look-dev folders are in the repository but are left out of the project ZIPs, as the
packaging rules require.)

### Look table: reference vs each video, 5 frames (t = 0, 2.5, 5, 7.5, 9.9 s)

"diff" is the mean difference (hue in degrees). "in tol" counts the frames within ±10% (hue ±10°).
For V2, the measures that the intended change affects are skipped: hue and saturation for the
palette change, framing-dependent measures for the dolly.

#### glass-chip: reference vs V1

| measure | reference | V1 | diff | in tol |
|---|---|---|---|---|
| p1 | 40.8 | 35.8 | 12.2% | 2/5 |
| p5 | 53.4 | 57.8 | 8.33% | 4/5 |
| p50 | 131 | 127 | 3.03% | 5/5 |
| p95 | 211 | 199 | 5.79% | 5/5 |
| p99 | 234 | 234 | 0.343% | 5/5 |
| bright90 | 1.32 | 1.67 | 25.3% | 1/5 |
| dark05 | 0.105 | 0.014 | 18.1% | 1/5 |
| sat | 0 | 0 | 0% | 5/5 |
| hue_sh | – | – | – | 5/5 |
| hue_mid | – | – | – | 5/5 |
| hue_hi | – | – | – | 5/5 |
| glow50 | 1.85 | 2.27 | 38.3% | 0/5 |
| glow25 | 3.16 | 5.52 | 83.2% | 0/5 |
| glow10 | 5.12 | 8.55 | 85.2% | 0/5 |
| haze_top | 120 | 97.4 | 18.6% | 0/5 |
| haze_mid | 160 | 165 | 4.59% | 4/5 |
| haze_bot | 139 | 163 | 17.3% | 0/5 |
| haze_far_near | 0.863 | 0.598 | 30.6% | 0/5 |
| grain | 0.868 | 0.784 | 28.5% | 1/5 |
| detail | 256 | 226 | 12.5% | 2/5 |
| vignette | 0.928 | 0.792 | 14.4% | 2/5 |

#### glass-chip: reference vs V2 (palette change)

| measure | reference | V2 | diff | in tol |
|---|---|---|---|---|
| p1 | 40.8 | 38.6 | 5.43% | 4/5 |
| p5 | 53.4 | 66.4 | 24.5% | 0/5 |
| p50 | 131 | 126 | 3.65% | 5/5 |
| p95 | 211 | 187 | 11.3% | 2/5 |
| p99 | 234 | 218 | 6.81% | 5/5 |
| bright90 | 1.32 | 0 | 100% | 0/5 |
| dark05 | 0.105 | 0.000662 | 20.8% | 1/5 |
| sat | 0 | (skipped: V2 change) | | |
| hue_sh | – | (skipped: V2 change) | | |
| hue_mid | – | (skipped: V2 change) | | |
| hue_hi | – | (skipped: V2 change) | | |
| glow50 | 1.85 | 2.43 | 46.8% | 0/5 |
| glow25 | 3.16 | 5.68 | 87.5% | 0/5 |
| glow10 | 5.12 | 8.31 | 82.1% | 1/5 |
| haze_top | 120 | 70.8 | 40.8% | 0/5 |
| haze_mid | 160 | 151 | 6.27% | 4/5 |
| haze_bot | 139 | 138 | 1.95% | 5/5 |
| haze_far_near | 0.863 | 0.515 | 40.2% | 0/5 |
| grain | 0.868 | 0.705 | 27.2% | 0/5 |
| detail | 256 | 178 | 30.9% | 0/5 |
| vignette | 0.928 | 0.839 | 9.34% | 3/5 |

#### asteroid-tumble: reference vs V1

| measure | reference | V1 | diff | in tol |
|---|---|---|---|---|
| p1 | 0 | 0 | 0% | 5/5 |
| p5 | 0 | 0 | 0% | 5/5 |
| p50 | 0 | 0 | 0% | 5/5 |
| p95 | 88.4 | 138 | 72.5% | 1/5 |
| p99 | 163 | 170 | 6.65% | 3/5 |
| bright90 | 0.000176 | 0 | 0.0352% | 5/5 |
| dark05 | 89.1 | 84.4 | 5.31% | 5/5 |
| sat | 0 | 0 | 0% | 5/5 |
| hue_sh | – | – | – | 5/5 |
| hue_mid | – | – | – | 5/5 |
| hue_hi | – | – | – | 5/5 |
| glow50 | 3.99 | 4.74 | 54.1% | 0/5 |
| glow25 | 9.53 | 9.04 | 13.8% | 2/5 |
| glow10 | 14.9 | 15.2 | 14.5% | 2/5 |
| haze_top | 11 | 57.4 | 469% | 1/5 |
| haze_mid | 134 | 152 | 16.7% | 2/5 |
| haze_bot | 86.2 | 139 | 88.2% | 0/5 |
| haze_far_near | 0.157 | 0.418 | 277% | 1/5 |
| grain | 1.76 | 1.38 | 48.9% | 0/5 |
| detail | 307 | 631 | 122% | 0/5 |
| vignette | 0 | 0 | 0% | 5/5 |

#### asteroid-tumble: reference vs V2 (camera change)

| measure | reference | V2 | diff | in tol |
|---|---|---|---|---|
| p1 | 0 | 0 | 0% | 5/5 |
| p5 | 0 | 0 | 0% | 5/5 |
| p50 | 0 | 0 | 0% | 5/5 |
| p95 | 88.4 | (skipped: V2 change) | | |
| p99 | 163 | 169 | 6.37% | 3/5 |
| bright90 | 0.000176 | 0 | 0.0352% | 5/5 |
| dark05 | 89.1 | 86.8 | 3.57% | 4/5 |
| sat | 0 | 0 | 0% | 5/5 |
| hue_sh | – | – | – | 5/5 |
| hue_mid | – | – | – | 5/5 |
| hue_hi | – | – | – | 5/5 |
| glow50 | 3.99 | (skipped: V2 change) | | |
| glow25 | 9.53 | (skipped: V2 change) | | |
| glow10 | 14.9 | (skipped: V2 change) | | |
| haze_top | 11 | (skipped: V2 change) | | |
| haze_mid | 134 | (skipped: V2 change) | | |
| haze_bot | 86.2 | (skipped: V2 change) | | |
| haze_far_near | 0.157 | (skipped: V2 change) | | |
| grain | 1.76 | 1.55 | 42.3% | 0/5 |
| detail | 307 | (skipped: V2 change) | | |
| vignette | 0 | 0 | 0% | 5/5 |

**Reading the look table**

- **glass-chip V1** matches the tonal core: p50, p95 and p99 in 5/5 frames, p5 in 4/5, haze_mid in
  4/5, and saturation is exactly 0.
  - The glow falloff (glow50/25/10) measures wider than the reference. Our pads spill a softer pool
    over a larger area. When the bloom was narrowed far enough to pass the metric, the pads lost
    the soft spill the sub-agents asked for in every look round.
  - haze_top is lower (97 vs 120): our far background is flatter.
  - haze_far_near and vignette are off by about 15–30%.
  - Grain differs by about 28%. The reference "grain" is mostly H.264 macro-block noise from the
    stock preview. It was not imitated.
- **asteroid-tumble V1** matches the black background exactly: p1, p5 and p50 are 0, and dark05 is
  in tolerance in 5/5 frames. p99 is 6.7% off.
  - p95, haze and detail depend on how much of the rock is lit and on its exact orientation in each
    sampled frame. Our procedural rock lights a larger area at some sample times, and its fine
    crater relief measures as more Laplacian detail than the soft, compressed reference.

---

## 3. Step 8: Verification

Scripts:

- `scripts/verify-video.py`: specs, duration, full decode, frame scan, wrap, black corner and contact sheet.
- `scripts/determinism-check.sh`
- `scripts/banding.py`
- `scripts/look-table.py`
- `scripts/qc-tables.py`, which builds the tables below from the JSON and TXT files in `qc/`.

Contact sheets: `qc/contact-0*.png`.

#### 01-V1-glass-chip

| Check | Result |
|---|---|
| 1 Specs | PASS: 1920×1080, h264, yuv420p, 30/1 fps, 300/300 frames, audio streams 0 |
| 2 Duration | PASS: 10.0000 s vs reference 10.000 s (Δ +0.0000 s, under 1 frame = 0.0333 s) |
| 3 Integrity | PASS: ffmpeg -v error: none |
| 4 Frame scan | PASS: black 0, frozen pairs 0, flicker frames 0; adjacent-frame diff min/med/max [2.282, 2.405, 2.8]; max mean-luma step 0.107 |
| 5 Loop | PASS: last→first diff 2.617 (inside the normal step range 2.282–2.8); LoopCheck frame 300 vs frame 0: IDENTICAL pixels; seam with time not wrapped (scene turned exactly one symmetry step): max 17/255, mean 0.0974/255, pixels differing 8.524% |
| 6 Determinism | PASS: cold `remotion still` frame 150 vs the same frame rendered in sequence: identical pixels; cold frame vs decoded MP4 frame PSNR 45.349673 dB (H.264 loss only) |

#### 02-V2-glass-chip

| Check | Result |
|---|---|
| 1 Specs | PASS: 1920×1080, h264, yuv420p, 30/1 fps, 300/300 frames, audio streams 0 |
| 2 Duration | PASS: 10.0000 s vs reference 10.000 s (Δ +0.0000 s, under 1 frame = 0.0333 s) |
| 3 Integrity | PASS: ffmpeg -v error: none |
| 4 Frame scan | PASS: black 0, frozen pairs 0, flicker frames 0; adjacent-frame diff min/med/max [1.934, 2.076, 2.52]; max mean-luma step 0.104 |
| 5 Loop | PASS: last→first diff 2.31 (inside the normal step range 1.934–2.52); LoopCheck frame 300 vs frame 0: IDENTICAL pixels; seam with time not wrapped (scene turned exactly one symmetry step): max 17/255, mean 0.0974/255, pixels differing 8.524% |
| 6 Determinism | PASS: cold `remotion still` frame 150 vs the same frame rendered in sequence: identical pixels; cold frame vs decoded MP4 frame PSNR 39.154514 dB (H.264 loss only) |

#### 03-V1-asteroid-tumble

| Check | Result |
|---|---|
| 1 Specs | PASS: 1920×1080, h264, yuv420p, 30/1 fps, 301/301 frames, audio streams 0 |
| 2 Duration | PASS: 10.0333 s vs reference 10.040 s (Δ -0.0067 s, under 1 frame = 0.0333 s) |
| 3 Integrity | PASS: ffmpeg -v error: none |
| 4 Frame scan | PASS: black 0, frozen pairs 0, flicker frames 0; adjacent-frame diff min/med/max [2.558, 2.999, 3.427]; max mean-luma step 0.146, background corner max = 0 |
| 5 Loop | PASS: last→first diff 2.771 (inside the normal step range 2.558–3.427); LoopCheck frame 301 vs frame 0: IDENTICAL pixels; seam with time not wrapped (scene turned exactly one symmetry step): max 21/255, mean 0.0002/255, pixels differing 0.020% |
| 6 Determinism | PASS: cold `remotion still` frame 150 vs the same frame rendered in sequence: identical pixels; cold frame vs decoded MP4 frame PSNR 43.899055 dB (H.264 loss only) |

#### 04-V2-asteroid-tumble

| Check | Result |
|---|---|
| 1 Specs | PASS: 1920×1080, h264, yuv420p, 30/1 fps, 301/301 frames, audio streams 0 |
| 2 Duration | PASS: 10.0333 s vs reference 10.040 s (Δ -0.0067 s, under 1 frame = 0.0333 s) |
| 3 Integrity | PASS: ffmpeg -v error: none |
| 4 Frame scan | PASS: black 0, frozen pairs 0, flicker frames 0; adjacent-frame diff min/med/max [0.755, 3.233, 6.769]; max mean-luma step 0.32, background corner max = 0 |
| 5 Loop | PASS: last→first diff 1.117 (inside the normal step range 0.755–6.769); LoopCheck frame 301 vs frame 0: IDENTICAL pixels; seam with time not wrapped (scene turned exactly one symmetry step): max 21/255, mean 0.0002/255, pixels differing 0.020% |
| 6 Determinism | PASS: cold `remotion still` frame 150 vs the same frame rendered in sequence: identical pixels; cold frame vs decoded MP4 frame PSNR 42.759917 dB (H.264 loss only) |

### Other step-8 checks

| Check | 01-V1-glass-chip | 02-V2-glass-chip | 03-V1-asteroid-tumble | 04-V2-asteroid-tumble |
|---|---|---|---|---|
| 7 Look over 5 frames | See the look table in section 2: the tonal core is in tolerance, while glow spread, top haze and grain are outside it (explained there) | Same as V1, apart from the palette | Black level and p99 match; lit fraction and detail differ (explained there) | Same as V1; framing measures skipped |
| 8 Banding ×4 (`qc/banding-*.png`, frame 150) | **PASS**. In the ×4 stretch of mid-tones and darks, gradients are smooth with no contour steps (`qc/banding-crop-glass-chip.png` is full resolution). The longest flat run in the smoothest 64×64 tile is 64 px, in the near-flat far haze where neighbouring values differ by under one level. | **PASS**. Same result; longest flat run 64 px, in the flat haze | **PASS**. Longest flat run 34 px; there are no gradients on the black | **PASS**. Longest flat run 52 px |
| 9 ZIP test | **PASS**: fresh unzip, `npm ci` exit 0 (6 s), 4K still of frame 150 exit 0, 3840×2160, 7.97 s | **PASS**: 4K still exit 0, 3840×2160, 7.91 s | **PASS**: fresh unzip, `npm ci` exit 0 (6 s), 4K still exit 0, 3840×2160, 8.43 s | **PASS**: 4K still exit 0, 3840×2160, 8.03 s |
| 10 Sub-agent visual match | Done, 3 rounds. Same concept; gaps remain (section 4) | Palette change visible: **Yes**. Same concept and quality: **No** (section 4) | Done, 3 rounds. Same concept; gaps remain (section 4) | Camera change visible: **Yes**. Same concept and quality: **No** (section 4) |
| 11 V1/V2 distinctness (`qc/v1-vs-v2-*.png`, frames 0, 150 and end) | **PASS**. Greyscale vs indigo/cyan/amber at every frame, with identical geometry and motion | | **PASS**. At frames 0 and 298 V2 is a wide shot (the rock is about a third of the frame width, against about half in V1). At frame 150 V2 is a tight close-up that overflows the frame. Rock, light and spin are identical | |

The ZIP test log is `qc/zip-test.log`. Each still time includes bundling the project and starting
the browser.

---

## 4. Sub-agent notes and fixes

A fresh sub-agent was used for every check. It was given only the images and the fixed
instruction text, never earlier answers.

### Step 4A look check (lighting, atmosphere and texture only)

**glass-chip (3 rounds)**

1. Round 1:
   - Finding: the attempt was too sharp and too dark, with little haze, tight glows, ring-shaped
     "bubble" bokeh dust and a vignette.
   - Fix: exposure raised; a DOF focus band added at the reference's depth; a bright distance fog;
     a larger, softer bloom; the vignette reduced.
2. Round 2:
   - Finding: now too bright and milky. There were ghost "double-exposure" circuit shapes, an
     opaque dark substrate, a vertical light shaft over the die, hollow ring particles and no rim
     highlights.
   - Fix: the far traces fade into the fog; the light shaft was removed; glass rim highlights were
     added; the substrate was made see-through on its bright half; the dust was made solid.
3. Round 3:
   - Finding: still sharper than the reference, the background was blotchy, and the pins were
     round beads.
   - Fix: stronger bokeh (`bokeh1080` 16); fog mottle lowered; the pins changed to rectangular
     bars. The dust was later moved to a post-DOF sprite overlay that draws each speck at its own
     circle of confusion, because the DOF pass turned small specks into rings.

**asteroid-tumble (3 rounds)**

1. Round 1:
   - Finding: the dark side was lifted to a flat 8–15/255, the terminator was too hard, highlights
     were dimmer, and the texture was blobby clay rather than fine grit.
   - Fix: ambient set to 0, fill lowered to 0.075, key raised to 2.25, and finer crater power-law
     and grit added.
2. Round 2:
   - Finding: the terminator was too clean, the shadows a flat grey, and the surface waxy.
   - Fix: softer shadow radius, bounce light, and a fine shader bump (`bumpFreq` 24).
3. Round 3:
   - Finding: the terminator was now near-binary, and the pits were black and noisy.
   - Fix: the bump scale was lowered to 0.011, a compromise between rounds 2 and 3, which asked
     for opposite changes.

### Step 8 visual match, V1 (3 rounds each)

**01-V1-glass-chip**

- Round 1:
  - Finding: the diagonal dark/clear glass split was missing; blacks were lifted; the background
    traces were pale and doubled, with an invented hex pad cluster; the DOF was too weak; the
    soft out-of-focus dust was missing; the particles did not drift.
  - Fix: the substrate was rebuilt with a dark/clear split (`split` 0.44); black levels were
    lowered; the hex cluster was removed; the trace art was redrawn; the DOF was strengthened;
    the dust got per-speck defocus.
- Round 2:
  - Finding: the split was weaker than the reference, background traces were missing, and the
    dust was sparse and static.
  - Fix: the split was made stronger (`alphaBright`); the dust count was raised to 34 per
    quadrant; trace contrast was raised.
- Round 3:
  - Finding: the board traces were weaker; a hexagonal grid appeared; the rim and pins differed;
    the inner die artwork differed; the particles did not drift between the start and end frames.
  - Fix: the "hexagonal grid" turned out to be a honeycomb from adjacent trace bundles jogging at
    45° in opposite directions. Bundles now fan outward with a fixed jog sign and are clipped to
    sectors with a constant-width gap. The reach of the far traces was shortened
    (`farTraceFade` 1.9–4.2), and the number of background runs was cut to 14.
- Remaining after 3 rounds: thinner far traces, less rim sparkle, simpler die legs, and an
  overall CG softness.

**03-V1-asteroid-tumble**

- Round 1:
  - Finding: the surface looked like plaster or noise; the separate lower-left lit lobe was
    missing; the shadow side was too black; the rock was 7% too narrow; the motion at mid-clip
    was weaker.
  - Fix: the light direction and the V2 camera phasing were refitted, and the shadow side was
    retuned.
- Round 2:
  - Finding: the rock was too round and smooth-rimmed, with a soft "melted" surface, no lower-left
    lobe, and was 14% narrower.
  - Fix: the rock was widened (scale x = z = 1.26); a 3-lobe angular term (`0.17·cos 3θ`) made a
    more angular silhouette; finer grit; a more frontal key.
- Round 3:
  - Finding: the surface still looked like putty compared with photo-real regolith; it was lit
    50% instead of 35% at the start; the terminator was hard; the rock was CG-sharp.
  - No further fix: this was the last round allowed.
- Remaining after 3 rounds: the procedural surface does not reach the photographic regolith of
  the reference.

### Step 8 visual match, V2 (with "The second set intentionally changes the palette / camera movement. Ignore that change.")

**02-V2-glass-chip**

| Attempt | Change visible? | Same concept and quality? | Main notes → fix |
|---|---|---|---|
| 1 | **Yes** | No | Particles mostly missing and not drifting; lifted blacks; creamy top fog; ghosted board; hex pattern → the shared V1 round-2 fixes (dust, glass split, traces) |
| 2 | **Yes** | No | Frosted glass, fused pin bars, honeycomb grid, light streaks → the shared V1 round-3 fix: honeycomb removed (fan-out bundles) |
| 3 | **Yes** | No | Busy blurred blocky background, simpler die legs, heavier bloom, particles not drifting → far traces fade sooner, fewer background runs |
| 4 (record only; the 3-attempt limit was already used, no fix applied) | **Yes** | No | Busy blurred background shapes, the inner chip lost its split, glowing pin bars, heavier bloom, lifted navy, little particle drift |

**04-V2-asteroid-tumble**

| Attempt | Change visible? | Same concept and quality? | Main notes → fix |
|---|---|---|---|
| 1 | **No** | No | The first move was a wide orbit phased so the camera sat at its rest pose at frames 0, 150 and 298, so three frames could not show it. The orbit also swung round to the lit side, so the rock looked flat and front-lit → replaced by a **dolly** (wide → close-up → wide) that keeps the view angle and the raking light |
| 2 | **Yes** ("pushes in to a close, cropped view at the middle frame and pulls back out") | No | Remaining notes are the shared procedural surface (same as V1), not the camera change |

### Why "same quality" stayed "No" for both V2s

The V2s share all their code with their V1s: they differ only in `palette` or `cameraMove` in
`Root.tsx`. So the V2 quality notes are the same V1-vs-reference gaps listed above. They are not
new faults from the change.

One recurring note is that "particles don't drift between the first and last frame". That is a
direct result of the seamless-loop requirement: in a perfect loop, frame 299 is one step away from
frame 0. The reference only nearly loops, so its particles jump at the cut.

---

## 5. Render times

Measured on this build machine: software WebGL (SwiftShader via ANGLE), no GPU,
`--concurrency=2`. A machine with a GPU will be much faster.

| Video | 1080p measured (whole clip) | 1080p per frame | 4K estimated per frame (×4 pixels) | 4K estimated whole clip |
|---|---|---|---|---|
| 01-V1-glass-chip | 323.5 s (300 frames) | 1.08 s | ~4.3 s | ~21–22 min |
| 02-V2-glass-chip | 320.7 s (300 frames) | 1.07 s | ~4.3 s | ~21–22 min |
| 03-V1-asteroid-tumble | 232.7 s (301 frames) | 0.77 s | ~3.0 s | ~15 min |
| 04-V2-asteroid-tumble | 225.6 s (301 frames) | 0.75 s | ~3.0 s | ~15 min |

Single 4K stills in the ZIP test took about 8 s each, including bundling and browser start-up.
Raw timings are in `qc/render-times/`.

---

## 6. What could not be matched, and why

1. **Photographic surfaces.** Reference A is a photo-real glass render and reference B is close to
   photographic regolith. Our versions are procedural (seeded noise, crater power laws and canvas
   textures), with no AI imagery, stock footage or tracing, as the brief requires.
   - The asteroid surface still reads as "procedural CG" to a fresh viewer.
   - The chip's die legs, rim sparkle and fine print are simpler than the reference.
2. **Glow spread (chip).** The pad glow measures wider than the reference (glow50 2.3% vs 1.85% of
   width). A narrower bloom passed the metric but lost the soft spill onto the board that the
   look checks asked for. The softer spill was kept.
3. **Top haze and grain (chip).** Our far background is flatter (haze_top 97 vs 120). The
   reference's "grain" is mostly compression noise in the 898 px stock preview. It was not
   imitated: it would fight the H.264 encode and the no-banding goal.
4. **Particle drift across the loop point.** The reference is not a perfect loop, so its dust
   jumps at the cut. Ours is exactly seamless (a requirement), so start and end frames are nearly
   identical.
5. **Asteroid lit fraction and lower-left lobe.** The exact rock shape of the reference is
   unknown. Our rock is built to be exactly 3-fold symmetric about the spin axis, so that a 120°
   turn per loop is seamless. The rock's turn is 120° per 10.03 s (12.0°/s), compared with about
   11.5°/s measured in the reference.
   - That symmetry constraint, together with the fitted light, lights a somewhat larger part of
     the rock at some sample times.
   - It does not reproduce the reference's separate lit lobe at the lower left.
6. **Duration of B.** 301 frames at 30 fps is 10.033 s, against 10.040 s. The difference is 0.007 s
   (under a quarter of a frame), because 30 fps cannot hit 10.04 s exactly.
7. **Chip seam with time not wrapped.** If the turntable is advanced by exactly 90° and not
   wrapped to frame 0, floating-point rasterisation differs by up to 17/255 on 8.5% of pixels
   (mean 0.097/255). The render wraps time (`frame % DURATION`), so the frame after the last is
   **bit-identical** to frame 0. `LoopCheck` proves this for every comp.

---

## 7. Determinism rules followed

- Every value comes from `useCurrentFrame()`. Time is wrapped as `t = (frame % DURATION) / fps`.
- There is no `Math.random`: all randomness is `mulberry32` with fixed seeds in `src/config.ts`.
- No `requestAnimationFrame`, `useFrame`, `Date.now`, `useState`-driven animation or TAA, and no
  self-clocked libraries.
- Each frame renders synchronously in `useLayoutEffect` behind `delayRender`/`continueRender`,
  with `preserveDrawingBuffer` and `gl.finish()`.
- HalfFloat render targets. A triangular ±1/255 dither is applied in the grade pass. It is
  skipped below 0.5/255 and above 254.5/255, so pure black (the asteroid background, measured
  exactly 0) and pure white stay exact.
- No audio tracks (audio streams = 0). WebGL 2 only.
- Exact versions are pinned in `package.json`, and `package-lock.json` is included.
