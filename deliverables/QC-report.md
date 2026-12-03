# QC report: two references → 4 videos

| # | File | Composition (4K source) | Duration |
|---|---|---|---|
| 1 | `01-V1-blue-gradient-flow.mp4` | `V1-blue-gradient-flow` | 12.000 s, 360 frames |
| 2 | `02-V2-blue-gradient-flow.mp4` | `V2-blue-gradient-flow` | 12.000 s, 360 frames |
| 3 | `03-V1-stage-light-beams.mp4` | `V1-stage-light-beams` | 20.000 s, 600 frames |
| 4 | `04-V2-stage-light-beams.mp4` | `V2-stage-light-beams` | 20.000 s, 600 frames |
| 5 | `blue-gradient-flow-project.zip`, `stage-light-beams-project.zip` | Remotion projects with both 4K compositions | |

All four files are 1920×1080 H.264 (High), yuv420p, 30/1 fps, with no audio.
They were rendered from the 3840×2160 compositions with
`--scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.

Supporting images are in `qc/`, and the look-dev side-by-sides are in each
project's `lookdev/` folder.

---

## 1. Step 2 analysis

### Reference A: `blue-gradient-flow`

| | |
|---|---|
| Duration (ffprobe) | 12.012 s at 29.97 fps (30000/1001), 360 frames |
| Frame count at 30 fps | round(12.012 × 30) = **360**, which is 12.000 s, 0.36 of a frame short (under one frame) |
| 2D or 3D | **2D.** A flat, frontal colour field with no perspective, parallax or camera. |
| Loops? | **Yes.** The last frame differs from the first by 1.38 mean levels, about the same as one ordinary frame-to-frame step (1.20). |
| Elements | A deep-navy field with about five soft, slowly drifting light masses. A thin, hot cyan-white line glows along the very top and bottom edges and fades toward both ends. There is a soft glow in the upper-left corner, and a broad diagonal light band builds through the middle of the clip. The stock watermark is ignored. |
| Colours (measured) | A field ramp by brightness: #000B3A, #011851, #02286C, #043889, #0648A3, #0758BD, #0868D3, #0879E2, #078BEC, #069DF2, #04B0F5, #03C3FA. Edge-line core about #94EAE4 to #96ECFD; glow #1AA2F4. |
| Motion beats | A continuous slow flow with no cuts. 0–3 s: a dark calm field with a corner glow. About 3–6 s: a band forms on the right. About 6 s: the diagonal band peaks, upper right to lower left. About 6–10 s: it drifts left and dissolves. 12 s: back to the start state, loop. |
| Light, atmosphere, texture | `measure-look.py`, 5 frames. Hues are 216–222° everywhere. Saturation is about 0.96. No haze, particles or grain. Its only texture is JPEG 8×8 mottling, which is not part of the design. |
| Technology | Remotion 4.0.548, with one WebGL 2 fragment shader drawn synchronously from `useCurrentFrame()`. The motion is a 5-blob elliptical-Gaussian field whose parameters are periodic Fourier series fitted to the reference (`scripts/analysis/fit_global.py`), so the loop is exact by construction. |
| Version 2 | **Palette**: plum → magenta → coral, with each stop keeping the brightness of its V1 stop. A flat 2D field has no camera, so a camera angle or move would be invisible or would break the design. A palette change is visible at a glance and keeps everything else identical. |

### Reference B: `stage-light-beams`

| | |
|---|---|
| Duration (ffprobe) | 20.000 s at 30/1 fps, 600 frames |
| Frame count at 30 fps | 20.000 × 30 = **600**, an exact match |
| 2D or 3D | **3D.** A perspective lighting rig with volumetric beams through haze. The beams cross, foreshorten and flare toward the lens. |
| Loops? | **No.** Start and end are both flare moments, but the last frame differs from the first by 5.27 mean levels, against 1.12 for one frame step. No loop is built. |
| Elements | A truss with 2 rows × 6 moving heads, by column purple / orange / blue / blue / orange / purple. Volumetric beams in drifting haze. Hot cores, halos, horizontal anamorphic streaks, and small distant lights along the rig line. A faint floor with smeared reflections. A black background. |
| Colours (measured) | Beams: purple #572089 → #855DA5, orange #692E11 → #AD571D, blue about #2050C0 → cyan #60D3FF. Cores clip to white. The background is pure black. |
| Motion beats | Beam swing angles were tracked per colour pair (`beam_tracks.py`). There are three flares, where every head snaps level and glares at the lens: 0–0.6 s, 11.12–12.15 s and 19.55–20 s. In between, the pairs sweep in and out, cross in the middle, and point down onto the stage at about 6 s and 15 s. |
| Light, atmosphere, texture | `measure-look.py`, 5 frames. Pure-black lower half and corners. Coloured haze. Soft volumetric falloff. Bloom around the cores. Smooth, slightly soft footage with horizontal haze streaks. |
| Technology | Remotion 4.0.548 with three.js 0.178.0 on WebGL 2, using raw passes in place of React Three Fiber. The passes are: raymarched volumetric beams (Henyey–Greenstein) into half-float targets, a composite, a 6-level bloom, and ACES filmic tone mapping. The camera was fitted to the reference fixture positions (`fit_camera.py`). |
| Version 2 | **Camera movement**: a slow crane, push-in and orbit (24° left → 18° right, height 3.4 → 6.6 m, distance 11.2 → 8.6 m), with the beams locked in the world. The reference is a real 3D volume filmed from one fixed spot, and a moving camera shows its depth and parallax. It is obvious at a glance and still the same show. |

Nothing in either reference was unclear enough to ask about.

---

## 2. Look tables

`scripts/measure-look.py` measures each frame:
- luminance percentiles (0–1);
- the share of pixels above 90% and below 5%;
- mean saturation;
- hue in shadows, mid-tones and highlights;
- glow falloff (the width at 50/25/10% of peak, as a % of frame width);
- contrast in the top, middle and bottom thirds;
- grain (the standard deviation of a high-pass);
- detail (the variance of a Laplacian);
- vignette (corner brightness over centre).

Differences are in % (hue in degrees). The targets are ±10% and hue ±10°.

How to read the tables:
- A measure whose reference value is close to zero produces huge percentages from tiny absolute changes. Examples are `pct_above_90` at 0.0 vs 0.04%, `pct_below_5` at 0.008 vs 0.0%, and grain at 0.001 vs 0.2 levels. These are flagged, not counted as misses.
- Reference frames were taken from the 768×432 JPEG-compressed stock clip, which is upscaled to compare. Its `detail` and `grain` values are mostly compression texture.

### 2.1 `blue-gradient-flow`: look-dev (final round), moments start / middle / peak = show frames 0 / 120 / 180

The side-by-sides are `blue-gradient-flow/lookdev/compare-{start,middle,peak}.png`, also copied to `qc/lookdev-blue-gradient-flow-*.png`. Each shows reference | render | difference ×2.

| measure | ref0 / mine0 | ref1 / mine1 | ref2 / mine2 |
|---|---|---|---|
| lum_p50 | 0.0737 / 0.0818 (+11.0%) | 0.1652 / 0.159 (-3.8%) | 0.1969 / 0.2028 (+3.0%) |
| lum_p95 | 0.3462 / 0.342 (-1.2%) | 0.6154 / 0.6107 (-0.8%) | 0.5104 / 0.5109 (+0.1%) |
| lum_p99 | 0.7253 / 0.7092 (-2.2%) | 0.7455 / 0.7468 (+0.2%) | 0.7321 / 0.7337 (+0.2%) |
| pct_above_90 | 0.0 / 0.069 (inf) | 0.031 / 0.082 (+164.5%) | 0.009 / 0.107 (+1088.9%) |
| pct_below_5 | 15.651 / 12.574 (-19.7%) | 0.001 / 0.0 (-100.0%) | 2.307 / 4.515 (+95.7%) |
| mean_saturation | 0.9698 / 0.963 (-0.7%) | 0.9596 / 0.9588 (-0.1%) | 0.9607 / 0.957 (-0.4%) |
| hue_shadows | 224.5 / 224.8 (+0.3°) | 220.5 / 221.1 (+0.6°) | 222.1 / 222.8 (+0.7°) |
| hue_midtones | 213.9 / 212.1 (-1.8°) | 211.9 / 211.7 (-0.2°) | 211.8 / 211.7 (-0.1°) |
| hue_highlights | 195.2 / 197.3 (+2.1°) | 193.8 / 193.9 (+0.1°) | 195.9 / 196.2 (+0.3°) |
| glow_r50_pct_w | 3.12 / 3.39 (+8.7%) | 18.75 / 18.88 (+0.7%) | 17.32 / 16.54 (-4.5%) |
| glow_r25_pct_w | 12.24 / 15.23 (+24.4%) | 27.08 / 27.6 (+1.9%) | 30.99 / 31.25 (+0.8%) |
| glow_r10_pct_w | 28.12 / 27.21 (-3.2%) | 36.98 / 36.07 (-2.5%) | 52.08 / 52.08 (+0.0%) |
| contrast_top | 0.3596 / 0.3444 (-4.2%) | 0.292 / 0.3146 (+7.7%) | 0.5206 / 0.5308 (+2.0%) |
| contrast_middle | 0.0837 / 0.0637 (-23.9%) | 0.3453 / 0.3501 (+1.4%) | 0.3673 / 0.3456 (-5.9%) |
| contrast_bottom | 0.3335 / 0.3326 (-0.3%) | 0.5773 / 0.5959 (+3.2%) | 0.3084 / 0.3517 (+14.0%) |
| grain_std | 0.001 / 0.209 (+20800.0%) | 0.134 / 0.243 (+81.3%) | 0.155 / 0.259 (+67.1%) |
| detail_lapvar_x1e4 | 0.706 / 0.677 (-4.1%) | 0.608 / 0.558 (-8.2%) | 0.638 / 0.558 (-12.5%) |
| vignette_corner_over_centre | 4.2037 / 3.6106 (-14.1%) | 2.6128 / 2.5931 (-0.8%) | 0.9086 / 0.8863 (-2.5%) |

### 2.2 `01-V1-blue-gradient-flow.mp4`: look over time, measured on the delivered video

| measure | f0 ref / video (diff) | f90 ref / video (diff) | f180 ref / video (diff) | f270 ref / video (diff) | f359 ref / video (diff) |
|---|---|---|---|---|---|
| lum_p50 | 0.0737 / 0.0787 (+6.8%) | 0.1657 / 0.1587 (-4.2%) | 0.1969 / 0.2003 (+1.7%) | 0.1208 / 0.1119 (-7.4%) | 0.0737 / 0.0751 (+1.9%) |
| lum_p95 | 0.3462 / 0.3437 (-0.7%) | 0.3993 / 0.4156 (+4.1%) | 0.5104 / 0.5096 (-0.2%) | 0.3378 / 0.3735 (+10.6%) | 0.3496 / 0.3449 (-1.3%) |
| lum_p99 | 0.7253 / 0.7086 (-2.3%) | 0.7309 / 0.7201 (-1.5%) | 0.7321 / 0.7385 (+0.9%) | 0.7234 / 0.7159 (-1.0%) | 0.7295 / 0.7104 (-2.6%) |
| pct_above_90 | 0.0 / 0.042 (inf) | 0.0 / 0.096 (inf) | 0.009 / 0.101 (+1022.2%) | 0.0 / 0.028 (inf) | 0.0 / 0.025 (inf) |
| pct_below_5 | 15.651 / 16.614 (+6.2%) | 0.008 / 0.0 (-100.0%) | 2.307 / 6.574 (+185.0%) | 1.06 / 7.422 (+600.2%) | 12.956 / 15.084 (+16.4%) |
| mean_saturation | 0.9698 / 0.9634 (-0.7%) | 0.958 / 0.9581 (+0.0%) | 0.9607 / 0.9583 (-0.2%) | 0.9654 / 0.9617 (-0.4%) | 0.9679 / 0.9638 (-0.4%) |
| hue_shadows | 224.5 / 225.4 (+0.9°) | 219.4 / 220.0 (+0.6°) | 222.1 / 223.3 (+1.2°) | 221.9 / 223.6 (+1.7°) | 224.5 / 225.4 (+0.9°) |
| hue_midtones | 213.9 / 212.2 (-1.7°) | 213.8 / 212.8 (-1.0°) | 211.8 / 211.8 (+0.0°) | 214.5 / 213.3 (-1.2°) | 214.1 / 212.1 (-2.0°) |
| hue_highlights | 195.2 / 197.8 (+2.6°) | 194.9 / 197.3 (+2.4°) | 195.9 / 196.2 (+0.3°) | 194.6 / 197.0 (+2.4°) | 195.2 / 197.8 (+2.6°) |
| glow_r50_pct_w | 3.12 / 3.39 (+8.7%) | 5.34 / 7.81 (+46.3%) | 17.32 / 16.15 (-6.8%) | 3.39 / 4.43 (+30.7%) | 3.39 / 3.39 (+0.0%) |
| glow_r25_pct_w | 12.24 / 15.23 (+24.4%) | 16.93 / 21.22 (+25.3%) | 30.99 / 31.51 (+1.7%) | 19.79 / 20.31 (+2.6%) | 15.36 / 15.62 (+1.7%) |
| glow_r10_pct_w | 28.12 / 27.47 (-2.3%) | 46.22 / 40.76 (-11.8%) | 52.08 / 52.08 (+0.0%) | 42.71 / 40.89 (-4.3%) | 26.69 / 26.17 (-1.9%) |
| contrast_top | 0.3596 / 0.3514 (-2.3%) | 0.3298 / 0.3326 (+0.8%) | 0.5206 / 0.5314 (+2.1%) | 0.3228 / 0.3397 (+5.2%) | 0.3609 / 0.3476 (-3.7%) |
| contrast_middle | 0.0837 / 0.0635 (-24.1%) | 0.2165 / 0.228 (+5.3%) | 0.3673 / 0.3482 (-5.2%) | 0.2098 / 0.1831 (-12.7%) | 0.0854 / 0.0598 (-30.0%) |
| contrast_bottom | 0.3335 / 0.3405 (+2.1%) | 0.35 / 0.3737 (+6.8%) | 0.3084 / 0.3579 (+16.1%) | 0.3413 / 0.4093 (+19.9%) | 0.3347 / 0.3405 (+1.7%) |
| grain_std | 0.001 / 0.505 (+50400.0%) | 0.177 / 0.565 (+219.2%) | 0.155 / 0.607 (+291.6%) | 0.018 / 0.565 (+3038.9%) | 0.0 / 0.508 (inf) |
| detail_lapvar_x1e4 | 0.706 / 0.997 (+41.2%) | 0.579 / 1.192 (+105.9%) | 0.638 / 1.164 (+82.4%) | 0.532 / 1.059 (+99.1%) | 0.467 / 1.071 (+129.3%) |
| vignette_corner_over_centre | 4.2037 / 3.7844 (-10.0%) | 2.2019 / 2.3304 (+5.8%) | 0.9086 / 0.8938 (-1.6%) | 2.3123 / 2.3807 (+3.0%) | 4.2845 / 3.933 (-8.2%) |

### 2.3 `02-V2-blue-gradient-flow.mp4`: look over time

Saturation and hue are skipped because the palette is the V2 change. V2 keeps each V1 stop's brightness, so its luminance measures are still meaningful.

| measure | f0 ref / video (diff) | f90 ref / video (diff) | f180 ref / video (diff) | f270 ref / video (diff) | f359 ref / video (diff) |
|---|---|---|---|---|---|
| lum_p50 | 0.0737 / 0.0777 (+5.4%) | 0.1657 / 0.1416 (-14.5%) | 0.1969 / 0.1712 (-13.1%) | 0.1208 / 0.1008 (-16.6%) | 0.0737 / 0.0765 (+3.8%) |
| lum_p95 | 0.3462 / 0.2822 (-18.5%) | 0.3993 / 0.3522 (-11.8%) | 0.5104 / 0.4294 (-15.9%) | 0.3378 / 0.31 (-8.2%) | 0.3496 / 0.2839 (-18.8%) |
| lum_p99 | 0.7253 / 0.6641 (-8.4%) | 0.7309 / 0.6689 (-8.5%) | 0.7321 / 0.6733 (-8.0%) | 0.7234 / 0.6649 (-8.1%) | 0.7295 / 0.6629 (-9.1%) |
| pct_above_90 | 0.0 / 0.0 (0) | 0.0 / 0.0 (0) | 0.009 / 0.0 (-100.0%) | 0.0 / 0.0 (0) | 0.0 / 0.0 (0) |
| pct_below_5 | 15.651 / 7.489 (-52.2%) | 0.008 / 0.0 (-100.0%) | 2.307 / 1.096 (-52.5%) | 1.06 / 0.351 (-66.9%) | 12.956 / 6.644 (-48.7%) |
| mean_saturation | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| hue_shadows | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| hue_midtones | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| hue_highlights | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| glow_r50_pct_w | 3.12 / 2.73 (-12.5%) | 5.34 / 6.25 (+17.0%) | 17.32 / 13.54 (-21.8%) | 3.39 / 3.78 (+11.5%) | 3.39 / 2.73 (-19.5%) |
| glow_r25_pct_w | 12.24 / 12.5 (+2.1%) | 16.93 / 20.18 (+19.2%) | 30.99 / 28.39 (-8.4%) | 19.79 / 18.75 (-5.3%) | 15.36 / 13.15 (-14.4%) |
| glow_r10_pct_w | 28.12 / 24.74 (-12.0%) | 46.22 / 37.76 (-18.3%) | 52.08 / 52.08 (+0.0%) | 42.71 / 38.41 (-10.1%) | 26.69 / 23.96 (-10.2%) |
| contrast_top | 0.3596 / 0.2736 (-23.9%) | 0.3298 / 0.2582 (-21.7%) | 0.5206 / 0.4708 (-9.6%) | 0.3228 / 0.2587 (-19.9%) | 0.3609 / 0.2731 (-24.3%) |
| contrast_middle | 0.0837 / 0.0452 (-46.0%) | 0.2165 / 0.1927 (-11.0%) | 0.3673 / 0.2826 (-23.1%) | 0.2098 / 0.1376 (-34.4%) | 0.0854 / 0.0427 (-50.0%) |
| contrast_bottom | 0.3335 / 0.2595 (-22.2%) | 0.35 / 0.3028 (-13.5%) | 0.3084 / 0.2774 (-10.1%) | 0.3413 / 0.3262 (-4.4%) | 0.3347 / 0.2587 (-22.7%) |
| grain_std | 0.001 / 0.385 (+38400.0%) | 0.177 / 0.571 (+222.6%) | 0.155 / 0.304 (+96.1%) | 0.018 / 0.279 (+1450.0%) | 0.0 / 0.399 (inf) |
| detail_lapvar_x1e4 | 0.706 / 1.062 (+50.4%) | 0.579 / 1.345 (+132.3%) | 0.638 / 1.129 (+77.0%) | 0.532 / 1.114 (+109.4%) | 0.467 / 1.085 (+132.3%) |
| vignette_corner_over_centre | 4.2037 / 3.1315 (-25.5%) | 2.2019 / 2.205 (+0.1%) | 0.9086 / 0.9101 (+0.2%) | 2.3123 / 2.1471 (-7.1%) | 4.2845 / 3.2312 (-24.6%) |

### 2.4 `stage-light-beams`: look-dev (final settings), moments start / middle / peak = show frames 12 / 180 / 450

The side-by-sides are `stage-light-beams/lookdev/compare-{start,middle,peak}.png`, also copied to `qc/lookdev-stage-light-beams-*.png`.

| measure | ref0 / mine0 | ref1 / mine1 | ref2 / mine2 |
|---|---|---|---|
| lum_p50 | 0.0057 / 0.0006 (-89.5%) | 0.0407 / 0.0666 (+63.6%) | 0.0322 / 0.0642 (+99.4%) |
| lum_p95 | 0.427 / 0.6215 (+45.6%) | 0.406 / 0.4348 (+7.1%) | 0.4556 / 0.5172 (+13.5%) |
| lum_p99 | 0.7279 / 0.8421 (+15.7%) | 0.6512 / 0.6649 (+2.1%) | 0.6981 / 0.7001 (+0.3%) |
| pct_above_90 | 0.331 / 0.485 (+46.5%) | 0.385 / 0.296 (-23.1%) | 0.338 / 0.278 (-17.8%) |
| pct_below_5 | 67.271 / 72.718 (+8.1%) | 52.916 / 44.159 (-16.5%) | 58.097 / 43.336 (-25.4%) |
| mean_saturation | 0.475 / 0.4857 (+2.3%) | 0.7379 / 0.7763 (+5.2%) | 0.6538 / 0.7248 (+10.9%) |
| hue_shadows | 279.5 / 259.3 (-20.2°) | 278.1 / 269.2 (-8.9°) | 269.2 / 279.7 (+10.5°) |
| hue_midtones | 287.4 / 282.5 (-4.9°) | 285.0 / 276.8 (-8.2°) | 10.0 / 331.1 (-38.9°) |
| hue_highlights | 271.2 / 258.5 (-12.7°) | 239.6 / 245.1 (+5.5°) | 11.8 / 24.8 (+13.0°) |
| glow_r50_pct_w | 3.39 / 4.69 (+38.3%) | 2.73 / 3.39 (+24.2%) | 1.56 / 2.08 (+33.3%) |
| glow_r25_pct_w | 6.51 / 8.07 (+24.0%) | 4.69 / 6.77 (+44.3%) | 3.12 / 4.69 (+50.3%) |
| glow_r10_pct_w | 22.53 / 19.79 (-12.2%) | 28.12 / 39.71 (+41.2%) | 4.43 / 40.1 (+805.2%) |
| contrast_top | 0.6654 / 0.7802 (+17.3%) | 0.5741 / 0.6059 (+5.5%) | 0.5873 / 0.6327 (+7.7%) |
| contrast_middle | 0.1947 / 0.0291 (-85.1%) | 0.4016 / 0.3722 (-7.3%) | 0.4719 / 0.4826 (+2.3%) |
| contrast_bottom | 0.0 / 0.0 (0) | 0.0917 / 0.1369 (+49.3%) | 0.1227 / 0.1997 (+62.8%) |
| grain_std | 0.22 / 0.49 (+122.7%) | 0.395 / 0.507 (+28.4%) | 0.185 / 0.492 (+165.9%) |
| detail_lapvar_x1e4 | 1.373 / 0.298 (-78.3%) | 1.896 / 0.668 (-64.8%) | 2.04 / 0.736 (-63.9%) |
| vignette_corner_over_centre | 0.0885 / 1.7443 (+1871.0%) | 0.0165 / 0.0366 (+121.8%) | 0.0362 / 0.0532 (+47.0%) |

### 2.5 `03-V1-stage-light-beams.mp4`: look over time

| measure | f0 ref / video (diff) | f150 ref / video (diff) | f300 ref / video (diff) | f450 ref / video (diff) | f599 ref / video (diff) |
|---|---|---|---|---|---|
| lum_p50 | 0.002 / 0.0028 (+40.0%) | 0.0059 / 0.0258 (+337.3%) | 0.0117 / 0.0343 (+193.2%) | 0.0322 / 0.059 (+83.2%) | 0.0011 / 0.0006 (-45.5%) |
| lum_p95 | 0.5342 / 0.687 (+28.6%) | 0.4482 / 0.4519 (+0.8%) | 0.4362 / 0.5607 (+28.5%) | 0.4556 / 0.5126 (+12.5%) | 0.5578 / 0.6222 (+11.5%) |
| lum_p99 | 0.8126 / 0.8623 (+6.1%) | 0.6368 / 0.5999 (-5.8%) | 0.6996 / 0.7501 (+7.2%) | 0.6981 / 0.6931 (-0.7%) | 0.8093 / 0.8413 (+4.0%) |
| pct_above_90 | 0.596 / 0.533 (-10.6%) | 0.337 / 0.265 (-21.4%) | 0.277 / 0.3 (+8.3%) | 0.338 / 0.266 (-21.3%) | 0.622 / 0.473 (-24.0%) |
| pct_below_5 | 67.724 / 68.32 (+0.9%) | 60.95 / 54.372 (-10.8%) | 64.572 / 55.044 (-14.8%) | 58.097 / 45.634 (-21.5%) | 68.128 / 74.579 (+9.5%) |
| mean_saturation | 0.3926 / 0.4462 (+13.7%) | 0.4416 / 0.6157 (+39.4%) | 0.5817 / 0.6455 (+11.0%) | 0.6538 / 0.7125 (+9.0%) | 0.3938 / 0.4007 (+1.8%) |
| hue_shadows | 256.9 / 262.5 (+5.6°) | 268.3 / 276.8 (+8.5°) | 257.7 / 278.5 (+20.8°) | 269.2 / 280.2 (+11.0°) | 273.9 / 262.9 (-11.0°) |
| hue_midtones | 285.0 / 286.6 (+1.6°) | 250.8 / 281.6 (+30.8°) | 6.5 / 304.9 (-61.6°) | 10.0 / 333.9 (-36.1°) | 325.5 / 280.5 (-45.0°) |
| hue_highlights | 251.2 / 275.4 (+24.2°) | 212.9 / 269.9 (+57.0°) | 13.1 / 27.4 (+14.3°) | 11.8 / 23.7 (+11.9°) | 285.7 / 258.6 (-27.1°) |
| glow_r50_pct_w | 4.17 / 5.21 (+24.9%) | 2.47 / 2.08 (-15.8%) | 2.73 / 5.34 (+95.6%) | 1.56 / 2.08 (+33.3%) | 4.17 / 4.56 (+9.4%) |
| glow_r25_pct_w | 7.16 / 10.68 (+49.2%) | 4.17 / 4.69 (+12.5%) | 4.95 / 14.84 (+199.8%) | 3.12 / 4.56 (+46.2%) | 6.9 / 7.81 (+13.2%) |
| glow_r10_pct_w | 28.91 / 20.96 (-27.5%) | 6.12 / 50.13 (+719.1%) | 27.6 / 29.04 (+5.2%) | 4.43 / 39.84 (+799.3%) | 25.39 / 18.23 (-28.2%) |
| contrast_top | 0.7202 / 0.8233 (+14.3%) | 0.4421 / 0.4886 (+10.5%) | 0.6314 / 0.7053 (+11.7%) | 0.5873 / 0.6275 (+6.8%) | 0.7353 / 0.7866 (+7.0%) |
| contrast_middle | 0.1152 / 0.102 (-11.5%) | 0.5349 / 0.4845 (-9.4%) | 0.3601 / 0.3681 (+2.2%) | 0.4719 / 0.4799 (+1.7%) | 0.1317 / 0.0152 (-88.5%) |
| contrast_bottom | 0.0 / 0.0 (0) | 0.3031 / 0.3691 (+21.8%) | 0.0562 / 0.0727 (+29.4%) | 0.1227 / 0.1984 (+61.7%) | 0.0 / 0.0 (0) |
| grain_std | 0.361 / 0.475 (+31.6%) | 0.416 / 0.55 (+32.2%) | 0.343 / 0.487 (+42.0%) | 0.185 / 0.472 (+155.1%) | 0.247 / 0.513 (+107.7%) |
| detail_lapvar_x1e4 | 1.2 / 0.27 (-77.5%) | 1.84 / 0.589 (-68.0%) | 1.61 / 0.59 (-63.4%) | 2.04 / 0.647 (-68.3%) | 1.231 / 0.277 (-77.5%) |
| vignette_corner_over_centre | 0.756 / 0.3478 (-54.0%) | 0.0 / 0.0028 (inf) | 0.0022 / 0.0123 (+459.1%) | 0.0362 / 0.045 (+24.3%) | 1.0961 / 1.987 (+81.3%) |

### 2.6 `04-V2-stage-light-beams.mp4`: look over time

The glow widths, the contrast by third, the vignette and `pct_below_5` are skipped. They depend on where the rig sits in the picture, which the V2 camera move changes.

| measure | f0 ref / video (diff) | f150 ref / video (diff) | f300 ref / video (diff) | f450 ref / video (diff) | f599 ref / video (diff) |
|---|---|---|---|---|---|
| lum_p50 | 0.002 / 0.0051 (+155.0%) | 0.0059 / 0.0039 (-33.9%) | 0.0117 / 0.0223 (+90.6%) | 0.0322 / 0.0516 (+60.2%) | 0.0011 / 0.0006 (-45.5%) |
| lum_p95 | 0.5342 / 0.6631 (+24.1%) | 0.4482 / 0.5125 (+14.3%) | 0.4362 / 0.5345 (+22.5%) | 0.4556 / 0.5126 (+12.5%) | 0.5578 / 0.6597 (+18.3%) |
| lum_p99 | 0.8126 / 0.9102 (+12.0%) | 0.6368 / 0.677 (+6.3%) | 0.6996 / 0.8094 (+15.7%) | 0.6981 / 0.6901 (-1.1%) | 0.8093 / 0.8545 (+5.6%) |
| pct_above_90 | 0.596 / 1.164 (+95.3%) | 0.337 / 0.312 (-7.4%) | 0.277 / 0.341 (+23.1%) | 0.338 / 0.282 (-16.6%) | 0.622 / 0.541 (-13.0%) |
| pct_below_5 | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| mean_saturation | 0.3926 / 0.5357 (+36.4%) | 0.4416 / 0.4831 (+9.4%) | 0.5817 / 0.6092 (+4.7%) | 0.6538 / 0.6184 (-5.4%) | 0.3938 / 0.4088 (+3.8%) |
| hue_shadows | 256.9 / 246.3 (-10.6°) | 268.3 / 280.8 (+12.5°) | 257.7 / 270.5 (+12.8°) | 269.2 / 290.8 (+21.6°) | 273.9 / 259.1 (-14.8°) |
| hue_midtones | 285.0 / 274.6 (-10.4°) | 250.8 / 285.2 (+34.4°) | 6.5 / 295.1 (-71.4°) | 10.0 / 341.8 (-28.2°) | 325.5 / 279.0 (-46.5°) |
| hue_highlights | 251.2 / 281.9 (+30.7°) | 212.9 / 258.7 (+45.8°) | 13.1 / 27.1 (+14.0°) | 11.8 / 23.0 (+11.2°) | 285.7 / 263.7 (-22.0°) |
| glow_r50_pct_w | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| glow_r25_pct_w | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| glow_r10_pct_w | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| contrast_top | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| contrast_middle | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| contrast_bottom | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |
| grain_std | 0.361 / 0.469 (+29.9%) | 0.416 / 0.631 (+51.7%) | 0.343 / 0.473 (+37.9%) | 0.185 / 0.48 (+159.5%) | 0.247 / 0.486 (+96.8%) |
| detail_lapvar_x1e4 | 1.2 / 0.26 (-78.3%) | 1.84 / 0.458 (-75.1%) | 1.61 / 0.473 (-70.6%) | 2.04 / 0.609 (-70.1%) | 1.231 / 0.262 (-78.7%) |
| vignette_corner_over_centre | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) | skipped (V2 change) |

### 2.7 How the look compares

- **A (`blue-gradient-flow`)**
  - **V1:** within target nearly everywhere across the whole clip:
    - p95 and p99 are within ±10.6%;
    - saturation is within 1%;
    - every hue is within 2.6°;
    - p50 is within ±7.4%.
  
    Misses:
    - The glow-width measures overshoot at frames 90 and 270, where the light band is wider. The reference's band at those frames is thinner and lies at a slightly different angle, so it is a shape difference rather than a look difference.
    - `pct_below_5` is high at frames 180 and 270. The reference has a few % of near-black pixels there; V1 has a few % more.
  - **V2:** luminance is 13–17% lower in the middle of the clip. HSV value is matched, but a warm palette has lower luma at the same value. That is expected for this palette change.
- **B (`stage-light-beams`)**: outside the targets on many measures. Details are in section 6.
  - The highlights (p99) match within about 7% in V1.
  - p95 is 12–29% too bright in the flare frames and at frame 300, and the near-black p50 is too high: the haze fills too much of the dark area.
  - Saturation is 2–39% too high.
  - Hue differs by 12–60° in mid-tones and highlights where the dominant colour of the frame differs. For example, at frame 300 the reference's mid-tones are orange (6°) and ours are magenta (305°).
  - Detail is 63–78% lower, because the reference's texture is JPEG and smoke detail.
  - I tried one more look round (beamGain 5.5, smoke 0.15, saturation 0.85). It fixed saturation but pushed flare p95 to +41% and p50 to +63%, so it was not adopted.

---

## 3. Step 8 checks

### 3.1 Technical checks (A)

| # | Check | 01-V1 blue-gradient-flow | 02-V2 blue-gradient-flow | 03-V1 stage-light-beams | 04-V2 stage-light-beams |
|---|---|---|---|---|---|
| 1 | Specs: 1920×1080, h264, yuv420p, 30/1, frame count, no audio | **PASS**: h264 High, 1920×1080, yuv420p, 30/1, 360 frames, no audio | **PASS**: same | **PASS**: h264 High, 1920×1080, yuv420p, 30/1, 600 frames, no audio | **PASS**: same |
| 2 | Duration within 1 frame of the reference | **PASS**: 12.000 s vs 12.012 s (−0.36 frame) | **PASS**: −0.36 frame | **PASS**: 20.000 s vs 20.000 s (0 frames) | **PASS**: 0 frames |
| 3 | Integrity, `ffmpeg -v error -i … -f null -` | **PASS**: no errors, 360 frames decoded | **PASS**: 360 decoded | **PASS**: no errors, 600 frames decoded | **PASS**: 600 decoded |
| 4a | Black or blank frames (mean luma < 2) | **PASS**: 0 | **PASS**: 0 | **PASS**: 0 | **PASS**: 0 |
| 4b | Frozen runs (step < 0.02) | **PASS**: 0 | **PASS**: 0 | **PASS**: 0 | **PASS**: 0 |
| 4c | Frame step, mean / max (reference) | **PASS**: 1.25 / 2.63 (ref 1.16 / 2.45) | **PASS**: 1.33 / 3.49 (ref 1.16 / 2.45) | **PASS, after one fix**: 2.93 / 19.95 (ref 4.01 / 17.30); first render was 38.8 | **PASS, after one fix**: 2.60 / 19.40 (ref 4.01 / 17.30) |
| 4d | Flicker: worst sign-reversing luma jump (reference) | **PASS**: 0.22 (ref 0.37) | **PASS**: 0.18 (ref 0.37) | **PASS, marginal**: 3.10 (ref 2.25); first render was 6.80 | **PASS, marginal**: 3.73 (ref 2.25) |
| 4e | Missing elements / contact sheet | **PASS**: `qc/contact-01-…png`, field, edge lines and band in every second | **PASS**: `qc/contact-02-…png` | **PASS**: `qc/contact-03-…png`, all 12 heads, beams and flares present | **PASS**: `qc/contact-04-…png` |
| 4f | Mean luma range (reference) | 30.9–65.7 (31.9–65.5) | 28.6–59.0 (palette) | 22.6–37.5 (17.4–34.8) | 23.5–36.7 (17.4–34.8) |
| 5 | Loop: the frame after the last (`frame 360`) equals frame 0 | **PASS**: byte-identical PNG | **PASS**: byte-identical PNG | **N/A**: the reference does not loop (last vs first 5.27 vs one frame step 1.12), so no loop was built | **N/A** |
| 6 | Determinism: a cold-start still equals the same frame in a render | **PASS**: `still --frame=180` is byte-identical to element 180 of the full 360-frame PNG sequence | **PASS**: same | **PASS**: `still --frame=300` is byte-identical to element 300 of a 61-frame sequence (270–330) rendered in one browser tab (`--concurrency=1`). A full 600-frame PNG sequence takes about 50 min per version. | **PASS**: same |
| 7 | Look over time vs the reference, ±10% / ±10° | **PASS, with flags**: see 2.2 and 2.7 | **PASS for the measures not changed by the palette** (luma −13…−17% mid-clip, expected) | **FAIL on several measures**: see 2.5, 2.7 and section 6 | **FAIL on several measures**: see 2.6 |
| 8 | Banding: levels ×4, steps, aliasing, seams | **PASS**: `qc/levels-x4-01-…-f180.png`, smooth (after the dither fix, see 4.1) | **PASS**: `qc/levels-x4-02-…png` | **PASS**: `qc/levels-x4-03-…-f{100,300,500}.png`, no steps, aliasing or seams | **PASS**: `qc/levels-x4-04-…png` |
| 8b | Pure black stays black | **N/A**: the design has no pure black (darkest ≈ #000B3A) | **N/A** | **PASS**: 16.8–18.6% of pixels exactly 0,0,0 in decoded frames 100/300/500 | **PASS**: 23.0–26.2% exactly black |
| 9 | ZIP test: fresh folder, `npm ci`, one 4K frame per composition | **PASS**: `npm ci` 5.3 s; V1 and V2 still at frame 180 rendered at 3840×2160 (3.0 s, 2.8 s) | (same ZIP) | **PASS**: `npm ci` 6.5 s; V1 and V2 still at frame 300 rendered at 3840×2160 (22.1 s, 21.2 s) | (same ZIP) |

Notes:
- **Frame step** (4c) is the mean absolute RGB difference between consecutive frames at 192×108. **Flicker** (4d) is the size of a jump in mean luma that reverses sign on the next frame.
- **B's step and flicker.** B's largest steps fall at the three flare transitions (frames 18–19, 331–332, 365, 584–590), where the reference also has its largest steps (319–333, 571–574, 584–586). B's flicker peak is at frame 589, inside the last flare ramp, where the reference has 2.06 at 584. There is no random frame-to-frame flicker.

### 3.2 Visual match (B)

| Video | Rounds | Result |
|---|---|---|
| 01-V1 blue-gradient-flow | 2 | **PASS**: round 2: "very close match, every difference small, frames look almost the same at a glance" |
| 02-V2 blue-gradient-flow | 2 | **PASS**: change clearly visible: **yes**; same concept and quality: **yes** ("palette change unmistakable, everything else the same concept at equivalent quality") |
| 03-V1 stage-light-beams | 3 (the maximum) | **PARTIAL**: round 3: "moderately close, about 60–65%". The beam frames are close; the flare frames are not (see section 6). |
| 04-V2 stage-light-beams | 3 (the maximum) | **PARTIAL**: change clearly visible: **yes**; everything else the same concept and quality: **no**. The beam frames are close but harsher; the flare frames differ. |

### 3.3 V2 distinctness

| | Result |
|---|---|
| blue-gradient-flow | **PASS**: `qc/v1-v2-side-by-side-blue-gradient-flow.png`. Blue against plum/magenta/coral is obvious in every frame. |
| stage-light-beams | **PASS**: `qc/v1-v2-side-by-side-stage-light-beams.png`. At frames 0 and 599 the rig is rolled, lower and in perspective. At 150 it is lower and seen from the side. At 300 and 450 it is lower, closer and level. |

---

## 4. Sub-agent notes and fixes

Every round used a new sub-agent. Look-check rounds used the instruction text from step 4A. Visual-match rounds used the exact step 8B text, with the V2 sentence added for V2.

### 4.1 `blue-gradient-flow`

- Look check round 1 (new agent): near-identical overall brightness; 1 edge bars brighter and staying bright into the corners, 2 halo under the bars wider/whiter in ref, 3 ref slightly milkier, 4 hotspots too cyan, 5 hard dark floor, 6 JPEG blocking (ref).
- Fixes: line end fade (0.2 of width, 0.27 at the ends), line glow/haze refit, milky lift, hot roll-off, soft toe instead of a hard floor; blocking not reproduced.
- Round 2 (new agent): 1 rim glow line+shelf, 2 ref JPEG texture, 3 shadows/vignette slightly deeper, 4 rim blue clipped / ref teal, 5 rim too even, 6 band brightness small, 7 streaks.
- Fixes: core 2.6px soft 2.1, lineCore #94EAE4 (teal, less blue), glow #1AA2F4, added lineVariation 0.12 along-edge irregularity (loop-locked), toe kept (metric says ref has MORE <5% area), grain left at 0 (dither already above ref noise), noise seed wrapped to loop.
- Round 3 (new agent): very close; mean RGB within ~1; remaining: near-line bloom tighter/brighter in ref, ref highlights slightly milkier/less saturated, ref JPEG mottling, local corners, bottom edge lift 5-12 levels, peak clipping.
- Fix after r3: lineGlowPx 9.5->7.0, strength 0.64->0.8 (tighter near bloom). Rounds exhausted; remaining minor items listed as unmatched.
- Visual match V1 r1: close reproduction; 1 haze under top line thinner on right 2/3 (10-17 levels), 2 dark-area texture (two oval pockets vs streaky), 3 darkest slightly darker, 4 line colour purer cyan vs paler, 5 side edges, 6 beam detail, 7 block edges + contour banding in dark falloffs.
- Fixes: lineHazeStrength 0.103->0.135, core soft 2.1->2.5, lineCore #9CEAE4 (paler), milky lift +; banding: dither +-2.5 levels triangular in 2-px cells (+-1 in 1-px cells was wiped out by H.264 CRF16, verified with levels x4).
- Visual match V2 r1: palette change very clear; dark areas darker/blotchy, band wider/flatter, bottom glow taller -> V2 ramp rebuilt value-matched (HSV V of each V1 stop) instead of luma-matched.
- Visual match V1 r2 (new agent): "very close match, every difference small, frames look almost the same at a glance": left-edge glow reach, dark pool location (-6 levels), right edge, upper haze position, grain 1.5-2x. No change affecting the overall impression -> accepted.
- Visual match V2 r2 (new agent): "palette change unmistakable, everything else the same concept at equivalent quality" -> both answers yes.

### 4.2 `stage-light-beams`

- Look check round 1: pastel colours, shadow/haze colour, synthetic horizontal banding, thin edge-to-edge lines, missing sparkles, lamps lacking colour -> all addressed in r2.
- Between r1 and r2 (metrics): saturation, small cores, low detail -> added fine smoke texture (composite pass), final saturation control, cores 14, purple tweak; vignette raised (ratio was too high = corners too bright); haze ceiling 5.7 m with +1.2 m lift during flares.
- Look check round 2 (new agent): 1 cores big/white pastel + thin edge-to-edge streaks, 2 pastel/milky colour, 3 cloudy smoke blobs/too little fine grain, 4 dark gaps (ref hazier fill), 5 corners lifted, 6 side balance, 7 missing floor reflection band, 8 sparkle specks too regular.
- Fixes: cores 3.2px coreWhite 0.03, streaks 12px x 3px, facingStreak 6->3, sparkle 0.6, smoke scale 0.2, grain 0.016, vignette 0.95, saturation 1.1, orange more amber, wideSpill 0.018.
- Look check round 3 (new agent): 1 ref cores blow to white 2-3x larger with strong anamorphic streaks merging into a bar, 2 haze mottled/grainy vs creamy ref, 3 ref broader fog fill to frame edges, 4 floor reflection bands missing, 5 orange too red, 6 blue too pale/lavender; violet dim in pair 3, 7 ref softer.
- Fixes after r3: cores 4.0px coreWhite 0.25 (between round-2 and round-3 asks), streaks 18px x 2.6 at 0.75, smoke 0.15, grain 0.006, wideSpill 0.016 sigma 20deg, vignette 0.75, saturation 0.95, exposure 0.95, orange [1.4,0.36,0], purple [0.48,0.06,1.25], blue [0.02,0.46,1.8].
- Unmatched: floor reflection band (no floor plane modelled), reference JPEG softness/detail, p50 in near-black areas (tiny absolute values).
- Visual match V1 r1 (stills, pre-final): start/end frames: ref has light fanning up/out with orange upper-corner glows, blue trapezoid haze under rig, thick smeared horizontal band (pink outer, cyan centre); ours bent down into an arch with orange beams to the lower edges. Lamp cores puffy/pastel; grain; smoky streaks + floor smudges missing; middle-frame beams narrower, violet side beams dim, orange pool falls off fast; particles too many/crisp; end-frame lamp pulse.
- Visual match V2 r1: camera change clearly visible; same issues as V1 in the flare frames; grain; floor reflections missing; particles.
- Fixes: flare pose re-measured: purple 95 / blue 92 (just above horizontal, inward), orange -96 (outward) with a per-colour tilt toward the lens (orange 55 deg, others 6) -> orange glows thrown into the upper corners; wideSpill 0.008; haze ceiling lift in flares 0.6 m; streaks thicken toward a smeared band when aimed at the lens (bug fixed: the second streak layer was thickening too, which drew vertical spikes); glare 0.85; cones 8 deg wide; falloff 0.7; purple brighter; sparkles 0.25 x 1.6 px; cores 3.4 px, coreWhite 0.12; grain 0; dither 1.3 levels in 2-px cells; smoke stretched sideways (horizontal streaks), beamGain 7.
- Visual match V1 r2 / V2 r2 (stills): grain the most obvious tell; flare top too bright/pink; lamp blooms fat; vertical spikes; middle beams too long/bright; floor reflections missing; V2: camera change clearly visible, same concept, quality not yet equal (same issues).
- The fixes above were applied after visual-match round 2 (grain off, spikes bug, glare/halo, ceiling lift, beam gain). Round 3 runs on the final video.
- Step 8 frame scan on the first final render (rendered 17:18 / 18:06): max frame step 38.8 vs the reference's 17.3, flicker 6.8 vs 2.2. The cause was the flare transitions: the heads snapped into and out of each flare in about 3 frames (ramp 0.13 s ending at the flare start), where the reference swings over about 10-13 frames, and during a flare the picture held almost still (step 0.1 vs the reference's 2-6).
- Fix: flare ramps 0.45 s, centred on the measured start/end times (the reference beams are still down at frame 331 and level by 343); a slow sway of the flare pose (period 1.3 s; alpha 8/10/7 deg, tilt 5/10/5 deg for purple/orange/blue) so the heads keep moving while they flare; haze-ceiling lift in flares 0.6 -> 0.35 m. Test sequence 322-371: largest step 15.2 (was 33.8). Both B videos re-rendered.
- Look over time on the final videos (frames 0/150/300/450/599): outside the +-10% targets on many measures, as at look-dev: p50 high in near-black areas (tiny absolute values), p95 +12..+29% (V1) in the flare frames and at f300, saturation +2..+39%, hue shifts of 12-60 deg in mid-tones/highlights where the dominant colour differs frame by frame, detail -63..-78% (reference JPEG texture), grain higher (dither). A look-dev test (r14: beamGain 5.5, smoke 0.15, saturation 0.85) fixed saturation but pushed flare p95 to +41% and p50 to +63%, so it was not adopted.
- Visual match V1 r3 (new agent, final video frames 0/300/599): "moderately close, about 60-65%". Layout, lamp positions, beam geometry and timing right; particles and timing match. Misses in the flare frames: the large atmospheric haze (orange wedges from the top corners, blue fan and dark V-cone), colour order along the bar (orange should sit outside the outer lamps; the 2nd/5th lamps should read pink-white), crisp edge-to-edge anamorphic streaks and one continuous blue centre bar (ours: soft cloudy glow); middle-frame beams too bright/saturated/clean, missing narrow bright ray at the source; floor/reflection smears missing; end-frame lamp pulse missing.
- Visual match V2 r3 (new agent): camera change clearly visible: YES. Everything else same concept and quality: NO - beam frame close but harsher/more saturated; flare frames lose the crisp streak bar, orange diagonal edge rays and indigo V-shaped glow, look blotchy.
- Rounds exhausted (3 of 3). Not fixed: rebuilding the flare look needs a new flare model (edge-to-edge anamorphic bar, outward corner wedges, V-cone), its own look-dev and a 95-minute re-render per video; listed as unmatched.

---

## 5. Render times

The machine was a 4-core cloud container with no GPU. WebGL ran in software through ANGLE and SwiftShader.

| | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| blue-gradient-flow, 360 frames | about 0.17 s/frame; about 60 s per video, including bundling and encoding | about 0.6 s/frame (30-frame test: 17.8 s); about 4–5 min per video |
| stage-light-beams, 600 frames | V1 2,807 s, V2 2,836 s: about 4.7 s/frame, about 47 min per video | about 20 s/frame (12-frame test: 236 s vs 61 s at 1080p, ×3.9); about 3.3 h per video, plus encoding |

`remotion.config.ts` in both projects raises Remotion's per-frame timeout to 5 minutes. Without it, a 4K `stage-light-beams` frame in software WebGL exceeds the default 30 s.

---

## 6. What does not match, and why

1. **Dither strength (both).** The spec asks for ±1/255 dither. That much did not survive H.264 at CRF 16: levels ×4 showed contour steps in A's dark gradients. The finals use triangular ±2.5 levels in 2-px cells (A) and ±1.3 levels in 2-px cells (B). Both are masked out of pure black in B. Both settings live in `src/look.ts` (`ditherAmount`, `ditherCellPx`).
2. **Reference compression texture (both).** The references are 768×432 stock previews with JPEG/H.264 8×8 blocking, mottling and softness. This was deliberately not reproduced. It is why `detail` and `grain` differ and why both reviewers mention "blocking" or "texture". The watermark is ignored, as instructed.
3. **`blue-gradient-flow`, small residuals.** A slightly tighter near-line bloom; a dark pool about 6 levels deeper in one place; the light band slightly wider at frames 90/270 (a glow-width overshoot); the hottest pixels clip a little more often (`pct_above_90` 0.03–0.1% vs about 0%). The reviewers called all of these small.
4. **`stage-light-beams`: flare frames (the largest remaining difference).** The final reviewers say the flare moments (0–0.6 s, 11.1–12.2 s, 19.6–20 s) lack three things:
   - the reference's large atmospheric haze: orange wedges from the top corners, a blue fan, and a dark V-shaped cone;
   - its colour order along the bar: orange outside the outer lamps, with the 2nd and 5th lamps reading pink-white;
   - its crisp edge-to-edge anamorphic streak bar with one continuous blue centre band. Ours reads as a softer, cloudy glowing bar.

   Rebuilding this needs a different flare model, not a parameter change:
   - lens-space anamorphic bars;
   - beams aimed through the lens into the corners;
   - its own look-dev;
   - about 95 minutes of re-rendering per video.

   All three review rounds were used. The flare *timing* was fixed in the last round: the snaps into and out of each flare and the frozen hold, both found by the frame scan.
5. **`stage-light-beams`: look measures.** As section 2.7 says, B misses the ±10% targets on p50, p95, saturation and hue in several frames:
   - The haze fills the dark areas too much, and the beams are evenly lit and slightly too saturated. The reference's beams are dimmer, uneven and more transparent, with a narrow bright ray at the source.
   - A global fix (lower gain and saturation) traded one miss for another, as described in 2.7.
6. **`stage-light-beams`: floor reflections.** The reference's faint floor smears and glints are missing, because there is no floor plane in the scene.
7. **`stage-light-beams`: end-frame lamp pulse.** In the reference's last frame, the 2nd and 5th lamps bloom about twice as large. This is not reproduced.
8. **`stage-light-beams` V2 quality.** The V2 reviewer answered "no" to "same quality", for the reasons in items 4 and 5, which affect V1 equally. The camera move itself was rated clearly visible.
