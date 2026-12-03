# QC report: two references → four videos

| # | File | Composition (4K source) | Frames | What it is |
|---|---|---|---|---|
| 1 | `deliverables/01-V1-plexus-wave.mp4` | `V1-plexus-wave` | 390 | Match of reference A (istockphoto-2285888346) |
| 2 | `deliverables/02-V2-plexus-wave.mp4` | `V2-plexus-wave` | 390 | A with one change: **camera movement** (forward fly-over) |
| 3 | `deliverables/03-V1-graph-paper.mp4` | `V1-graph-paper` | 342 | Match of reference B (istockphoto-2277798710) |
| 4 | `deliverables/04-V2-graph-paper.mp4` | `V2-graph-paper` | 342 | B with one change: **palette** (blueprint stock) |
| 5 | `deliverables/plexus-wave-project.zip`, `deliverables/graph-paper-project.zip` | both 4K compositions, source, lockfile, config, README | | |

All four videos are 1920×1080, H.264, yuv420p, exactly 30/1 fps, with no audio. They were rendered from 3840×2160 compositions at `--scale=0.5`; the renderer draws natively at the output size.
The short names were chosen here because the brief left the name placeholders empty.

---

## 1. Reference analysis (step 2)

### A: `plexus-wave` (istockphoto-2285888346)

| Item | Finding |
|---|---|
| Source | 768×432 H.264 preview, 29.97 fps, 390 frames, **13.013 s**, no audio |
| Target | round(13.013 × 30) = **390 frames** = 13.000 s (difference 0.013 s, under 0.033 s ✓) |
| 2D or 3D | **3D**: a dotted terrain sheet seen at a grazing angle, with a floating plexus network and a strong lens depth of field |
| Loop | **Yes.** The first and last frames match. The surface breathes in place and the camera is static. |
| Elements | A fine dot lattice forming a rolling sheet (violet to lavender, pink glints). Plexus nodes in cyan (`#22b4ff`) and magenta (`#ff2fc0`), joined by thin lavender-white lines (`#d6ccff`). Out-of-focus nodes as bokeh discs. A background gradient from plum top-left (`#3a0050`) to royal blue bottom-right (`#0c1e88`). |
| Colour | Mean `#452a97`. p50 luminance about 0.17, saturation 0.78. Hues: shadows 264°, mids 248°, highlights 254°. |
| Motion beats | No cuts or events. A slow, continuous undulation of the sheet, with the network drifting with it. The loop is one full cycle. |
| Light, atmosphere, texture | Emissive only, with a filmic highlight roll-off, soft bloom and violet haze. Shallow depth of field: a sharp diagonal band, with the near and far parts heavily blurred. Vignette (corner/centre 0.28–0.43). No visible film grain (the reference's Laplacian detail includes the watermark). |
| Technology | three.js 0.178 used **directly** (WebGL 2, `--gl=angle`), with custom GLSL. React Three Fiber was not used because its multi-pass render loop needs `useFrame`, which the brief rules out. Each frame renders synchronously in `useLayoutEffect` keyed on `useCurrentFrame()`, behind `useDelayRender`. Depth of field is done by scatter: every dot, node and line is drawn with its own circle of confusion. Rendering uses half-float targets, bloom, ACES, and ±1/255 dither. |
| V2 change | **Camera movement:** a forward fly-over. The terrain repeats exactly in depth, so the camera advances one period per loop and V2 still loops seamlessly. A slow, static, breathing shot gives the clearest single change through motion, while palette, light and design stay identical. A palette change would be weaker here, because the piece is defined by its violet glow. |

### B: `graph-paper` (istockphoto-2277798710)

| Item | Finding |
|---|---|
| Source | 768×432 H.264 preview, 25 fps, 285 frames, **11.413 s**. Its audio track is silent (about −91 dB), so no audio was added. |
| Target | round(11.413 × 30) = **342 frames** = 11.400 s (difference 0.013 s ✓) |
| 2D or 3D | **2D**: a flat, full-frame sheet of square-grid paper |
| Loop | **Yes.** It is a stop-motion "boil": 12 photographed drawings of the sheet held for about 0.19 s each (60 holds per loop, so 5 full cycles). The last hold flows into the first. |
| Elements | Warm off-white paper (`#dedcdb`) with a faint grey grid: pitch 15.55 px at 768 (77.75 px at 4K), vertical lines stronger than horizontal. A soft uneven light wash, cloudy mottling, fibres, a little grain, rare dust specks, and a thin dark strip along the bottom edge. |
| Colour | Mean `#dcdada`. p50 luminance 0.86, saturation 0.013. Hue drifts from cool lavender in darker patches to warm cream in the brightest areas. |
| Motion beats | Each drawing shifts the sheet by a few px, changes exposure by up to ±4 levels and re-rolls the grain. There are no other events. |
| Light, atmosphere, texture | Flat front light with a measured 9×12 light wash. No glow, haze or vignette (corner/centre 0.99). Grain std 1.3–2.0 levels. |
| Technology | A single WebGL 2 fragment shader on a raw `webgl2` canvas (no three.js needed). The drawing index is a pure function of the frame (hold boundaries at `round(i·342/60)`), with per-drawing jitter and exposure from a seeded `mulberry32`. |
| V2 change | **Palette:** blueprint paper (deep blue `#1f4f8e` with light lines). The shot is a static flat sheet, so a camera angle or move would turn it into a different shot and fight the boil. Changing the paper stock keeps every timing and texture decision while being unmistakable at a glance. |

---

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow) measures:
- luminance percentiles, and % of pixels above 90% and below 5%;
- saturation, and the hue of shadows, mids and highlights;
- glow falloff radii, and haze contrast by thirds;
- grain (the flattest patch), Laplacian detail and high-frequency energy;
- vignette, and mean colour.

Every image is compared at the reference's 768×432. ✗ marks a measure outside ±10% or ±10°.
Look settings live in each project's `src/look.ts`; colours, counts and timings live in `src/config.ts`.

### A: final look-dev table (start 0.5 s, middle 6.5 s, peak 9.0 s)

![A look-dev](plexus-wave/lookdev/lookdev-stack.png)

Compare images (ref | ours | diff ×3): `plexus-wave/lookdev/compare-start.png`, `compare-middle.png`, `compare-peak.png`.

| Measure | start ref | start ours | diff | middle ref | middle ours | diff | peak ref | peak ours | diff |
|---|---|---|---|---|---|---|---|---|---|
| lum_p1 | 0.066 | 0.054 | -18% ✗ | 0.066 | 0.054 | -18% ✗ | 0.066 | 0.053 | -19% ✗ |
| lum_p5 | 0.067 | 0.068 | +0% | 0.067 | 0.067 | +0% | 0.067 | 0.067 | -1% |
| lum_p50 | 0.178 | 0.187 | +5% | 0.172 | 0.202 | +17% ✗ | 0.166 | 0.201 | +21% ✗ |
| lum_p95 | 0.589 | 0.639 | +8% | 0.582 | 0.527 | -9% | 0.567 | 0.486 | -14% ✗ |
| lum_p99 | 0.796 | 0.814 | +2% | 0.809 | 0.715 | -12% ✗ | 0.825 | 0.724 | -12% ✗ |
| pct_above_90 | 0.269 | 0.145 | -46% ✗ | 0.310 | 0.044 | -86% ✗ | 0.388 | 0.047 | -88% ✗ |
| pct_below_5 | 0.085 | 0.293 | +244% ✗ | 0.036 | 0.294 | +720% ✗ | 0.022 | 0.291 | +1203% ✗ |
| mean_saturation | 0.784 | 0.744 | -5% | 0.782 | 0.761 | -3% | 0.788 | 0.764 | -3% |
| hue_shadows | 264.7 | 260.2 | -4.4° | 264.3 | 261.6 | -2.7° | 263.9 | 260.3 | -3.7° |
| hue_mids | 248.2 | 251.2 | +3.1° | 247.4 | 251.4 | +4.0° | 248.1 | 253.4 | +5.2° |
| hue_highlights | 253.5 | 259.5 | +6.0° | 255.4 | 257.2 | +1.9° | 254.3 | 255.7 | +1.4° |
| glow_r50_px | 9.000 | 15.0 | +67% ✗ | 9.000 | 4.000 | -56% ✗ | 14.0 | 4.000 | -71% ✗ |
| glow_r25_px | 28.0 | 43.0 | +54% ✗ | 59.0 | 9.000 | -85% ✗ | 50.0 | 19.0 | -62% ✗ |
| glow_r10_px | 83.0 | 182.0 | +119% ✗ | 127.0 | 105.0 | -17% ✗ | 104.0 | 142.0 | +37% ✗ |
| contrast_top | 0.446 | 0.647 | +45% ✗ | 0.532 | 0.409 | -23% ✗ | 0.334 | 0.351 | +5% |
| contrast_mid | 0.602 | 0.564 | -6% | 0.557 | 0.511 | -8% | 0.617 | 0.430 | -30% ✗ |
| contrast_bottom | 0.347 | 0.400 | +15% ✗ | 0.393 | 0.398 | +1% | 0.439 | 0.430 | -2% |
| detail_laplacian_var | 190.9 | 110.8 | -42% ✗ | 129.6 | 178.9 | +38% ✗ | 146.6 | 83.5 | -43% ✗ |
| grain_std | 0.000 | 0.667 | n/a | 0.000 | 0.617 | n/a | 0.000 | 0.657 | n/a |
| highfreq_energy | 37.4 | 19.1 | -49% ✗ | 29.0 | 33.3 | +15% ✗ | 31.6 | 16.4 | -48% ✗ |
| vignette_corner_centre | 0.432 | 0.418 | -3% | 0.384 | 0.479 | +25% ✗ | 0.275 | 0.385 | +40% ✗ |
| mean_rgb_hex | #452a97 | #4d309e |  | #452a97 | #4a2c9f |  | #432995 | #492b9b |  |

### B: final look-dev table (start 0.5 s, middle 5.7 s, darkest drawing 1.8 s)

![B look-dev](graph-paper/lookdev/lookdev-stack.png)

Compare images: `graph-paper/lookdev/compare-start.png`, `compare-middle.png`, `compare-peak.png`.

| Measure | start ref | start ours | diff | middle ref | middle ours | diff | peak ref | peak ours | diff |
|---|---|---|---|---|---|---|---|---|---|
| lum_p1 | 0.823 | 0.826 | +0% | 0.827 | 0.830 | +0% | 0.809 | 0.813 | +1% |
| lum_p5 | 0.837 | 0.841 | +0% | 0.841 | 0.845 | +0% | 0.820 | 0.829 | +1% |
| lum_p50 | 0.860 | 0.864 | +1% | 0.867 | 0.868 | +0% | 0.847 | 0.853 | +1% |
| lum_p95 | 0.874 | 0.879 | +1% | 0.882 | 0.884 | +0% | 0.865 | 0.868 | +0% |
| lum_p99 | 0.880 | 0.883 | +0% | 0.891 | 0.890 | -0% | 0.871 | 0.872 | +0% |
| pct_above_90 | 0.013 | 0.000 | -100% ✗ | 0.127 | 0.002 | -98% ✗ | 0.000 | 0.000 | -100% ✗ |
| pct_below_5 | 0.000 | 0.000 | n/a | 0.000 | 0.000 | n/a | 0.000 | 0.000 | n/a |
| mean_saturation | 0.013 | 0.013 | +2% | 0.012 | 0.013 | +15% ✗ | 0.014 | 0.014 | +0% |
| hue_shadows | 328.5 | 9.205 | +40.7° ✗ | 16.2 | 9.282 | -6.9° | 5.406 | 7.801 | +2.4° |
| hue_mids | 0.277 | 17.0 | +16.7° ✗ | 27.9 | 17.0 | -10.9° ✗ | 30.3 | 15.9 | -14.4° ✗ |
| hue_highlights | 36.9 | 32.1 | -4.8° | 37.0 | 33.1 | -4.0° | 38.9 | 31.1 | -7.8° |
| glow_r50_px | 5.000 | 9.000 | +80% ✗ | 5.000 | 8.000 | +60% ✗ | 7.000 | 8.000 | +14% ✗ |
| glow_r25_px | 12.0 | 100.0 | +733% ✗ | 11.0 | 155.0 | +1309% ✗ | 17.0 | 113.0 | +565% ✗ |
| glow_r10_px | 20.0 | 143.0 | +615% ✗ | 23.0 | 155.0 | +574% ✗ | 20.0 | 155.0 | +675% ✗ |
| contrast_top | 0.038 | 0.038 | +1% | 0.041 | 0.039 | -4% | 0.041 | 0.039 | -7% |
| contrast_mid | 0.037 | 0.035 | -6% | 0.045 | 0.038 | -14% ✗ | 0.044 | 0.038 | -13% ✗ |
| contrast_bottom | 0.037 | 0.038 | +2% | 0.039 | 0.039 | -1% | 0.046 | 0.039 | -15% ✗ |
| detail_laplacian_var | 2.725 | 2.002 | -27% ✗ | 3.491 | 2.006 | -43% ✗ | 3.469 | 2.008 | -42% ✗ |
| grain_std | 1.338 | 1.385 | +3% | 1.936 | 1.205 | -38% ✗ | 1.859 | 1.041 | -44% ✗ |
| highfreq_energy | 1.071 | 1.029 | -4% | 1.302 | 1.027 | -21% ✗ | 1.333 | 1.029 | -23% ✗ |
| vignette_corner_centre | 0.994 | 1.000 | +1% | 0.992 | 1.003 | +1% | 0.991 | 1.007 | +2% |
| mean_rgb_hex | #dcdada | #dedcdb |  | #dddcdb | #dfdddc |  | #d8d7d6 | #dbd9d8 |  |

### Look checks by fresh sub-agents (3 rounds each, a new agent every round)

**A**
1. **Round 1.** Reference cooler and more saturated; nodes vivid cyan and pink; stronger depth of field; thinner lines; finer dots; fewer background bokeh; coloured veils.
   → Fixes: hue rebalanced, nodes saturated, aperture up, lines thinned, dot size down, distant nodes thinned.
2. **Round 2.** Mesh should be saturated magenta-violet with pink sparkle; glowing purple veils; deeper shadows; smaller, fewer bokeh; slight grain; violet glow at lower left.
   → Fixes: bloom tint, sparkle colour, shade floor, bokeh size cap, grain, background glow, hue re-centred.
3. **Round 3.** Ours brighter, hazier and pinker; weaker crest highlight; bokeh too large with white cores; lines too thick; vignette too weak.
   → Fixes: bloom down, palette bluer, crest sparkle, node core and bokeh cap reduced, thinner lines, vignette, grain, exposure re-balanced against the metrics.

**B**
1. **Round 1.** Ours too grainy; lines too dark and broken; too little cloudy mottling; no split-tone (lavender darks, cream lights).
   → Fixes: grain down, lines lighter with fewer breaks, large mottling up, split tone added.
2. **Round 2.** Lines too dark and soft; still too grainy; too few cloudy blotches, which should change per drawing; cool centre to warm right missing; lines should be slightly bluish.
   → Fixes: paler, crisper lines; wash wobble per drawing; temperature gradient; bluish-grey ink.
3. **Round 3.** **Hard-edged panels** in the light, a real bug: smoothstep interpolation of the wash table left plateaus. Also: mottling should be 50–150 px; too grainy; lines slightly too faint; split tone weak.
   → Fixes: **cubic B-spline wash**, mid-scale mottle, dust specks, grain down, lines up, split tone. A contrast-stretched ×8 check confirmed no panels.

---

## 3. Verification (step 8)

### Technical checks per video

`scripts/verify.py` checks specs, duration, a full decode, a frame scan (blank, frozen and flicker), the loop seam inside the video, banding and V1/V2 distinctness.
`scripts/loopcheck.sh` checks that frame N equals frame 0. `scripts/determinism.sh` checks that a cold still matches the warm frame inside a sequence render.

#### 01-V1-plexus-wave
| Check | Result | Measured |
|---|---|---|
| resolution 1920x1080 | PASS | 1920x1080 |
| codec h264 | PASS | h264 |
| pixel format yuv420p | PASS | yuv420p |
| frame rate 30/1 | PASS | 30/1 |
| frame count 390 | PASS | 390 |
| no audio stream | PASS | 0 audio streams |
| duration within 1 frame of reference | PASS | 13.000s vs ref 13.013s (diff -0.013s) |
| full decode, no errors | PASS | clean |
| no blank frames | PASS | 0 frames with std<1 |
| no frozen runs (longest identical run <= 1) | PASS | longest run 1 frames |
| no flicker (mean-luma jump <= 1.5x reference p99.5) | PASS | max jump 0.21 levels, limit 2.00 (ref max 0.54) |
| loop seam (last->first diff no larger than a normal frame step) | PASS | seam 3.670, neighbour median 3.014, p95 3.921, max 4.142 |
| banding: no empty levels inside p0.5-p99.5 | PASS | 0 empty levels in 0..206; flat-pixel share 0.32 |
| V1 and V2 distinct at a glance (mean diff > 8 levels) | PASS | mean abs diff 22.7 levels |

#### 02-V2-plexus-wave
| Check | Result | Measured |
|---|---|---|
| resolution 1920x1080 | PASS | 1920x1080 |
| codec h264 | PASS | h264 |
| pixel format yuv420p | PASS | yuv420p |
| frame rate 30/1 | PASS | 30/1 |
| frame count 390 | PASS | 390 |
| no audio stream | PASS | 0 audio streams |
| duration within 1 frame of reference | PASS | 13.000s vs ref 13.013s (diff -0.013s) |
| full decode, no errors | PASS | clean |
| no blank frames | PASS | 0 frames with std<1 |
| no frozen runs (longest identical run <= 1) | PASS | longest run 1 frames |
| no flicker (mean-luma jump <= 1.5x reference p99.5) | PASS | max jump 0.45 levels, limit 2.00 (ref max 0.54) |
| loop seam (last->first diff no larger than a normal frame step) | PASS | seam 6.211, neighbour median 5.860, p95 6.729, max 6.987 |
| banding: no empty levels inside p0.5-p99.5 | PASS | 0 empty levels in 0..192; flat-pixel share 0.37 |
| V1 and V2 distinct at a glance (mean diff > 8 levels) | PASS | mean abs diff 22.7 levels |

#### 03-V1-graph-paper (holds of 5–6 identical frames are the boil, matching the reference)
| Check | Result | Measured |
|---|---|---|
| resolution 1920x1080 | PASS | 1920x1080 |
| codec h264 | PASS | h264 |
| pixel format yuv420p | PASS | yuv420p |
| frame rate 30/1 | PASS | 30/1 |
| frame count 342 | PASS | 342 |
| no audio stream | PASS | 0 audio streams |
| duration within 1 frame of reference | PASS | 11.400s vs ref 11.413s (diff -0.013s) |
| full decode, no errors | PASS | clean |
| no blank frames | PASS | 0 frames with std<1 |
| no frozen runs (longest identical run <= 6) | PASS | longest run 6 frames |
| no flicker (mean-luma jump <= 1.5x reference p99.5) | PASS | max jump 4.46 levels, limit 5.70 (ref max 3.87) |
| loop seam (last->first diff no larger than a normal frame step) | PASS | seam 4.432, neighbour median 0.015, p95 1.739, max 4.456 |
| banding: no empty levels inside p0.5-p99.5 | PASS | 0 empty levels in 208..228; flat-pixel share 0.39 |
| V1 and V2 distinct at a glance (mean diff > 8 levels) | PASS | mean abs diff 133.7 levels |

#### 04-V2-graph-paper
| Check | Result | Measured |
|---|---|---|
| resolution 1920x1080 | PASS | 1920x1080 |
| codec h264 | PASS | h264 |
| pixel format yuv420p | PASS | yuv420p |
| frame rate 30/1 | PASS | 30/1 |
| frame count 342 | PASS | 342 |
| no audio stream | PASS | 0 audio streams |
| duration within 1 frame of reference | PASS | 11.400s vs ref 11.413s (diff -0.013s) |
| full decode, no errors | PASS | clean |
| no blank frames | PASS | 0 frames with std<1 |
| no frozen runs (longest identical run <= 6) | PASS | longest run 6 frames |
| no flicker (mean-luma jump <= 1.5x reference p99.5) | PASS | max jump 4.52 levels, limit 5.70 (ref max 3.87) |
| loop seam (last->first diff no larger than a normal frame step) | PASS | seam 4.484, neighbour median 0.019, p95 1.683, max 4.524 |
| banding: no empty levels inside p0.5-p99.5 | PASS | 0 empty levels in 74..94; flat-pixel share 0.41 |
| V1 and V2 distinct at a glance (mean diff > 8 levels) | PASS | mean abs diff 134.2 levels |

#### Loop (frame N vs frame 0) and determinism (cold middle frame vs the same frame rendered warm)

| Composition | Loop: frame N = frame 0 | Determinism: cold = warm (byte for byte) |
|---|---|---|
| `V1-plexus-wave` | PASS (max diff 0, 0 px differ) | PASS: frame 195, max diff 0, 0 px differ |
| `V2-plexus-wave` | PASS (max diff 0, 0 px differ) | PASS: frame 195, max diff 0, 0 px differ |
| `V1-graph-paper` | PASS (max diff 0, 0 px differ) | PASS: frame 171, max diff 0, 0 px differ |
| `V2-graph-paper` | PASS (max diff 0, 0 px differ) | PASS: frame 171, max diff 0, 0 px differ |

The loop test renders frame N through `frameOverride`. The component wraps the frame by the loop length, so that frame is exact by construction.
The content was built to be periodic as well: whole wave cycles, the terrain repeating in depth for the V2 fly-over, and 60 holds of 12 drawings. The **seam check inside the encoded video** confirms this independently: the step from the last frame to the first is no larger than an ordinary frame-to-frame step (see each table).

Contact sheets at 1 frame per second: `qc/<video>-contact.png`. Banding views (levels ×4): `qc/<video>-banding-x4.png`.

### Look over time: 5 frames of each final vs the same moments of its reference

Format: reference → ours (diff); * marks a measure outside ±10% or ±10°. For V2, hue and saturation are left out on B because the palette is the intended change. For A V2 the camera move changes the framing, so its numbers are given for reference only.

#### 01-V1-plexus-wave
| t (s) | lum_p5 | lum_p50 | lum_p95 | pct_above_90 | mean_saturation | hue_mids | contrast_mid | detail_laplacian_var | grain_std | vignette_corner_centre |
|---|---|---|---|---|---|---|---|---|---|---|
| 0.3 | 0.067 → 0.064 (-6%) | 0.181 → 0.182 (+0%) | 0.581 → 0.630 (+8%) | 0.236 → 0.110 (-53%*) | 0.783 → 0.750 (-4%) | 248.5 → 250.9 (+2.4°) | 0.586 → 0.566 (-3%) | 163.5 → 93.5 (-43%*) | 0.000 → 0.081 (n/a) | 0.420 → 0.401 (-5%) |
| 2.9 | 0.067 → 0.063 (-7%) | 0.160 → 0.181 (+13%*) | 0.562 → 0.609 (+8%) | 0.354 → 0.077 (-78%*) | 0.791 → 0.762 (-4%) | 246.8 → 251.0 (+4.2°) | 0.559 → 0.557 (-0%) | 180.8 → 198.0 (+10%) | 0.000 → 0.146 (n/a) | 0.406 → 0.433 (+7%) |
| 5.5 | 0.067 → 0.063 (-7%) | 0.175 → 0.184 (+5%) | 0.565 → 0.550 (-3%) | 0.329 → 0.041 (-87%*) | 0.783 → 0.767 (-2%) | 247.4 → 250.5 (+3.1°) | 0.554 → 0.539 (-3%) | 137.3 → 207.0 (+51%*) | 0.000 → 0.115 (n/a) | 0.456 → 0.450 (-1%) |
| 8.1 | 0.067 → 0.063 (-7%) | 0.164 → 0.209 (+27%*) | 0.607 → 0.477 (-21%*) | 0.359 → 0.029 (-92%*) | 0.787 → 0.766 (-3%) | 247.3 → 253.1 (+5.8°) | 0.607 → 0.425 (-30%*) | 175.9 → 117.9 (-33%*) | 0.000 → 0.170 (n/a) | 0.284 → 0.493 (+73%*) |
| 10.7 | 0.067 → 0.063 (-7%) | 0.158 → 0.185 (+17%*) | 0.570 → 0.539 (-5%) | 0.593 → 0.045 (-92%*) | 0.785 → 0.757 (-4%) | 247.3 → 251.7 (+4.4°) | 0.651 → 0.518 (-20%*) | 144.2 → 61.3 (-58%*) | 0.000 → 0.131 (n/a) | 0.392 → 0.420 (+7%) |

#### 02-V2-plexus-wave (moving camera: framing differs by design)
| t (s) | lum_p5 | lum_p50 | lum_p95 | pct_above_90 | mean_saturation | hue_mids | contrast_mid | detail_laplacian_var | grain_std | vignette_corner_centre |
|---|---|---|---|---|---|---|---|---|---|---|
| 0.3 | 0.067 → 0.063 (-7%) | 0.181 → 0.176 (-3%) | 0.581 → 0.627 (+8%) | 0.236 → 0.116 (-51%*) | 0.783 → 0.753 (-4%) | 248.5 → 251.1 (+2.6°) | 0.586 → 0.570 (-3%) | 163.5 → 85.9 (-47%*) | 0.000 → 0.081 (n/a) | 0.420 → 0.426 (+1%) |
| 2.9 | 0.067 → 0.063 (-7%) | 0.160 → 0.156 (-2%) | 0.562 → 0.487 (-13%*) | 0.354 → 0.064 (-82%*) | 0.791 → 0.790 (-0%) | 246.8 → 252.4 (+5.6°) | 0.559 → 0.450 (-19%*) | 180.8 → 48.2 (-73%*) | 0.000 → 0.110 (n/a) | 0.406 → 0.540 (+33%*) |
| 5.5 | 0.067 → 0.064 (-6%) | 0.175 → 0.145 (-17%*) | 0.565 → 0.345 (-39%*) | 0.329 → 0.017 (-95%*) | 0.783 → 0.835 (+7%) | 247.4 → 251.3 (+3.9°) | 0.554 → 0.257 (-54%*) | 137.3 → 74.6 (-46%*) | 0.000 → 0.167 (n/a) | 0.456 → 0.561 (+23%*) |
| 8.1 | 0.067 → 0.064 (-5%) | 0.164 → 0.151 (-8%) | 0.607 → 0.371 (-39%*) | 0.359 → 0.014 (-96%*) | 0.787 → 0.825 (+5%) | 247.3 → 251.6 (+4.3°) | 0.607 → 0.340 (-44%*) | 175.9 → 79.5 (-55%*) | 0.000 → 0.161 (n/a) | 0.284 → 0.633 (+123%*) |
| 10.7 | 0.067 → 0.063 (-6%) | 0.158 → 0.171 (+8%) | 0.570 → 0.597 (+5%) | 0.593 → 0.053 (-91%*) | 0.785 → 0.775 (-1%) | 247.3 → 250.3 (+3.0°) | 0.651 → 0.587 (-10%) | 144.2 → 206.1 (+43%*) | 0.000 → 0.116 (n/a) | 0.392 → 0.402 (+2%) |

#### 03-V1-graph-paper
| t (s) | lum_p5 | lum_p50 | lum_p95 | pct_above_90 | mean_saturation | hue_mids | contrast_mid | detail_laplacian_var | grain_std | vignette_corner_centre |
|---|---|---|---|---|---|---|---|---|---|---|
| 0.3 | 0.839 → 0.833 (-1%) | 0.861 → 0.858 (-0%) | 0.872 → 0.875 (+0%) | 0.007 → 0.000 (-100%*) | 0.012 → 0.011 (-5%) | 25.3 → 17.6 (-7.7°) | 0.032 → 0.036 (+9%) | 2.515 → 2.080 (-17%*) | 1.467 → 0.976 (-33%*) | 0.997 → 0.999 (+0%) |
| 2.58 | 0.835 → 0.833 (-0%) | 0.861 → 0.858 (-0%) | 0.873 → 0.875 (+0%) | 0.012 → 0.000 (-100%*) | 0.013 → 0.011 (-17%*) | 26.0 → 17.3 (-8.7°) | 0.035 → 0.036 (+1%) | 2.895 → 2.167 (-25%*) | 1.471 → 0.972 (-34%*) | 0.998 → 0.999 (+0%) |
| 4.86 | 0.836 → 0.833 (-0%) | 0.861 → 0.858 (-0%) | 0.873 → 0.875 (+0%) | 0.008 → 0.000 (-100%*) | 0.013 → 0.011 (-16%*) | 27.8 → 16.7 (-11.1°*) | 0.035 → 0.036 (+1%) | 2.932 → 2.167 (-26%*) | 1.428 → 0.955 (-33%*) | 0.997 → 0.998 (+0%) |
| 7.14 | 0.836 → 0.833 (-0%) | 0.860 → 0.858 (-0%) | 0.872 → 0.875 (+0%) | 0.008 → 0.000 (-100%*) | 0.013 → 0.011 (-15%*) | 26.1 → 16.4 (-9.8°) | 0.035 → 0.036 (+1%) | 2.753 → 2.085 (-24%*) | 1.470 → 1.022 (-30%*) | 0.997 → 0.998 (+0%) |
| 9.42 | 0.835 → 0.833 (-0%) | 0.861 → 0.858 (-0%) | 0.873 → 0.875 (+0%) | 0.008 → 0.000 (-100%*) | 0.013 → 0.011 (-17%*) | 27.2 → 17.3 (-9.9°) | 0.035 → 0.036 (+1%) | 2.893 → 2.161 (-25%*) | 1.435 → 0.947 (-34%*) | 0.998 → 0.999 (+0%) |

#### 04-V2-graph-paper (palette changed by design: luminance differs; texture and grain columns apply)
| t (s) | lum_p5 | lum_p50 | lum_p95 | pct_above_90 | contrast_mid | detail_laplacian_var | grain_std | vignette_corner_centre |
|---|---|---|---|---|---|---|---|---|
| 0.3 | 0.839 → 0.274 (-67%*) | 0.861 → 0.290 (-66%*) | 0.872 → 0.316 (-64%*) | 0.007 → 0.000 (-100%*) | 0.032 → 0.040 (+23%*) | 2.515 → 2.227 (-11%*) | 1.467 → 1.286 (-12%*) | 0.997 → 1.003 (+1%) |
| 2.58 | 0.835 → 0.274 (-67%*) | 0.861 → 0.290 (-66%*) | 0.873 → 0.316 (-64%*) | 0.012 → 0.000 (-100%*) | 0.035 → 0.040 (+13%*) | 2.895 → 2.252 (-22%*) | 1.471 → 1.296 (-12%*) | 0.998 → 1.002 (+0%) |
| 4.86 | 0.836 → 0.274 (-67%*) | 0.861 → 0.290 (-66%*) | 0.873 → 0.317 (-64%*) | 0.008 → 0.000 (-100%*) | 0.035 → 0.040 (+13%*) | 2.932 → 2.359 (-20%*) | 1.428 → 1.596 (+12%*) | 0.997 → 1.003 (+1%) |
| 7.14 | 0.836 → 0.274 (-67%*) | 0.860 → 0.290 (-66%*) | 0.872 → 0.317 (-64%*) | 0.008 → 0.000 (-100%*) | 0.035 → 0.040 (+13%*) | 2.753 → 2.261 (-18%*) | 1.470 → 1.324 (-10%) | 0.997 → 1.002 (+1%) |
| 9.42 | 0.835 → 0.274 (-67%*) | 0.861 → 0.290 (-66%*) | 0.873 → 0.316 (-64%*) | 0.008 → 0.000 (-100%*) | 0.035 → 0.040 (+13%*) | 2.893 → 2.369 (-18%*) | 1.435 → 1.338 (-7%) | 0.998 → 1.003 (+0%) |

Light, haze and grain do not flicker. The largest frame-to-frame jumps in mean brightness are within 1.5× the reference's own: 0.2–0.5 levels for A, against 0.54 in the reference. B's jumps happen only on drawing changes, by design, at 4.5 levels against the reference's 3.9.

### Visual match by fresh sub-agents (the brief's instruction verbatim; 3 frames each: start, middle, end)

#### 03-V1-graph-paper (3 rounds)

1. **Round 1.** Findings:
   - paper too smooth, with large drifting patches;
   - lines vary column to column (stripes), and some segments are broken;
   - slight lavender cast; dust too visible; drift larger than the reference;
   - grid phase off by about 9 px; the reference's dark strip along the bottom edge is missing.

   Fixes: grid origin re-measured on 1080p frames (first vertical line at x≈34, first horizontal at y≈11); bottom strip added (measured 220 → 196 → 172 → 163 levels over the last 3 rows); fine mottling; calmer lines; jitter 5 → 3 px; dust softened; tint neutralised.
2. **Round 2.** Findings: lines too dark, wide and uniform; lines and bottom strip purple; vertical banding; no fine paper grain; texture static between drawings.

   Fixes:
   - The purple came from the cool split-tone term acting on the darkest values. The edge strip is now applied as neutral grey after colour, the split tone is reduced, and the ink is a neutral warm grey.
   - The measured wash table is smoothed with a 3×3 binomial filter, which removes the banding.
   - Finer lines with a gentle waver; finer grain; mottling partly re-rolled per drawing.
3. **Round 3.** Findings: whole lines heavier than their neighbours (reading as stripes); lines slightly soft; even fine grain instead of cloudy texture.

   Fixes: line strength now varies only along each line (short wavelengths), so no whole line is heavier; lines crisper with more waver; more cloudy mid-scale mottle; less grain.

   Verdict after round 3: same content, grid, cell size, phase, drift and bottom strip. The remaining difference is that ours is cleaner than filmed, compressed paper (see section 4).

#### 04-V2-graph-paper: palette change

| Round | Change clearly visible? | Same concept and quality? | Notes and fixes |
|---|---|---|---|
| 1 | Yes | Mostly. Lines too prominent and crisp; broken lines; no fine grain; bottom strip missing. | The shared V1 fixes above; V2 line strength lowered |
| 2 | **Yes** | **Yes, mostly**: "quality is close"; lines a little strong and regular | Shared round-2 fixes |
| 3 | **Yes** | **Mostly yes**: lines about twice the reference's relative contrast | V2 ink lowered from 0.095 to 0.062 (vertical) and from 0.072 to 0.05 (horizontal), then re-rendered |

#### 01-V1-plexus-wave

1. **Round 1.** Findings:
   - dots too large and uniform, in separated rows ("corduroy");
   - a white rim on the crest;
   - plexus too sparse;
   - **foreground bokeh drawn as rounded squares**, and **out-of-focus lines drawn as hard-edged flat beams**;
   - sky cluttered with bokeh;
   - too blue and not magenta enough; depth of field too broad.

   Fixes:
   - **Two real bugs:** the sprite and line quads were sized to the disc radius, but the soft edge extends further, so large bokeh were clipped into squares and blurred lines got hard edges. The quads now cover the whole soft edge, blurred lines use a softer profile, and they fade faster.
   - Finer, denser dots with pink and cyan glints; crest sparkle reduced; denser plexus floating lower; fewer near bokeh, and their cores fade with blur; shallower focus; more magenta in the bloom; more fold relief.
2. **Round 2.** Findings:
   - **the sheet read as a thin ribbon**, with about half the frame empty, where the reference is a broad sheet filling the lower ~65%;
   - **rainbow-coloured dots and a dark hole** in the crease;
   - bokeh too large and glossy; network too sparse; electric-blue glow at the bottom.

   Fixes:
   - **A third real bug:** slope shading could go negative (−0.5 on unlit slopes), adding *negative light* that drew rainbow dots and holes. The shading is clamped and all emitted colour is clamped to ≥ 0.
   - The camera tilts down so the sheet fills the lower two thirds, and blurred near fabric keeps its light.
   - Denser plexus and brighter lines; smaller bokeh without hot cores; more violet low colour; magenta share up.
3. **Round 3 (the last allowed check).** Findings: the sheet still reads as a raised ribbon; the lower right lacks mesh and the big plexus triangles; foreground bokeh are glossy balls with white cores; dots are coarse; the soft haze strands are missing; there is an electric-blue pool at the bottom.

   Diagnosis from the rendered frames: the near half of the sheet was blurred into a smooth glow (blur capped at 40 px), so its dots and lines disappeared and only the crest read.

   Fixes, applied after the last check (rounds exhausted):
   - aperture 500 → 280, with lower blur caps for dots (24 px) and nodes (36 px), so near fabric rows and foreground triangles stay legible;
   - more near nodes kept; node cores halved;
   - camera tilted back up slightly, so the crest sits lower.

   These fixes were checked by me on the look-dev stills and the final frames, and V2 got one more independent check (below).

#### 02-V2-plexus-wave: camera movement (forward fly-over)

| Round | Change clearly visible? | Same concept and quality? | Notes and fixes |
|---|---|---|---|
| 1 | **Yes**: "the view swung well away" | **No**: ribbon instead of a broad sheet; sparse network; oversized orbs; electric blue; rainbow-dot artifact | The same render as V1 round 1. Its findings matched V1 round 2 exactly, so the same fixes apply (negative light, frame-filling sheet, density, bokeh). |
| 2 | **Yes** | **No**: ribbon rather than terrain; empty lower right; glossy oversized bokeh; sparse plexus; middle frame loses the glowing ridges | The same causes as V1 round 3; the same fixes |
| 3 (final) | **Yes**: "the middle frame is framed very differently" | **No**: "clean and well made", but a narrow twisting ribbon rather than a hazy terrain; **dark stripes in the blurred near body**; cored orbs; denser, sharper and more saturated | Not fixed: the three attempts are used up. The stripes come from the round-3 depth-of-field trade-off (see section 4). |

### V1 vs V2 distinctness

![A V1 vs V2](qc/plexus-wave-V1-vs-V2.png)
![B V1 vs V2](qc/graph-paper-V1-vs-V2.png)

- **A:** the left column is static and the right flies forward. The framing differs at every moment except the loop point, and the mean frame difference is 19 levels.
- **B:** light paper against blueprint blue, with a mean difference of 129 levels.

Both pairs are obviously the same design.

### ZIP test (fresh folder, `npm ci`, one 4K frame of each composition with the README commands)

| Project | Install | V1 4K frame | V2 4K frame | Result |
|---|---|---|---|---|
| graph-paper-project.zip | fresh folder, `npm ci`: OK (207 packages) | `V1-graph-paper` frame 171, 3840×2160 ✓ (4.5 s incl. bundle) | `V2-graph-paper` frame 171, 3840×2160 ✓ (4.1 s) | **PASS**, no missing files |
| plexus-wave-project.zip | fresh folder, `npm ci`: OK (347 packages added) | `V1-plexus-wave` frame 195, 3840×2160 ✓ (9.1 s incl. bundle) | `V2-plexus-wave` frame 195, 3840×2160 ✓ (8.6 s) | **PASS**, no missing files |

### Render times (this container: 4 vCPU, software WebGL via SwiftShader/ANGLE, no GPU, `--concurrency=1`)

| Project | 1080p final (`--scale=0.5`) | 4K (`--scale=1`) |
|---|---|---|
| plexus-wave | **2.4 s/frame** measured (V1 927 s, V2 917 s for 390 frames, including bundling) | **6.1 s/frame** measured on 5 frames, so about 40 min per version (estimate) |
| graph-paper | **0.55 s/frame** measured (V1 184 s, V2 179–189 s for 342 frames) | **1.9 s/frame** measured on 10 frames, so about 11 min per version (estimate) |

The graph-paper times were measured while a plexus-wave render shared the CPU.

---

## 4. What could not be matched, and why

- **A, the shape of the wave.** The reference is a sculpted, multi-layered sheet with several translucent folds stacked in depth, and long glowing "fibre" streaks where out-of-focus folds overlap. Ours is a procedural sum-of-sines terrain, built so the loop and the V2 fly-over are exact. It fills the same part of the frame, but it shows fewer overlapping folds and fewer long streaks.
  The final fixes (deeper near focus, legible foreground triangles, smaller bokeh) were made after the third and last allowed visual-match round, so no fourth independent check was run for V1. The V2 check after them is listed above.
- **A, share of very bright pixels.** The reference's crest has more near-white pixels (0.3–0.4% above 90%, against about 0.02–0.2% for ours). Pushing the crest sparkle up to match produced the hard white rim the reviewers objected to, so the look was balanced in favour of the visual reviews.
- **A, Laplacian detail.** The reference's fine-detail figure includes its watermark and compression ringing. Ours is 40% lower on some frames, by design.
- **B, fine grain and compression texture.** The reference is filmed paper with H.264 blocking. Three independent reviewers called our grainier versions "too grainy" or "digital", so grain was set below the reference's measured `grain_std` (−30% in the final encode).
  The reference's watermark is not reproduced, as instructed.
- **B, hue of a near-grey sheet.** With a saturation of 0.013, the reference's shadow and mid hues swing between drawings (shadows 328° → 16°). Ours follows the average split tone, so individual frames can differ by more than 10° on those two hue measures. Luminance stays within ±1%.
- **Duration.** Both references are not whole frames at 30 fps (A is 29.97 fps over 13.013 s; B is 25 fps over 11.413 s). Both finals are 0.013 s shorter, within one frame as required.
- **Look-over-time for V2 of A.** The fly-over changes framing, so its measures differ from the static reference by design. The palette, light and grain settings are identical to V1.
- **A V2 (fly-over) did not reach "same concept and quality: yes"** in its three independent checks. The change itself was judged clearly visible every time. The reviewers' remaining objections:
  - the sheet reads as a twisting ribbon, because the moving camera passes over steep crests;
  - large cored bokeh in the foreground;
  - **dark stripes in the blurred near surface.**

  The stripes are a side effect of the last fix round. Lowering the dot blur cap kept near fabric legible, but the near dot rows (0.04 world units apart in depth) are then spaced further apart than their blur, so they band instead of merging.
  The proper fix is a denser near lattice, or blur sized to row spacing. That means another fix and render cycle (about 30 min plus a check), beyond the three attempts the brief allows per item. It is the first thing to change next: `DOTS.dz` in `src/config.ts`, or `cocMaxDots` in `src/look.ts`.
- **A V1** shares the same renderer, so the same striping can appear in its blurred foreground when the near surface comes close to the lens. V1's camera is static and further from the crests, so it is much less visible there.
- **A over time.** Hue (within 6°), saturation (within 5%), dark levels (p5 within 7%) and vignette hold throughout. Around 8–11 s, where the reference's crest is brightest and most contrasty, ours runs 17–27% brighter in the mid-tones, with lower contrast and fewer near-white pixels. Our terrain's motion is not the reference's sculpted animation, so the moments of peak contrast do not line up.
