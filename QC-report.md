# QC report — two references → four videos

Two reference clips, two Remotion projects, four videos. Everything is procedural 3D (three.js via
`@remotion/three` and React Three Fiber, WebGL 2); no image, model, font or audio assets, no AI
generators, no stock material, no MCP servers.

| # | file | what it is |
|---|---|---|
| 1 | `deliverables/01-V1-conveyor-parcels.mp4` | Reference A matched: strapped cartons on a roller conveyor, travelling light. 1920×1080, 30 fps, 313 frames. |
| 2 | `deliverables/02-V2-conveyor-parcels.mp4` | Same shot, **colour palette** changed (cold steel-blue, orange straps). |
| 3 | `deliverables/03-V1-mars-dome.mp4` | Reference B matched: glass-domed Mars base, slow hand-held drift. 1920×1080, 30 fps, 311 frames. |
| 4 | `deliverables/04-V2-mars-dome.mp4` | Same scene, **camera movement** changed (orbit and push-in that starts and ends on the Version 1 frame). |
| 5 | `deliverables/conveyor-parcels-project.zip`, `deliverables/mars-dome-project.zip` | Source, 4K compositions, pinned lockfile, config, README. |

**Where it stands, in short**

- **Technical checks:** specs, duration, full decode, frame scan, determinism (cold frame
  byte-identical to the sequential render), banding and the ZIP test pass for all four videos.
  Item 7 (look within target throughout) is not met; see the next point. The Mars
  videos loop pixel-for-pixel. The conveyor videos do not loop, because reference A does not.
- **Look measures:** not all within ±10%. Across five moments per video, 67 of 110 measures are
  within target for the conveyor Version 1 and 69 of 110 for the Mars Version 1 (about 60%). The misses are
  the same few measures each time (glow falloff, contrast by thirds, the extreme percentiles) and
  are explained in sections 2 and 8.
- **Independent visual checks:** every reviewer confirmed concept, composition, palette and timing,
  and every reviewer also said the videos read as clean CG next to photographic references. For
  both Version 2s the change was judged clearly visible in every round; "same quality as the
  reference" was not reached in three rounds. Section 5 has every reviewer's notes.
- **Not matched:** photographic surface detail (section 8).


## 1. Reference analysis (step 2)

### Reference A — `conveyor-parcels`

| | |
|---|---|
| Duration | 10.4167 s (250 frames at 24 fps) → **313 frames at 30 fps** = 10.4333 s. Difference 0.0167 s (half a frame). |
| 2D or 3D | **3D.** A low, long lens with real perspective on the rollers, strong depth of field, and light moving over surfaces in depth. |
| Loops? | **No.** Its last frame differs from its first by about twice the normal frame-to-frame difference (8.5 vs 3.6 grey levels): the belt and the light are periodic (exactly one light zone passes per clip), but the warehouse behind drifts about 6% of the frame width and does not come back. The composition does the same: belt, parcels and light end where they started, the background does not. (`CONFIG.backdrop.parallax = 1` turns it into a seamless loop.) |
| What it shows | A flat strapped carton, sharp, in the foreground; a wide strapped carton and a taller labelled carton behind it, increasingly blurred. The cartons hold still in frame (the camera travels with them) and vibrate by a pixel or two, while the ribbed conveyor streams towards the lens at 6.1 ribs per second and a blurred warehouse aisle slides past. |
| Timing | 0–2.7 s: the hero carton is in shade; the middle and back cartons catch the light. 2.7–3.2 s: a hard light edge sweeps onto the hero carton's top. 3.2–8.3 s: top face blazing, glare on the belt to the right. 8.3–8.8 s: the light leaves. 8.8–10.4 s: as the start. |
| Colours (sampled) | carton front `#403226` (lit `#524030`), lit top `#e8dfc6`, straps `#081219`, belt `#5f5248`, glare `#f7f7f3`, background `#54433d`, posts `#2a2320`, warm bokeh `#7a5e4d` |
| Light | One hard, warm-white backlight from behind and slightly right, passing overhead in zones; it lights top surfaces and throws glare off the rollers on the right of frame. Faces turned to the lens sit in soft warm bounce. |
| Atmosphere | No visible fog; the depth fade comes from defocus. Blacks are lifted (p1 ≈ 8, nothing below 5%). |
| Texture | Soft overall (low-resolution source), fine grain mostly removed by compression (0.2–0.3 code values), cardboard mottle, broken specular lines on the rollers. |
| Technology | three.js via `@remotion/three` + React Three Fiber; procedural geometry and canvas textures; PMREM environment; one shadow-mapped key light with moving gobo slabs for the light zones; custom WebGL 2 post passes on half-float targets. |
| Version 2 | **Colour palette.** The shot is defined by locked framing and travelling light, so a palette change reads instantly without touching the concept. |

Camera fit: a least-squares fit to the hero carton's corners, the rib spacing at seven heights and
the belt-edge vanishing point gave a 12.1° vertical field of view, 2.57 rib pitches above the belt,
tilted down 2.7°.

### Reference B — `mars-dome`

| | |
|---|---|
| Duration | 10.3833 s video stream (623 frames at 60 fps) → **311 frames at 30 fps** = 10.3667 s. Difference 0.0167 s. |
| 2D or 3D | **3D.** Parallax between the foreground pole, the dome ribs, the buildings and the cliffs. |
| Loops? | **Yes.** Tracked features return to within 0.1 px of where they started. The composition loops. |
| What it shows | A glass dome over a circular plaza: central tower with a saucer hub, off-white arch ribs, stay cables to outer masts, ring-tank and capsule habitats, a low block, trees, planted beds, about 25–30 path lamps, hazy red cliffs and rock outcrops behind. |
| Timing | Only the camera moves: a slow hand-held style drift. Near objects shift ±8 px at 768 wide, the tower ±3.8 px, the cliffs ±2 px; right by 2.5 s, through centre at 4.1 s, left by 6.3 s, home by 10.4 s. Fitted with three harmonics per axis (residual 0.2 px). |
| Colours (sampled) | lit cliff `#c87d55`, haze `#a65432`, outcrops `#703f1e`, plaza `#85746a`, tower `#604e45`, hub `#b7a595`, arch `#9d8971`, beds `#543f2c`, lamps `#f2efed` |
| Light | Soft, warm, dust-diffused daylight; shadows shallow. |
| Atmosphere | Strong orange depth haze; no true blacks (p1 = 18) and no clipping (p99 = 72); a miniature-style focus falloff blurs the bottom edge, the foreground pole and the cliffs. |
| Texture | Panel seams and grime on the structures, tiled paving, eroded rock; light grain (0.5 code values). |
| Audio | The file has an audio track, but it is digital silence (−91 dB). No audio was produced. |
| Technology | As A, plus a custom glass shader for the dome, a baked-relief terrain mesh, and a screen-space miniature focus term. |
| Version 2 | **Camera movement.** Mars's colour is the subject, so palette is the wrong lever; a larger move shows off the parallax the scene already has. |

Camera fit: comparing the on-screen size of the near and far ring tanks showed the lens is much
closer and wider than it first appears: about 50 m from the tower, 24 m up, 40° vertical field of
view, tilted down 16.5°.

**Why hand-written post passes instead of the pmndrs `postprocessing` library:** every size (blur
radius, bloom reach, grain cell) is defined as a fraction of frame height, so 1080p and 4K renders
look the same, and nothing depends on a clock.


## 2. Look table (step 4A and step 8A-7)

`scripts/measure-look.py` on five frames of each final 1080p video and the same moments of its reference (0.0, 2.6, 5.2, 7.8 and 10.3 s). Each cell is *reference / video*. Target: within ±10% (hue ±10°), with a small absolute floor for near-zero values (2 luminance points, 1 percentage point, 0.02 saturation, 1% of frame height for glow radii, 0.25 code values of grain, 1.5 of detail, 0.05 of vignette ratio). The bracket is the difference (percent; degrees for hue; absolute for values under 10). **Bold** cells are outside the target; `skip` marks measures the Version 2 change affects. The watermark area of the reference is masked out of both frames.


### 01-V1-conveyor-parcels.mp4 — 67 within target, 43 outside, 0 skipped (of 110)

| measure | 0.0 s | 2.6 s | 5.2 s | 7.8 s | 10.3 s |
|---|---|---|---|---|---|
| lum_p1 | **7.55 / 10.64 (+3.09)** | **8.90 / 11.03 (+2.13)** | **9.14 / 11.42 (+2.28)** | **8.43 / 11.03 (+2.60)** | **7.26 / 11.03 (+3.77)** |
| lum_p5 | 13.2 / 12.2 (-7%) | 15.0 / 13.8 (-8%) | 15.3 / 14.9 (-3%) | 14.2 / 14.6 (+2%) | 14.0 / 14.2 (+1%) |
| lum_p50 | 25.6 / 26.1 (+2%) | 25.5 / 27.1 (+6%) | 26.3 / 28.2 (+7%) | 26.7 / 27.5 (+3%) | 25.9 / 26.0 (+0%) |
| lum_p95 | **61.5 / 69.1 (+12%)** | 66.5 / 70.8 (+6%) | 97.8 / 94.9 (-3%) | 94.8 / 92.9 (-2%) | **62.3 / 70.0 (+12%)** |
| lum_p99 | **72.4 / 91.4 (+26%)** | 99.6 / 99.9 (+0%) | 99.9 / 99.9 (-0%) | 99.5 / 98.8 (-1%) | **72.4 / 90.7 (+25%)** |
| pct_above_90 | 0.19 / 1.05 (+0.86) | 2.25 / 2.45 (+0.20) | 7.86 / 8.16 (+0.30) | 6.40 / 6.87 (+0.48) | 0.23 / 1.06 (+0.84) |
| pct_below_5 | 0.03 / 0.17 (+0.13) | 0.02 / 0.15 (+0.13) | 0.04 / 0.13 (+0.09) | 0.05 / 0.14 (+0.09) | 0.02 / 0.16 (+0.14) |
| saturation_mean | 0.26 / 0.26 (+0.00) | 0.26 / 0.26 (+0.00) | 0.25 / 0.25 (-0.00) | 0.25 / 0.25 (+0.00) | 0.25 / 0.26 (+0.01) |
| hue_shadows | 22.5 / 16.5 (-6.0°) | 24.1 / 16.8 (-7.3°) | 23.3 / 16.0 (-7.2°) | 24.1 / 16.7 (-7.4°) | 21.4 / 19.3 (-2.0°) |
| hue_midtones | 23.8 / 23.5 (-0.3°) | 23.4 / 23.6 (+0.2°) | 23.8 / 24.3 (+0.5°) | 24.4 / 24.1 (-0.3°) | 22.3 / 23.1 (+0.8°) |
| hue_highlights | 27.3 / 26.6 (-0.8°) | 27.5 / 27.1 (-0.4°) | 32.5 / 28.2 (-4.2°) | 33.0 / 27.9 (-5.2°) | 26.8 / 25.9 (-0.8°) |
| glow_r50 | **3.94 / 10.65 (+6.71)** | **6.25 / 8.56 (+2.31)** | **7.18 / 11.11 (+3.94)** | **24.8 / 28.2 (+14%)** | **3.47 / 0.23 (-3.24)** |
| glow_r25 | **5.32 / 22.69 (+17.36)** | **17.4 / 22.9 (+32%)** | 43.5 / 42.4 (-3%) | **33.3 / 42.8 (+28%)** | **5.56 / 0.23 (-5.32)** |
| glow_r10 | **15.3 / 47.9 (+214%)** | 45.4 / 44.7 (-2%) | 48.8 / 47.9 (-2%) | **40.3 / 51.2 (+27%)** | **13.0 / 0.2 (-98%)** |
| contrast_top | **30.7 / 23.5 (-24%)** | **20.1 / 23.1 (+15%)** | **13.2 / 19.6 (+48%)** | 22.3 / 20.2 (-9%) | **27.3 / 21.5 (-21%)** |
| contrast_mid | **46.0 / 65.5 (+43%)** | 80.3 / 84.4 (+5%) | 83.7 / 83.6 (-0%) | **47.8 / 65.5 (+37%)** | **45.7 / 64.0 (+40%)** |
| contrast_bottom | 55.7 / 50.4 (-10%) | 56.9 / 51.5 (-9%) | **85.8 / 72.7 (-15%)** | **86.6 / 74.4 (-14%)** | 55.9 / 51.5 (-8%) |
| contrast_near | 34.5 / 35.4 (+3%) | 34.3 / 37.3 (+9%) | **66.7 / 59.8 (-10%)** | 65.9 / 59.4 (-10%) | 33.3 / 35.4 (+6%) |
| contrast_far | 22.6 / 20.4 (-10%) | **10.6 / 19.3 (+81%)** | **12.7 / 19.7 (+56%)** | **17.4 / 20.1 (+15%)** | **14.7 / 20.4 (+39%)** |
| grain | 0.19 / 0.24 (+0.05) | 0.30 / 0.41 (+0.11) | 0.31 / 0.44 (+0.13) | 0.31 / 0.38 (+0.07) | 0.26 / 0.29 (+0.03) |
| detail_laplacian_var | **44.8 / 58.5 (+31%)** | **48.5 / 60.5 (+25%)** | **53.7 / 29.5 (-45%)** | **57.4 / 30.9 (-46%)** | **46.4 / 60.1 (+30%)** |
| vignette_ratio | 1.61 / 1.57 (-0.03) | **1.33 / 1.57 (+0.24)** | **1.52 / 1.37 (-0.15)** | **1.70 / 1.46 (-0.24)** | 1.62 / 1.70 (+0.08) |

### 02-V2-conveyor-parcels.mp4 — 46 within target, 44 outside, 20 skipped (of 110)

| measure | 0.0 s | 2.6 s | 5.2 s | 7.8 s | 10.3 s |
|---|---|---|---|---|---|
| lum_p1 | **7.55 / 10.42 (+2.88)** | **8.90 / 11.21 (+2.31)** | **9.14 / 11.60 (+2.46)** | **8.43 / 11.21 (+2.78)** | **7.26 / 11.21 (+3.94)** |
| lum_p5 | 13.2 / 12.4 (-6%) | 15.0 / 13.8 (-8%) | 15.3 / 15.0 (-2%) | 14.2 / 14.7 (+4%) | 14.0 / 14.2 (+2%) |
| lum_p50 | 25.6 / 25.9 (+1%) | 25.5 / 26.7 (+5%) | 26.3 / 27.9 (+6%) | 26.7 / 27.0 (+1%) | 25.9 / 25.9 (-0%) |
| lum_p95 | 61.5 / 67.2 (+9%) | 66.5 / 69.1 (+4%) | 97.8 / 93.8 (-4%) | 94.8 / 92.2 (-3%) | 62.3 / 68.0 (+9%) |
| lum_p99 | **72.4 / 90.0 (+24%)** | 99.6 / 99.8 (+0%) | 99.9 / 99.8 (-0%) | 99.5 / 98.2 (-1%) | **72.4 / 89.6 (+24%)** |
| pct_above_90 | 0.19 / 0.99 (+0.80) | 2.25 / 2.42 (+0.17) | 7.86 / 7.73 (-0.13) | 6.40 / 6.34 (-0.06) | 0.23 / 0.96 (+0.73) |
| pct_below_5 | 0.03 / 0.02 (-0.01) | 0.02 / 0.03 (+0.01) | 0.04 / 0.03 (-0.01) | 0.05 / 0.02 (-0.02) | 0.02 / 0.02 (+0.01) |
| saturation_mean | 0.26 / 0.20 (-0.05) `skip` | 0.26 / 0.20 (-0.06) `skip` | 0.25 / 0.18 (-0.07) `skip` | 0.25 / 0.19 (-0.06) `skip` | 0.25 / 0.20 (-0.06) `skip` |
| hue_shadows | 22.5 / 218.5 (-163.9°) `skip` | 24.1 / 219.3 (-164.8°) `skip` | 23.3 / 219.8 (-163.4°) `skip` | 24.1 / 219.9 (-164.2°) `skip` | 21.4 / 218.0 (-163.3°) `skip` |
| hue_midtones | 23.8 / 214.7 (-169.2°) `skip` | 23.4 / 214.7 (-168.7°) `skip` | 23.8 / 214.7 (-169.1°) `skip` | 24.4 / 214.6 (-169.9°) `skip` | 22.3 / 214.8 (-167.5°) `skip` |
| hue_highlights | 27.3 / 213.9 (-173.4°) `skip` | 27.5 / 214.3 (-173.2°) `skip` | 32.5 / 214.4 (-178.0°) `skip` | 33.0 / 214.0 (-179.0°) `skip` | 26.8 / 213.4 (-173.3°) `skip` |
| glow_r50 | **3.94 / 10.65 (+6.71)** | **6.25 / 8.56 (+2.31)** | **7.18 / 10.65 (+3.47)** | **24.8 / 27.8 (+12%)** | **3.47 / 0.23 (-3.24)** |
| glow_r25 | **5.32 / 22.45 (+17.13)** | **17.4 / 22.9 (+32%)** | 43.5 / 41.9 (-4%) | **33.3 / 42.4 (+27%)** | **5.56 / 0.23 (-5.32)** |
| glow_r10 | **15.3 / 47.9 (+214%)** | 45.4 / 44.4 (-2%) | 48.8 / 47.9 (-2%) | **40.3 / 51.4 (+28%)** | **13.0 / 0.2 (-98%)** |
| contrast_top | **30.7 / 23.5 (-24%)** | **20.1 / 22.9 (+14%)** | **13.2 / 18.9 (+44%)** | **22.3 / 19.8 (-11%)** | **27.3 / 20.8 (-24%)** |
| contrast_mid | **46.0 / 63.7 (+39%)** | 80.3 / 83.2 (+4%) | 83.7 / 81.5 (-3%) | **47.8 / 64.7 (+35%)** | **45.7 / 62.5 (+37%)** |
| contrast_bottom | **55.7 / 48.0 (-14%)** | **56.9 / 49.4 (-13%)** | **85.8 / 71.8 (-16%)** | **86.6 / 73.5 (-15%)** | **55.9 / 49.5 (-11%)** |
| contrast_near | 34.5 / 34.9 (+1%) | 34.3 / 36.9 (+8%) | 66.7 / 60.4 (-9%) | 65.9 / 59.5 (-10%) | 33.3 / 34.9 (+5%) |
| contrast_far | 22.6 / 20.5 (-10%) | **10.6 / 19.0 (+79%)** | **12.7 / 19.1 (+51%)** | **17.4 / 19.9 (+14%)** | **14.7 / 20.1 (+37%)** |
| grain | 0.19 / 0.26 (+0.06) | 0.30 / 0.39 (+0.09) | 0.31 / 0.39 (+0.08) | 0.31 / 0.41 (+0.10) | 0.26 / 0.29 (+0.04) |
| detail_laplacian_var | **44.8 / 57.4 (+28%)** | **48.5 / 60.5 (+25%)** | **53.7 / 28.5 (-47%)** | **57.4 / 29.9 (-48%)** | **46.4 / 59.0 (+27%)** |
| vignette_ratio | 1.61 / 1.48 (-0.13) | **1.33 / 1.47 (+0.14)** | **1.52 / 1.32 (-0.20)** | **1.70 / 1.41 (-0.29)** | 1.62 / 1.60 (-0.02) |

### 03-V1-mars-dome.mp4 — 69 within target, 41 outside, 0 skipped (of 110)

| measure | 0.0 s | 2.6 s | 5.2 s | 7.8 s | 10.3 s |
|---|---|---|---|---|---|
| lum_p1 | **18.2 / 15.4 (-15%)** | **18.1 / 15.6 (-14%)** | **18.2 / 15.5 (-15%)** | **18.2 / 15.6 (-14%)** | **18.2 / 15.6 (-14%)** |
| lum_p5 | 21.1 / 22.7 (+7%) | 21.2 / 22.7 (+7%) | 21.2 / 22.6 (+6%) | 21.2 / 22.8 (+7%) | 21.2 / 22.7 (+7%) |
| lum_p50 | 40.8 / 42.8 (+5%) | 40.8 / 42.8 (+5%) | 40.9 / 42.8 (+5%) | 40.8 / 42.8 (+5%) | 40.8 / 42.8 (+5%) |
| lum_p95 | 65.7 / 63.4 (-4%) | 66.3 / 63.2 (-5%) | 66.2 / 63.5 (-4%) | 65.7 / 63.4 (-4%) | 66.2 / 63.4 (-4%) |
| lum_p99 | 72.1 / 79.3 (+10%) | **72.0 / 79.3 (+10%)** | 72.4 / 79.0 (+9%) | **71.6 / 79.3 (+11%)** | **72.0 / 79.3 (+10%)** |
| pct_above_90 | 0.13 / 0.03 (-0.09) | 0.12 / 0.03 (-0.08) | 0.14 / 0.03 (-0.11) | 0.13 / 0.03 (-0.10) | 0.13 / 0.04 (-0.10) |
| pct_below_5 | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) |
| saturation_mean | 0.42 / 0.44 (+0.02) | 0.42 / 0.44 (+0.01) | 0.42 / 0.44 (+0.02) | 0.42 / 0.44 (+0.02) | 0.42 / 0.44 (+0.02) |
| hue_shadows | 24.2 / 27.4 (+3.3°) | 24.9 / 27.3 (+2.5°) | 24.4 / 27.2 (+2.8°) | 24.3 / 27.1 (+2.8°) | 24.4 / 27.2 (+2.8°) |
| hue_midtones | 20.8 / 22.4 (+1.6°) | 21.2 / 22.3 (+1.1°) | 21.0 / 22.4 (+1.4°) | 20.8 / 22.3 (+1.5°) | 20.9 / 22.3 (+1.4°) |
| hue_highlights | 24.9 / 24.9 (+0.1°) | 25.2 / 24.8 (-0.4°) | 25.0 / 24.8 (-0.1°) | 24.8 / 24.8 (-0.0°) | 25.0 / 24.8 (-0.2°) |
| glow_r50 | **3.94 / 10.88 (+6.94)** | **3.70 / 10.65 (+6.94)** | **3.70 / 10.88 (+7.18)** | **3.94 / 10.88 (+6.94)** | **3.94 / 10.88 (+6.94)** |
| glow_r25 | 17.8 / 18.1 (+1%) | 17.4 / 17.4 (+0%) | 17.8 / 17.6 (-1%) | 17.8 / 18.5 (+4%) | 17.8 / 18.3 (+3%) |
| glow_r10 | **18.8 / 22.9 (+22%)** | **18.3 / 26.2 (+43%)** | **19.4 / 23.1 (+19%)** | **18.8 / 24.1 (+28%)** | **18.8 / 23.1 (+23%)** |
| contrast_top | **38.9 / 27.3 (-30%)** | **38.9 / 27.2 (-30%)** | **38.8 / 27.5 (-29%)** | **39.0 / 27.4 (-30%)** | **39.0 / 27.3 (-30%)** |
| contrast_mid | **41.0 / 30.8 (-25%)** | **40.9 / 31.1 (-24%)** | **40.8 / 30.6 (-25%)** | **40.9 / 30.5 (-25%)** | **40.9 / 30.8 (-25%)** |
| contrast_bottom | **47.8 / 55.0 (+15%)** | **48.1 / 55.2 (+15%)** | **48.1 / 55.0 (+14%)** | **47.6 / 54.8 (+15%)** | **47.8 / 54.9 (+15%)** |
| contrast_near | 35.2 / 35.2 (+0%) | 34.5 / 34.4 (-0%) | 36.1 / 38.1 (+5%) | 35.4 / 38.0 (+7%) | 35.0 / 35.2 (+0%) |
| contrast_far | **31.5 / 24.8 (-21%)** | **31.8 / 24.9 (-22%)** | **31.7 / 24.8 (-22%)** | **31.8 / 24.8 (-22%)** | **31.8 / 24.9 (-22%)** |
| grain | 0.48 / 0.63 (+0.16) | 0.51 / 0.66 (+0.15) | 0.56 / 0.63 (+0.07) | 0.59 / 0.63 (+0.05) | 0.56 / 0.64 (+0.08) |
| detail_laplacian_var | **129.5 / 107.3 (-17%)** | 106.0 / 110.9 (+5%) | 105.2 / 109.7 (+4%) | **98.2 / 110.2 (+12%)** | **97.6 / 108.7 (+11%)** |
| vignette_ratio | 1.26 / 1.23 (-0.02) | 1.26 / 1.24 (-0.02) | 1.25 / 1.22 (-0.03) | 1.25 / 1.23 (-0.02) | 1.26 / 1.23 (-0.02) |

### 04-V2-mars-dome.mp4 — 49 within target, 11 outside, 50 skipped (of 110)

| measure | 0.0 s | 2.6 s | 5.2 s | 7.8 s | 10.3 s |
|---|---|---|---|---|---|
| lum_p1 | **18.2 / 15.4 (-15%)** | **18.1 / 15.9 (-12%)** | **18.2 / 15.4 (-16%)** | **18.2 / 15.8 (-13%)** | **18.2 / 15.6 (-14%)** |
| lum_p5 | 21.1 / 22.7 (+7%) | 21.2 / 22.6 (+6%) | 21.2 / 22.5 (+6%) | 21.2 / 22.5 (+6%) | 21.2 / 22.7 (+7%) |
| lum_p50 | 40.8 / 42.8 (+5%) | 40.8 / 37.6 (-8%) | **40.9 / 34.8 (-15%)** | 40.8 / 37.7 (-8%) | 40.8 / 42.8 (+5%) |
| lum_p95 | 65.7 / 63.4 (-4%) | 66.3 / 60.9 (-8%) | **66.2 / 58.5 (-12%)** | 65.7 / 60.9 (-7%) | 66.2 / 63.4 (-4%) |
| lum_p99 | 72.1 / 79.3 (+10%) | **72.0 / 62.4 (-13%)** | **72.4 / 62.4 (-14%)** | **71.6 / 62.4 (-13%)** | **72.0 / 79.3 (+10%)** |
| pct_above_90 | 0.13 / 0.03 (-0.09) | 0.12 / 0.04 (-0.08) | 0.14 / 0.05 (-0.10) | 0.13 / 0.04 (-0.10) | 0.13 / 0.03 (-0.10) |
| pct_below_5 | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) | 0.00 / 0.00 (+0.00) |
| saturation_mean | 0.42 / 0.44 (+0.02) | 0.42 / 0.43 (+0.01) | 0.42 / 0.41 (-0.01) | 0.42 / 0.43 (+0.01) | 0.42 / 0.44 (+0.02) |
| hue_shadows | 24.2 / 27.4 (+3.2°) | 24.9 / 26.2 (+1.3°) | 24.4 / 24.4 (-0.1°) | 24.3 / 26.2 (+1.9°) | 24.4 / 27.1 (+2.7°) |
| hue_midtones | 20.8 / 22.4 (+1.6°) | 21.2 / 22.7 (+1.5°) | 21.0 / 22.6 (+1.6°) | 20.8 / 22.7 (+1.9°) | 20.9 / 22.3 (+1.3°) |
| hue_highlights | 24.9 / 24.9 (+0.1°) | 25.2 / 24.8 (-0.4°) | 25.0 / 24.9 (-0.1°) | 24.8 / 24.8 (-0.1°) | 25.0 / 24.8 (-0.2°) |
| glow_r50 | 3.94 / 10.88 (+6.94) `skip` | 3.70 / 31.94 (+28.24) `skip` | 3.70 / 29.86 (+26.16) `skip` | 3.94 / 31.94 (+28.01) `skip` | 3.94 / 10.88 (+6.94) `skip` |
| glow_r25 | 17.8 / 18.1 (+1%) `skip` | 17.4 / 33.8 (+95%) `skip` | 17.8 / 56.7 (+218%) `skip` | 17.8 / 33.3 (+87%) `skip` | 17.8 / 18.3 (+3%) `skip` |
| glow_r10 | 18.8 / 22.9 (+22%) `skip` | 18.3 / 35.0 (+91%) `skip` | 19.4 / 59.0 (+204%) `skip` | 18.8 / 35.4 (+89%) `skip` | 18.8 / 22.9 (+22%) `skip` |
| contrast_top | 38.9 / 27.2 (-30%) `skip` | 38.9 / 32.4 (-17%) `skip` | 38.8 / 37.3 (-4%) `skip` | 39.0 / 32.1 (-18%) `skip` | 39.0 / 27.4 (-30%) `skip` |
| contrast_mid | 41.0 / 30.8 (-25%) `skip` | 40.9 / 36.3 (-11%) `skip` | 40.8 / 36.1 (-12%) `skip` | 40.9 / 36.2 (-12%) `skip` | 40.9 / 30.8 (-25%) `skip` |
| contrast_bottom | 47.8 / 54.9 (+15%) `skip` | 48.1 / 43.9 (-9%) `skip` | 48.1 / 32.5 (-33%) `skip` | 47.6 / 43.9 (-8%) `skip` | 47.8 / 54.9 (+15%) `skip` |
| contrast_near | 35.2 / 35.3 (+0%) `skip` | 34.5 / 32.8 (-5%) `skip` | 36.1 / 33.3 (-8%) `skip` | 35.4 / 32.9 (-7%) `skip` | 35.0 / 35.2 (+1%) `skip` |
| contrast_far | 31.5 / 24.8 (-21%) `skip` | 31.8 / 28.9 (-9%) `skip` | 31.7 / 32.9 (+4%) `skip` | 31.8 / 28.6 (-10%) `skip` | 31.8 / 24.8 (-22%) `skip` |
| grain | 0.48 / 0.62 (+0.15) | 0.51 / 0.69 (+0.18) | 0.56 / 0.79 (+0.24) | 0.59 / 0.63 (+0.04) | 0.56 / 0.65 (+0.09) |
| detail_laplacian_var | 129.5 / 107.3 (-17%) `skip` | 106.0 / 107.0 (+1%) `skip` | 105.2 / 102.8 (-2%) `skip` | 98.2 / 107.0 (+9%) `skip` | 97.6 / 107.7 (+10%) `skip` |
| vignette_ratio | 1.26 / 1.23 (-0.02) `skip` | 1.26 / 1.05 (-0.21) `skip` | 1.25 / 1.08 (-0.17) `skip` | 1.25 / 1.06 (-0.19) `skip` | 1.26 / 1.23 (-0.02) `skip` |

### Look-development side-by-sides (reference | final Version 1 video | difference)

Made by `measure-look.py compare --out` from the final 1080p videos at the three look-development moments. The files are in each project's `lookdev/` folder.

| moment | conveyor-parcels | mars-dome |
|---|---|---|
| start | ![](conveyor-parcels/lookdev/compare-start.png) | ![](mars-dome/lookdev/compare-start.png) |
| middle | ![](conveyor-parcels/lookdev/compare-middle.png) | ![](mars-dome/lookdev/compare-middle.png) |
| peak | ![](conveyor-parcels/lookdev/compare-peak.png) | ![](mars-dome/lookdev/compare-peak.png) |

### How the look was developed

Three still moments per reference were matched before any animation was judged, one layer at a
time (exposure and tone mapping, light, atmosphere, glow, texture, lens), re-measuring after each.
Each project keeps all of this in `src/look.ts`. A fresh reviewer, shown only the three
side-by-side pairs and the fixed instruction, then listed the remaining differences; three rounds
were run per reference (section 5).

Two things the measurements settled where reviewers disagreed with each other:

- **Black level.** Successive reviewers called the conveyor reference both "lifted, milky" and
  "deep, near-black". Its measured p1 is 7.6–9.1 and p5 is 13–15, and the videos were tuned to
  those numbers.
- **Haze inside the Mars dome.** One round asked for more glass veil, the previous one for less.
  The reference's p1 (18) and contrast figures were used to place it.


## 3. Technical checks (step 8A)

| check | 01-V1-conveyor-parcels | 02-V2-conveyor-parcels | 03-V1-mars-dome | 04-V2-mars-dome |
|---|---|---|---|---|
| 1. resolution | 1920×1080 | 1920×1080 | 1920×1080 | 1920×1080 |
| 1. codec / pixel format | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p |
| 1. colour matrix / range (both references: bt709 / tv) | bt709 / tv | bt709 / tv | bt709 / tv | bt709 / tv |
| 1. frame rate (r / avg) | 30/1 / 30/1 | 30/1 / 30/1 | 30/1 / 30/1 | 30/1 / 30/1 |
| 1. frame count | 313 | 313 | 311 | 311 |
| 1. audio streams | 0 | 0 | 0 | 0 |
| 1. specs | pass | pass | pass | pass |
| 2. duration (video / reference) | 10.4333 s / 10.4167 s | 10.4333 s / 10.4167 s | 10.3667 s / 10.3833 s | 10.3667 s / 10.3833 s |
| 2. difference | +16.7 ms — pass | +16.7 ms — pass | -16.7 ms — pass | -16.7 ms — pass |
| 3. full decode (`ffmpeg -v error … -f null -`) | pass | pass | pass | pass |
| 4. black / blank frames | 0 — pass | 0 — pass | 0 — pass | 0 — pass |
| 4. duplicated frames | 0 — pass | 0 — pass | 0 — pass | 0 — pass |
| 4. mean brightness range (0–255) | 77.2–95.8 | 75.9–94.2 | 107.1–107.3 | 96.2–107.2 |
| 4. frame-to-frame difference (min / median / max) | 2.07 / 3.45 / 5.18 | 2.12 / 3.47 / 5.14 | 0.18 / 0.37 / 0.62 | 0.29 / 1.88 / 2.49 |
| 4. largest single-frame brightness pop | 1.44 — pass | 1.44 — pass | 0.16 — pass | 0.14 — pass |
| 5. loop: frame N vs frame 0 (lossless PNG) | n/a — the reference does not loop | n/a — the reference does not loop | 0 differing pixels — pass | 0 differing pixels — pass |
| 5. loop: last→first step in the MP4 vs largest normal step | 8.84 vs 5.18 (n/a) | 8.74 vs 5.14 (n/a) | 0.56 vs 0.62 — pass | 0.58 vs 2.49 — pass |
| 6. determinism: cold middle frame vs sequential render | byte-identical — pass | byte-identical — pass | byte-identical — pass | byte-identical — pass |
| 7. steadiness: largest single-frame pop in contrast / far-band brightness / fine detail | 1.40 / 0.38 / 15.0% | 1.41 / 0.37 / 14.5% | 0.04 / 0.12 / 2.6% | 0.09 / 0.12 / 5.0% |
| 7. look over time | 67 / 110 within target — **not met** | 46 / 90 within target — **not met** | 69 / 110 within target — **not met** | 49 / 60 within target — **not met** |
| 8. banding / artefacts (levels ×4) | none seen — [crops](qc/images/banding-01-V1-conveyor-parcels.png) | none seen — [crops](qc/images/banding-02-V2-conveyor-parcels.png) | none seen — [crops](qc/images/banding-03-V1-mars-dome.png) | none seen — [crops](qc/images/banding-04-V2-mars-dome.png) |
| 4. contact sheet | [sheet](qc/images/sheet-01-V1-conveyor-parcels.jpg) | [sheet](qc/images/sheet-02-V2-conveyor-parcels.jpg) | [sheet](qc/images/sheet-03-V1-mars-dome.jpg) | [sheet](qc/images/sheet-04-V2-mars-dome.jpg) |

Item 9 (ZIP test) is in section 6; items 10 and 11 (visual checks) are in sections 4 and 5.


Notes on the table:

- **Item 5 for the conveyor videos.** Reference A does not loop (section 1), so the pixel-for-pixel
  loop check does not apply. For comparison, the reference's own last-to-first step is 8.5 grey
  levels against a normal step of 3.6; the video's is 8.8 against 3.4. The belt, the parcels and
  the light are periodic in the composition; only the background drifts. As a cross-check of the
  periodic part, the `LoopCheck` composition was rendered once with `CONFIG.backdrop.parallax = 1`
  (the background then repeats per clip): frame 313 and frame 0 had 0 differing pixels.
- **Item 5 for the Mars videos** was checked on lossless PNGs rendered from the `LoopCheck`
  composition, which shows frame N (the frame after the last) and frame 0 side by side in time.
- **Item 6** compares the PNG of the middle frame rendered alone from a cold start
  (`remotion still`) with the same frame taken from a sequential render that started four frames
  earlier: the two files have the same MD5.
- **Item 7, "throughout".** The look numbers do not all stay inside the ±10% target (section 2);
  that part of item 7 is **not met**. They are steady, though: with few exceptions the same
  measures are inside or outside at all five moments, and the per-frame scan shows no jumps in
  brightness, contrast or far-band (haze) brightness between frames. The largest single-frame
  change in mean brightness is in the conveyor videos (1.4 grey levels of 255), where the hard edge
  of the light zone crosses the carton, as it does in the reference. The conveyor's 15% figure for
  fine detail is the roller ribs beating against the pixel grid of the 480×270 analysis proxy as
  they stream past; the reference clip gives 24% on the same measure.
- **Item 8.** Dark and softly graded areas of three frames per video were stretched ×4 around
  their median and inspected: no visible steps in the gradients, no aliasing on the roller edges,
  cables or ribs, no texture seams. The half-float pipeline is dithered by ±1/255 before 8-bit
  output. Crops are linked in the table.


## 4. Version 1 against Version 2 (step 8B-11)

| | |
|---|---|
| Conveyor: V1 (left) and V2 (right) at start, middle, end | ![conveyor V1 vs V2](qc/images/distinct-conveyor-parcels.jpg) |
| Mars dome: V1 (left) and V2 (right) at start, middle, end | ![mars V1 vs V2](qc/images/distinct-mars-dome.jpg) |

- **Conveyor:** the palette change is visible in every frame (warm kraft and tungsten against cold
  steel-blue with orange straps); geometry, framing, motion and timing are identical.
- **Mars dome:** Version 2's first frame is pixel-identical to Version 1's; by the middle of the
  clip the camera has swung 30° round the tower, pushed in 12 m and risen 3 m, then it returns.
  Scene, light and look are identical.

## 5. Visual match by separate agents (step 8B-10)

Each reviewer was a fresh sub-agent that had seen none of the work, given only three reference
frames and the three frames at the same times from the attempt, with the fixed instruction from
the brief. Reference (top) against final video (bottom), at start, middle and end:

| video | frames |
|---|---|
| 01-V1-conveyor-parcels | ![](qc/images/visual-01-V1-conveyor-parcels.jpg) |
| 02-V2-conveyor-parcels | ![](qc/images/visual-02-V2-conveyor-parcels.jpg) |
| 03-V1-mars-dome | ![](qc/images/visual-03-V1-mars-dome.jpg) |
| 04-V2-mars-dome | ![](qc/images/visual-04-V2-mars-dome.jpg) |

| video | rounds | outcome |
|---|---|---|
| 01-V1-conveyor-parcels | 3 look rounds + 3 visual rounds (the limit) | Round 3 confirmed composition, viewpoint, depth of field, palette and timing of the light event; its remaining list was worked through once more by measurement. The later Version 2 rounds, on the same scene, then confirmed the background drift. |
| 02-V2-conveyor-parcels | 3 rounds | Change clearly visible: **yes** in all three. Same concept and quality: concept, layout and timing **yes**; quality **no** in all three (photographic surface detail). |
| 03-V1-mars-dome | 3 look rounds + 3 visual rounds (the limit) | Round 3 confirmed composition, hub and rib geometry, building placement, focus, beacons, lamps and the looping drift; its remaining list was worked through once more by measurement. |
| 04-V2-mars-dome | 3 rounds | Change clearly visible: **yes** in all three. Same concept and quality: concept and layout **yes**; quality **no** in all three (model and surface detail). |

The brief asks for Version 2 to be fixed "until both answers are yes". The first answer was yes
from the first round. The second was not reached within three attempts: each reviewer confirmed
the concept and then listed the same photographic-detail gaps that Version 1 has against the
reference (section 8). The Version 2-specific items they raised were fixed, and both pairs were
re-rendered after their second round.

The reviewers measured freely and sometimes contradicted one another (for example on black level,
on the glass haze, and on where the carton's near corner sits); where they did, `measure-look.py`
or a direct pixel measurement decided.


### Each reviewer's notes, and what was changed afterwards


#### Look check, reference A (step 4A; three side-by-side stills per round)

**Look check A, round 1 (fresh sub-agent, 3 side-by-side pairs only)**

```text
Verdict: attempt is more contrasty, saturated, clean and sharp; reference is hazier, grainier, softer, brighter in mid-tones.
1 Shadow density/contrast: reference has lifted, milky blacks; attempt's shaded faces much darker (worst at start).
2 Cardboard colour: reference desaturated khaki/olive-tan; attempt saturated orange/red-brown.
3 Haze/depth fade: reference mid and far parcels progressively lighter and greyer; attempt has almost none.
4 Background: reference lifted muted mauve; attempt darker, bluer, stronger vertical bands.
5 Background blur/bokeh: reference more defocused, bokeh larger/dimmer/softer; attempt smaller/brighter/harder.
6 Conveyor highlights: reference thin continuous soft sheen grading from hot spot back-right to dark front-left; attempt blotchy (start, peak) or a flat white wash (middle); gaps too black.
7 Highlight clipping: attempt's bright area larger, flat white, neutral; reference small creamy area with gentle roll-off.
8 Foreground falloff: reference darkens to bottom and left corners; attempt stays bright; attempt's top corners darker.
9 Cast shadows: reference soft short contact shadow; attempt long hard-edged shadow (middle), thin under-box shadow (start, peak).
10 Top face: attempt's top unlit at start; flat tan with no hot strip at middle.
11 Bloom: attempt's glow larger and whiter at peak/middle.
12 Surface texture: attempt flat and CG-clean.
13 Grain: attempt has none visible.
14 Sharpness: attempt crisp/aliased; straps pure black; mid-row parcels too sharp.
15 Split tone: reference cool mauve shadows, warm cream highlights; attempt warm brown shadows, blue-violet background, neutral highlights.
```

*What was changed:* Lifted the shadow fill and set the black level from the measured p1; desaturated the cardboard towards khaki; lifted and recoloured the backdrop and made the bokeh larger and dimmer; replaced the blotchy roller glints with a crest-highlight term in the roller shader; added a contact shadow, a cardboard texture, film grain, lens softness and a split tone. Round 2 then listed front-face colour and brightness, background brightness, background blur and key-light direction as matching.

**Look check A, round 2 (new sub-agent)**

```text
Matches now: box front-face colour/brightness, overall background brightness, background blur amount, back-right key direction.
1 Contact shadow under the box missing (reference near-black band 0.05-0.06; attempt 0.16-0.34).
2 Black level lifted (darkest 0.5%: 0.065 vs 0.11-0.12); attempt's shadows red-brown.
3 Floor light pool too broad and soft: reference concentrates on right 25-30%; attempt's centre foreground 0.10-0.15 too bright.
4 Bottom-right corner too dim at start/peak.
5 Highlights too warm (cream-yellow vs near-neutral).
6 Highlight level: start too hot at right edge; peak matched; middle slightly under.
7 Roller ridge contrast and micro-detail too low.
8 Bright blobs top centre too strong at start/peak.
9 Background flatter, uniformly brown; reference has near-black pillars, cool grey-blue/purple patches, orange points.
10 Box shading flat; side face constant across moments; top unlit at start.
11 Bloom around hot highlight weaker at peak/middle.
12 Edges 30-40% too crisp.
13 Grain: attempt has colour grain in flat/blown areas; reference slightly more luminance grain.
14 No vignette either side.
```

*What was changed:* Added a tight dark core to the contact shadow; concentrated the belt glare on the right of the frame (a lateral glare lobe in the roller shader) and darkened the centre foreground; neutralised the highlights; added streak detail along the rollers; gave the backdrop dark posts, cooler goods and an orange lamp; softened edges; made the grain mostly luminance. Round 3 then listed exposure and median brightness, black level, colour balance and corner levels as matching.

**Look check A, round 3 (new sub-agent, final round)**

```text
Matches: overall exposure and median brightness; back-right backlight direction and the brightening progression; black level; parcel front-face colour and warmth; shallow depth of field with blurred warm background and orange bokeh; overall colour balance; left corner levels.
Remaining differences reported:
1 Belt highlight too white and clipped (worst at peak).
2 Colour split reversed: reference has warm cream highlights and neutral mauve shadows.
3 Foreground belt ~15% darker, greyer, about half the ridge contrast; reference has thin specular lines across the whole width.
4 Foreground blur too heavy.
5 Mid-distance haze missing: middle row of parcels should be lifted and milky; far parcel darker.
6 Parcel top: too dark at start/peak, too white at middle.
7 Parcel faces lack mottling and gradient.
8 Background more saturated and legible (blue-purple pillars).
9 Top-centre blobs too large and white at start/peak.
10 Highlight glow ends too abruptly.
11 Contact shadow weaker.
12 Straps pure black and hard-edged.
13 Parcel edges crisper than the reference's video softness.
14 Edge darkening distributed differently.
15 Grain: reference slightly more.
```

*What was changed:* Third and last look round. Reduced clipping in the belt highlight; set the split tone to warm highlights over neutral shadows; lightened the middle parcel and darkened the far one (per-parcel tone) to stand in for the missing mid-distance haze; muted the backdrop colours. The remaining items (belt ribs, foreground blur, strap and edge softness) were carried into the visual-match rounds below.


#### Look check, reference B (step 4A)

**Look check B, round 1 (fresh sub-agent, 3 side-by-side pairs only)**

```text
Matches: key light direction and its softness on the buildings; exposure of pale ground and building highlights; warm orange surroundings / cream structures; cables, masts and beacons; slightly soft background; white lamps; mostly transparent glass.
1 Terrain hue/saturation: attempt pinker and paler; reference deep burnt orange with yellow-orange highlights.
2 Background contrast/texture: attempt's mountains smooth and flat; reference rocky with dark crevices and bright ridges.
3 Missing sunlit dust glow at top centre / top right.
4 Interior shadows: attempt large, hard, dark umber; reference soft, shallow, cool-neutral.
5 Loss of green and cool tones (trees, beds, shaded building sides).
6 Lamps: twice as many, too big, too bright.
7 Dome glass: attempt has a milky cool veil lower right; reference amber-tinted with warm reflections and a rim highlight.
8 Surface micro-detail (seams, grime, ambient occlusion) weaker.
9 Sharpness: attempt softer; foreground mast and beacons far too defocused.
10 Highlights flatter and pinker; reference warm ivory with hot edges.
11 Grain: attempt nearly none.
12 Black level distribution: attempt's interior shadow patches too dense.
13 Vignette: none either side.
```

*What was changed:* Shifted the terrain from pink towards burnt orange; added a sunlit dust glow to the haze (sun-direction term in the fog); softened the sun shadows; halved the lamp count and size; removed the cool milky veil from the glass and added a warm rim; sharpened the foreground mast; added film grain. Round 2 then listed the key-light direction and warmth, the palette family, the blurred mast, the lamps and beacons and the transparent dome as matching.

**Look check B, round 2 (new sub-agent)**

```text
Matches: key light from upper left and warm; orange palette family (under-saturated); blurred foreground mast; lamps and beacons present; cream building albedo with lit-top / shaded-side shading; some atmospheric fade; transparent dome; no rays or heavy vignette.
1 Contrast/black level: attempt flat and washed; needs deeper blacks and brighter highlights.
2 Landscape too yellow, grey and pale; reference saturated red-orange with a yellow-orange sunlit patch top centre.
3 Global haze: attempt has an even veil; reference haze is localised between mountain layers, interior clear.
4 Shadows/paving too warm; reference has neutral-to-cool shadows and cool grey paving.
5 Glass: reference has cool tint, crisp streaks and a small tight sparkle lower right; attempt's glint large, dim, soft.
6 Surface texture: attempt's terrain smooth and faceted.
7 Cast shadows too long, pale and diffuse; contact shadows weak (reference sun reads higher).
8 Focal plane not crisp enough; background ridge silhouettes too hard.
9 Vegetation too brown and pale.
10 Lamps need brighter cores against darker ground.
11 Beacons too large, soft and pink.
12 Grain: add a little.
13 Vignette marginally less.
```

*What was changed:* Raised contrast and deepened the blacks; saturated the landscape towards red-orange; confined the haze to distance (the interior is clear); cooled the paving and shadows; added a small tight glint to the glass; raised the sun (shorter shadows); darkened the planting; brightened the lamp cores; shrank the beacons; added grain. Round 3 then listed the palette with distance haze, background defocus, beacon, lamp colour and size, and the glass glint as matching.

**Look check B, round 3 (new sub-agent, final round)**

```text
Matches: key light direction (upper left / behind); orange Mars palette with distance haze; background defocus and blurred foreground mast; red beacon with small glow; white lamps of right colour and size; specular glint on the glass lower right; pale hazy upper background; light structures with panel lines.
Remaining differences reported:
1 Cast shadows too hard and dark; reference light is large and dust-diffused.
2 Interior too bright / high key; reference ground mid grey-tan, buildings dimmer.
3 Glass veil too weak (after round 2 removed it); reference has a milky warm sheen strongest upper and right.
4 Interior lacks cool grey-olive shadow cast.
5 Background paler, yellower, flatter than reference's rust red.
6 Less near/far separation.
7 Surfaces too clean; little ambient occlusion or dirt.
8 Vegetation too green and bright.
9 No visible grain.
10 Lamps smaller, dimmer, less bloom.
11 Glass highlight lower right harder and streakier.
12 Mid-ground sharper, background smoother than reference.
13 Less vignette.
14 Highlights on structure pinker and flatter.
```

*What was changed:* Third and last look round. Round 3 contradicted round 2 on the glass veil and the interior brightness, so both were set from the measured luminance percentiles (reference p1 = 18, p50 = 41); shadows softened further (larger shadow radius), a faint even veil restored to the glass, grain raised, lamp halos added. The remaining items (terrain structure, surface dirt, ambient occlusion) are in section 8.


#### Visual match, 01-V1-conveyor-parcels (step 8B)

**Visual match, 01-V1-conveyor-parcels, round 1 (fresh sub-agent; 3 reference frames + 3 attempt frames, pre-render stills)**

```text
Matches: layout and overall tone (mean brightness 74/88/77 vs 76/94/77); left edge, middle and back parcel positions; front-face colour; foreground belt colour; depth-of-field fall-off.
1 Roller stripes far too strong and widespread (hard zebra stripes across full width; reference satin with faint ribbing, strong lines only in the light pool).
2 Extra full-width band of brown blocks at mid-distance; reference has dark floor either side of the middle parcel and a pale lit strip of belt on the left.
3 Light timing across parcels: reference lights the middle/back parcels at start and end and the front parcel in the middle; attempt brightened all together. Two specular blobs on the back box missing.
4 Belt highlight beside the parcel: reference compact hot spot hugging the parcel's right edge; attempt a wide band higher up; middle frame clipped to a featureless wash.
5 Contact shadow under the front parcel missing (reference 8-20 px soft band).
6 Parcel reads as a clean CG block: razor edges, uniform faces, side face too light, rim too wide.
7 Background darker and more contrasty; distinct pale columns.
8 Background motion: reference drifts steadily and does not loop; attempt is a closed loop.
9 Out-of-focus lights: reference one orange disc near the left edge; attempt two nearer the centre plus edge discs.
10 Printed mark too small / reads as a plain ring.
11 Small geometry offsets (straps 12 px left, top face 6 px taller, right edge 10 px right, bottom-right 8 px high).
12 Attempt crisper in the focal plane.
13 Lit right-hand belt brighter and warmer.
14 Less quiet dark area beside the middle parcel.
```

*What was changed:* Reworked the light so each lit zone reaches the parcels in turn (back parcels at the start and end, the hero in the middle); removed the band of blocks at mid-distance; reduced the lamps to one orange disc at the upper left; redrew the printed mark larger; refitted the hero parcel's corners and strap positions; added the contact shadow; softened the roller stripes. Round 2 then listed the composition, strap and mark positions, the two blurred parcels, the single bokeh lamp and the mid-clip light sweep as matching.

**Visual match, 01-V1-conveyor-parcels, round 2 (new sub-agent, pre-render stills)**

```text
Matches: composition; two straps and mark positions; two blurred parcels behind with grey label; one orange bokeh spot upper left; ribbed belt with perspective; light sweep peaking mid-clip and lighting the top cream; static parcels; shallow depth of field.
1 Grade/black level: attempt cooler, desaturated, lifted milky blacks; reference warm olive-golden with deep darks.
2 Belt: reference ribs higher contrast and readable to the bottom edge; attempt's nearest belt too defocused, darker mauve.
3 Mid-clip sweep: attempt washes out the whole right/lower-right and background.
4 Side rails: attempt has large near-white bars on both sides; reference much dimmer.
5 Background motion: reference drifts and does not loop; attempt loops.
6 Background content: reference has colour variety and receding shelf lines; attempt near-monochrome columns.
7 Top highlights on far parcel: reference attached and irregular, gone mid-clip; attempt detached round discs.
8 Main parcel ~17 px narrower on the left, ~10% shorter, bottom edge ~12 px high.
9 Contact shadow softer and lighter than the reference's tight dark one.
10 Parcel material too clean.
11 Mid parcel starts higher, darker, no bright top face; straps read as light seams.
12 Straps thinner and pure black; mark larger and sharper.
13 Attempt's depth-of-field contrast stronger.
```

*What was changed:* Warmed the grade and deepened the darks; dimmed the side rails; refitted the hero parcel's size (wider to the left, taller); tightened the contact shadow; added colour variety and shelf lines to the backdrop; lightened the middle parcel; reduced the mid-clip wash. Round 3 (on the first full render) then listed the composition, the parcel's share of the frame, the viewpoint, the depth of field and the timing of the light event as matching. The looping background was left as it was at this point; it was changed after the second Version 2 round (below).

**Visual match, 01-V1-conveyor-parcels, round 3 (new sub-agent; frames taken from the first full 1080p render)**

```text
Matches: composition (parcel spans 68-70% of width in both, same vertical position, same share of background and belt); layout of the mid and far parcels, straps and label; viewpoint and three-quarter perspective; two straps and mark in the right places; progressive depth-of-field blur; light event timing (top flashes cream mid-clip, overhead highlights dim, returns by the end); warm palette with orange bokeh and a highlight right of the parcel.
1 Contrast/black level: attempt punchier, darker background, darker top corners.
2 Conveyor ribs: hard black-and-white stripes, neutral grey, crisp to the bottom edge; reference fine low-contrast warm satin ribs that blur towards the lens.
3 Sharpness and image texture: attempt clean and razor sharp on the parcel; reference soft with grain.
4 Parcel construction: reference a soft squashed mailer with a thick lip; attempt a hard cuboid whose lip reads as a separate strip.
5 Contact shadow: nearly absent at start/end.
6 Parcel 20-25% darker (by eye) and flat-shaded.
7 Background motion: reference drifts; attempt returns to its start (loop).
8 Background darker with more saturated coloured streaks.
9 Highlights on far parcel detached discs.
10 Belt highlights: mid-clip wash far too large and white; start/end patches larger and whiter; left band horizontal not diagonal.
11 Orange bokeh more saturated, crisper; absent mid-clip.
12 Straps pure black and hard-edged.
13 Mark crisp; reads as a broken ring.
14 Parcel micro-motion smaller.
```

*What was changed:* After this round (third and last): one measured polish pass (softer, warmer ribs with lighter gaps; smaller mid-clip wash; more lens softness and grain; lower saturation; lifted background; attached flap highlights; softer straps and mark; stronger contact shadow), then both conveyor videos were re-rendered. Those changes were checked by measurement, not by a further reviewer round.


#### Visual check, 02-V2-conveyor-parcels (step 8B)

**Visual check, 02-V2-conveyor-parcels, round 1 (fresh sub-agent, pre-render stills; told the palette change is intentional)**

```text
(a) Palette change clearly visible at a glance: YES.
(b) Everything else same concept and quality: NO - concept and composition match closely, but the finish read as cleaner, harder-edged, higher-contrast CG.
Differences other than palette: near-black areas and clipped highlights; razor-sharp parcel with faint seam lines on its faces; bold light/near-black roller stripes; weak background drift (loop); thin contact shadow; flat face shading; straps wider and most saturated element; pale rails and bright frame edges; top highlights larger and pure white; label near-white; mark pure black; lid lip distinctly lighter; background less varied.
Matched: hero size and position, near corner, rear parcels, background blur, frame fill, timing of the light event.
```

*What was changed:* Rebuilt the Version 2 palette so that every colour keeps the brightness of its Version 1 counterpart (the first palette had pale rails, a near-white label and bold light/dark roller stripes of its own); narrowed the straps; removed a texture seam on the carton faces (the cardboard texture now tiles exactly). The shared items were handled in Version 1's rounds.

**Visual check, 02-V2-conveyor-parcels, round 2 (new sub-agent; frames from the final 1080p render; told the palette change is intentional)**

```text
(a) Palette change clearly visible: YES (warm brown cartons, black straps and an orange lamp against slate-grey cartons, orange straps and a blue lamp).
(b) Everything else same concept and quality: NO - concept, composition and light-sweep timing are the same, but the background did not travel like the reference's, the rear carton nearly disappeared and the belt read as even graphic stripes.
Differences other than palette (pixel measurements on 1280x720 frames):
1 Background travel missing: reference lamp slides x 130 -> 89 -> 47; attempt's sat at x 78 at start and end (loop).
2 Rear carton nearly invisible (luminance 43 against a 50 background; reference 62).
3 Rear-carton highlights detached: two round dots above the box.
4 Belt ridges much higher contrast and uniform (ridge s.d. 9-14 across the width; reference 0.7 on the left to 3.5 in the sheen).
5 Belt sheen missing: reference ridges appear only inside a soft specular patch right of centre.
6 Light sweep only adds brightness; in the reference the far-left strip dims as the right flares.
7 Right-hand belt too bright at rest (186 vs 136).
8 Top face blows out flat at the peak (236 vs 202).
9 Left short face does not react to the sweep.
10 Form shading flatter (left face 43 vs long face 51; reference 35 vs 56).
11 Contact shadow weak at start and end.
12 Mid-distance belt a pale featureless band with bright blobs either side of the second parcel.
13 Background corners darker (31-34 vs 50-52), lighter pillars.
14 Surfaces too clean: no worn corners, strap pinch or raised lip.
15 Straps wider (12-14 px vs 8 px).
16 Mark about 15 px left and slightly larger.
17 Small geometry offsets (about 10 px).
Matched: concept and framing; hero size, position, perspective and strap positions; depth of field; timing of the light event; overall frame brightness; one soft bokeh lamp upper left.
```

*What was changed:* Fixed after this round (both conveyor videos re-rendered): the warehouse now drifts at a third of the speed and no longer repeats within the clip, with the lamp placed to travel x 130 -> 47 like the reference's (1); rear carton brightened so it separates from the background, its flap highlights moved onto its top edge (2, 3); the rollers left of the glare are shaded as a flat satin sheet, rib contrast there cut from 9.7 to 3.5 (reference 2.2) and the level from 96 to 85 (reference 83) (4, 5, 7 in part); dark grooves between rollers and a stronger glare keep ribs visible inside the light at its peak, rib s.d. there 2.5 -> 7.5 (reference 20), level 218 -> 232 (reference 232) (5, 6); straps narrowed by a quarter (15). Not changed: 8-14, 16, 17.

**Visual check, 02-V2-conveyor-parcels, round 3 (new sub-agent; frames from the final, re-rendered 1080p video; told the palette change is intentional)**

```text
(a) Palette change clearly visible: YES (warm kraft-brown with black straps and an orange lamp against cool slate blue-grey with orange-red straps and a blue lamp; "it reads immediately").
(b) Everything else same concept and quality: NO - "the concept, layout and timing match closely", but the attempt reads as a flat-shaded CG render next to a photographic reference.
Differences other than palette (pixel measurements on 1280x720 frames):
1 Surface texture and shading: reference faces have cardboard grain, gradients and video grain (pixel variation about 2.9); attempt's faces near-uniform (about 0.3).
2 Contact shadow under the front box missing under the right face (minimum 57 vs 14-30).
3 Front-box geometry: reviewer places the reference's near corner at x 510 on the second strap, the attempt's at x 615. (Round 2's reviewer measured the corner at x 615-620 in both sets.)
4 The two faces barely separate (42 vs 51; reference 35 vs 58).
5 Rim: reference has a thick folded rim framing the right face; attempt a pale wedge along the bottom only.
6 Top face clips to flat white at the peak (236; reference 165-220 with a gradient).
7 Left face does not react to the sweep.
8 Belt right of the box over-bright (185 at start, 250 at the middle; reference a small hot spot falling to 140).
9 Far box lacks its label panel and strong top-edge highlights.
10 Middle box lacks its bright top rim.
11 Left rail highlight missing; pale blobs higher up and a bright patch on the right instead.
12 Belt ribs more graphic (amplitude 20 vs 14.5 at bottom right; 4.4 vs 1.5 on the dark left mid-belt).
13 Background busier: distinct vertical columns.
14 Darkest tones lifted (1st percentile 27-30 vs 18-19).
15 Mark bigger and bolder.
16 Edges too crisp.
17 Bottom-left belt darker (76 vs 85).
18 Loop return: negligible.
Matched: composition and scale (front box x 235-1105, y 285-535 against x 222-1110, y 283-527); strap positions on both boxes; shallow depth of field; timing of the light sweep; background drift (lamp at x 130, 90, 55 in the reference against 130, 90, 45); overall brightness distribution; amount of empty frame.
```

*What was changed:* After this round (third and last attempt for this item): no further changes. Items 1 and 2 of round 2 (background travel, rear carton visibility) no longer appear; what remains is the photographic surface detail and the lighting response of the carton, listed under "What could not be matched".


#### Visual match, 03-V1-mars-dome (step 8B)

**Visual match, 03-V1-mars-dome, round 1 (fresh sub-agent, pre-render stills)**

```text
Matches: composition (dome, saucer tower, arch rib to bottom right, right mast with red lights, cables); tower position and proportions; central stacked cylinders and front-left cluster; secondary arch; orange palette and white lamps; camera drift amplitude and return; radial plaza with paths and grass wedges.
1 Tone/contrast: reference brighter, hazier, lower contrast; attempt's plaza ~25-30% darker and darks near-black.
2 Depth of field: reference strong miniature look; attempt almost uniformly sharp.
3 Trees: attempt has 25-30 large near-black blobs; reference 10-12 small grey-green.
4 Shadows hard and dark.
5 Terrain: reference pale salmon with rounded hills; attempt darker rust with noisy texture and spiky peaks.
6 Dome glass: reference has a broad milky reflection on the right third, a tint upper left, a bloom lower right, and a serrated edge piece; attempt's glass nearly invisible.
7 Arch rib: reference smooth pale grey-white; attempt tan with a brick-like grid and ending further right.
8 Right foreground mast: reference chunky pale arm with ring head and bracket; attempt thin dark pole.
9 Lamps: reference 25-30 with halos; attempt 12-15, harder.
10 Building design: blue stripes and gold blocks not in reference; right-hand building should be a low wide block; left stack position; roof discs.
11 Tower: reference pale grey with faint seams; attempt tan with heavy grid.
12 Framing: attempt slightly higher/wider (far wall at y 190-200 vs 230).
13 Grass darker and browner.
14 Timing/motion matches.
```

*What was changed:* Refitted the camera (closer and wider: about 50 m from the tower, 40 degree field of view); lifted the tone of the plaza; cut the trees to about a dozen smaller ones; added the broad sky reflection, rim tint and glint to the glass; made the arch ribs smooth and pale; rebuilt the foreground mast with a ring head; raised the lamp count to about 30 with halos; removed the blue stripes and gold blocks and rebuilt the right-hand building as a low block; paled the tower. Round 2 then listed the composition and camera angle, the central cluster, the rib path, cables, masts, beacon, lamp count and camera drift as matching.

**Visual match, 03-V1-mars-dome, round 2 (new sub-agent, pre-render stills)**

```text
Matches: composition and camera angle (hub and column positions); scale and layout of the central cluster; main rib path and rear-left arch; cables, left mast, ringed right mast, beacon; lamp count and colour; warm palette with blurred background; camera drift and return; frame filled edge to edge.
1 Miniature depth of field largely missing (bottom edge, lower rib, mast, background should be heavily blurred).
2 Background terrain smooth and featureless; reference has eroded canyon walls, a darker band top right and a jagged ridge of small peaks.
3 Contrast/grade flatter and monochrome orange-tan; reference has cool grey-white structures and deep darks.
4 Lawns too bright, green and large.
5 Trees: reference ~12+ tall dark conifer shapes; attempt 6-8 small rounded bushes.
6 Foreground mast too large; dark box not in reference; one red light instead of two.
7 Glass: missing reflective haze, lit rim, sawtooth edge piece, thick left rim beam.
8 Building design: pods should be flat-topped discs with window bands and rust caps; left tank cluster position/end block; right building a striped three-storey block.
9 Shadows hard and directional instead of soft.
10 Lamps bigger and harder; reference small with soft halo and thin posts.
11 Paving darker tan without fine tile grid.
12 Perimeter wall more prominent, brownish.
13 Main rib matte tan; reference cream-white with highlight edge.
14 Hub/column shading weaker.
15 Left mast too thin and short.
16 Cable layout differs slightly.
```

*What was changed:* Added the miniature (tilt-shift) focus term so the bottom edge, the foreground mast and the background blur; added crags, a jagged ridge and a darker far wall to the terrain; cooled the structures and deepened the darks; darkened and shrank the lawns; replaced the bushes with taller conifer shapes; slimmed the foreground mast and gave it two beacons; rebuilt the ring tanks with flat tops, rust caps and window bands, and the right-hand block with stripes; softened the shadows; added a tile grid to the paving. Round 3 (on the first full render) then listed the composition, hub and rib geometry, cables, building placement, sharp mid-ground with blurred mast, beacons, lamps and the looping drift as matching.

**Visual match, 03-V1-mars-dome, round 3 (new sub-agent; frames taken from the first full 1080p render)**

```text
Matches: overall composition (tower left of centre, wide diagonal rib to bottom right, foreground mast at right, mountains behind); hub height and the main rib's direction and width; cable lines; placement of the building groups; sharp mid-ground with blurred foreground mast; two red beacons, white ground lights and the looping camera drift; orange background / pale structure palette.
1 Background washed out and far too blurred; reference only slightly soft with crisp rock facets, saturated red-orange, dark red-brown band top right.
2 Grade flatter and less saturated; cast shadows hard dark blobs where the reference has soft occlusion-style shading.
3 Camera reads higher and steeper (far perimeter at y 190 vs 230).
4 Level of detail lower: window rows, ports, panel seams, ribbed disc underside, rib panel lines.
5 Dome glass: reference nearly clear with reflections and a rim highlight; serrated edge piece missing; attempt an orange-tinted shell.
6 Trees and grass: reference dark green conifers on dark olive grass; attempt near-black-brown shapes on tan-brown patches.
7 Lamps fewer, without visible posts or halo; bottom-right bokeh glow missing.
8 Tower disc wider, flatter, light underside.
9 Foreground mast thicker, more blurred, simpler; beacons smeared.
10 Bottom-right quadrant emptier.
11 Ribs/arches: left rib thinner; back-right arch more obvious.
12 Left mast vertical with a ring; reference tilted with a cap.
13 Building scale/layout slightly off.
14 Drift slightly smaller (3-4 px vs 5-8 px).
```

*What was changed:* After this round (third and last): one measured polish pass (much less background blur, stronger rock texture and a darker far band, deeper mid-tones and more saturation, greener and darker planting, darker undersides, stronger lamp halos), then both Mars videos were re-rendered. Those changes were checked by measurement, not by a further reviewer round.


#### Visual check, 04-V2-mars-dome (step 8B)

**Visual check, 04-V2-mars-dome, round 1 (fresh sub-agent, pre-render stills; told the camera-movement change is intentional)**

```text
(a) Camera-movement change clearly visible: YES (large swing and push-in versus a few pixels of drift).
(b) Everything else same concept and quality: NO - same concept, but read as a simplified, lower-detail model, and the start/end composition had the main rib running straight at the camera and hiding the tower.
Differences other than camera movement: start/end composition; foreground mast and its red lights absent (a Version 1 prop); lower geometry and surface detail; simplified terrain; glass less present; trees smooth dark blobs; floor darker; lamps with no glow on visible poles; rib/cable layout; mid-ground not crisp; more bare floor.
```

*What was changed:* Fixed after this round: orbit shifted so the rib no longer hides the tower; lamp glow added; poles shortened.

**Visual check, 04-V2-mars-dome, round 2 (new sub-agent; frames from the 1080p render of the first orbit design; told the camera-movement change is intentional)**

```text
(a) Camera-movement change clearly visible: YES (the reference's middle frame is offset about 10 px; the attempt's middle frame is a large orbit and push-in, the saucer growing from about 325 px to 450 px wide).
(b) Everything else same concept and quality: NO - same concept, but it read as a clean low-poly model next to the reference's detailed, hazy, shallow-focus miniature, and the start/end composition differed from the reference's.
Differences other than camera movement (measurements on 1280x720 frames):
1 Foreground depth layer missing: the large out-of-focus mast with two red lights at right, and the blurred rib end.
2 Main rib position at start/end: flatter, running to the right edge, crossing nothing.
3 Right third of the lower frame bare paving.
4 Glass: reference clearly present (milky reflections, sawtooth edge, hotspot); attempt's almost invisible apart from one soft white blob that reads as a haze patch.
5 Depth of field: attempt nearly uniformly sharp.
6 Model and texture detail lower (windows, hatches, ladders, seams, grime).
7 Trees smooth cone shapes.
8 Background darker, browner mountain silhouettes with a patch of lighter sky upper right.
9 Darker and flatter (mean luminance 98 vs 107, 95th percentile 148 vs 168).
10 Hard, long cast shadows.
11 Ground: grey-brown paving with a prominent tile grid and large flat lawns.
12 Right-hand building a stepped block; white pods washed out by the haze blob.
13 Front tank cluster further right, cut off by the frame bottom.
14 Saucer flatter.
15 Lamps smaller, cooler, fewer (about 20 vs 25).
16 Viewpoint higher.
17 Left mast missing at start; cables run off the frame.
18 Cleaner, crisper image.
19 Plain perimeter wall.
Matched: concept and palette; tower size and position at start/end; building types; lamps; loop; black level.
```

*What was changed:* Fixed after this round (Version 2 re-rendered): items 1, 2, 3, 13, 16 and 17 all came from where the first orbit design started (30 degrees round the tower from the reference position, without the foreground pole). The orbit now starts exactly on the Version 1 frame - frame 0 of Version 2 is pixel-identical to frame 0 of Version 1 - keeps the foreground pole, and swings 30 degrees away and back, so the start and end compositions are the reference's. The sky reflection in the glass now fades by 75% as the camera leaves the base position, so it no longer reads as a haze patch (4, 12). Not changed: 5-11, 14, 15, 18, 19, which are shared with Version 1 and discussed under "What could not be matched".

**Visual check, 04-V2-mars-dome, round 3 (new sub-agent; frames from the final, re-rendered 1080p video; told the camera-movement change is intentional)**

```text
(a) Camera-movement change clearly visible: YES (the reference's start-to-middle frame difference is about 9 levels, the attempt's about 33: its middle frame is higher, closer and swung to the left of the tower, returning to the start framing at the end).
(b) Everything else same concept and quality: NO - "the concept and layout are the same", but the attempt reads as a clean low-detail 3D model next to the weathered, hazy, photoreal reference.
Differences other than camera movement (measurements on 1280x720 frames):
1 Surface detail much lower (panel seams, grime, hatches, ladders, stripes); fine-detail contrast in the centre about 3.2 vs 4.3.
2 Glass far less present: no strong reflections or grey-blue haze through it; serrated seam at right missing.
3 Background: reference a pale, heavily blurred stratified cliff on the left and small jagged peaks on the right; attempt a wavy noise texture on the left and large flat-shaded silhouettes on the right.
4 Trees smooth teardrop shapes (similar count, about 15).
5 Harder cast shadows and deeper blacks (darkest 1% about 37 vs 45), no haze inside the dome.
6 Foreground mast a plain blurred tube with a rounded cap and two red glows; distant masts thin poles with rings.
7 Glass highlight bottom right a large diffuse bloom (99th percentile 198 vs 179); reference a small tight spot.
8 Structures warmer cream with terracotta drum tops; tan fins at the tower base.
9 Saucer a flattened ellipsoid about 340 px wide (reference stepped funnel, about 290 px).
10 Right-hand building a stack of plain cubes.
11 Regular concentric tile grid, lighter lawns, a second inner ring wall.
12 Background texture and mid-ground crisp; reference has stronger depth of field.
13 Lamps slightly smaller with a weaker halo (4-5 px vs 6-8 px); number and spread similar.
14 An extra horizontal cable from the hub to the right frame edge.
15 Middle frame darker (93 vs 104), "though this follows from the changed view".
Matched: concept and composition at start and end (tower slightly left of centre, arch rib sweeping to bottom right, blurred diagonal mast in the right foreground, masts with cables); building layout; palette and exposure (mean frame colour 137,101,79 against 136,100,75); lamps; red lights on the foreground mast; no empty areas; start and end frames match each other.
```

*What was changed:* After this round (third and last attempt for this item): no further changes. The composition items of round 2 (missing foreground layer, rib position, empty lower right, tank cluster position, missing left mast) no longer appear; what remains is model and surface detail shared with Version 1, listed under "What could not be matched".


## 6. ZIP test (step 8A-9)

Each ZIP was extracted into a new empty folder, installed with `npm ci` from its lockfile, and one
3840×2160 frame of each composition was rendered with the README's `remotion still` command
(`--scale=1 --gl=angle`; plus the browser path on this machine, see section 9).


| step | result |
|---|---|
| conveyor-parcels | npm-ci exit=0 seconds=8 files=300 — pass |
| conveyor-parcels | V1-conveyor-parcels still exit=0 seconds=268 size=3840 2160 — pass |
| conveyor-parcels | V2-conveyor-parcels still exit=0 seconds=263 size=3840 2160 — pass |
| mars-dome | npm-ci exit=0 seconds=8 files=300 — pass |
| mars-dome | V1-mars-dome still exit=0 seconds=231 size=3840 2160 — pass |
| mars-dome | V2-mars-dome still exit=0 seconds=220 size=3840 2160 — pass |

## 7. Render times

Machine: 4-core Intel Xeon 2.1 GHz cloud container, 15 GB RAM, **no GPU** (software WebGL through
ANGLE/SwiftShader), `--concurrency=1`. 1080p times are the measured wall-clock times of the final
renders (run one after another, nothing else on the machine), including PNG frame capture and
H.264 encoding. 4K is estimated: one 4K frame and a run of four consecutive 4K frames were
rendered per project, and the difference gives the per-frame cost.

| video | 1080p, whole clip (measured) | 1080p per frame | 4K per frame (estimated) | 4K whole clip (estimated) |
|---|---|---|---|---|
| 01-V1-conveyor-parcels | 1907 s (31.8 min) | 6.1 s | 21 s render + encode ≈ 21-24 s | ≈ 2 h |
| 02-V2-conveyor-parcels | 1955 s (32.6 min) | 6.2 s | as 01 | ≈ 2 h |
| 03-V1-mars-dome | 1120 s (18.7 min) | 3.6 s | 5.2 s render + encode ≈ 6-8 s | ≈ 35-40 min |
| 04-V2-mars-dome | 1137 s (19.0 min) | 3.7 s | as 03 | ≈ 35-40 min |

The first frame of any render compiles every shader: 52-56 s at 1080p and 205-232 s at 4K on this
machine (included in the totals above). Measured 4K samples: conveyor 232.4 s for one frame and
295.3 s for four (21.0 s per further frame); Mars 205.1 s and 220.8 s (5.2 s per further frame).
The Mars scene is bound by geometry rather than pixels, which is why it scales so little with
resolution. A machine with a GPU would be faster by an order of magnitude or more.


## 8. What could not be matched, and why

Both references are photographic-quality footage: A is live action (or a render indistinguishable
from it), B is a detailed offline 3D render. Both videos here are built from code alone, with no
image, model or scan assets, as the brief requires. That sets the ceiling, and every reviewer's
closing verdict ("clean CG next to a photographic original") comes back to it.

**Look measures.** The ±10% target was met on about 60% of the measures across the five
sampled moments, not on all of them (section 2). The ones that stay outside:

- *Glow radii* (both references). The measure follows the falloff around the brightest point of the
  frame. In A that point is a specular patch whose shape depends on real roller wear; in B it is a
  small glint on the glass. The position and size of the bright area match, the falloff does not.
- *Contrast by thirds* (both). A's top third holds a real warehouse with more tonal variety than a
  procedural backdrop; B's top and middle thirds hold eroded cliffs and detailed buildings with
  deeper local contrast than the procedural terrain and panel textures reach.
- *p1 in A* sits at 11 where the reference is 7.5-9: the reference's darkest pixels are the black
  straps and the shadow under the carton lip; lowering the black level further crushed p5, which
  matches.
- *p99 in B* is 80 where the reference is 72: the reference never clips; here the lamp cores and
  the glass glint are the top percentile.

**Things in the references that are not reproduced:**

- A: the hero parcel is a soft, slightly squashed mailer with a thick folded lip, worn corners and
  straps that pinch it. Here it is a bevelled box with a raised lid, a rim and a cardboard texture.
- A: the reference's belt shows real, irregular specular streaks. Here the streaks are procedural
  noise; rib contrast inside the glare is about a third of the reference's.
- A: the warehouse background is a blur of real racking with colour variety. Here it is rows of
  procedural posts, beams, goods and one lamp, drifting at the reference's speed.
- B: fine model detail - window rows, hatches, ladders, the ribbed underside of the hub, the
  serrated (broken-edge) glass piece at the right, leafy trees with trunks. The buildings here are
  procedural solids with panel-seam and window-band textures, the trees are layered cones.
- B: the reference is lit almost without cast shadows (heavy dust diffusion plus ambient occlusion).
  Here a soft-edged sun shadow remains; there is no ambient-occlusion pass.
- B: the reference's cliff wall fills the whole background with rock facets. Here the terrain is a
  height field with baked relief: the same colours and haze, less structure.
- B: the reference's lower viewpoint could not be matched exactly together with the on-screen size
  of the near and far tanks; the fitted camera (section 1) favours the tank sizes and sits a little
  higher, so the far perimeter wall is about 40 px higher in frame at 720p.

**Version 2 "same quality" question.** Both Version 2 reviewers answered *yes* to "is the change
clearly visible" in every round and *no* to "is everything else the same concept and quality" -
each time saying the concept is the same and listing the photographic-detail gaps above, which
Version 2 shares with Version 1. The items that were specific to Version 2 were fixed (section 5).

## 9. Notes on this render machine

- Rendered in a cloud container without a GPU: Chrome's ANGLE backend falls back to software
  (SwiftShader). `--gl=angle` works; frames are identical to what a GPU would produce up to driver
  rounding, only slower.
- Remotion could not download its own headless browser here (the download host is not on this
  machine's network allow-list), so every command in this report was run with one extra flag,
  `--browser-executable=<path to the pre-installed chrome-headless-shell>`. The README commands
  are otherwise used unchanged, and do not need that flag on a normal machine.
- Renders were run with `--concurrency=1`; two software-GL tabs at once exceeded the frame timeout
  on this machine.
- Remotion 4 by default converts frames to H.264 with the BT.601 matrix and leaves the stream
  untagged, which most players decode as BT.709 (about 1% colour error). This was caught when the
  encoded frames were compared with the lossless ones; both projects now set
  `Config.setColorSpace("bt709")` and all four videos were re-rendered with it. The render
  command itself is the one from the brief.
- No MCP servers, no AI image or video generators, and no stock footage or images were used. The
  two reference clips are not in the repository or in the ZIPs.

