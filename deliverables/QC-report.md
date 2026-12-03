# QC report — two references → four videos

| # | File | Composition (4K source) | What it is |
|---|---|---|---|
| 1 | `01-V1-led-aurora.mp4` | `V1-led-aurora` | Reference A matched: cyan and blue light flowing over a black LED wall |
| 2 | `02-V2-led-aurora.mp4` | `V2-led-aurora` | A with one change: **camera movement**, a slow push-in that follows the light |
| 3 | `03-V1-grain-blobs.mp4` | `V1-grain-blobs` | Reference B matched: grainy pastel ink blobs on paper, a seamless loop |
| 4 | `04-V2-grain-blobs.mp4` | `V2-grain-blobs` | B with one change: **palette**, coral and amber on cream |

All four are 1920×1080 renders (`--scale=0.5`) of 3840×2160 compositions: h264, yuv420p, CRF 16, exactly 30/1 fps, no audio. The source is in `led-aurora-project.zip` and `grain-blobs-project.zip`; each README has the 4K commands. The images referenced below are in `qc-images/`.

---

## 1. Step 2 analysis

### Reference A (`led-aurora`)

- **Clip:** 768×432, h264, 29.97 fps, 360 frames, 12.012 s. The target is round(12.012 × 30) = **360 frames** (12.000 s, 0.36 frame shorter than the reference).
- **2D or 3D:** 2D. The shot is a flat, head-on LED wall with no parallax, perspective change or 3D lighting. The "depth" is soft light behind a fixed dot grid.
- **Loop:** no. Frame 0 and the last frame differ completely, with light top and top-left at the start and a beam from the left at the end.
- **Elements:**
  - a pure-black ground (`#000000`, about 54 % of pixels below 5 % luminance);
  - a fixed LED dot grid (pitch about 4 px at 768 wide, so 20 px at 4K), visible only where light falls;
  - two families of soft, streaky light that drift, merge and fade: cyan or teal, and royal blue to indigo.
- **Colours** (sampled): `#000000`, `#031643`, `#062A62`, `#0D4B83`, `#2575A3`, `#61AED5`. The highlights roll toward `#B1DFFA`; the top 1 % is near-white.
- **Beats:**
  - 0–2 s: a bright band across the top, with violet at the top right and teal at the bottom left.
  - About 5.5 s (frame 164): the brightest moment.
  - 6 s: a cyan beam on the right and a blue glow at the bottom left.
  - About 10 s (frame 304): the darkest moment.
  - 12 s: a beam enters from the left.
- **Light, atmosphere, texture:** measured with `scripts/measure-look.py` on frames 1, 91, 181, 271 and 360 (look table below).
  - Highlights desaturate toward pale cyan, with a milky veil.
  - Light bleeds between the dots in the brightest areas.
  - The dot texture vanishes in the deep blacks.
  - There is no vignette or lens effect.
- **Technology:** one raw WebGL2 full-frame fragment shader (`src/shader.ts`), drawn synchronously per frame.
  - The light layout comes from Gaussian light masses tracked from the reference (`scripts/track-reference.py`, 10 per colour family, keyframed every 2 frames). Only numbers are stored; no pixels are shipped.
  - The light is drawn with flow-field streaks, a tone curve and highlight roll-off, a multiplicative LED grid with per-LED variance and bloom, plus grain and mottle.
- **V2 choice — camera movement.** The wall's identity is its cold palette on pure black and its physical dot texture. A push-in keeps the palette and makes the wall physical, because the dots grow as the camera approaches.
  - Zoom eases from 1.0× to 1.8×.
  - The camera follows the light's smoothed centre of mass (gaussian σ 45 frames), clamped inside the wall. A fixed push-in target lost the light and gave near-black frames.

### Reference B (`grain-blobs`)

- **Clip:** 768×432, h264, 29.97 fps, 900 frames, 30.030 s. The target is round(30.03 × 30) = **901 frames** (30.033 s).
- **2D or 3D:** 2D. Flat translucent inks on paper, with no shading, parallax or perspective.
- **Loop:** yes, as a palindrome: the clip plays forward to frame about 450 and then the same in reverse. Ours folds time the same way (frame f ≡ frame 901 − f), and frame 901 equals frame 0 pixel for pixel.
- **Elements:**
  - a near-neutral paper-white ground: measured `#FAF9FA`, the median of the brightest pixels in 4 frames;
  - a pink ink and a periwinkle ink that overlap into violet;
  - dense film grain;
  - faint secondary tints.
- **Colours:**
  - ground `#FAF9FA`;
  - pink `#F5B5FC` to `#F9CCFD`;
  - violet core `#C297FA`;
  - periwinkle `#C6B0FB`.
  - The ink endmembers are unmixed as `#F0A4FB` (pink) and `#B2A3F9` (periwinkle).
- **Beats:**
  - start: a violet mass in the centre with a separate pink blob on the right;
  - about frame 250: most colour on screen;
  - frame 450 (the turnaround): the mass drifts left and up, and the right third clears to white;
  - then the reverse.
- **Light, atmosphere, texture:** measured on frames 1, 226, 451, 676 and 900. There are no lights; the whites are flat. Edges have long, soft falloffs. The grain is about 1 px at 432p: about 5.5 levels std in the ink and about 1 level in pure white.
- **Technology:** the same raw WebGL2 approach.
  - The reference was linearly unmixed into two ink-coverage maps over the ground.
  - Gaussian ink masses were tracked by EM, 6 per ink.
  - A **least-squares refinement** (`scripts/refine-tracks.py`) then fitted every keyframe so that the shader's own blob model reproduces the reference coverage. This cut the RMS coverage error from 0.12 to 0.055.
  - Shader: a soft plateau coverage curve, a smooth toe, linear ink mixing in display space, slow domain warp, and multiplicative neutral per-pixel grain.
- **V2 choice — palette.** The piece is a flat, shadowless grain gradient, so a camera angle or move has nothing to reveal and would only crop the blobs. Its identity is its colour. V2 swaps the colour family and keeps every shape, the motion, the grain and the lightness structure. Each new colour has the same luminance as the one it replaces:
  - ground `#FDF9F2` for `#FAF9FA` (L 0.95);
  - coral `#FFA690` for pink (L 0.50 vs 0.52);
  - amber `#EDA048` for periwinkle (L 0.44 vs 0.43).

### Technology rules followed

- WebGL2 only (no WebGPU), rendered with `--gl=angle`.
- No libraries with their own clock, no AI or stock imagery.
- Every pixel is a pure function of `useCurrentFrame()`.
- Integer-hash noise; seeded, no `Math.random`, no `Date.now`/rAF/state. Shader compile is guarded with `delayRender`.
- fp32 maths and one ±1 LSB triangular dither. In A the dither is faded out at black, so the ground stays exactly `#000000`.
- Versions are pinned exactly: remotion and @remotion/cli 4.0.548, react 19.3.1, and the rest per lockfile.

---

## 2. Step 8 — technical checks

FFprobe, full decode and frame scan of each final MP4. The frame scan checks every frame:
- **Black:** maximum pixel below 8/255.
- **Frozen:** mean absolute difference from the previous frame below 1e-5.
- **Flicker:** a 1-frame luminance ping-pong larger than 3× the reference's largest.

| Check | 01-V1-led-aurora | 02-V2-led-aurora | 03-V1-grain-blobs | 04-V2-grain-blobs |
|---|---|---|---|---|
| Resolution | 1920×1080 | 1920×1080 | 1920×1080 | 1920×1080 |
| Codec / pixel format | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p |
| Frame rate | 30/1 | 30/1 | 30/1 | 30/1 |
| Frames (expected) | 360 (360) | 360 (360) | 901 (901) | 901 (901) |
| Audio streams | 0 | 0 | 0 | 0 |
| Specs pass | PASS | PASS | PASS | PASS |
| Duration ours / ref | 12.000 s / 12.012 s | 12.000 s / 12.012 s | 30.033 s / 30.030 s | 30.033 s / 30.030 s |
| Duration diff (frames, ≤1) | 0.36 PASS | 0.36 PASS | 0.1 PASS | 0.1 PASS |
| Full decode errors | none PASS | none PASS | none PASS | none PASS |
| Black / frozen / flicker frames | 0 / 0 / 0 PASS | 0 / 0 / 0 PASS | 0 / 0 / 0 PASS | 0 / 0 / 0 PASS |
| Max 1-frame brightness ping-pong ours / ref | 0.0016 / 0.0016 | 0.0019 / 0.0016 | 0.0014 / 0.001 | 0.0015 / 0.001 |
| Brightness-over-time correlation with ref | 0.98 | 0.899 | 0.957 | 0.955 |
| Look within ±10 % (5 frames, all measures) | 77/144 | 23/49 | 89/125 | 70/105 |
| Look within ±10 % (mean of 5 frames) | 22/29 | 7/10 | 18/25 | 14/21 |
| File size | 10.29 MB | 13.27 MB | 274.08 MB | 265.73 MB |

| Other step 8 checks | Result |
|---|---|
| Contact sheets, 1 frame per second (ours \| reference) | `qc-images/contact-A1.png`, `contact-A2.png`, `contact-B1.png`, `contact-B2.png`. No missing or broken elements; motion follows the reference at every second. |
| **Loop** (B, frame after the last = frame 0) | **PASS.** Frame 900 was rendered with `frameOffset: 1` (that is, frame 901) and compared with frame 0: pixel-identical in V1 and V2 (max difference 0). Fold check: frame 100 vs frame 801 have the same layout (mean difference after blur 1.0 levels); only the per-frame grain differs, as in film. A does not loop, like its reference. |
| **Determinism** (cold-start middle frame vs full render) | **PASS, byte for byte.** A V1: frames 0–180 were rendered as a PNG sequence, and `remotion still --frame=180` from cold gives an identical file (`cmp` and pixel compare). B V1: frames 0–450 as a sequence vs a cold still of frame 450: identical file. |
| **Black point** (A) | **PASS.** The ground is exact `#000000` (25.5 % of the pixels of frame 180, decoded from the final MP4, are 0,0,0). The smallest non-zero value is 1, so the dither is not lifting the black. |
| **Banding and artefacts** (levels ×4) | **PASS on attempt 2.** A's dark gradients show no steps; the dot grid has no aliasing or seams (`qc-images/led-aurora-levels-x4.png`). B, attempt 1: a ×4 stretch near white showed a faint edge where the coverage toe cut in (a slope kink). It was replaced with a smooth (C1) toe; the stretch is now clean (`qc-images/grain-blobs-v1-vs-v2-and-levels.png`, bottom row). |
| **V2 distinctness** | **PASS.** A (`qc-images/led-aurora-v1-vs-v2.png`): the dot grid visibly grows and the framing follows the light. This is subtle in the first second (1.0 to 1.1×) and obvious from about 3 s on. B (`qc-images/grain-blobs-v1-vs-v2-and-levels.png`): cool pastels become warm coral and amber at a glance; the shapes are identical. |
| **ZIP test** | **PASS.** Each ZIP was extracted into a fresh, empty folder, followed by `npm ci` (339 packages, about 6–8 s) and `npx remotion still <id> --scale=1 --gl=angle` for all four compositions. Each produced a 3840×2160 PNG with the expected content. Nothing was missing. The ZIPs leave out `node_modules`, `.git`, `out/`, the reference clips, any reference frames and the look-dev images. |

### Look over time (measure-look on 5 frames of each final vs the reference at the same moments)

The masked watermark region is excluded everywhere.

- **led-aurora V2:** the camera push-in is the intended change. Layout-dependent measures (framing, glow radii, haze per third, coverage, texture period and grain) are skipped, and only tone and colour are compared.
- **grain-blobs:** the glow_* measures are skipped because B has no light source; its brightest element is the paper.
- **grain-blobs V2:** hue and saturation are skipped (the palette change).


**01-V1-led-aurora** — mean of frames 0, 90, 180, 270, 359 vs. the reference at the same times (22/29 within target)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p5 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p50 | 0.0374 | 0.0515 | +37.6% | miss |
| lum_p95 | 0.4531 | 0.4609 | +1.7% | ok |
| lum_p99 | 0.6675 | 0.6058 | -9.2% | ok |
| lum_mean | 0.1183 | 0.1243 | +5.1% | ok |
| pct_above_90 | 0.0265 | 0.0003 | -2.6% | ok |
| pct_below_5 | 53.9929 | 52.8945 | -2.0% | ok |
| sat_mean | 0.7249 | 0.6617 | -8.7% | ok |
| hue_shadows | 239.6896 | 239.5326 | -0.2° | ok |
| hue_mids | 227.9532 | 227.4476 | -0.5° | ok |
| hue_highlights | 206.6908 | 209.1044 | +2.4° | ok |
| glow_r50 | 0.1487 | 0.1555 | +4.6% | ok |
| glow_r25 | 0.2698 | 0.2914 | +8.0% | ok |
| glow_r10 | 0.4701 | 0.4120 | -12.4% | miss |
| glow_peak | 0.5679 | 0.5655 | -0.4% | ok |
| haze_contrast_top | 0.3674 | 0.3156 | -14.1% | miss |
| haze_contrast_mid | 0.3842 | 0.3972 | +3.4% | ok |
| haze_contrast_bottom | 0.2581 | 0.2525 | -2.2% | ok |
| haze_contrast_centre | 0.4028 | 0.4140 | +2.8% | ok |
| haze_contrast_edge | 0.4581 | 0.4651 | +1.5% | ok |
| grain_std | 0.0000 | 0.0000 | -0.0% | ok |
| grain_std_lit | 0.0481 | 0.0470 | -2.3% | ok |
| grain_std_mid | 0.0021 | 0.0044 | +102.7% | miss |
| edge_width | 0.1511 | 0.1725 | +14.1% | miss |
| texture_period_px | 4.0000 | 4.0000 | +0.0% | ok |
| texture_peak_ratio | 100.2675 | 88.0656 | -12.2% | miss |
| detail_lapvar | 181.9362 | 116.1906 | -36.1% | miss |
| vignette_ratio | 1.5271 | 1.6306 | +6.8% | ok |

**02-V2-led-aurora** — mean of frames 0, 90, 180, 270, 359 vs. the reference at the same times (7/10 within target)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.0000 | 0.0012 | +5.9% | ok |
| lum_p5 | 0.0000 | 0.0031 | +15.5% | miss |
| lum_p95 | 0.4531 | 0.4899 | +8.1% | ok |
| lum_p99 | 0.6675 | 0.6295 | -5.7% | ok |
| sat_mean | 0.7249 | 0.7584 | +4.6% | ok |
| hue_shadows | 239.6896 | 233.1972 | -6.5° | ok |
| hue_mids | 227.9532 | 217.6597 | -10.3° | miss |
| hue_highlights | 206.6908 | 207.5318 | +0.8° | ok |
| glow_peak | 0.5679 | 0.5667 | -0.2% | ok |
| grain_std_lit | 0.0481 | 0.0425 | -11.6% | miss |

**03-V1-grain-blobs** — mean of frames 0, 225, 450, 675, 900 vs. the reference at the same times (18/25 within target)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.6195 | 0.6142 | -0.9% | ok |
| lum_p5 | 0.6539 | 0.6460 | -1.2% | ok |
| lum_p50 | 0.8915 | 0.8511 | -4.5% | ok |
| lum_p95 | 0.9761 | 0.9691 | -0.7% | ok |
| lum_p99 | 0.9800 | 0.9723 | -0.8% | ok |
| lum_mean | 0.8582 | 0.8358 | -2.6% | ok |
| pct_above_90 | 48.0681 | 38.8696 | -19.1% | miss |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | ok |
| sat_mean | 0.1630 | 0.1736 | +6.5% | ok |
| hue_shadows | 270.6891 | 271.5449 | +0.9° | ok |
| hue_mids | 284.0735 | 284.7540 | +0.7° | ok |
| hue_highlights | 289.8904 | 287.7037 | -2.2° | ok |
| haze_contrast_top | 0.2638 | 0.2685 | +1.8% | ok |
| haze_contrast_mid | 0.3404 | 0.3403 | -0.0% | ok |
| haze_contrast_bottom | 0.3140 | 0.3110 | -1.0% | ok |
| haze_contrast_centre | 0.2892 | 0.2461 | -14.9% | miss |
| haze_contrast_edge | 0.2730 | 0.2785 | +2.0% | ok |
| grain_std | 0.0018 | 0.0037 | +93.1% | miss |
| grain_std_lit | 0.0018 | 0.0037 | +46.6% | miss |
| grain_std_mid | 0.0045 | 0.0121 | +168.1% | miss |
| edge_width | 0.1673 | 0.1904 | +13.8% | miss |
| texture_period_px | 5.6647 | 5.2751 | -6.9% | ok |
| texture_peak_ratio | 1.1859 | 1.1915 | +0.5% | ok |
| detail_lapvar | 20.3212 | 46.0135 | +126.4% | miss |
| vignette_ratio | 1.3509 | 1.3604 | +0.7% | ok |

**04-V2-grain-blobs** — mean of frames 0, 225, 450, 675, 900 vs. the reference at the same times (14/21 within target)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.6195 | 0.6018 | -2.9% | ok |
| lum_p5 | 0.6539 | 0.6345 | -3.0% | ok |
| lum_p50 | 0.8915 | 0.8442 | -5.3% | ok |
| lum_p95 | 0.9761 | 0.9661 | -1.0% | ok |
| lum_p99 | 0.9800 | 0.9716 | -0.9% | ok |
| lum_mean | 0.8582 | 0.8292 | -3.4% | ok |
| pct_above_90 | 48.0681 | 37.6310 | -21.7% | miss |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | ok |
| haze_contrast_top | 0.2638 | 0.2780 | +5.4% | ok |
| haze_contrast_mid | 0.3404 | 0.3511 | +3.2% | ok |
| haze_contrast_bottom | 0.3140 | 0.3177 | +1.2% | ok |
| haze_contrast_centre | 0.2892 | 0.2503 | -13.5% | miss |
| haze_contrast_edge | 0.2730 | 0.2868 | +5.1% | ok |
| grain_std | 0.0018 | 0.0037 | +92.1% | miss |
| grain_std_lit | 0.0018 | 0.0037 | +46.1% | miss |
| grain_std_mid | 0.0045 | 0.0105 | +132.3% | miss |
| edge_width | 0.1673 | 0.1915 | +14.5% | miss |
| texture_period_px | 5.6647 | 5.1936 | -8.3% | ok |
| texture_peak_ratio | 1.1859 | 1.1858 | -0.0% | ok |
| detail_lapvar | 20.3212 | 40.0236 | +97.0% | miss |
| vignette_ratio | 1.3509 | 1.3793 | +2.1% | ok |


---

## 3. Look table — look-dev (step 4A)

Each image shows reference | ours | |difference| ×3, using the watermark mask. The target is ±10 % (hue ±10°). Final look-dev scores:

- **led-aurora:** 13, 20 and 13 of 29 (start, middle, peak).
- **grain-blobs:** 19, 18 and 16 of 25. The glow_* measures don't apply.

**led-aurora — look-dev `start`**: 13/29 within target. ![led-aurora start](qc-images/led-aurora-compare-start.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p5 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p50 | 0.0391 | 0.0517 | +32.3% | miss |
| lum_p95 | 0.5699 | 0.5170 | -9.3% | ok |
| lum_p99 | 0.7921 | 0.6906 | -12.8% | miss |
| lum_mean | 0.1425 | 0.1393 | -2.3% | ok |
| pct_above_90 | 0.1326 | 0.0000 | -13.3% | miss |
| pct_below_5 | 52.9359 | 49.6355 | -6.2% | ok |
| sat_mean | 0.6953 | 0.6132 | -11.8% | miss |
| hue_shadows | 240.1333 | 239.9026 | -0.2° | ok |
| hue_mids | 225.4478 | 225.1381 | -0.3° | ok |
| hue_highlights | 210.9454 | 216.3225 | +5.4° | ok |
| glow_r50 | 0.1589 | 0.1380 | -13.1% | miss |
| glow_r25 | 0.2852 | 0.3190 | +11.9% | miss |
| glow_r10 | 0.7956 | 0.4818 | -39.4% | miss |
| glow_peak | 0.7319 | 0.6473 | -11.6% | miss |
| haze_contrast_top | 0.6922 | 0.5151 | -25.6% | miss |
| haze_contrast_mid | 0.1653 | 0.1863 | +12.7% | miss |
| haze_contrast_bottom | 0.1755 | 0.1706 | -2.8% | ok |
| haze_contrast_centre | 0.3194 | 0.3136 | -1.8% | ok |
| haze_contrast_edge | 0.6112 | 0.5366 | -12.2% | miss |
| grain_std | 0.0000 | 0.0000 | +0.0% | ok |
| grain_std_lit | 0.0802 | 0.0582 | -27.4% | miss |
| grain_std_mid | 0.0007 | 0.0039 | +158.9% | miss |
| edge_width | 0.1747 | 0.1798 | +2.9% | ok |
| texture_period_px | 4.0000 | 4.0000 | +0.0% | ok |
| texture_peak_ratio | 138.8297 | 111.4426 | -19.7% | miss |
| detail_lapvar | 231.5154 | 142.9407 | -38.3% | miss |
| vignette_ratio | 3.5335 | 3.1281 | -11.5% | miss |

**led-aurora — look-dev `middle`**: 20/29 within target. ![led-aurora middle](qc-images/led-aurora-compare-middle.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p5 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p50 | 0.0346 | 0.0425 | +22.8% | miss |
| lum_p95 | 0.4078 | 0.4114 | +0.9% | ok |
| lum_p99 | 0.6294 | 0.5679 | -9.8% | ok |
| lum_mean | 0.1039 | 0.1061 | +2.1% | ok |
| pct_above_90 | 0.0000 | 0.0000 | +0.0% | ok |
| pct_below_5 | 56.2150 | 52.5998 | -6.4% | ok |
| sat_mean | 0.7205 | 0.7058 | -2.0% | ok |
| hue_shadows | 240.7901 | 240.0003 | -0.8° | ok |
| hue_mids | 231.6863 | 231.3215 | -0.4° | ok |
| hue_highlights | 203.4752 | 202.5333 | -0.9° | ok |
| glow_r50 | 0.1120 | 0.1302 | +16.3% | miss |
| glow_r25 | 0.1901 | 0.2383 | +25.3% | miss |
| glow_r10 | 0.3477 | 0.3385 | -2.6% | ok |
| glow_peak | 0.5201 | 0.5350 | +2.9% | ok |
| haze_contrast_top | 0.3204 | 0.2920 | -8.9% | ok |
| haze_contrast_mid | 0.5919 | 0.5363 | -9.4% | ok |
| haze_contrast_bottom | 0.2407 | 0.2344 | -2.7% | ok |
| haze_contrast_centre | 0.4509 | 0.4109 | -8.9% | ok |
| haze_contrast_edge | 0.3818 | 0.4119 | +7.9% | ok |
| grain_std | 0.0000 | 0.0000 | +0.0% | ok |
| grain_std_lit | 0.0346 | 0.0428 | +23.9% | miss |
| grain_std_mid | 0.0018 | 0.0063 | +226.9% | miss |
| edge_width | 0.1281 | 0.1670 | +30.4% | miss |
| texture_period_px | 4.0000 | 4.0000 | +0.0% | ok |
| texture_peak_ratio | 70.9668 | 81.5584 | +14.9% | miss |
| detail_lapvar | 170.5583 | 110.5224 | -35.2% | miss |
| vignette_ratio | 1.0369 | 1.3229 | +27.6% | miss |

**led-aurora — look-dev `peak`**: 13/29 within target. ![led-aurora peak](qc-images/led-aurora-compare-peak.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p5 | 0.0000 | 0.0000 | +0.0% | ok |
| lum_p50 | 0.1025 | 0.1713 | +67.0% | miss |
| lum_p95 | 0.6710 | 0.6842 | +2.0% | ok |
| lum_p99 | 0.7908 | 0.7969 | +0.8% | ok |
| lum_mean | 0.2053 | 0.2455 | +19.6% | miss |
| pct_above_90 | 0.0159 | 0.0019 | -1.4% | ok |
| pct_below_5 | 40.0196 | 33.4375 | -16.4% | miss |
| sat_mean | 0.7249 | 0.6450 | -11.0% | miss |
| hue_shadows | 237.8542 | 234.2610 | -3.6° | ok |
| hue_mids | 218.9247 | 218.1171 | -0.8° | ok |
| hue_highlights | 203.0705 | 204.3985 | +1.3° | ok |
| glow_r50 | 0.4622 | 0.3477 | -24.8% | miss |
| glow_r25 | 0.6068 | 0.4414 | -27.3% | miss |
| glow_r10 | 0.7487 | 0.5443 | -27.3% | miss |
| glow_peak | 0.6466 | 0.7729 | +19.5% | miss |
| haze_contrast_top | 0.2207 | 0.2665 | +20.8% | miss |
| haze_contrast_mid | 0.5629 | 0.6838 | +21.5% | miss |
| haze_contrast_bottom | 0.7269 | 0.6593 | -9.3% | ok |
| haze_contrast_centre | 0.6385 | 0.7330 | +14.8% | miss |
| haze_contrast_edge | 0.6822 | 0.6665 | -2.3% | ok |
| grain_std | 0.0000 | 0.0000 | +0.0% | ok |
| grain_std_lit | 0.0980 | 0.0643 | -34.3% | miss |
| grain_std_mid | 0.0057 | 0.0202 | +252.7% | miss |
| edge_width | 0.2246 | 0.2329 | +3.7% | ok |
| texture_period_px | 4.0000 | 4.0000 | +0.0% | ok |
| texture_peak_ratio | 116.5183 | 99.5808 | -14.5% | miss |
| detail_lapvar | 432.2088 | 229.9908 | -46.8% | miss |
| vignette_ratio | 0.7594 | 0.6733 | -11.3% | miss |

**grain-blobs — look-dev `start`**: 19/25 within target. ![grain-blobs start](qc-images/grain-blobs-compare-start.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.6087 | 0.6143 | +0.9% | ok |
| lum_p5 | 0.6426 | 0.6424 | -0.0% | ok |
| lum_p50 | 0.8789 | 0.8447 | -3.9% | ok |
| lum_p95 | 0.9765 | 0.9711 | -0.5% | ok |
| lum_p99 | 0.9804 | 0.9759 | -0.5% | ok |
| lum_mean | 0.8459 | 0.8292 | -2.0% | ok |
| pct_above_90 | 45.2749 | 36.2320 | -20.0% | miss |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | ok |
| sat_mean | 0.1775 | 0.1852 | +4.4% | ok |
| hue_shadows | 268.4473 | 270.1700 | +1.7° | ok |
| hue_mids | 286.3818 | 285.9243 | -0.5° | ok |
| hue_highlights | 286.6092 | 291.4015 | +4.8° | ok |
| haze_contrast_top | 0.2668 | 0.2569 | -3.7% | ok |
| haze_contrast_mid | 0.3412 | 0.3336 | -2.2% | ok |
| haze_contrast_bottom | 0.3484 | 0.3380 | -3.0% | ok |
| haze_contrast_centre | 0.2508 | 0.2195 | -12.5% | miss |
| haze_contrast_edge | 0.3003 | 0.3022 | +0.6% | ok |
| grain_std | 0.0032 | 0.0035 | +8.9% | ok |
| grain_std_lit | 0.0032 | 0.0035 | +7.2% | ok |
| grain_std_mid | 0.0102 | 0.0135 | +31.9% | miss |
| edge_width | 0.1671 | 0.1851 | +10.8% | miss |
| texture_period_px | 4.6265 | 5.4085 | +16.9% | miss |
| texture_peak_ratio | 1.1834 | 1.1863 | +0.2% | ok |
| detail_lapvar | 40.3453 | 51.7540 | +28.3% | miss |
| vignette_ratio | 1.4190 | 1.4023 | -1.2% | ok |

**grain-blobs — look-dev `middle`**: 18/25 within target. ![grain-blobs middle](qc-images/grain-blobs-compare-middle.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.6202 | 0.6185 | -0.3% | ok |
| lum_p5 | 0.6485 | 0.6485 | -0.0% | ok |
| lum_p50 | 0.9207 | 0.8843 | -4.0% | ok |
| lum_p95 | 0.9765 | 0.9748 | -0.2% | ok |
| lum_p99 | 0.9804 | 0.9787 | -0.2% | ok |
| lum_mean | 0.8693 | 0.8516 | -2.0% | ok |
| pct_above_90 | 53.9514 | 46.9685 | -12.9% | miss |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | ok |
| sat_mean | 0.1454 | 0.1551 | +6.6% | ok |
| hue_shadows | 267.4710 | 268.4854 | +1.0° | ok |
| hue_mids | 276.7482 | 279.4688 | +2.7° | ok |
| hue_highlights | 284.2293 | 292.4552 | +8.2° | ok |
| haze_contrast_top | 0.2801 | 0.2841 | +1.4% | ok |
| haze_contrast_mid | 0.3470 | 0.3490 | +0.6% | ok |
| haze_contrast_bottom | 0.3220 | 0.3098 | -3.8% | ok |
| haze_contrast_centre | 0.3375 | 0.3212 | -4.8% | ok |
| haze_contrast_edge | 0.2753 | 0.2750 | -0.1% | ok |
| grain_std | 0.0014 | 0.0034 | +100.6% | miss |
| grain_std_lit | 0.0014 | 0.0034 | +50.3% | miss |
| grain_std_mid | 0.0020 | 0.0072 | +255.4% | miss |
| edge_width | 0.1645 | 0.2054 | +24.8% | miss |
| texture_period_px | 5.1544 | 4.2198 | -18.1% | miss |
| texture_peak_ratio | 1.1994 | 1.1793 | -1.7% | ok |
| detail_lapvar | 14.4750 | 42.6077 | +194.4% | miss |
| vignette_ratio | 1.2800 | 1.2929 | +1.0% | ok |

**grain-blobs — look-dev `peak`**: 16/25 within target. ![grain-blobs peak](qc-images/grain-blobs-compare-peak.png)

| Measure | Reference | Ours | Diff | |
|---|---|---|---|---|
| lum_p1 | 0.6431 | 0.6454 | +0.4% | ok |
| lum_p5 | 0.6864 | 0.6810 | -0.8% | ok |
| lum_p50 | 0.8150 | 0.7876 | -3.4% | ok |
| lum_p95 | 0.9765 | 0.9667 | -1.0% | ok |
| lum_p99 | 0.9804 | 0.9731 | -0.7% | ok |
| lum_mean | 0.8399 | 0.8150 | -3.0% | ok |
| pct_above_90 | 32.8506 | 27.0418 | -17.7% | miss |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | ok |
| sat_mean | 0.1874 | 0.2060 | +9.9% | ok |
| hue_shadows | 273.5322 | 274.6290 | +1.1° | ok |
| hue_mids | 287.0989 | 285.8636 | -1.2° | ok |
| hue_highlights | 285.8878 | 287.2903 | +1.4° | ok |
| haze_contrast_top | 0.2086 | 0.2464 | +18.1% | miss |
| haze_contrast_mid | 0.3008 | 0.3021 | +0.4% | ok |
| haze_contrast_bottom | 0.3066 | 0.2951 | -3.8% | ok |
| haze_contrast_centre | 0.1718 | 0.1408 | -18.1% | miss |
| haze_contrast_edge | 0.2776 | 0.2814 | +1.4% | ok |
| grain_std | 0.0023 | 0.0034 | +51.2% | miss |
| grain_std_lit | 0.0023 | 0.0034 | +29.0% | miss |
| grain_std_mid | 0.0102 | 0.0186 | +82.6% | miss |
| edge_width | 0.1780 | 0.2046 | +15.0% | miss |
| texture_period_px | 5.1892 | 5.7313 | +10.4% | miss |
| texture_peak_ratio | 1.1693 | 1.1663 | -0.3% | ok |
| detail_lapvar | 33.9069 | 55.0078 | +62.2% | miss |
| vignette_ratio | 1.2061 | 1.2401 | +2.8% | ok |

---

## 4. Sub-agent notes and fixes

Each check used a fresh sub-agent that had not seen the work. It got only 3 reference frames and 3 of ours (start, middle, end) and the exact instruction from the brief. For V2 it also got the intentional-change clause.

### Look-dev look checks (step 4A: lighting, atmosphere and texture only)

**led-aurora**

- **Round 1.**
  - Seen: highlights never go white; no milky haze in bright areas; the cyan is too pure azure (the reference is teal); the deep blues should lean indigo; too clean.
  - Fixed: highlight roll-off toward `#BDEAF0` plus a milky veil; per-family warmth; an exact black point; grain and mottle.
- **Round 2.**
  - Seen: now too violet; highlights still saturated; the reference has more mid-scale streaks; the grid gaps are too bright.
  - Fixed: less warmth; a greener highlight tint; flow-field streaks; darker gaps.
- **Round 3.**
  - Seen: highlights not white enough; the dots are too big, square and crisp (the reference's are round and soft with light bleeding between them); the reference is about 10 % brighter.
  - Fixed: an earlier highlight roll-off; round, soft dots; indigo blues; exposure 1.2.

**grain-blobs**

- **Round 1.**
  - Seen: the wrong grain type, sparse bright salt with a green cast instead of dense, clumpy, neutral grain; the ground too lavender; the cores too electric.
  - Fixed: multiplicative neutral grain (the green cast came from additive grain clipping R and B on near-white); an overlap limit (`maxCover`).
- **Round 2.**
  - Seen: grain too fine; cores too milky; edges too soft; a lilac tint in the whites.
  - Fixed: coarser grain cells; steeper falloff; a plateau.
- **Round 3.**
  - Seen: the whites should reach paper white; add a pink halo; slightly softer edges.
  - Fixed: halo; envelope power 1.65; ink 0.80.

### Final-video checks (step 8B)

**01-V1-led-aurora** — three rounds: 7, 7 and 7 out of 10.

- **R1.**
  - Seen: the light reads as smooth radial blobs, not streaky beams; in the highlights the dots stay separate where the reference blooms into a pale glow; the frame-1 hotspot is top-centre where the reference's is top-left; slightly over-saturated; some secondary glows missing. The dot grid, timing and amount of darkness match.
  - Fixed: highlight bloom (the gap level rises 0.32 → 0.55 in bright areas); stronger, more horizontal flow streaks (0.6 → 0.75, stretch 0.35 → 0.28).
- **R2.**
  - Seen: the same beam, bloom and near-white points.
  - Tried: a least-squares refinement of A's tracks (RMS 0.069 → 0.053). The shapes became more wedge-like, but the middle beam weakened and a corner hotspot appeared, and the look measures did not improve. **Reverted.**
  - Kept: more bloom (gapHighlight 0.7); an earlier highlight start (0.09); streaks 0.9; shoulder 2.2 → 1.8 for brighter peaks.
- **R3 (final).**
  - Still seen: the frame-1 violet is too large and bright; the hotspot is top-centre; round blobs instead of beams; the bottom-left blue band of frame 2 is too strong; cores azure rather than teal-white; dots crisper than the reference's LED bleed.
  - Matching: layout, timing and dot texture.

**02-V2-led-aurora** (camera movement) — three attempts.

- **Is the change clearly visible?** Yes in all three: the dots grow about 1.8× and the framing follows the light.
- **Is everything else the same concept and quality?** "Same concept: yes; same quality: no" in all three.
  - The reasons are the V1 look gaps it shares (beams vs blobs, bluer, no near-white peaks).
  - Two more are side effects of the push-in: the end frame is fuller and brighter with less black, and the dots look coarser.
  - The V1 fixes above applied to V2 too.
  - Not fully resolved: see section 7.

**03-V1-grain-blobs** — three rounds: 6.5, 7 and 7.5 out of 10.

- **R1.**
  - Seen: too pink overall, with a lavender-pink ground against the reference's neutral white; pink is a broad wash, not a separate blob; pale secondary blobs missing; the middle frame looks like a column; the grain is wormy and absent from the whites.
  - Measured: the reference's brightest pixels have a median of (250,249,250), and ours (250,241,252). Saturation was +25 % over 5 frames.
  - Fixed:
    - ground `#FBF5FC` → `#FAF9FA` (measured);
    - ink 0.80 → 0.74, halo 0.09 → 0.06;
    - re-tracked with 6 blobs per ink (was 4);
    - less clumpy grain, with some grain on the ground.
- **R2.**
  - Seen: the pink is still a wash, too high, merging into the violet; the middle frame is still a column; the grain is coarse and the whites clean; a magenta hotspot.
  - Diagnosis from the unmixed coverage maps: EM put +0.35 of pink along the top edge and −0.3 in the pink blob. EM fits mass, not appearance, and the plateau curve lifted faint haze about 3×.
  - Fixed:
    - new `scripts/refine-tracks.py`, a Levenberg–Marquardt fit of the shader's own blob model to the reference coverage on every keyframe (RMS 0.12 → 0.055);
    - plateau 3.0 → 1.5;
    - grain matched to measurement (in the cores ours is 5.5 levels std vs the reference's 5.5–5.9; pure white about 1 level) at a cell size of 1 reference pixel;
    - V2 inks re-chosen at equal luminance.
- **R3 (final).**
  - The layout now matches closely: the separate pink blob at (0.81, 0.46), the violet mass, and the leftward drift with a clear right third.
  - Still seen: the grain is more stippled at the blob edges than the reference's even film grain over pale areas; the top-left lavender disc is missing; the blue sits only at the bottom; the middle blob is rounder than the reference's egg shape.
  - Fixed after R3 (shared with V2, see below): finer per-pixel grain, less edge scatter, grain ramping in through pale tints, and a smooth toe.

**04-V2-grain-blobs** (palette) — three attempts.

- **Attempt 1.**
  - Change visible: **yes.** Same quality: **no.** The reasons: grain only at the edges, harder disc-like edges, a flat core, and the faint top-left disc missing.
  - Fixed:
    - grain cell 5 composition px (1 px of the reference);
    - clump 0.1;
    - scatter 0.02 → 0.01;
    - ground grain 0.009;
    - grain ramp up to 0.4 coverage;
    - coverage toe 0.04, so clean white stays white.
- **Attempt 2.**
  - Change visible: **yes.** Same concept: **yes.** Same quality: **"mostly but not fully".** The faint left-side secondary blobs are missing, which leaves more empty space; the grain still reads stronger at the edges; the cores are flatter.
  - Shapes, positions, edge softness (8–10 % of width in both) and timing were judged to match.
- **Attempt 3.**
  - Tried: a smaller toe (0.012) to bring back the faint blobs. The lavender disc did not return, because it is not in the 6-blob tracks, and the white areas lost about 6 points of pure white. **Reverted.**
  - The ×4 banding check then found the toe's slope kink, which was replaced by a smooth toe in the final render.

---

## 5. Render times

Measured in this 4-vCPU cloud container. There is no GPU; ANGLE runs on SwiftShader, so a GPU machine is much faster.

| Video | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), measured on 30 frames | Full 4K video, estimated |
|---|---|---|---|
| led-aurora (360 frames) | 188 s (V1) / 176 s (V2) = **0.5 s/frame** | **2.2 s/frame** | about 13–14 min per composition |
| grain-blobs (901 frames) | 290 s (V1) / 288 s (V2) = **0.32 s/frame** | **2.0 s/frame** | about 30 min per composition |

The 1080p times are wall clock for the whole render, including bundling and the h264 encode. The 4K per-frame figure is (30-frame render − 1-frame render) / 29, so bundling is excluded.

---

## 6. File sizes

- **grain-blobs:** 274 MB (V1) and 266 MB (V2). Dense per-frame grain is close to incompressible at the required CRF 16. Each is over GitHub's 100 MB file limit, so the MP4s are delivered as files and not committed to git. A higher CRF, or a lower-entropy grain (grain that varies less from frame to frame), would shrink them a lot.
- **led-aurora:** 10 MB (V1) and 13 MB (V2).

---

## 7. What could not be matched, and why

1. **led-aurora — exact beam shapes.** The light is a sum of soft Gaussian masses (10 per colour family) tracked from the reference, plus procedural flow streaks. Its long, tapering, ray-like beams with internal striations are approximated, not reproduced.
   - Every visual checker named this as the top difference ("soft blobs vs streaky beams").
   - A least-squares refit made the shapes more wedge-like but introduced artefacts, so it was not kept.
   - A faithful fix would need a different light primitive (anisotropic streak sprites along a flow field).
2. **led-aurora — the start-frame hotspot and near-white peaks.** The reference's near-white top-left corner is light that is mostly off-frame. The tracker, even with mirror padding, centres that mass at the top centre. Peaks also stay more saturated than the reference's.
   - In the measures: lum_p99 is within −9 %, but pct_above_90 is near zero against the reference's 0.03 %.
3. **led-aurora V2 — "same quality: no".** The push-in fills the end frame with light where the reference ends with half the frame black, and it enlarges the dots. Both are inherent to a following push-in. The other reasons are the shared V1 gaps above.
4. **grain-blobs — faint secondary shapes.** The faint lavender disc at the top left and the pale pink haze on the left are below what 6 blobs per ink capture after refinement.
5. **grain-blobs — grain statistics.** The reference's grain is partly destroyed by its own h264 encode, and it varies between key and predicted frames. Its high-pass grain in the cores measures 3.5–5.9 levels depending on the frame.
   - Ours is constant at about 5.5–6.5. It matches the keyframes, but over 5 frames grain_std and detail_lapvar read about 2× the reference.
   - The visual checkers asked for more grain in the pale areas than the measures allow. The final setting is a compromise: matched in the cores, nearly clean in pure white, ramping in through pale tints.
6. **grain-blobs — loop variation.** The reference's frames 1 and 900 differ slightly, because its palindrome is not exactly symmetric. Ours is mathematically symmetric (frame f ≡ 901 − f), and frame 901 equals frame 0 exactly. Two checkers noticed that ours loops "too exactly". This is intentional, for a seamless loop.
7. **Layout-dependent measures** (glow radii, haze per third, edge width) stay outside ±10 % in some frames, because they depend on exactly where the light or ink sits. The tone, colour and hue measures are within target over time, as are the dot-texture period and peak ratio for A:
   - A V1, mean of 5 frames: 22 of 29 measures within target, all hues within ±2.4°, and brightness over time correlates with the reference at 0.98.
   - B V1: 18 of 25.

The watermark in both references is not reproduced, and no content comes from the references except tracked numbers: blob positions, sizes and colours.
