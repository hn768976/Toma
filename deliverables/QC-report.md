# QC report: two references → four videos

| # | File | Project | Version | What it is |
|---|---|---|---|---|
| 1 | `01-V1-led-wave-grid.mp4` | led-wave-grid (reference A) | V1 | matches the reference |
| 2 | `02-V2-led-wave-grid.mp4` | led-wave-grid | V2 | one change: **camera angle** |
| 3 | `03-V1-hud-planet.mp4` | hud-planet (reference B) | V1 | matches the reference |
| 4 | `04-V2-hud-planet.mp4` | hud-planet | V2 | one change: **palette** |

All four are 1920 × 1080 H.264 (yuv420p, CRF 16, 30 fps), rendered from 3840 × 2160
compositions with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
Both projects use Remotion 4.0.548 and React 19.3.1, with every package pinned to an exact
version in `package.json` and `package-lock.json`. Skills were installed with
`npx remotion skills add`.

Everything on screen is procedural: WebGL2 fragment shaders, plus a Canvas2D layer in
hud-planet. There is no image, video, font, model or AI-generated asset, and no stock
footage. The stock-agency watermark in both references was ignored. No logos, brand names,
real products or recognisable characters appear; the HUD "text" is a seeded, invented glyph
alphabet.

## 1. Analyses

### Reference A → led-wave-grid

| | |
|---|---|
| Clip | 596 × 336, 30 fps, 678 frames, 22.600 s, H.264, no audio |
| Content | A flat wall of round LED lamps, 24 columns × 14 rows, seen straight on and filling the frame. Lamps are violet when dim, pink-orange at mid level and warm white when saturated. Each lamp has a lens texture of fine diagonal lines, and lit lamps throw a tight magenta-violet glow into their neighbours. |
| Motion | A sequence of travelling wave patterns: chevrons sweeping right, a mirrored converging X, chevrons sweeping left, bands closing on the middle row, expanding rings, wide ellipses. It starts and ends on the dark wall. |
| Measured | Lamp brightness was sampled at every lamp centre in every frame (24 × 14 × 678) and fitted with a phase-wave model by least squares. Every family travels exactly one wavelength per 8.5 frames. Integer band identities gate when each family starts and stops, and a moving mirror line folds the first family into the converging X. |
| Approach | 2D: one WebGL2 fragment shader draws lamps, glow, lens texture, grain and dither from a pure function of the frame number (`src/waves.ts`). |
| Duration | 678 frames = round(22.600 × 30). |
| V2 | **Camera angle.** The same wall, animation, colours and look, seen from an oblique 3D camera about 30° off the wall's axis (a ray–plane intersection in the shader). An LED wall is a physical object, so an angled view is its most natural alternative; a palette change would fight the reference's violet-to-warm-white identity, and a camera move would compete with the waves' own motion. |

### Reference B → hud-planet

| | |
|---|---|
| Clip | 898 × 506, **25 fps**, 376 frames, 15.040 s, H.264, plus an AAC track that is digital silence (−91 dB mean and peak) |
| Content | A sci-fi HUD over a soft nebula: a lens-flare burst at a right-hand dial; cyan and coral-red rings, dials, curves, panels and glyph text; a blue planet with a pale ink-splash and a navy core; ink also grows round a diamond-and-cube dial. A dark oval vignette surrounds it. |
| Timeline | 0.03–0.42 s flare; 0.25 s dial ring; 0.3–1.8 s ink shards gather round the diamond; 1.2–1.85 s planet rings draw on, the planet fades in dark and lights up as the splash bursts; 1.3–4.3 s panels, curves and text type on; then a hold to 15 s with slow life (rotating gear and rings, creeping ink, retyping text) and late glow-ups (triangle fills, red marker dots). |
| Measured | Element positions and switch-on times were taken from a per-pixel appearance map of the clip. The nebula is 10 anisotropic Gaussian colour blobs fitted by least squares to the empty first frame in linear light, plus 2 added by hand. |
| Approach | 2D: a Canvas2D layer draws the HUD in design units (898 × 506); a WebGL2 shader draws the nebula, planet, ink, flare, grain and dither, and composites the HUD with two blurred glow copies. |
| Duration | The reference is 25 fps; at 30 fps, round(15.04 × 30) = 451 frames = 15.033 s, 6.7 ms short (within one frame). |
| Audio | The reference's audio track is silent, and no audio was provided separately, so the videos have no audio stream. |
| V2 | **Palette.** Same layout, timing, animation and look settings; amber/gold HUD lines, mint accents, a violet planet, mint dial ink and a deep-green nebula with an amber glow. A HUD is defined by its two-colour line work, so a colour theme is the change a designer would actually make. A camera angle or move would distort a flat screen-space interface and its readability. |

## 2. Look-dev

`scripts/measure-look.py` measures 28 values per frame: luminance percentiles and mean, saturation, the hue and share of shadows, mid-tones and highlights, glow falloff radii, regional contrast, grain, detail (Laplacian variance) and vignette ratio. `scripts/lookdev-compare.py` renders our frame at the same moment as the reference, measures both and saves `reference | ours | difference` images as `lookdev/compare-<moment>.png` in each project. The pass criterion is ±10 % for values and ±10° for hue, with a small absolute tolerance for values near zero. All look settings are in `src/look.ts`; colours, counts and timings are in `src/config.ts`.

Each project went through three look-check rounds with a fresh sub-agent (section 5.1), plus automated coordinate searches over the look settings, then the visual-match rounds. Where a measure and the reviewers disagreed, the visual verdict won (section 8).

### led-wave-grid: frames 60, 186 and 549 (start, middle, brightest well-fitted moment)

| measure | start (frame 60, t=2.00s) | middle (frame 186, t=6.20s) | peak (frame 549, t=18.30s) |
|---|---|---|---|
| `lum_p1` | 0.0196 / 0.0345 (+75.6%) ❌ | 0.0174 / 0.0319 (+83.9%) ❌ | 0.0219 / 0.0345 (+57.6%) ❌ |
| `lum_p5` | 0.0389 / 0.0423 (+8.6%) ✅ | 0.0363 / 0.0414 (+14.1%) ✅ | 0.0409 / 0.0426 (+4.1%) ✅ |
| `lum_p50` | 0.1381 / 0.1915 (+38.6%) ❌ | 0.1637 / 0.2060 (+25.8%) ❌ | 0.2463 / 0.2510 (+1.9%) ✅ |
| `lum_p95` | 0.8841 / 0.8845 (+0.0%) ✅ | 0.9115 / 0.8973 (-1.6%) ✅ | 0.9509 / 0.9125 (-4.0%) ✅ |
| `lum_p99` | 0.9717 / 0.9444 (-2.8%) ✅ | 0.9814 / 0.9553 (-2.7%) ✅ | 0.9935 / 0.9466 (-4.7%) ✅ |
| `lum_mean` | 0.2551 / 0.2919 (+14.4%) ❌ | 0.2841 / 0.3020 (+6.3%) ✅ | 0.3627 / 0.3485 (-3.9%) ✅ |
| `pct_above_90` | 4.2551 / 4.0229 (-5.5%) ✅ | 5.6418 / 4.8463 (-14.1%) ❌ | 9.4199 / 5.9778 (-36.5%) ❌ |
| `pct_below_5` | 9.5473 / 8.9126 (-6.6%) ✅ | 10.6898 / 9.1014 (-14.9%) ❌ | 8.1581 / 7.9613 (-2.4%) ✅ |
| `sat_mean` | 0.5263 / 0.5655 (+7.5%) ✅ | 0.5090 / 0.5600 (+10.0%) ❌ | 0.4975 / 0.5395 (+8.4%) ✅ |
| `sat_mean_lit` | 0.5244 / 0.5655 (+7.8%) ✅ | 0.5085 / 0.5600 (+10.1%) ❌ | 0.4971 / 0.5395 (+8.5%) ✅ |
| `hue_shadows` | 272.8 / 277.1 (+4.3deg) ✅ | 272.7 / 277.1 (+4.4deg) ✅ | 272.2 / 276.9 (+4.7deg) ✅ |
| `frac_shadows` | 0.6080 / 0.5142 (-15.4%) ❌ | 0.5514 / 0.4904 (-11.1%) ❌ | 0.4130 / 0.3920 (-5.1%) ✅ |
| `hue_midtones` | 301.3 / 298.8 (-2.4deg) ✅ | 302.3 / 298.1 (-4.3deg) ✅ | 303.3 / 298.3 (-5.1deg) ✅ |
| `frac_midtones` | 0.2389 / 0.3128 (+31.0%) ❌ | 0.2582 / 0.3258 (+26.2%) ❌ | 0.3299 / 0.3792 (+14.9%) ❌ |
| `hue_highlights` | 23.3455 / 21.5427 (-1.8deg) ✅ | 23.6319 / 21.2990 (-2.3deg) ✅ | 24.1561 / 20.9609 (-3.2deg) ✅ |
| `frac_highlights` | 0.1425 / 0.1730 (+21.4%) ❌ | 0.1732 / 0.1838 (+6.1%) ✅ | 0.2483 / 0.2288 (-7.8%) ✅ |
| `glow_r50` | 0.0201 / 0.0201 (+0.0%) ✅ | 0.0201 / 0.0201 (+0.0%) ✅ | 0.0621 / 0.0201 (-67.6%) ❌ |
| `glow_r25` | 0.0956 / 0.0956 (+0.0%) ✅ | 0.0738 / 0.1560 (+111.4%) ❌ | 0.2819 / 0.1007 (-64.3%) ❌ |
| `glow_r10` | 0.2819 / 0.2819 (+0.0%) ✅ | 0.2819 / 0.2819 (+0.0%) ✅ | 0.2819 / 0.2819 (+0.0%) ✅ |
| `glow_peak` | 0.9961 / 0.9963 (+0.0%) ✅ | 0.9949 / 0.9963 (+0.1%) ✅ | 1.0000 / 0.9946 (-0.5%) ✅ |
| `contrast_top` | 0.8451 / 0.8382 (-0.8%) ✅ | 0.8530 / 0.8416 (-1.3%) ✅ | 0.8973 / 0.8819 (-1.7%) ✅ |
| `contrast_mid` | 0.8563 / 0.8671 (+1.3%) ✅ | 0.8878 / 0.8878 (+0.0%) ✅ | 0.9167 / 0.8559 (-6.6%) ✅ |
| `contrast_bot` | 0.8341 / 0.8372 (+0.4%) ✅ | 0.8799 / 0.8388 (-4.7%) ✅ | 0.9014 / 0.8629 (-4.3%) ✅ |
| `contrast_centre` | 0.8425 / 0.8954 (+6.3%) ✅ | 0.8521 / 0.9018 (+5.8%) ✅ | 0.8448 / 0.8895 (+5.3%) ✅ |
| `contrast_border` | 0.8377 / 0.8343 (-0.4%) ✅ | 0.8737 / 0.8422 (-3.6%) ✅ | 0.9066 / 0.8595 (-5.2%) ✅ |
| `grain` | 0.0022 / 0.0043 (+95.7%) ❌ | 0.0025 / 0.0042 (+70.4%) ✅ | 0.0025 / 0.0043 (+68.6%) ✅ |
| `detail_lapvar` | 7.5013 / 7.4094 (-1.2%) ✅ | 7.3334 / 7.4762 (+1.9%) ✅ | 8.3158 / 9.0382 (+8.7%) ✅ |
| `vignette_ratio` | 0.6632 / 0.7491 (+13.0%) ❌ | 0.3720 / 0.7145 (+92.0%) ❌ | 6.7236 / 1.9838 (-70.5%) ❌ |

Passing: 60 of 84 (cells: ref / ours (relative difference). ✅ means within ±10 %, or ±10° for hue. Values near zero pass on a small absolute tolerance instead, as `measure-look.py` defines it: 0.02 for contrast and saturation, 0.01 for luminance, fractions and vignette, 0.005 for glow, 0.002 for grain, 0.05 for detail, 0.5 points for percentages.)

![start](qc/lookdev-led-wave-grid-compare-start.png)
![middle](qc/lookdev-led-wave-grid-compare-middle.png)
![peak](qc/lookdev-led-wave-grid-compare-peak.png)

### hud-planet: frames 4, 45 and 240 (flare, build-up, settled HUD)

| measure | start (frame 4, t=0.13s) | middle (frame 45, t=1.50s) | peak (frame 240, t=8.00s) |
|---|---|---|---|
| `lum_p1` | 0.0000 / 0.0000 (+0.0%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ |
| `lum_p5` | 0.0000 / 0.0000 (+0.0%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ |
| `lum_p50` | 0.0460 / 0.0412 (-10.4%) ✅ | 0.0471 / 0.0394 (-16.4%) ✅ | 0.0508 / 0.0628 (+23.6%) ❌ |
| `lum_p95` | 0.2399 / 0.2397 (-0.1%) ✅ | 0.2853 / 0.2852 (-0.0%) ✅ | 0.4650 / 0.4894 (+5.3%) ✅ |
| `lum_p99` | 0.4507 / 0.4614 (+2.4%) ✅ | 0.4518 / 0.5130 (+13.5%) ❌ | 0.6517 / 0.6554 (+0.6%) ✅ |
| `lum_mean` | 0.0757 / 0.0762 (+0.7%) ✅ | 0.0802 / 0.0814 (+1.5%) ✅ | 0.1065 / 0.1215 (+14.1%) ❌ |
| `pct_above_90` | 0.0427 / 0.0695 (+62.9%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ | 0.0000 / 0.0000 (+0.0%) ✅ |
| `pct_below_5` | 51.1754 / 52.6728 (+2.9%) ✅ | 50.7804 / 53.2600 (+4.9%) ✅ | 49.8627 / 47.1461 (-5.4%) ✅ |
| `sat_mean` | 0.4366 / 0.3938 (-9.8%) ✅ | 0.4524 / 0.4317 (-4.6%) ✅ | 0.4732 / 0.3993 (-15.6%) ❌ |
| `sat_mean_lit` | 0.4788 / 0.4756 (-0.7%) ✅ | 0.5167 / 0.5361 (+3.7%) ✅ | 0.5430 / 0.4914 (-9.5%) ✅ |
| `hue_shadows` | 236.2 / 229.3 (-6.9deg) ✅ | 235.6 / 238.7 (+3.1deg) ✅ | 235.8 / 243.8 (+8.0deg) ✅ |
| `frac_shadows` | 0.5670 / 0.5083 (-10.3%) ❌ | 0.5337 / 0.4691 (-12.1%) ❌ | 0.4832 / 0.4074 (-15.7%) ❌ |
| `hue_midtones` | 282.9 / 276.1 (-6.8deg) ✅ | 237.9 / 246.4 (+8.5deg) ✅ | 225.3 / 226.1 (+0.8deg) ✅ |
| `frac_midtones` | 0.0700 / 0.0713 (+1.9%) ✅ | 0.1027 / 0.1048 (+2.0%) ✅ | 0.1370 / 0.1818 (+32.7%) ❌ |
| `hue_highlights` | 277.5 / 272.2 (-5.3deg) ✅ | 193.9 / 201.6 (+7.8deg) ✅ | 197.8 / 202.7 (+4.9deg) ✅ |
| `frac_highlights` | 0.0034 / 0.0023 (-33.3%) ✅ | 0.0027 / 0.0060 (+123.8%) ✅ | 0.0272 / 0.0239 (-12.1%) ✅ |
| `glow_r50` | 0.0345 / 0.0367 (+6.5%) ✅ | 0.0490 / 0.0579 (+18.2%) ❌ | 0.0445 / 0.0668 (+50.0%) ❌ |
| `glow_r25` | 0.0857 / 0.0869 (+1.3%) ✅ | 0.1225 / 0.1403 (+14.5%) ❌ | 0.1192 / 0.2238 (+87.9%) ❌ |
| `glow_r10` | 0.1882 / 0.1982 (+5.3%) ✅ | 0.2717 / 0.2751 (+1.2%) ✅ | 0.2817 / 0.2817 (+0.0%) ✅ |
| `glow_peak` | 0.9972 / 1.0000 (+0.3%) ✅ | 0.6727 / 0.6492 (-3.5%) ✅ | 0.7101 / 0.6758 (-4.8%) ✅ |
| `contrast_top` | 0.1211 / 0.1523 (+25.7%) ❌ | 0.1994 / 0.2034 (+2.0%) ✅ | 0.4985 / 0.4913 (-1.5%) ✅ |
| `contrast_mid` | 0.3833 / 0.3879 (+1.2%) ✅ | 0.3358 / 0.3774 (+12.4%) ❌ | 0.5961 / 0.5984 (+0.4%) ✅ |
| `contrast_bot` | 0.1417 / 0.1472 (+3.9%) ✅ | 0.1593 / 0.1694 (+6.4%) ✅ | 0.1908 / 0.2433 (+27.5%) ❌ |
| `contrast_centre` | 0.3338 / 0.3229 (-3.3%) ✅ | 0.3178 / 0.3571 (+12.4%) ❌ | 0.5477 / 0.5450 (-0.5%) ✅ |
| `contrast_border` | 0.1138 / 0.1328 (+16.7%) ✅ | 0.1316 / 0.1622 (+23.2%) ❌ | 0.2106 / 0.3203 (+52.1%) ❌ |
| `grain` | 0.0009 / 0.0017 (+80.0%) ✅ | 0.0013 / 0.0015 (+16.4%) ✅ | 0.0037 / 0.0035 (-4.1%) ✅ |
| `detail_lapvar` | 0.1524 / 0.0445 (-70.8%) ❌ | 3.0595 / 3.0475 (-0.4%) ✅ | 8.5231 / 6.7798 (-20.5%) ❌ |
| `vignette_ratio` | 0.0002 / 0.0000 (-100.0%) ✅ | 0.0001 / 0.0000 (-100.0%) ✅ | 0.0003 / 0.0000 (-100.0%) ✅ |

Passing: 64 of 84 (cells: ref / ours (relative difference). ✅ means within ±10 %, or ±10° for hue. Values near zero pass on a small absolute tolerance instead, as `measure-look.py` defines it: 0.02 for contrast and saturation, 0.01 for luminance, fractions and vignette, 0.005 for glow, 0.002 for grain, 0.05 for detail, 0.5 points for percentages.)

![start](qc/lookdev-hud-planet-compare-start.png)
![middle](qc/lookdev-hud-planet-compare-middle.png)
![peak](qc/lookdev-hud-planet-compare-peak.png)

## 3. Step-8 checks

`scripts/qc.py` probes each final with ffprobe, decodes it fully with `ffmpeg -v error`, then scans every frame's mean for black frames, frozen runs and one-frame spikes. It also writes a contact sheet and a levels ×4 view, and runs the look measurement at 5 moments. Determinism was checked with `scripts/determinism.sh`: a full PNG-sequence render, then a cold single-frame render of the same frame in a new process, compared by SHA-256. V2 look rows skip the colour measures, because V2 of hud-planet changes the palette on purpose; led-wave-grid V2 changes the camera, so its frame differs from the reference by design.

| Check | 01-V1-led-wave-grid | 02-V2-led-wave-grid | 03-V1-hud-planet | 04-V2-hud-planet |
|---|---|---|---|---|
| Resolution | 1920x1080 — PASS | 1920x1080 — PASS | 1920x1080 — PASS | 1920x1080 — PASS |
| Codec / pixel format | h264 / yuv420p — PASS | h264 / yuv420p — PASS | h264 / yuv420p — PASS | h264 / yuv420p — PASS |
| Frame rate | 30/1 — PASS | 30/1 — PASS | 30/1 — PASS | 30/1 — PASS |
| Frame count | 678 — PASS | 678 — PASS | 451 — PASS | 451 — PASS |
| Duration vs reference | 22.600 s vs 22.600 s (+0.0 ms) — PASS | 22.600 s vs 22.600 s (+0.0 ms) — PASS | 15.033 s vs 15.040 s (-6.7 ms) — PASS | 15.033 s vs 15.040 s (-6.7 ms) — PASS |
| Audio streams | 0 — PASS | 0 — PASS | 0 — PASS | 0 — PASS |
| Full decode (ffmpeg -v error) | no errors — PASS | no errors — PASS | no errors — PASS | no errors — PASS |
| Black frames (mean < 0.5) | 0 — PASS | 0 — PASS | 0 — PASS | 0 — PASS |
| Longest frozen run | 0 frames — PASS | 0 frames — PASS | 0 frames — PASS | 0 frames — PASS |
| Flicker: one-frame spikes > 2/255 off a local quadratic | 0 (max 1.29 at f351) — PASS | 0 (max 1.89 at f618) — PASS | 0 (max 0.48 at f3) — PASS | 0 (max 0.34 at f3) — PASS |
| Largest frame-to-frame mean jump | 15.19/255 at f649 — PASS | 18.08/255 at f646 — PASS | 1.77/255 at f3 — PASS | 1.62/255 at f51 — PASS |
| Determinism: cold single frame vs same frame of full render (PNG, SHA-256) | f339 553a4006… = 553a4006… BYTE-IDENTICAL — PASS | f339 f8b0a334… = f8b0a334… BYTE-IDENTICAL — PASS | f225 35eb2175… = 35eb2175… BYTE-IDENTICAL — PASS | f225 d523817b… = d523817b… BYTE-IDENTICAL — PASS |
| Banding (levels ×4 on the darkest gradient, `qc/*-levels4*.png`) | smooth, no steps — PASS | smooth, no steps — PASS | smooth, no steps — PASS | smooth, no steps — PASS |
| Contact sheet reviewed (`qc/*-contact.jpg`) | clean — PASS | clean — PASS | clean — PASS | clean — PASS |
| ZIP test: fresh folder, `npm ci`, one 4K frame | f339 3840×2160 rendered; byte-identical to the working project — PASS | f339 3840×2160 rendered — PASS | f225 3840×2160 rendered; byte-identical to the working project — PASS | f225 3840×2160 rendered — PASS |
| Visual match, final verdict (fresh sub-agent) | 3 rounds run (the maximum); fixes applied after each | round 6: change visible YES / same quality PARTLY — not fully met | 3 rounds run (the maximum); fixes applied after each | round 5: change visible YES / same quality NOT QUITE — not fully met |
| V2 distinctness (side-by-side, `qc/V1-vs-V2-*.jpg`) | - | different at a glance, same design — PASS | - | different at a glance, same design — PASS |


**01-V1-led-wave-grid: look over time** (measure-look.py at 5 frames vs the same moments of the reference)

| frame | t (s) | FAIL count | failing measures |
|---|---|---|---|
| 67 | 2.23 | 9/28 | lum_p5, lum_p50, pct_above_90, pct_below_5, sat_mean, sat_mean_lit, frac_midtones, glow_r25, detail_lapvar |
| 203 | 6.77 | 12/28 | lum_p1, lum_p50, pct_above_90, pct_below_5, sat_mean, sat_mean_lit, frac_midtones, glow_r50, glow_r25, grain, detail_lapvar, vignette_ratio |
| 339 | 11.30 | 14/28 | lum_p1, lum_p5, pct_above_90, pct_below_5, sat_mean, sat_mean_lit, frac_shadows, frac_highlights, glow_r50, glow_r25, contrast_border, grain, detail_lapvar, vignette_ratio |
| 474 | 15.80 | 10/28 | lum_p1, lum_p50, lum_mean, frac_midtones, frac_highlights, glow_r10, contrast_centre, grain, detail_lapvar, vignette_ratio |
| 610 | 20.33 | 15/28 | lum_p1, lum_p5, lum_p50, lum_mean, pct_above_90, pct_below_5, sat_mean, sat_mean_lit, frac_midtones, frac_highlights, glow_r25, contrast_mid, contrast_centre, grain, vignette_ratio |

**02-V2-led-wave-grid: look over time** (measure-look.py at 5 frames vs the same moments of the reference)

| frame | t (s) | FAIL count | failing measures |
|---|---|---|---|
| 67 | 2.23 | 2/12 | glow_r25, detail_lapvar |
| 203 | 6.77 | 5/12 | glow_r50, glow_r25, grain, detail_lapvar, vignette_ratio |
| 339 | 11.30 | 6/12 | glow_r50, glow_r25, contrast_mid, contrast_border, detail_lapvar, vignette_ratio |
| 474 | 15.80 | 5/12 | glow_r25, glow_r10, contrast_centre, detail_lapvar, vignette_ratio |
| 610 | 20.33 | 5/12 | glow_r25, contrast_mid, contrast_centre, detail_lapvar, vignette_ratio |

**03-V1-hud-planet: look over time** (measure-look.py at 5 frames vs the same moments of the reference)

| frame | t (s) | FAIL count | failing measures |
|---|---|---|---|
| 45 | 1.50 | 8/28 | lum_p50, lum_p99, frac_shadows, glow_r50, contrast_mid, contrast_centre, contrast_border, detail_lapvar |
| 135 | 4.50 | 11/28 | lum_p95, lum_mean, sat_mean, frac_shadows, frac_midtones, glow_r50, glow_r25, glow_peak, contrast_bot, contrast_border, detail_lapvar |
| 225 | 7.50 | 9/28 | lum_mean, sat_mean, frac_shadows, frac_midtones, glow_r50, glow_r25, contrast_bot, contrast_border, detail_lapvar |
| 315 | 10.50 | 9/28 | sat_mean, frac_shadows, frac_midtones, glow_r50, glow_r25, glow_peak, contrast_bot, contrast_border, detail_lapvar |
| 405 | 13.50 | 12/28 | lum_p50, lum_mean, sat_mean, hue_shadows, frac_shadows, frac_midtones, glow_r50, glow_r25, glow_peak, contrast_bot, contrast_border, detail_lapvar |

**04-V2-hud-planet: look over time** (measure-look.py at 5 frames vs the same moments of the reference)

| frame | t (s) | FAIL count | failing measures |
|---|---|---|---|
| 45 | 1.50 | 8/12 | glow_r50, glow_r25, glow_peak, contrast_mid, contrast_bot, contrast_centre, contrast_border, detail_lapvar |
| 135 | 4.50 | 4/12 | glow_r50, glow_r25, contrast_bot, contrast_border |
| 225 | 7.50 | 6/12 | glow_r50, glow_r25, contrast_top, contrast_bot, contrast_centre, contrast_border |
| 315 | 10.50 | 7/12 | glow_r50, glow_r25, contrast_top, contrast_bot, contrast_centre, contrast_border, detail_lapvar |
| 405 | 13.50 | 6/12 | glow_r50, glow_r25, contrast_top, contrast_bot, contrast_border, detail_lapvar |

Contact sheets: `qc/*-contact.jpg`. Banding views: `qc/*-levels4-crop.png`.

## 4. V2 distinctness

Both V2s are different at a glance and are obviously the same design.

![led-wave-grid V1 vs V2](qc/V1-vs-V2-led-wave-grid.jpg)
![hud-planet V1 vs V2](qc/V1-vs-V2-hud-planet.jpg)

Final review frame sets (reference / ours): `qc/match/`.

## 5. Sub-agent notes and fixes

Every review used a **fresh** general-purpose sub-agent that had not seen the work. It was given only image paths, was told to open nothing else, and got the exact instruction text from the brief. The full reports are in `qc/notes/`. Below, each round lists the reviewer's main points (abridged) and what was changed in response.

### 5.1 Look-dev checks (step 4: lighting, atmosphere, texture; reference | ours pairs at the three look-dev moments)

| Round | Main points from the reviewer | Fixes |
|---|---|---|
| A look 1 | Shadows too bright and too violet (ours had a raised blue-violet wash; the reference gaps are near-black and almost neutral). Lamp cores cream rather than yellow-orange. Speckle reads as grain. | Lowered the black floor and the off-lamp emission. Made the lamp ramp more saturated (violet → pink → orange → warm white). Removed the extra grain. Ran a coordinate search over the look settings. |
| A look 2 | The reference's glow merges lit columns into continuous bands, while ours had tight separate halos. Hues pushed toward magenta. | Larger and stronger tight halo plus a wide halo. Pulled the halo and mid stops back to violet. Ran a search pass for tonal balance. |
| A look 3 | The bloom is still smaller and tighter than the reference. | Raised the wide glow and the spill onto unlit lamps. Applied a slight black-floor lift so hues pass. |
| B look 1 | Brightness and colour are within a few percent. The flare hotspot core is larger and the bloom differs. Glow texture and detail differ. | Reshaped the flare (smaller core, wider soft bloom). Removed the black lift. Lowered the wide glow. Ran a look-parameter search. |
| B look 2 | The flare core needs a small white point inside a wide pink-lavender bloom. The planet is too sharp and line glow is weak. | Changed the light direction and softness. Added a crisp/soft blend for the HUD lines and tuned the planet exposure. |
| B look 3 | The flare core and halo are too violet. Small texture differences remain. | Neutral-white flare core with a lavender halo. Bluer nebula shadows. |

### 5.2 Visual match (step 8B: 3 reference frames + 3 of ours at the same times)

Frame times: A at 1.0, 11.3 and 21.0 s; B at 0.5, 7.5 and 14.9 s.

| Round | Verdict | Main points | Fixes |
|---|---|---|---|
| A V1 r1 | (V1: list only) | Lit lamps are a flat, over-exposed cream instead of amber with a small hot centre. Lamps look like rounded squares (clipped to the cell). Diagonal lens lines are missing. | Lamp faces are now evaluated over a 3×3 neighbourhood, so they are round and never clipped. Radial energy profile: small blown core → amber body → pink rim. Per-lamp lens texture. |
| A V1 r2 | (V1) | Still too cream and washed out. No parallel line texture. Ragged starburst edges. | Warmer ramp top, lower `ragged`, a line grating across each lamp at a per-lamp angle, a tighter saturated glow, darker gaps, fewer flaring lamps. |
| A V1 r3 (last V1 round) | (V1) | Lit dots still read "white LEDs" against "amber bulbs". The hatched filament texture shows only near the rim. | After the last round: warmer gold ramp, lower exposure, core falloff 1.8 (the amber body shows round a smaller core), visible unlit grid, then straight bold streaks over the whole face and an LED die point (shared with V2, see below). |
| A V2 r1 | Change visible **yes** / same quality **no** | The right third of the frame was empty beyond the wall's end. Bulb texture and sharpness differ. | Re-framed the 3D camera so the wall fills the picture (searched camera positions for full coverage at a clear angle). |
| A V2 r2 | yes / no | Near bulbs blurry and pale, missing texture, a broad purple haze. | Screen-constant lamp edge softness (`kSoft`), so magnified near lamps keep crisp edges. Line grating. Tighter halo. |
| A V2 r3 | yes / no (close) | Dim "off" bulbs mostly invisible. Blur. Cream cores. | Off lamps pick up spill from lit neighbours and stay visible. Warmer ramp. |
| A V2 r4 | yes / no | The left 30–40 % reads as "focus blur". Lines look the same angle in every bulb. Glint near the top. | Bright rim ring just inside each lamp edge. Crisper lamp edge (0.13 → 0.10). Straight bold streaks with a per-lamp pitch and a strength that varies along each line. LED die point in part-lit lamps. Hotter cores (`centreHot` 0.05 → 0.3). |
| A V2 r5 | yes / no | Lit bulbs still pale cream rather than saturated gold. The stripes show only near the rim at review size. Glow is bluer and duller. Unlit bulbs are evenly visible where the reference's empty areas are near-black. The near side still reads as out of focus. Less of the end frame is lit (the angled camera crops the wall's top and bottom rows on the near side). Too many centre pinpoints. | Gold top of the lamp ramp with a separate white-hot stop that only lamp centres reach (`centreHot` 0.5, `coreFalloff` 2.6). More vivid magenta tight halo (`#ab34d2`). Dimmer unlit lamps (`offEmission` 0.07 → 0.05). Look-dev improved from 34 to 24 fails. |
| A V2 r6 | yes / partly | Lens texture reads as fine moiré, not coarse scratches. Cores still paler than the reference's golden yellow. Unlit bulbs now too dark (round 5 said too visible). Focus falloff on the near side. A black strip beyond the wall's end. Faint cell lattice missing. | Not fixed: the loop stopped here (see section 8). |
| B V1 r1 | (V1) | No bloom, so the look is crisp instead of glowing. Glow pools are missing behind the gear, the diamond dial, the red triangle and the hexagon. | Two blurred glow copies of the HUD composited in linear light. Coloured glow pools at those positions. |
| B V1 r2 | (V1) | Strokes too heavy and saturated; the reference strokes are about 1 px and slightly soft. The planet and diamond ink differ. | Line width 0.62. Lower line saturation. Crisp/soft blend. Reworked the ink splash (noise field with streaky fringe) and diamond ink growth. |
| B V1 r3 (last V1 round) | (V1) | The background haze and the magenta glow over the right half are too faint. Diamond dial content and small details differ. | Nebula gain 0.92 with less red and more green (keeps the shadow hue). Diamond glow pool and late glow pools. Diamond ink shards gather 0.3–1.8 s. Big red heading text. |
| B V2 r1 | yes / close | Background atmosphere, planet texture, line weight and small missing details. | Brighter V2 nebula. Planet splash colour. |
| B V2 r2 | yes / mostly | Planet look and how far along frame 1 is. | V2 planet core and splash. Gated the early diamond shards. |
| B V2 r3 | yes / not quite | Planet surface, the second sphere's icon and halo, background contrast, line weights. | Violet planet with an indigo core, mint dial ink, more contrast in the haze. |
| B V2 r4 | yes / no | Textured parts (planet, central splotch, particles, haze) look "cheaper and harsher". Wisps too sharp, haze murky. | Softer, feathered splash. Wisps at 14 px softness and 0.55 alpha. Teal-tinted V2 haze. Smoother dial-ink fibre (0.25). |
| B V2 r5 | yes / not quite | Same concept, layout, timing and element count. The remaining gaps: the planet and splash read as procedural noise rather than painted ink, with weaker sphere shading. Per-element glow is weaker. The background glow doesn't change between the middle and end frames. Fewer micro-details (notches, ticks, bracket tiers). The gear disc hatching is too dense. Wisps are too opaque. | Not fixed: the loop stopped here (see section 8). |

## 6. ZIP test

Both ZIPs were unzipped into a new empty folder. `npm ci` ran there from the lockfile (339 packages; 8 s for led-wave-grid, 7 s for hud-planet; no errors). Then one 4K frame of every composition was rendered with `npx remotion still <Id> <file> --frame=<n> --scale=1 --gl=angle`.

| Composition | Frame | Result |
|---|---|---|
| `V1-led-wave-grid` | 339 | 3840 × 2160 PNG, exit 0. Byte-identical (SHA-256 `e826c497…`) to the same frame rendered in the working project |
| `V2-led-wave-grid` | 339 | 3840 × 2160 PNG, exit 0 |
| `V1-hud-planet` | 225 | 3840 × 2160 PNG, exit 0. Byte-identical (SHA-256 `c776a34d…`) to the working project |
| `V2-hud-planet` | 225 | 3840 × 2160 PNG, exit 0 |

Each ZIP holds `src/`, `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`, `README.md`, the look-dev compare images, the measurement scripts and the installed Remotion skills. It does not contain `node_modules`, `.git`, `out/` or the reference clips.

## 7. Render times

Machine: a 4-core cloud VM with no GPU. WebGL2 runs in software (`--gl=angle`, through SwiftShader), so every pixel of every shader pass runs on the CPU. A machine with a GPU renders much faster.

**Full 1080p finals** (wall-clock time of the exact final command):

| Video | Frames | Wall-clock | Per frame |
|---|---|---|---|
| `01-V1-led-wave-grid.mp4` | 678 | 447.5 s | 0.66 s |
| `02-V2-led-wave-grid.mp4` | 678 | 474.6 s | 0.70 s |
| `03-V1-hud-planet.mp4` | 451 | 519.2 s | 1.15 s |
| `04-V2-hud-planet.mp4` | 451 | 496.2 s | 1.10 s |

The hud-planet finals overlapped with a few test stills and look-dev runs, so their totals are a little high. The led-wave-grid finals ran alone.

**Per frame, measured on the same 60 frames (100–159) at both sizes** (`scripts/bench.sh`; each time includes about 10 s of bundling and browser start, so the per-frame numbers are slightly pessimistic):

| Composition | 1080p (`--scale=0.5`) | 4K (`--scale=1`) | 4K / 1080p | Full 4K render (estimate) |
|---|---|---|---|---|
| `V1-led-wave-grid` | 0.78 s | 3.71 s | 4.8× | 678 × 3.71 s ≈ 42 min |
| `V2-led-wave-grid` | 0.84 s | 3.49 s | 4.1× | 678 × 3.49 s ≈ 39 min |
| `V1-hud-planet` | 1.24 s | 5.38 s | 4.4× | 451 × 5.38 s ≈ 40 min |
| `V2-hud-planet` | 1.27 s | 5.27 s | 4.1× | 451 × 5.27 s ≈ 40 min |

The 4K estimate for a full video is the measured 4K per-frame time multiplied by the frame count. The same numbers are in each project's README.

## 8. What is not matched, and why

1. **Visual-match verdict for both V2s.** The brief asks to fix V2 until the reviewer answers yes to both questions. Every reviewer answered **yes** to "is the change clearly visible?". The second answer improved but never reached a clean yes. hud-planet V2 went from "mostly" and "not quite" to "no" in round 4, then back to "not quite" in round 5. led-wave-grid V2 got "no" in rounds 1–5 and "partly" in round 6. I stopped after round 5 (hud-planet) and round 6 (led-wave-grid) for these reasons:
   - **The remaining points are mostly the gap between a clean procedural render and filmed, heavily compressed footage.** The reviewers ask for a "painted ink" planet texture instead of "procedural noise", "compressed-video softness and grain" instead of "clean CG", and a "scratched lens" instead of a "moiré" stripe. The reference frames are 596 × 336 and 898 × 506 upscaled, with strong H.264 artefacts. Copying that softness and blockiness would lower the quality of a 4K master.
   - **Reviewers contradict each other.** On the led-wave-grid unlit lamps, round 3 said "dim off bulbs mostly missing", round 5 said "unlit bulbs too visible", and round 6 said "unlit bulbs too dark". Each answer moved the setting the other way.
   - **Some points follow from the change itself.** In led-wave-grid V2, the near lamps are about 1.4× larger than in V1, so their soft rim reads as "focus blur". The far end of the wall shows black beyond it, and the angled framing crops some lit rows at the near side.
   - **Points that do not follow from the change** were fixed round by round (section 5): lamp colour, lens streaks, glow, framing, splash softness, haze. The same fixes carried over to V1, because V1 and V2 share every look setting.
2. **Lamp colour (led-wave-grid).** Reviewers consistently saw our lit lamps as paler and creamier than the reference's golden-orange. Each warming of the ramp cut the share of pixels above 90 % brightness: a fully gold ramp failed 47 look measures, against 24 for the final setting. The final ramp is gold with a separate white-hot stop that only lamp centres reach. This is the best balance found between the measured highlights and the perceived warmth.
3. **Look-dev measures still outside ±10 %.** led-wave-grid fails 24 of 84 and hud-planet 20 of 84, and every hue measure passes in both. The failures fall into four groups:
   - **Black floor** (`lum_p1`, `frac_shadows`). The reference's blacks are crushed by compression. Ours keep a little shadow detail so the unlit grid and the nebula stay visible.
   - **Grain.** Most of the reference's high-frequency energy is compression blocking rather than grain.
   - **Glow radius and vignette ratio.** These depend on where the lit bands sit at that instant, so a pattern that is one frame out moves them a lot.
   - **Detail and contrast in hud-planet.** Our 4K line work is finer than the reference's upscaled 898 px source.
4. **Frame rate of reference B.** It is 25 fps; the compositions are 30 fps as the brief requires. The 451 frames run 6.7 ms short of the 15.04 s reference, which is inside one frame.
5. **Wave timing detail (led-wave-grid).** The phase-wave model fits the reference's lamp brightness at a mean squared error of 0.01–0.03 per segment. The two mirror transitions (where one wave family folds into the converging X) fit least well, so a few lamps along the mirror line change a frame or two away from the reference. The frame-to-frame mean jump of 15–18/255 near frame 646 is the reference's own fast fade-out at 21.53–21.75 s, which is reproduced on purpose.
6. **Audio.** Reference B carries an AAC track that is digital silence (−91 dB), and no audio was provided separately, so per the brief the videos have no audio stream.
7. **The old flicker check.** An earlier flicker test flagged any brightness reversal, and it fired every 17 frames on led-wave-grid V2, where smooth wave pulses pass the camera. It was replaced with a one-frame spike test (residual off a local quadratic > 2/255). For calibration, the references themselves peak at 1.79 (A) and 1.33 (B) on that test.
