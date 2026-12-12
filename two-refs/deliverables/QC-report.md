# QC report: two references → four videos (Remotion)

Both references are watermarked stock clips; the watermark was ignored and masked out of every measurement. All videos are 1080p renders (`--scale=0.5`) of 3840×2160 compositions at 30 fps.

## 1. Step 2 analysis

### Reference A → `spectrum-dots`

- **Duration:** 768×432, 20.000 s = **600 frames** at 30 fps (difference 0).
- **2D or 3D:** 2D. A flat dotted graphic on black with no depth, parallax or lighting. Done as a WebGL 2 fragment shader (analytic dots, so it stays crisp at 4K).
- **Loops:** No (first/last-frame difference 5.3 vs 1.4 between neighbouring frames), so no loop was built.
- **What it shows:** 194 columns (3.96 ref-px pitch) of a teal dotted audio spectrum on pure black `#000000`. A bright thick beaded band rests at y≈238 and is pushed by localized swells and dips, with a faint thin upper trace, short pillars near the band, sparse tall dotted spikes, scattered particles. Energy is strongest in the centre. A hard ×1.33 brightness step at 9.87 s (frame 296) and a drop back at frame 594.
- **Colours sampled:** ≈ `#0a3a3e` → `#2aa6a4` → `#6fdad7` → `#c6fffa`; hue 178–187°, saturation ≈80%.
- **Light, atmosphere, texture:** self-lit dots with a tight halo (no volumetric haze), a faint columnar glow; pure black elsewhere; fine grain and slight compression softness. Measured numbers are in section 2.
- **Version 2 choice: colour palette** (teal → magenta / rose / peach, luminance-matched). The reference is a flat single-hue graphic on black, so a camera change has nothing to act on, and the palette is the one change that is visible at a glance.

### Reference B → `storm-rain`

- **Duration:** 768×432, 30.000 s = **900 frames** (difference 0).
- **2D or 3D:** 2D. Layered procedural cloud field with parallax-free sky and rain overlays, done as a WebGL 2 shader (domain-warped fbm clouds, three depth layers of soft rain streaks).
- **Loops:** No (first/last difference 29 vs 2.7), so no loop was built.
- **What it shows:** dark blue-teal storm clouds (hue ≈203°, saturation 65–70%). Shadows `#00050b`–`#000d15`, mids `#0e1f29`–`#182e3b`, highlights ≈ `#335369`–`#43698a`, a small periwinkle lightning gap at upper left at the start. Mean luminance 39 → 29 over the first 10 s, then back to 43 by 30 s. The right/top of the frame starts as a near-black void. Rain starts at ≈1.5 s, sparse, and builds to a steady fall of soft muted blue-grey streaks.
- **Light, atmosphere, texture:** light comes from behind the clouds (bottom-left at the start, a mist band at right-centre later), soft and cool, no hard rays. Depth is shown as mist between layers. Fine grain and some compression softness.
- **Version 2 choice: camera angle** (15° roll / dutch angle, rain falls along the tilted axis). The blue night palette is what makes it read as a storm, so recolouring would weaken it; a roll keeps the physical look and changes the composition at a glance.

### Technology (both)

WebGL 2 fragment shaders through a small two-pass harness: the scene is drawn to an RGBA16F half-float target, then a post pass applies exposure, soft shoulder, vignette, film grain (integer hash of pixel and frame, gated so pure black stays exactly black) and ±1/255 TPDF dither (never on pure black). No three.js (no 3D camera is needed). No `Math.random`, no external clocks: everything is a function of `useCurrentFrame()` and integer hashes. Remotion 4.0.549, all packages pinned.

## 2. Look table (`scripts/measure-look.py`, reference / mine (difference))

Measured at 5 moments of each final video and the same moments of its reference (5, 27, 50, 73, 95% of the duration). `grain_std` and `detail_lapvar` are content-driven for these references (dot structure, cloud edges) and are reported but not treated as targets. For V2 the measures its change affects are skipped (marked `-`).

### 01-V1-spectrum-dots

| measure | 1.0 s | 5.4 s | 10.0 s | 14.6 s | 19.0 s |
|---|---|---|---|---|---|
| lum_p5 | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) |
| lum_p50 | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) |
| lum_p95 | 12.58 / 11.34 (-10%) | 13.36 / 12.49 (-7%) | 19.25 / 16.53 (-14%) | 18.56 / 16.92 (-9%) | 19.78 / 16.86 (-15%) |
| lum_p99 | 36.42 / 39.55 (+9%) | 36.14 / 41.88 (+16%) | 50.48 / 52.36 (+4%) | 47.80 / 53.06 (+11%) | 48.12 / 51.86 (+8%) |
| mean_lum | 2.18 / 2.00 (-9%) | 2.28 / 2.15 (-6%) | 3.14 / 2.92 (-7%) | 3.06 / 2.98 (-3%) | 3.28 / 2.93 (-11%) |
| mean_sat | 81.77 / 84.79 (+4%) | 82.17 / 84.87 (+3%) | 80.79 / 84.40 (+4%) | 80.20 / 83.91 (+5%) | 80.44 / 84.14 (+5%) |
| hue_mid | 181° / 183° (+2°) | 182° / 183° (+2°) | 183° / 183° (+0°) | 183° / 184° (+0°) | 183° / 184° (+1°) |
| frac_mid | 4.01 / 3.32 (-17%) | 4.41 / 3.68 (-17%) | 5.77 / 5.53 (-4%) | 5.90 / 5.70 (-3%) | 6.75 / 5.65 (-16%) |
| frac_high | 1.03 / 1.15 (+12%) | 1.00 / 1.28 (+27%) | 2.04 / 1.87 (-9%) | 1.83 / 1.90 (+4%) | 1.92 / 1.86 (-3%) |
| contrast_mid | 30.66 / 30.30 (-1%) | 30.35 / 32.59 (+7%) | 42.38 / 42.50 (+0%) | 39.65 / 43.12 (+9%) | 40.21 / 41.99 (+4%) |
| grain_std | 1.95 / 2.33 (+19%) | 2.01 / 2.30 (+14%) | 2.20 / 2.43 (+10%) | 1.88 / 2.30 (+22%) | 2.21 / 2.31 (+5%) |
| detail_lapvar | 95.17 / 63.13 (-34%) | 96.82 / 69.76 (-28%) | 107.53 / 95.48 (-11%) | 99.42 / 97.37 (-2%) | 117.77 / 94.54 (-20%) |

### 02-V2-spectrum-dots

| measure | 1.0 s | 5.4 s | 10.0 s | 14.6 s | 19.0 s |
|---|---|---|---|---|---|
| lum_p5 | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) |
| lum_p50 | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) | 0 / 0 (0%) |
| lum_p95 | 12.58 / 10.51 (-16%) | 13.36 / 11.61 (-13%) | 19.25 / 15.24 (-21%) | 18.56 / 15.58 (-16%) | 19.78 / 15.52 (-22%) |
| lum_p99 | 36.42 / 36.23 (-1%) | 36.14 / 38.50 (+7%) | 50.48 / 47.70 (-6%) | 47.80 / 48.56 (+2%) | 48.12 / 47.35 (-2%) |
| mean_lum | 2.18 / 1.85 (-15%) | 2.28 / 1.99 (-13%) | 3.14 / 2.69 (-14%) | 3.06 / 2.75 (-10%) | 3.28 / 2.70 (-18%) |
| mean_sat | - | - | - | - | - |
| hue_mid | - | - | - | - | - |
| frac_mid | 4.01 / 3.13 (-22%) | 4.41 / 3.45 (-22%) | 5.77 / 5.05 (-13%) | 5.90 / 5.24 (-11%) | 6.75 / 5.18 (-23%) |
| frac_high | 1.03 / 1.01 (-2%) | 1.00 / 1.13 (+12%) | 2.04 / 1.66 (-19%) | 1.83 / 1.70 (-7%) | 1.92 / 1.65 (-14%) |
| contrast_mid | 30.66 / 27.91 (-9%) | 30.35 / 30.00 (-1%) | 42.38 / 38.93 (-8%) | 39.65 / 39.42 (-1%) | 40.21 / 38.58 (-4%) |
| grain_std | 1.95 / 2.13 (+9%) | 2.01 / 2.07 (+3%) | 2.20 / 2.41 (+9%) | 1.88 / 2.29 (+22%) | 2.21 / 2.21 (+0%) |
| detail_lapvar | 95.17 / 52.99 (-44%) | 96.82 / 58.58 (-39%) | 107.53 / 80.43 (-25%) | 99.42 / 82.39 (-17%) | 117.77 / 79.79 (-32%) |

### 03-V1-storm-rain

| measure | 1.5 s | 8.1 s | 15.0 s | 21.9 s | 28.5 s |
|---|---|---|---|---|---|
| lum_p5 | 3.65 / 1.71 (-53%) | 2.33 / 2.89 (+24%) | 1.74 / 3.00 (+72%) | 3.57 / 3.06 (-14%) | 4.18 / 3.84 (-8%) |
| lum_p50 | 12.82 / 11.64 (-9%) | 11.70 / 10.35 (-12%) | 11.02 / 11.13 (+1%) | 12.03 / 12.03 (+0%) | 15.76 / 14.36 (-9%) |
| lum_p95 | 29.33 / 29.75 (+1%) | 20.61 / 23.47 (+14%) | 23.02 / 21.84 (-5%) | 23.81 / 24.25 (+2%) | 27.42 / 28.54 (+4%) |
| lum_p99 | 37.29 / 35.39 (-5%) | 26.33 / 28.57 (+9%) | 27.42 / 24.64 (-10%) | 30.34 / 33.73 (+11%) | 31.85 / 34.24 (+7%) |
| mean_lum | 14.18 / 12.46 (-12%) | 11.60 / 11.35 (-2%) | 11.54 / 11.22 (-3%) | 12.77 / 12.42 (-3%) | 15.73 / 15.67 (-0%) |
| mean_sat | 69.71 / 68.09 (-2%) | 69.48 / 68.38 (-2%) | 69.67 / 67.79 (-3%) | 69.09 / 66.49 (-4%) | 64.93 / 62.47 (-4%) |
| hue_mid | 203° / 205° (+2°) | 203° / 205° (+2°) | 203° / 205° (+2°) | 203° / 205° (+2°) | 204° / 205° (+1°) |
| frac_mid | 50.92 / 45.31 (-11%) | 45.64 / 37.92 (-17%) | 39.68 / 42.35 (+7%) | 48.73 / 47.49 (-3%) | 63.57 / 65.35 (+3%) |
| frac_high | 1.93 / 1.04 (-46%) | 0.03 / 0.01 (-67%) | 0.01 / 0.00 (-100%) | 0.00 / 0.40 (+18914%) | 0.16 / 0.60 (+282%) |
| contrast_mid | 25.65 / 22.26 (-13%) | 17.05 / 15.67 (-8%) | 18.56 / 16.12 (-13%) | 19.93 / 25.20 (+26%) | 19.37 / 22.65 (+17%) |
| grain_std | 0.14 / 0.22 (+63%) | 0.53 / 0.29 (-44%) | 0.46 / 0.35 (-23%) | 0.52 / 0.34 (-35%) | 0.48 / 0.37 (-23%) |
| detail_lapvar | 0.70 / 1.08 (+53%) | 1.93 / 1.23 (-37%) | 2.17 / 1.31 (-40%) | 1.96 / 1.31 (-33%) | 1.80 / 1.43 (-21%) |

### 04-V2-storm-rain

| measure | 1.5 s | 8.1 s | 15.0 s | 21.9 s | 28.5 s |
|---|---|---|---|---|---|
| lum_p5 | 3.65 / 1.41 (-62%) | 2.33 / 1.71 (-26%) | 1.74 / 1.71 (-2%) | 3.57 / 1.71 (-52%) | 4.18 / 2.11 (-50%) |
| lum_p50 | 12.82 / 12.03 (-6%) | 11.70 / 10.69 (-9%) | 11.02 / 11.13 (+1%) | 12.03 / 12.03 (+0%) | 15.76 / 14.16 (-10%) |
| lum_p95 | 29.33 / 29.97 (+2%) | 20.61 / 23.83 (+16%) | 23.02 / 21.78 (-5%) | 23.81 / 24.45 (+3%) | 27.42 / 28.82 (+5%) |
| lum_p99 | 37.29 / 35.89 (-4%) | 26.33 / 28.85 (+10%) | 27.42 / 24.64 (-10%) | 30.34 / 33.73 (+11%) | 31.85 / 34.32 (+8%) |
| mean_lum | 14.18 / 12.54 (-12%) | 11.60 / 11.34 (-2%) | 11.54 / 11.09 (-4%) | 12.77 / 12.20 (-4%) | 15.73 / 15.17 (-4%) |
| mean_sat | - | - | - | - | - |
| hue_mid | - | - | - | - | - |
| frac_mid | - | - | - | - | - |
| frac_high | - | - | - | - | - |
| contrast_mid | - | - | - | - | - |
| grain_std | - | - | - | - | - |
| detail_lapvar | - | - | - | - | - |

**Look-dev stills** (3 key moments per reference, final settings): `lookdev/compare-A-{start,middle,peak}.png` and `lookdev/compare-B-{start,middle,peak}.png` (reference | mine | difference), with the numbers in `lookdev/*_table.txt`. Stills at the final settings, mine vs reference:

- `A_start`: lum_p5 0.00→0.00 (0.0%), lum_p95 12.58→11.70 (-7.0%), lum_p99 36.42→40.23 (10.5%), mean_lum 2.18→2.08 (-4.6%), mean_sat 81.77→82.63 (1.1%), hue_mid 180.8→182.9 (-2.1)
- `A_middle`: lum_p5 0.00→0.00 (0.0%), lum_p95 13.53→12.71 (-6.1%), lum_p99 36.85→41.63 (13.0%), mean_lum 2.27→2.22 (-2.5%), mean_sat 80.77→82.56 (2.2%), hue_mid 181.8→183.0 (-1.1)
- `A_peak`: lum_p5 0.00→0.00 (0.0%), lum_p95 18.60→17.20 (-7.5%), lum_p99 48.02→53.17 (10.7%), mean_lum 3.18→3.05 (-4.2%), mean_sat 79.84→81.82 (2.5%), hue_mid 183.6→183.1 (0.5)
- `B_start`: lum_p5 3.88→2.08 (-46.4%), lum_p95 30.56→31.52 (3.1%), lum_p99 36.67→36.09 (-1.6%), mean_lum 14.64→13.14 (-10.2%), mean_sat 69.13→66.79 (-3.4%), hue_mid 203.5→204.4 (-0.9)
- `B_middle`: lum_p5 1.74→3.40 (94.9%), lum_p95 23.02→22.40 (-2.7%), lum_p99 27.42→25.23 (-8.0%), mean_lum 11.54→11.72 (1.5%), mean_sat 69.67→65.91 (-5.4%), hue_mid 203.1→203.5 (-0.4)
- `B_peak`: lum_p5 4.27→4.52 (5.8%), lum_p95 27.42→29.24 (6.6%), lum_p99 31.91→34.63 (8.5%), mean_lum 15.90→16.48 (3.7%), mean_sat 64.68→60.77 (-6.1%), hue_mid 203.8→203.9 (-0.0)

**Look-over-time verdict.** Spectrum-dots V1 stays within about ±15% on mean luminance, p95 and p99, saturation +4–5%, hue within 3°. Storm-rain V1: mean luminance −12% to 0%, saturation −2…−4%, hue within 2°, p95 within +14%. Out of the ±10% target and left as is: the very dark end of storm-rain (`lum_p5` swings between −53% and +72% across moments because the reference black level moves and mine is smoother), glow-falloff radii, grain and detail measures (content driven), and spectrum-dots V2 luminance (−10…−18%, palette effect). Spectrum-dots `frac_mid` is −17% at some moments.

## 3. Step 8 checks

| # | Check | Result | Measured |
|---|---|---|---|
| 1 | Specs: 1920×1080, h264, yuv420p, 30/1, no audio, frame count | **PASS** (all 4) | 01-V1: 1920×1080 h264 yuv420p 30/1 600 fr, 0 audio; 02-V2: 1920×1080 h264 yuv420p 30/1 600 fr, 0 audio; 03-V1: 1920×1080 h264 yuv420p 30/1 900 fr, 0 audio; 04-V2: 1920×1080 h264 yuv420p 30/1 900 fr, 0 audio |
| 2 | Duration equals reference (±1 frame) | **PASS** (all 4) | 01-V1: 20.000 s vs 20.000 s (Δ 0.000); 02-V2: 20.000 s vs 20.000 s (Δ 0.000); 03-V1: 30.000 s vs 30.000 s (Δ 0.000); 04-V2: 30.000 s vs 30.000 s (Δ 0.000) |
| 3 | Full decode `ffmpeg -v error -f null` | **PASS** (all 4) | no errors |
| 4 | Frame scan: blank, frozen, flicker, jumps | **PASS** | 01-V1: blank 0, frozen 0, max frame-to-frame jump 32.6% at frame 295; 02-V2: blank 0, frozen 0, max frame-to-frame jump 31.1% at frame 295; 03-V1: blank 0, frozen 0, max frame-to-frame jump 0.3% at frame 747; 04-V2: blank 0, frozen 0, max frame-to-frame jump 0.3% at frame 747. The 31–33% jump at frame 295/296 in spectrum-dots is the reference's own brightness step (×1.33) and is intentional. Contact sheets (1 frame per second): `work/verify/*.sheet.png` (not shipped; regenerate with `scripts/verify-video.py`). |
| 5 | Loop | **N/A** | neither reference loops (first/last frame difference far above neighbouring-frame difference), so no loop was built |
| 6 | Determinism: cold-start frame equals the same frame in a multi-frame render, byte for byte | **PASS** | spectrum-dots frame 295 and storm-rain frame 450: `cmp` identical (md5 `7c42d3e9…` and `39fecfed…`), 1920×1080, same flags (`--scale=0.5 --gl=angle --concurrency=1`) |
| 7 | Look over time (5 moments, section 2) | **PARTIAL** | within ±15% on the key luminance and colour measures; exceptions listed in section 2 and section 6 |
| 8 | Banding and artefacts at levels ×4 | **PASS** | gradients and glows smooth, no steps or seams in a frame of each video stretched ×4 (`work/band/*_x4.png`); spectrum-dots keeps 69% of pixels at exactly 0 (pure black); storm-rain background has dither and grain |
| 9 | ZIP test: fresh folder, `npm ci`, render one 4K frame of each composition | **PASS** | both ZIPs extracted to fresh folders, `npm ci` added 337 packages (6–7 s), and `remotion still … --scale=1` produced 3840×2160 PNGs for V1 and V2 of both projects (4–6 s each; mean luminance 6.95, 8.55, 29.0, 28.8: none blank). The only flag outside the README commands was `--browser-executable`, needed here because this sandbox cannot download Remotion's own browser |
| 10 | Visual match by fresh sub-agents (section 4) | **PARTIAL** | the concept, layout, palette, timing and V2 changes are matched; the reviewers still list the residual differences in section 4 |
| 11 | V2 distinctness | **PASS** | side-by-sides `work/s11/A_V1_V2.png` (teal vs magenta, same design) and `work/s11/B_V1_V2.png` (upright vs 15° rolled, same scene) are clearly different at a glance |

## 4. Sub-agent notes and what was changed

Look-dev checks (step 4A, still frames only), three rounds each:

- **spectrum-dots:** round 1 found the bloom too large and the dots too haloed; round 2 and 3 disagreed (wanted it softer and hazier vs crisper), so I compromised and recorded the residual: the reference reads as a soft, grainy dot haze and mine as crisper and slightly more glowing.
- **storm-rain:** round 1 clouds too streaky and crisp; round 2 contrast too low and shadows lifted; round 3 rain too thin and sparse, wanted more haze and grain. Changes made: bigger and softer cloud scale, darker void at upper right, rain onset and density curve, muted rain colour.

Final visual-match checks (step 10, three frames start/middle/end of reference and video):

| Video | Round | Main differences reported | What I changed |
|---|---|---|---|
| 01-V1 spectrum-dots | 1 | band was thin sine lines instead of a thick beaded line; vertical bars far too dense and bright; too many tiny particles; no build-up | rebuilt the shader around one beaded main band with localized swells, short pillars, sparse tall dotted spikes, dim particles, build-up |
| 01-V1 | 2 | solid smooth upper line, dense comb of bars, particles too small/few, bright from the first frame | upper line made faint, dotted and jittery; fewer, dimmer bars; more and smaller particles; band swells reduced; start dimmed |
| 01-V1 | 3 (last) | band slightly flat vs the reference's large undulations; upper trace parallel instead of crossing; bars still a little dense; haze behind the bars; start frame a little too bright; hue slightly bluer | thinned the band to 3 dots, reduced haze and bars, greener teal, start fade-in (all applied before round 3); round 3 findings recorded as residual |
| 02-V2 spectrum-dots | 1 | palette change clearly visible; shared V1 residuals; magenta glow looked hotter and heavier | dimmed the palette |
| 02-V2 | 2 | after dimming, V2 was 24–31% darker than V1 by luminance | restored the luminance-matched ramp and only softened the white-hot top (`#fff1d4` → `#ffe3c6`) |
| 02-V2 | 3 | palette change clearly visible = yes; everything else: same concept, V1 residuals (glow, density, flatter build-up) | none further |
| 03-V1 storm-rain | 1 | rain too crisp/bright and too dense at the end; clouds smooth and blobby; lifted lower tones; bright lightning glow in the wrong place and shape | softer, dimmer and thinner rain (`rainGain` 0.27 → 0.2, wider sigma, end density 1.0 → 0.8); periwinkle lightning moved to an additive hot spot at upper left |
| 03-V1 | 2 | clouds smooth with no torn fine detail; darks lifted vs the reference; and (contradicting round 1) rain slightly sparser and lighter | **stopped here**: the notes now flip between rounds and further changes would only trade one against the other. Logged as residual |
| 04-V2 storm-rain | 1 and 2 | roll clearly visible = yes (rain slants about 15°, cloud bands tilt); everything else: same concept, V1 residuals | none further |

## 5. Render times

| Project | 1080p (measured, this sandbox, software WebGL, `--concurrency=1`) | 4K estimate (≈4× pixels) |
|---|---|---|
| spectrum-dots | 0.63 s/frame; V1 372 s, V2 379 s (600 frames) | ≈2.5 s/frame, ≈0.4 h per composition |
| storm-rain | 1.06 s/frame; V1 934 s, V2 968 s (900 frames) | ≈4.2 s/frame, ≈1.1 h per composition |

A single 4K frame took 4–6 s in the ZIP test, including browser start-up; on a machine with a GPU, 4K will be much faster than the estimate above.

## 6. Anything that could not be matched, and why

- **Neither reference loops**, so no loop was built (step 5 applies only to looping references).
- **Spectrum-dots:** reviewers still report the reference as a thinner, crisper, sparser dotted line with a calmer dim start and a more irregular, higher-amplitude spine, and mine as a little denser and glowier with a slightly flatter build-up. The reference's tangled, crossing secondary trace is only approximated. The reviewers' notes contradicted each other between rounds, so I stopped after three rounds.
- **Storm-rain:** the reference clouds are photographed, with torn wispy edges and fine turbulence; mine are procedural domain-warped fbm, which stays smoother and more band-like. Reviewers also keep seeing the darks as slightly lifted. Rain is a judgement call: round 1 said too heavy, round 2 said too light. The lightning gap at upper left is matched in colour but is a soft blob rather than a ragged cloud break. `lum_p5` (black level) is off by up to +72% / −62% at single moments.
- **Spectrum-dots V2 luminance** is 10–18% under the reference (the magenta ramp reads darker than teal at equal intensity); I kept the luminance-matched ramp rather than boosting it, because boosting made the glow read hotter.
- **Software-GL render quirk:** in this sandbox, parallel rendering sometimes captured half-drawn (dark) frames. All final videos were rendered with `--concurrency=1` and pass the blank/dark frame scan; the READMEs document this. Remotion's own browser could not be downloaded here, so every render used `--browser-executable=/opt/pw-browsers/chromium`; on a normal machine drop that flag.
- **Measures that are content-driven** (`glow_r50/r25`, `grain_std`, `detail_lapvar`, vignette ratio) can't be matched to ±10% for these references without matching the content pixel by pixel; they are reported in the look-dev tables.
