# QC report: two references → four videos
Deliverables in this folder:
- **Videos:** `01-V1-rating-dashboard.mp4`, `02-V2-rating-dashboard.mp4`, `03-V1-hud-alert.mp4`, `04-V2-hud-alert.mp4`.
- **Project ZIPs:** `rating-dashboard-project.zip`, `hud-alert-project.zip`.
- **Checks:** this report, with check images and data in `qc/` and `lookdev/`.
## 1. Analysis (Step 2)

### Reference A: `rating-dashboard`

| Item | Finding |
|---|---|
| Duration / frames | 13.000 s, 390 frames, 30/1 fps, 596×336 preview (ffprobe) |
| 2D or 3D | **3D.** A flat UI panel lying on a tilted plane, filmed through a long lens. Perspective foreshortening and a depth-of-field band confirm the 3D camera. |
| Loop | No. The clip starts mid-move and the counters keep growing; first and last frames differ completely. |
| Camera | Telephoto. Fitted from a homography of the 5×5 star grid: vertical FOV ≈ 11.0°, focal ≈ 1741 px at 336 px height. The camera slides along the panel's header direction on a sine ease, effectively finishing by 12.1 s. The pan was fitted frame by frame with a warp search: 4.95 units in x and −0.15 in y. |
| Elements | Header "Send us your feedback" over a hatched band; average-rating badge (4.x, the decimal re-rolls every 9–12 frames); 5×5 star grid (yellow/grey); per-row review counters growing linearly; three vertical rules; four review cards (avatar disc, "Your Review" pill, star rating); fine diagonal LCD lines over the whole surface. |
| Colours (sampled) | Panel #284F5E; badge #438B9A; whites #FCECF7 (pinkish); star yellow #FCDF3A; grey star #B6B1B8; avatar blue #1E9AD0; ring #3E94BA; review label #2B92C4; haze toward top right ≈ #62899B |
| Timing beats | Pan eases in from 0 s and settles at about 12.1 s. The counters run continuously (5★ ≈ 626/s, 4★ ≈ 186/s, 3★ ≈ 11/s, 2★ ≈ 4/s, 1★ ≈ 0.3/s). The badge decimal flips every 9–12 frames throughout. |
| Light / atmosphere / texture (measure-look.py, 5 frames) | Flat, even UI light with no key light. A screen-anchored milky haze lifts the top-right toward #62899B. Effectively no grain (std ≈ 0.000–0.0013; compression removes it). Mild sharpening. Strong tilt-shift style depth of field: a steep sharp band across the centre, with blur growing toward the left and right. Corners are slightly brighter than the centre at the start (vignette ratio 1.20) because of the haze. |
| Tech choice | three.js (WebGL2 via ANGLE). One textured plane carries canvas-drawn UI (static layer plus a per-frame dynamic layer). A custom HDR post chain adds depth of field with a camera-fixed tilt band, bloom, chromatic aberration, limited-overshoot sharpen, grain and dither. Everything is driven by `useCurrentFrame()`. |
| V2 choice | **Camera movement.** A's identity is its sliding telephoto move, so V2 orbits 24°, lifts 9°, pushes in 12% and drifts from the rating block to the review cards instead of sliding. |

### Reference B: `hud-alert`

| Item | Finding |
|---|---|
| Duration / frames | 10.000 s, 300 frames, 30/1 fps, 596×336 preview; no cuts |
| 2D or 3D | **3D (2.5D).** A HUD screen plane yawed about 17–20° (the right side recedes), plus a slow push-in and slight drift. Depth of field leaves a vertical sharp band through the panel, with the code on the left and the bars on the right soft. |
| Loop | No. The push-in is one-directional and the readout keeps changing. |
| Elements | Chamfered HUD frame with top and bottom tabs; readout (e.g. 15138.98) changing every frame; warning triangle; large "ALERT" word with a dim offset copy behind it; four segmented bar meters (orange, blue, orange, dim) on tall translucent grey bands; data dot matrix; scrolling code text behind; a red hotspot at upper left; dust and scratches on the glass; faint display mesh; angled HUD lines. |
| Colours (sampled) | Background left #430D06 → right #1D0403; centre #34100A; hotspot #9B2B17; ALERT core (220, 72, 6) ≈ #DC4806, edges #E76123; code #762619–#834034; bars orange #F0621C, blue (muted) ≈ #3C7AB4 |
| Timing beats | ALERT flicker: holds of 1–3 frames, about 61% full, 30% mid, 9% low. Triangle dims to about 0.42 for 2–6 frames and is full about 70% of the time. Readout changes every frame. Bars step every 10–20 frames. Code scrolls up about 16 px/s at native scale. Push-in runs over the whole 10 s. Per-frame envelopes were measured for ALERT and the triangle. |
| Light / atmosphere / texture (5 frames) | Monochrome red grade, saturation about 0.83. Hues: shadows 3.7°, mids 6.3°, highlights 11.3°. Low key (p50 ≈ 0.089, p95 ≈ 0.20). Emissive glow on ALERT and the lines; a smoky, uneven background; a soft vignette (corner/centre ≈ 0.41); low grain (≈ 0.0013); heavy defocus outside the centre band. |
| Tech choice | three.js plane with layered canvas textures: scrolling code (repeat-wrapped, mip-biased for softness), static HUD, glyph masks (R=ALERT, G=triangle, B=offset copy), a per-frame layer for bars, and a bright layer for readout and dots. A shader-built background provides the gradient, light pool, smudge noise, hotspot and streak. Same post chain as A. Flicker follows the measured envelopes, which are timing data only. |
| V2 choice | **Palette.** B's identity is its single-hue red danger grade, so V2 is the same piece in an icy-cyan "system" grade with an amber accent bar. Only the palette changes. |

### Assumptions made

- The "shutterstock" watermark in both references is ignored. It is not reproduced and not counted as a look feature.
- Text, numbers, avatars, code and icons are original, drawn in code to match the style; they are not copies.
- Badge decimals (A) and bar levels (B) follow seeded random sequences with the measured timing, not the reference's exact values.
- The ALERT and triangle brightness envelopes in V1 of B reuse the reference's measured per-frame timing. This is timing data only (no pixels), and a switch in `config.ts` turns on a procedural flicker instead.

## 2. Look development (step 4A)
Each project has `scripts/measure-look.py` and a `LookDev-<short>` composition that renders three key moments. `scripts/lookdev.sh` compares each moment with the matching reference frame, saving numbers and a side-by-side image (`lookdev/compare-<frame>.png`). Tolerance is ±10% per metric and ±10° per hue. The `glow_*` metrics are skipped for A, which has no emissive glow. A ✗ marks a metric outside tolerance.

### A: `rating-dashboard` (final settings; out of tolerance per moment: 4, 2, 3)

| metric | frame 0: ref / mine (diff) | frame 195: ref / mine (diff) | frame 387: ref / mine (diff) |
|---|---|---|---|
| lum_p1 | 0.2529 / 0.2737 (+8.2%) | 0.2518 / 0.2754 (+9.4%) | 0.2515 / 0.2776 (+10.4% ✗) |
| lum_p5 | 0.2815 / 0.2793 (-0.8%) | 0.2815 / 0.2793 (-0.8%) | 0.2815 / 0.2813 (-0.1%) |
| lum_p50 | 0.3213 / 0.2941 (-8.5%) | 0.3129 / 0.2902 (-7.3%) | 0.3448 / 0.3028 (-12.2% ✗) |
| lum_p95 | 0.9422 / 0.9393 (-0.3%) | 0.9445 / 0.9537 (+1.0%) | 0.9416 / 0.9540 (+1.3%) |
| lum_p99 | 0.9574 / 0.9568 (-0.1%) | 0.9565 / 0.9569 (+0.0%) | 0.9557 / 0.9568 (+0.1%) |
| pct_above_90 | 7.1369 / 6.2909 (-11.9% ✗) | 11.3999 / 10.6778 (-6.3%) | 14.9883 / 14.1394 (-5.7%) |
| pct_below_5 | 0.0000 / 0.0000 (+0.0%) | 0.0000 / 0.0000 (+0.0%) | 0.0000 / 0.0000 (+0.0%) |
| mean_sat | 0.4673 / 0.4765 (+2.0%) | 0.4471 / 0.4570 (+2.2%) | 0.4299 / 0.4399 (+2.3%) |
| hue_shadows | 196.3501 / 196.7609 (+0.4d) | 196.4130 / 196.7124 (+0.3d) | 196.5735 / 196.7727 (+0.2d) |
| hue_mids | 196.3140 / 197.1603 (+0.8d) | 195.8568 / 196.5487 (+0.7d) | 196.6133 / 197.3046 (+0.7d) |
| hue_highlights | 38.0150 / 39.8569 (+1.8d) | 322.0866 / 320.6447 (-1.4d) | 320.6256 / 316.7904 (-3.8d) |
| glow_r50 | 0.4167 / 0.0506 (-87.9%) | 0.1399 / 0.0446 (-68.1%) | 0.1012 / 0.0387 (-61.8%) |
| glow_r25 | 0.5000 / 0.1905 (-61.9%) | 0.5000 / 0.2024 (-59.5%) | 0.5000 / 0.1577 (-68.5%) |
| glow_r10 | 0.5000 / 0.3631 (-27.4%) | 0.5000 / 0.4137 (-17.3%) | 0.5000 / 0.1845 (-63.1%) |
| glow_peak | 0.9624 / 0.9596 (-0.3%) | 0.9611 / 0.9594 (-0.2%) | 0.9579 / 0.9593 (+0.2%) |
| contrast_top | 0.6730 / 0.6722 (-0.1%) | 0.6708 / 0.6750 (+0.6%) | 0.6686 / 0.6750 (+1.0%) |
| contrast_mid | 0.5954 / 0.6150 (+3.3%) | 0.6612 / 0.6747 (+2.0%) | 0.6590 / 0.6761 (+2.6%) |
| contrast_bot | 0.4965 / 0.5752 (+15.9% ✗) | 0.4807 / 0.5579 (+16.0% ✗) | 0.6461 / 0.6677 (+3.3%) |
| contrast_left | 0.5774 / 0.5844 (+1.2%) | 0.5785 / 0.5839 (+0.9%) | 0.5810 / 0.5981 (+2.9%) |
| contrast_centre | 0.6434 / 0.6035 (-6.2%) | 0.6680 / 0.6781 (+1.5%) | 0.6691 / 0.6775 (+1.3%) |
| contrast_right | 0.6713 / 0.6725 (+0.2%) | 0.6674 / 0.6727 (+0.8%) | 0.6635 / 0.6725 (+1.4%) |
| grain | 0.0000 / 0.0012 (+60.4% ✗) | 0.0013 / 0.0013 (-4.1%) | 0.0011 / 0.0012 (+6.2%) |
| detail_lapvar | 0.0076 / 0.0093 (+22.2% ✗) | 0.0069 / 0.0091 (+31.5% ✗) | 0.0075 / 0.0090 (+20.4% ✗) |
| vignette_ratio | 1.2001 / 1.1351 (-5.4%) | 1.2479 / 1.1891 (-4.7%) | 0.7607 / 0.7231 (-4.9%) |

![rating-dashboard frame 0: reference left, LookDev right](lookdev/rating-dashboard-compare-0.png)

![rating-dashboard frame 195: reference left, LookDev right](lookdev/rating-dashboard-compare-195.png)

![rating-dashboard frame 387: reference left, LookDev right](lookdev/rating-dashboard-compare-387.png)

### B: `hud-alert` (final settings; out of tolerance per moment: 15, 17, 16)

| metric | frame 0: ref / mine (diff) | frame 150: ref / mine (diff) | frame 297: ref / mine (diff) |
|---|---|---|---|
| lum_p1 | 0.0307 / 0.0293 (-4.5%) | 0.0307 / 0.0293 (-4.5%) | 0.0346 / 0.0293 (-15.3% ✗) |
| lum_p5 | 0.0385 / 0.0340 (-11.5% ✗) | 0.0401 / 0.0349 (-13.1% ✗) | 0.0401 / 0.0349 (-13.1% ✗) |
| lum_p50 | 0.0899 / 0.0960 (+6.8%) | 0.0886 / 0.0991 (+11.9% ✗) | 0.0890 / 0.1008 (+13.3% ✗) |
| lum_p95 | 0.1856 / 0.2268 (+22.2% ✗) | 0.2024 / 0.2498 (+23.4% ✗) | 0.2096 / 0.2518 (+20.2% ✗) |
| lum_p99 | 0.2491 / 0.3373 (+35.4% ✗) | 0.3613 / 0.4506 (+24.7% ✗) | 0.3775 / 0.4632 (+22.7% ✗) |
| pct_above_90 | 0.0000 / 0.0000 (+0.0%) | 0.0000 / 0.0000 (+0.0%) | 0.0000 / 0.0000 (+0.0%) |
| pct_below_5 | 12.7012 / 14.0440 (+10.6% ✗) | 15.6495 / 13.4608 (-14.0% ✗) | 12.5464 / 12.8865 (+2.7%) |
| mean_sat | 0.8166 / 0.7505 (-8.1%) | 0.8303 / 0.7529 (-9.3%) | 0.8299 / 0.7565 (-8.8%) |
| hue_shadows | 4.1795 / 355.2024 (-9.0d) | 3.6526 / 355.3124 (-8.3d) | 3.9644 / 355.4444 (-8.5d) |
| hue_mids | 7.0433 / 2.1356 (-4.9d) | 6.3374 / 2.4854 (-3.9d) | 6.4412 / 2.5890 (-3.9d) |
| hue_highlights | 9.3429 / 9.1588 (-0.2d) | 11.2963 / 10.8799 (-0.4d) | 11.8329 / 12.0127 (+0.2d) |
| glow_r50 | 0.0357 / 0.0327 (-8.3%) | 0.0208 / 0.0357 (+71.4% ✗) | 0.0268 / 0.0357 (+33.3% ✗) |
| glow_r25 | 0.3869 / 0.1488 (-61.5% ✗) | 0.0476 / 0.1548 (+225.0% ✗) | 0.2887 / 0.1935 (-33.0% ✗) |
| glow_r10 | 0.5000 / 0.5000 (+0.0%) | 0.5000 / 0.5000 (+0.0%) | 0.5000 / 0.5000 (+0.0%) |
| glow_peak | 0.2959 / 0.3534 (+19.4% ✗) | 0.3736 / 0.4661 (+24.7% ✗) | 0.3989 / 0.4774 (+19.7% ✗) |
| contrast_top | 0.1487 / 0.1976 (+32.9% ✗) | 0.1217 / 0.1843 (+51.4% ✗) | 0.1053 / 0.1815 (+72.4% ✗) |
| contrast_mid | 0.1815 / 0.2112 (+16.3% ✗) | 0.2794 / 0.3273 (+17.2% ✗) | 0.3264 / 0.3886 (+19.0% ✗) |
| contrast_bot | 0.1329 / 0.1710 (+28.7% ✗) | 0.1417 / 0.1828 (+29.0% ✗) | 0.1428 / 0.1778 (+24.4% ✗) |
| contrast_left | 0.1151 / 0.1537 (+33.6% ✗) | 0.1313 / 0.1748 (+33.1% ✗) | 0.1393 / 0.1715 (+23.1% ✗) |
| contrast_centre | 0.1586 / 0.2082 (+31.2% ✗) | 0.2499 / 0.3031 (+21.3% ✗) | 0.2587 / 0.3326 (+28.5% ✗) |
| contrast_right | 0.1176 / 0.1440 (+22.4% ✗) | 0.1079 / 0.1448 (+34.3% ✗) | 0.1165 / 0.1610 (+38.2% ✗) |
| grain | 0.0006 / 0.0015 (+41.1% ✗) | 0.0013 / 0.0015 (+11.3% ✗) | 0.0013 / 0.0016 (+13.9% ✗) |
| detail_lapvar | 0.0008 / 0.0009 (+16.8% ✗) | 0.0009 / 0.0010 (+10.1% ✗) | 0.0010 / 0.0010 (+4.5%) |
| vignette_ratio | 0.5590 / 0.4609 (-17.5% ✗) | 0.4151 / 0.3280 (-21.0% ✗) | 0.4061 / 0.3191 (-21.4% ✗) |

![hud-alert frame 0: reference left, LookDev right](lookdev/hud-alert-compare-0.png)

![hud-alert frame 150: reference left, LookDev right](lookdev/hud-alert-compare-150.png)

![hud-alert frame 297: reference left, LookDev right](lookdev/hud-alert-compare-297.png)

## 3. Look over time (5 frames per video, measured on the final renders)

| video | frame 1 | frame 2 | frame 3 | frame 4 | frame 5 |
|---|---|---|---|---|---|
| 01-V1-rating-dashboard | f0: 4 ✗ | f97: 6 ✗ | f195: 3 ✗ | f292: 3 ✗ | f389: 3 ✗ |
| 02-V2-rating-dashboard | f0: 4 ✗ | f97: 5 ✗ | f195: 7 ✗ | f292: 7 ✗ | f389: 5 ✗ |
| 03-V1-hud-alert | f0: 14 ✗ | f75: 13 ✗ | f150: 13 ✗ | f225: 13 ✗ | f299: 13 ✗ |
| 04-V2-hud-alert | f0: 18 ✗ | f75: 18 ✗ | f150: 18 ✗ | f225: 18 ✗ | f299: 17 ✗ |

Each cell gives the number of metrics outside tolerance against the reference frame at the same time. For the V2s this count includes what V2 changes on purpose: video 02's framing moves, and video 04 changes every hue and saturation metric.

## 4. Step 8 checks

| check | 01 | 02 | 03 | 04 |
|---|---|---|---|---|
| ffprobe codec / size / fps / pix_fmt | h264 1920x1080 30/1 yuv420p | h264 1920x1080 30/1 yuv420p | h264 1920x1080 30/1 yuv420p | h264 1920x1080 30/1 yuv420p |
| frames / duration (ref) | 390 / 13.0 s (390 / 13.0 s) | 390 / 13.0 s (390 / 13.0 s) | 300 / 10.0 s (300 / 10.0 s) | 300 / 10.0 s (300 / 10.0 s) |
| full decode errors | none | none | none | none |
| black frames | 0 | 0 | 0 | 0 |
| frozen frame pairs | 0 | 0 | 0 | 0 |
| flicker: max frame-to-frame mean-luma jump (ref) | 0.4 (0.3) | 0.43 (0.3) | 2.88 (1.87) | 4.7 (1.87) |
| median frame difference (ref) | 2.261 (2.08) | 2.973 (2.08) | 1.042 (0.914) | 1.353 (0.914) |
| contact sheet | [sheet](qc/contact-01-V1-rating-dashboard.png) | [sheet](qc/contact-02-V2-rating-dashboard.png) | [sheet](qc/contact-03-V1-hud-alert.png) | [sheet](qc/contact-04-V2-hud-alert.png) |
| banding, levels ×4 | [x4](qc/banding-x4-01-V1-rating-dashboard.png): no contours | [x4](qc/banding-x4-02-V2-rating-dashboard.png): no contours | [x4](qc/banding-x4-03-V1-hud-alert.png): no contours | [x4](qc/banding-x4-04-V2-hud-alert.png): no contours |

For video 03 the largest mean-luma jumps come from the ALERT flicker, which follows brightness envelopes measured on the reference frame by frame. The jump is larger than the reference's because the ALERT and its glow cover more of the frame at 1080p than in the soft 596×336 reference. Video 04 has the same flicker under the cyan grade.

**Determinism.** Cold start: frame 90 rendered alone in a fresh browser, compared with frame 90 from a 0–90 sequence render.

```
sequence frame: element-90.png sha256 cab7b38e390bb248
cold still:     cold-V1-rating-dashboard-90.png sha256 cab7b38e390bb248
file bytes identical: True; pixels identical: True; max abs diff: 0

sequence frame: element-90.png sha256 4c99cc56fb608840
cold still:     cold-V1-hud-alert-90.png sha256 4c99cc56fb608840
file bytes identical: True; pixels identical: True; max abs diff: 0
```

**Banding.** Each image above is a full frame stretched ×4 around its per-channel median. All four renders use half-float buffers plus ±1/255 triangular dither, which is skipped on pure black and white. No contour steps are visible in the dark gradients.

**V1 vs V2 distinctness.**

![rating-dashboard V1 (top) vs V2 (bottom)](qc/v1-vs-v2-rating-dashboard.png)

![hud-alert V1 (top) vs V2 (bottom)](qc/v1-vs-v2-hud-alert.png)

## 5. Sub-agent checks: notes and fixes

Each check used a fresh sub-agent that saw only the images named in its prompt and got the prescribed wording.

- **Look checks (step 4A):** three reference/attempt pairs from the LookDev composition.
- **Visual checks (step 8):** three frames of the reference (start, middle, end) and three frames of the render at the same times.

### 5.1 Look checks: A (`rating-dashboard`)

| Round | Main differences reported, most important first | Fix applied |
|---|---|---|
| 1 | 1. No LCD/diagonal screen texture; the reference is grainier.<br>2. Lighter hazy band behind the title is missing.<br>3. Top-right haze too weak, small and saturated.<br>4. Teal slightly too dark and blue. | Added fine diagonal screen lines over the whole surface and a lighter hatched band behind the title. Replaced the depth haze with a screen-anchored veil toward the top right, fitted to the gradient measured on the reference. Set the panel to the sampled #284F5E. Made the haze greyer. Cut bloom (strength 0.2 → 0.08) and sharpening (0.38 → 0.22). |
| 2 | 1. Background a little bluer and darker.<br>2. Corner glow tighter than the reference.<br>3. Badge fill too light.<br>4. Whites too cold (the reference whites are pinkish).<br>5. Grain. | Removed the veil's negative floor, which had darkened the lower left. Re-measured the bottom-left colours and the veil falloff. The badge, white and background colours were already the values sampled from the reference, and measured hue sat within ±3°, so I kept them. |
| 3 | 1. Background still cooler.<br>2. Whites cold.<br>3. Slight bloom around whites (the reference has none).<br>4. Stars looked bevelled.<br>5. Grain. | Bloom almost off (threshold 0.8, strength 0.05). Sharpening 0.22 → 0.12: the "bevelled" stars were sharpening halos, since the stars are flat-filled. Grain 0.0055. I kept the colour comments as a known disagreement, because the measured hues match within ±10° (see §3). |

### 5.2 Look checks: B (`hud-alert`)

| Round | Main differences reported, most important first | Fix applied |
|---|---|---|
| 1 | 1. Attempt brighter and flatter, with lifted blacks.<br>2. Weak vignette.<br>3. Haze veil too even.<br>4. Glow on ALERT weaker. | Added a light pool centred on the panel, with darker surroundings and corners. Added smudge fbm so the background is uneven and smoky. Increased glyph glow. |
| 2 | 1. Still brighter, with lifted shadows.<br>2. Shadows too orange; the reference has crimson-magenta shadows under orange highlights.<br>3. Too much haze. | Shifted the shadows toward crimson: background #42100D → #190407, haze #6A1408. Darkened the panel interior (`panelShade`). Added sparkle dots to the matrix. |
| 3 | Same direction: brighter, flatter, hazier, weaker vignette. | Compromise. The measured medians (lum_p1/p50/p99) already matched within ±10%, and pushing further toward the agent's "near black" description broke the measured numbers. I settled between the two (`look.ts` SURFACE values). This is listed under limitations in §8. |

### 5.3 Visual checks: video 01 (V1 `rating-dashboard`)

| Round | Main differences reported | Fix applied |
|---|---|---|
| 1 | 1. The avatars did not read as people (blobs and trapezoids).<br>2. Depth of field shallower and stronger than the reference.<br>3. Card rings too thick.<br>4. The pan covered less distance than the reference. | Redrew the avatars as flat-bottomed head-and-shoulders busts: the man with collar and tie, the woman with shoulder-length hair. Refitted the tilt-shift band (narrower slope, larger sharp band). Thinned the ring and badge borders. Refitted the pan frame by frame with a warp search: 4.95 units, up from 4.83. |
| 2 | 1. Reference watermark and compression (expected).<br>2. Badge value at the middle frame differs (4.4 against 4.9).<br>3. Final 5★ counter 9,069 against 9,070.<br>4. Minor differences in icon shape. | Retimed the 5★ rate (625.63/s) so the end frame reads 9,070. Badge decimals are seeded random by design (see §8). Reworked the woman icon. |
| 3 | Rated "a close reproduction": layout, camera path, timing, tilt, focus blur and counter values match within about 1–3% of the frame. Remaining issues:<br>1. The woman icon read as a "q"/"@".<br>2. Badge 4.4 against 4.9 at the middle frame.<br>3. Set 2 is crisper (a source-resolution difference).<br>4. Man's tie/collar too small.<br>5. Slightly bluer background.<br>6. Grey stars a touch lighter. | Redrew the woman in the reference's style: the face is white negative space framed by blue long hair, with a side fringe and a white collar V containing a small blue V. Widened the man's white collar and slimmed the tie. The badge decimals stay seeded random (see §8). This was the last of the three V1 rounds, so I checked these fixes myself on the re-rendered frames. |

### 5.4 Visual checks: video 03 (V1 `hud-alert`)

| Round | Main differences reported | Fix applied |
|---|---|---|
| 1 | 1. The ALERT and triangle power-on was too weak: the start frame was already lit.<br>2. Glow weaker.<br>3. Readout dim.<br>4. Code text too large.<br>5. Translucent bands behind the bars missing.<br>6. Push-in and yaw too small. | Used per-frame brightness envelopes measured from the reference, so the start is dim. Moved the readout to the bright layer. Made the code smaller. Added the grey bands. Raised yaw to 20° and push-in to 7.5%. Added HUD glow. Recentred the panel. |
| 2 | 1. Letters stair-stepped, like a pixel/LED grid.<br>2. Background brighter.<br>3. Triangle visible too early.<br>4. Code too sharp and large.<br>5. Bands too faint.<br>6. No particle cluster at top left. | The stair-steps came from bilinear sampling of a coarse mip. Replaced that with a 9-tap `softMip` and moved the screen mesh under the emissive layers. Applied a 1.5 gamma to the flicker envelope. Code size 7, mip bias 1.9. Bands alpha 0.34. Added a dust cluster at the top-left corner and the second dot block. Darkened the panel interior. |
| 3 | 1. **ALERT and the triangle were blurred while the code and frame lines were sharp.** The cause: the round-1/2 look compromise had dropped the sharp glyph gain to 0.1 while the coarse-mip halo stayed at 0.75.<br>2. ALERT lit too late at the start.<br>3. Code too legible and running across the panel.<br>4. Grade brighter and flatter, with a weaker vignette.<br>5. Thin outline, little glow.<br>6. Dust cluster too faint, too many streaks elsewhere.<br>7. Push-in about 8% against about 3%.<br>8. "T" touching the frame.<br>9. One meter nearly full height. | Sharp glyph gain 0.1 → 0.55; halo 0.75 → 0.4 at a finer mip (lod 4.2 → 3.3), so the letters are crisp neon with a hot core. ALERT flicker gamma 1.5 → 1.0 (the triangle keeps 1.5). Code mip bias 1.9 → 2.3, and the code is held back by 70% behind the panel glass. Denser, round, feathered dust patch at the top-left corner, with streaks only inside it. Push-in 7.5% → 3.5%. ALERT size 114 → 106 and moved 2 units left. Meter ceilings lowered to 0.72–0.82. This was the last V1 round, so I checked the fixes myself on LookDev stills and the final render. Point 4 is a known disagreement (see §8). |

### 5.5 Visual checks: V2 videos (with the "intentionally changes…" clause)

| Video | Round 1 answer | Fix applied |
|---|---|---|
| 02 (camera) | **Change clearly visible: yes.** "the camera also rolls and pushes in a lot… numbers about twice as large". Same concept, but lower quality for two reasons: the person icons were malformed, and the "Your Review" cards were mostly out of frame in the middle and end. | Rebuilt the icons (shared with V1). Reduced the orbit from 38° to 30° and the push-in from 24% to 17%, and added a drift of the focus point toward the cards so they stay in frame. |
| 04 (palette) | **Change clearly visible: yes.** The cyan grade is unmistakable. Remaining differences overlapped with video 03 (letter stair-steps, faint bands, no dust cluster, panel interior). | Same fixes as 03 (shared code). |

| Video | Round 2 answer | Fix applied |
|---|---|---|
| 02 (camera) | **Change clearly visible: yes** (roll and push-in "clearly visible"). Same concept: yes. Same quality: no. The person icons were still broken, and the "Your Review" cards were mostly out of frame in the middle and end frames. | Same icon redesign as 01 round 3. Retimed the V2 move: orbit 30° → 24°, push-in 17% → 12%, focus drift (2.4, 0.9) → (6.2, 0.6) units. The move now travels from the rating block to the review cards and ends on three complete cards. |
| 04 (palette) | **Change clearly visible: yes** ("applied consistently, including the meters, the corner flare, the frame lines"). Same concept: yes. Quality close but not equal, for the same reasons as 03 round 3: blurred ALERT, late reveal, code too prominent. | Same fixes as 03 round 3 (shared code). |

### 5.6 Final V2 checks (round 3, on the delivered renders)

| Video | Is the change clearly visible? | Same concept and quality? | Remaining notes |
|---|---|---|---|
| 02 (camera) | **Yes.** "The middle frame is already roughly 1.5–2x closer… by the end the screen has rotated so the pills stand almost upright." | **Yes.** "Apart from the camera, set 2 is the same concept at equal or higher quality." | 1. Badge 4.4 against x.9 (seeded random by design).<br>2. Icons look "stiffer" or geometric, but they are people.<br>3. The end frame is mostly review cards with an empty lower third. This follows from the camera change, which ends on the cards. |
| 04 (palette) | **Yes.** "The palette change is clearly visible and the swap is consistent." | **Yes.** "Everything else is the same concept… quality is comparable or higher in sharpness." | 1. Glow is tighter, and darks deeper, than the reference's hazy bloom (the trade-off in §8).<br>2. Single frame outline instead of nested lines.<br>3. Fewer scattered specks. |

Both V2s now answer yes to both questions, so the V2 fix loop stopped here.

## 6. ZIP test

Each ZIP was unzipped into an empty folder. `npm ci` ran there, then one 4K frame (`--scale=1`) of every composition was rendered. **Result: both ZIPs install cleanly with `npm ci` and render every composition at 3840×2160.** The ZIPs were rebuilt once afterwards, to fill the render times into the READMEs; no source changed.

**rating-dashboard-project.zip**

```
files: 31
npm ci: OK (6 s)
V1-rating-dashboard frame 195: OK, 3840x2160, 22.192394596 s (includes bundling + browser start)
V2-rating-dashboard frame 195: OK, 3840x2160, 22.409119823 s (includes bundling + browser start)
LookDev-rating-dashboard frame 1: OK, 3840x2160, 21.796007865 s (includes bundling + browser start)
V1-rating-dashboard frame 195 at 1080p (reference for overhead): OK, 6.820162169 s
```

**hud-alert-project.zip**

```
files: 33
npm ci: OK (7 s)
V1-hud-alert frame 150: OK, 3840x2160, 29.127416189 s (includes bundling + browser start)
V2-hud-alert frame 150: OK, 3840x2160, 27.701168913 s (includes bundling + browser start)
LookDev-hud-alert frame 1: OK, 3840x2160, 27.130803331 s (includes bundling + browser start)
V1-hud-alert frame 150 at 1080p (reference for overhead): OK, 8.652452442 s
```

## 7. Render times

Final renders at 1080p (`--scale=0.5`). All four ran in parallel on a 4-core, CPU-only container with software WebGL through ANGLE; there is no GPU.

| video | frames | wall time | per frame (per render, 4 running) |
|---|---|---|---|
| 01-V1-rating-dashboard.mp4 | 390 | 31.5 min (1893 s) | 4.85 s |
| 02-V2-rating-dashboard.mp4 | 390 | 31.4 min (1881 s) | 4.82 s |
| 03-V1-hud-alert.mp4 | 300 | 32.3 min (1939 s) | 6.46 s |
| 04-V2-hud-alert.mp4 | 300 | 32.1 min (1924 s) | 6.41 s |

Solo timing (one render at a time, in the fresh ZIP-test folder):

| project | 1080p per frame | 4K per frame (estimated) | how |
|---|---|---|---|
| rating-dashboard | 4.4 s | about 20 s | 20-frame 1080p render (89.4 s) minus the single-still time (6.8 s), over 19 frames. 4K = 4K still (22.2 s) minus start-up overhead (about 2.5 s). |
| hud-alert | 5.8 s | about 26 s | 20-frame render 119.3 s, still 8.7 s. 4K still 28.4 s (mean of V1/V2), minus about 2.8 s overhead. |

A full 4K render on this container would take roughly 2.2 h (A) and 2.2 h (B) per video. With a real GPU it is much faster, because the per-frame time here is almost entirely software rasterisation of the HDR post chain.

## 8. What could not be matched (and why)

- **HUD grade (B, videos 03/04).** The final LookDev is still outside tolerance on several measures:
  - highlights (lum_p95/p99) about +23–25%;
  - local contrast +17–51%;
  - glow radius;
  - vignette about −21%.

  Three causes:
  - The reference is a 596×336, heavily compressed preview with a watermark over the centre. Compression softens edges and lowers measured local contrast and glow peaks.
  - The visual check's main complaint was that ALERT wasn't the sharp, hot hero. Making it crisp and bright raises the highlight and contrast measures.
  - The look-check agents and the numbers disagreed. All three look rounds described the attempt as brighter, flatter and hazier, while the median luminance stayed within about ±12%. I settled between the two in `src/look.ts`.
- **Reference grain (A).** It measures about 0 because compression removed it, so the grain metric is effectively noise. A small grain (0.0055) is kept for anti-banding and texture.
- **Glow metrics (A).** Not applicable, because the rating dashboard has no emissive elements, so they are skipped (`--skip glow`).
- **Badge digits (A) and meter levels (B).** These follow seeded random sequences with the measured hold times (9–12 frames for the badge, 10–20 for the meters), not the reference's exact values. The visual checks noticed this: 4.4 against 4.9 at the middle frame. Copying the exact sequence would copy content.
- **Icons, text and code.** All original, drawn in code in the same style:
  - avatars: man with collar and tie; woman with long hair and a white face;
  - "Send us your feedback" / "Your Review" layout;
  - pseudo-code lines;
  - ALERT wording.

  They are meant to read like the reference's, not to be copies of it.
- **The ALERT and triangle flicker.** It reuses brightness envelopes measured from the reference, frame by frame. These are timing data only, with no pixels. `FLICKER_SOURCE` in `src/config.ts` switches to a procedural flicker.
- **V1 visual-check limit.** Videos 01 and 03 used all three agent rounds. The fixes after round 3 were checked by me, not by another agent: the woman icon and collar (01), and the ALERT sharpness, reveal timing, code suppression and push-in (03). The V2s were re-checked by agents after their fixes (§5.6).
- **Watermark.** The "shutterstock" watermark in both references is ignored, as instructed.
- **Resolution.** The references are 596×336. Every measurement in this report compares them with 1080p renders downscaled to 596×336. Fine detail at 4K is designed, not measured.
- **V2 of A ends on the review cards.** Video 02's camera ends with the cards filling the top two-thirds and plain panel below. That is the point of the move (rating block → reviews). The counters leave frame in the last ~3 s.
- **HUD frame line work (B).** The reference frame looks like several nested, thin outlines. Mine is a single outline with interior dashes, dots and bars, which keeps the same chamfered, tabbed silhouette.
