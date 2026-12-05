# QC report: two references → four videos

| # | File | Project / composition | Frames | What it is |
| --- | --- | --- | --- | --- |
| 1 | `out/01-V1-frost-mist.mp4` | frost-mist / `V1-frost-mist` | 750 | Closest match to reference A |
| 2 | `out/02-V2-frost-mist.mp4` | frost-mist / `V2-frost-mist` | 750 | A with one change: **palette** (amethyst ice) |
| 3 | `out/03-V1-data-grid.mp4` | data-grid / `V1-data-grid` | 390 | Closest match to reference B |
| 4 | `out/04-V2-data-grid.mp4` | data-grid / `V2-data-grid` | 390 | B with one change: **camera angle** (high and steep) |

There is one project ZIP per reference: `frost-mist-project.zip` and `data-grid-project.zip`.

In the repository, `01` and `02` are each stored in two parts because they are just over GitHub's 100 MB file limit. Rejoin them with `cat out/01-V1-frost-mist.mp4.part-* > out/01-V1-frost-mist.mp4` (same for `02`).

All finals were rendered at 1080p with the required command, from 3840×2160 / 30 fps
compositions:

```bash
npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

**Assumptions** (the prompt's Inputs were left blank):

- Short names: `frost-mist` for reference A (`…483894540…mp4`) and `data-grid` for
  reference B (`…2260387275…mp4`).
- Reference A carries a stock audio track. It was not "provided" as an asset to reuse, so
  every video is silent.
- The stock agency watermark was ignored.
- The build sandbox has no GPU. WebGL 2 runs through ANGLE on SwiftShader, and the
  Remotion-managed browser could not be downloaded, so a pre-installed Playwright headless
  shell is used, and only when that exact path exists (see the READMEs).

---

## 1. Analysis (step 2)

### Reference A → frost-mist

| Item | Finding |
| --- | --- |
| Source | 768×432, 29.97 fps (30000/1001), **750 frames**, 25.025 s, plus a stock AAC audio track (not used) |
| Output | 750 frames at 30 fps = 25.000 s (−0.025 s, within one frame) |
| 2D / 3D | **2D**: a locked-off macro shot of a flat frosted-ice surface. There is no parallax and no camera move. |
| Loop | **No**. Mean |last − first| is 9.6 grey levels, against a median frame-to-frame change of 0.38. Mist builds from about 1 s, peaks at about 12 s and thins by about 20 s, so the composition does not loop either. |
| Elements | (1) Static frosted ice: crinkled, domain-warped creases and ridges, a darker teal pool bottom-left, frosty pale patches. (2) Soft white mist billowing across the frame, following that timing. (3) Small four-point sparkles that twinkle, more of them to the left and bottom. |
| Colours (sampled) | Frame at 12 s: p1 `#7CB5CD`, p25 `#C7E3F0`, p50 `#D9EEF8`, p95 `#F4FEFF`, bottom-left `#8CC0D7`. Ice alone (temporal minimum): p1 `#6EAAC4`, p50 `#BFDDEB`, p95 `#DDF0F9`. Hue is about 198° throughout and mean saturation 0.14–0.15. |
| Light | Soft, near-directionless light, as if seen through translucent ice, with a slight bias from the upper left. Highlights are milky and smeared, and only the ridge glints clip to white. |
| Atmosphere | Large soft mist patches that brighten and veil the texture, plus an even milky haze. |
| Texture / lens | Fine ice detail (Laplacian variance about 15 × 10⁻⁴), low grain (high-pass σ about 0.007), mild vignette (corner/centre 0.86–0.92) |
| Technology | **Raw WebGL 2 fragment shaders in Remotion.** The ice is rendered once into an RGBA16F texture. Each frame then adds mist (3D noise, steered by a coarse density guide), sparkles, tone, grain and dither. There is no three.js because nothing is 3D. |
| V2 change | **Palette**: aqua ice (`#5A9AB5` … `#F8FCFA`) → amethyst/lavender ice (`#A67CED` … `#FFFBFF`), each colour with the same linear luminance as its V1 counterpart. A flat 2D macro shot has no depth for a camera angle to reveal, and a camera move would break its stillness. |

measure-look on 5 reference frames (`qc/refA-look.json`):

| t (s) | lum p1 | lum p50 | lum p99 | % > 0.9 | sat | hue mid | glow r50 | contrast mid | grain | detail | vignette |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.714 | 0.903 | 0.995 | 51.5 | 0.147 | 199.0 | 17.4 | 0.172 | 0.007 | 16.0 | 0.917 |
| 6 | 0.708 | 0.904 | 0.993 | 52.8 | 0.146 | 199.3 | 7.2 | 0.166 | 0.008 | 13.7 | 0.906 |
| 12 | 0.669 | 0.917 | 0.995 | 60.3 | 0.144 | 199.4 | 13.9 | 0.165 | 0.006 | 15.2 | 0.860 |
| 18 | 0.740 | 0.906 | 0.996 | 53.9 | 0.143 | 199.0 | 23.6 | 0.193 | 0.007 | 14.7 | 0.873 |
| 24.9 | 0.751 | 0.903 | 0.995 | 51.8 | 0.144 | 198.8 | 15.1 | 0.185 | 0.008 | 14.4 | 0.897 |

### Reference B → data-grid

| Item | Finding |
| --- | --- |
| Source | 768×432, 29.97 fps, **390 frames**, 13.013 s, no audio |
| Output | 390 frames at 30 fps = 13.000 s (−0.013 s) |
| 2D / 3D | **3D**: a perspective plane seen from a low, grazing camera (about 11° down), with shallow depth of field |
| Loop | **Yes**. Mean |last − first| is 0.65, about the size of one frame-to-frame step (median 0.19, max 0.57). The composition loops pixel-exactly. |
| Elements | (1) A skewed square lattice of thin glowing lines on the ground plane, turned about 34° to the view: one family of lines runs nearly level and the other slopes down to the right. (2) Bright round nodes at the intersections; out of focus, these become soft bokeh discs in the foreground. (3) A fine halftone and dust stipple along the plane. (4) A few floating motes. (5) A pale sky glow behind the horizon. |
| Motion | The grid slides left and slightly away from the camera, about −25, −10 px per second at 960 px wide (measured by phase correlation and by tracking nodes) |
| Colours (sampled) | p1 `#A9BFE2`, p50 `#C8D9F1`, p99.5 `#E7F1FF`; centre `#E6F1FE`; corners `#B1C6E6`. Hue is about 215° and saturation 0.17. |
| Light | Soft and emissive: a broad glow centred just above the horizon, slightly left of centre. Lines and nodes are cool white. |
| Atmosphere | Milky haze around the horizon. The far grid fades into it, and the near grid melts into blur. |
| Texture / lens | Very low grain (about 0.0013), soft overall with only a narrow sharp band; vignette 0.815 |
| Technology | **three.js through `@remotion/three`** (WebGL 2) with custom shaders. Depth of field is analytic, per pixel and per particle, from the true view depth with energy conserved. The scene renders into a half-float target, then a final pass applies the background, diffusion, haze, ACES tone map, grain and dither. |
| V2 change | **Camera angle**: from 1.4 cells high and 11° down to 4.5 cells high, 32° down and turned 12°. The grazing perspective is this shot's signature, so a steep, high view gives a clearly different picture of the same world, while keeping colour, glow, motion and the loop. |

measure-look on 5 reference frames (`qc/refB-look.json`):

| t (s) | lum p1 | lum p50 | lum p99 | % > 0.9 | sat | hue mid | glow r50 | contrast mid | grain | detail | vignette |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.742 | 0.844 | 0.931 | 10.0 | 0.171 | 215.2 | 22.7 | 0.152 | 0.001 | 1.32 | 0.815 |
| 3 | 0.741 | 0.844 | 0.931 | 10.2 | 0.172 | 215.2 | 23.0 | 0.153 | 0.001 | 1.22 | 0.815 |
| 6.5 | 0.742 | 0.845 | 0.932 | 10.5 | 0.171 | 215.3 | 22.9 | 0.152 | 0.002 | 1.27 | 0.816 |
| 9.5 | 0.742 | 0.844 | 0.932 | 10.3 | 0.171 | 215.2 | 22.7 | 0.151 | 0.001 | 1.25 | 0.815 |
| 12.9 | 0.742 | 0.844 | 0.932 | 10.4 | 0.172 | 215.3 | 22.5 | 0.152 | 0.001 | 0.91 | 0.814 |

**About the metrics:**

- `measure-look.py` resizes every frame to 768×432 first.
- `glow_r*` is the distance, as a percentage of frame width, from the brightest point at which the radial profile falls to 50/25/10% of the way from peak to base.
- `contrast_*` is the luma p95 − p5 within each third of the frame.
- `grain` is the high-pass σ over the flattest 10% of blocks.
- `detail` is the Laplacian variance × 10⁴.
- `vignette` is the mean of the corners divided by the centre.

---

## 2. Look development (step 4A)

Measurements come from `scripts/measure-look.py` (numpy and Pillow). Settings were tuned in the
LookDev composition of each project, in the order exposure → light → atmosphere →
glow → texture → lens. They are kept in `src/look.ts`. Side-by-side images
(reference | mine | |difference|×3) are in each project's `lookdev/` folder:

- frost-mist: [start](frost-mist/lookdev/compare-start.png) · [middle (12 s, mist peak)](frost-mist/lookdev/compare-middle.png) · [end](frost-mist/lookdev/compare-end.png) · [ice layer alone](frost-mist/lookdev/compare-ice.png)
- data-grid: [start](data-grid/lookdev/compare-start.png) · [middle](data-grid/lookdev/compare-middle.png) · [end](data-grid/lookdev/compare-end.png)

Targets: ±10%, hue ±10°, and percentage values within max(1 pt, 10%).

### Look table: frost-mist (final LookDev)

These are the final settings, after the visual-match rounds in section 4 changed the look again (see there for why some measures moved away from target).

| measure | start ref | start mine | diff | middle ref | middle mine | diff | end ref | end mine | diff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.7143 | 0.7066 | -1.1% ✓ | 0.6685 | 0.7388 | 10.5% ✗ | 0.7513 | 0.7513 | -0.0% ✓ |
| `lum_p5` | 0.7835 | 0.7690 | -1.8% ✓ | 0.7514 | 0.8291 | 10.3% ✗ | 0.7922 | 0.8045 | 1.6% ✓ |
| `lum_p50` | 0.9027 | 0.8781 | -2.7% ✓ | 0.9173 | 0.9290 | 1.3% ✓ | 0.9027 | 0.9179 | 1.7% ✓ |
| `lum_p95` | 0.9822 | 0.9376 | -4.5% ✓ | 0.9880 | 0.9673 | -2.1% ✓ | 0.9844 | 0.9661 | -1.9% ✓ |
| `lum_p99` | 0.9950 | 0.9530 | -4.2% ✓ | 0.9950 | 0.9751 | -2.0% ✓ | 0.9950 | 0.9743 | -2.1% ✓ |
| `pct_above_90` | 51.5296 | 31.6382 | -19.9pt ✗ | 60.2768 | 74.3342 | 14.1pt ✗ | 51.8241 | 62.7529 | 10.9pt ✗ |
| `pct_below_05` | 0.0000 | 0.0000 | 0.0pt ✓ | 0.0000 | 0.0000 | 0.0pt ✓ | 0.0000 | 0.0000 | 0.0pt ✓ |
| `mean_sat` | 0.1475 | 0.1498 | 1.6% ✓ | 0.1436 | 0.1007 | -29.9% ✗ | 0.1439 | 0.1125 | -21.8% ✗ |
| `hue_shadows` | 198.4796 | 197.6932 | -0.8° ✓ | 198.7003 | 194.0529 | -4.6° ✓ | 198.3806 | 195.4584 | -2.9° ✓ |
| `hue_mids` | 199.0325 | 193.7471 | -5.3° ✓ | 199.4053 | 191.1248 | -8.3° ✓ | 198.8014 | 191.4062 | -7.4° ✓ |
| `hue_highlights` | 196.7209 | 191.4010 | -5.3° ✓ | 195.2868 | 191.3515 | -3.9° ✓ | 195.5953 | 191.2792 | -4.3° ✓ |
| `glow_r50` | 17.4479 | 4.8177 | -72.4% ✗ | 13.9323 | 5.4688 | -60.7% ✗ | 15.1042 | 17.5781 | 16.4% ✗ |
| `glow_r25` | 41.1458 | 8.7240 | -78.8% ✗ | 35.5469 | 30.4688 | -14.3% ✗ | 38.2812 | 32.0312 | -16.3% ✗ |
| `glow_r10` | 48.8281 | 72.7865 | 49.1% ✗ | 44.0104 | 38.6719 | -12.1% ✗ | 56.6406 | 43.4896 | -23.2% ✗ |
| `glow_peak` | 0.9988 | 0.9644 | -3.4% ✓ | 0.9950 | 0.9810 | -1.4% ✓ | 0.9974 | 0.9738 | -2.4% ✓ |
| `contrast_top` | 0.1685 | 0.1497 | -11.2% ✗ | 0.1494 | 0.1236 | -17.3% ✗ | 0.1709 | 0.1390 | -18.7% ✗ |
| `contrast_mid` | 0.1724 | 0.1454 | -15.7% ✗ | 0.1648 | 0.0972 | -41.0% ✗ | 0.1846 | 0.1417 | -23.2% ✗ |
| `contrast_bottom` | 0.2250 | 0.2117 | -5.9% ✓ | 0.3028 | 0.1949 | -35.6% ✗ | 0.1962 | 0.1882 | -4.1% ✓ |
| `near_far_ratio` | 1.3356 | 1.4147 | 5.9% ✓ | 2.0264 | 1.5775 | -22.1% ✗ | 1.1476 | 1.3542 | 18.0% ✗ |
| `grain` | 0.0070 | 0.0064 | -7.9% ✓ | 0.0059 | 0.0049 | -16.6% ✗ | 0.0076 | 0.0045 | -41.0% ✗ |
| `detail_lapvar` | 16.0002 | 16.8384 | 5.2% ✓ | 15.2091 | 9.1034 | -40.1% ✗ | 14.3697 | 10.8345 | -24.6% ✗ |
| `vignette` | 0.9165 | 0.9916 | 8.2% ✓ | 0.8599 | 0.9238 | 7.4% ✓ | 0.8975 | 0.9722 | 8.3% ✓ |
| **within target** |  |  | **16/22** |  |  | **9/22** |  |  | **12/22** |

### Look table: data-grid (final LookDev)

| measure | start ref | start mine | diff | middle ref | middle mine | diff | end ref | end mine | diff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.7420 | 0.7887 | 6.3% ✓ | 0.7420 | 0.7887 | 6.3% ✓ | 0.7420 | 0.7887 | 6.3% ✓ |
| `lum_p5` | 0.7602 | 0.8044 | 5.8% ✓ | 0.7607 | 0.8044 | 5.7% ✓ | 0.7602 | 0.8044 | 5.8% ✓ |
| `lum_p50` | 0.8444 | 0.8674 | 2.7% ✓ | 0.8450 | 0.8674 | 2.7% ✓ | 0.8444 | 0.8674 | 2.7% ✓ |
| `lum_p95` | 0.9167 | 0.9125 | -0.5% ✓ | 0.9167 | 0.9125 | -0.5% ✓ | 0.9167 | 0.9125 | -0.5% ✓ |
| `lum_p99` | 0.9315 | 0.9206 | -1.2% ✓ | 0.9318 | 0.9206 | -1.2% ✓ | 0.9318 | 0.9206 | -1.2% ✓ |
| `pct_above_90` | 10.0411 | 17.0470 | 7.0pt ✗ | 10.4996 | 17.1935 | 6.7pt ✗ | 10.3784 | 17.0600 | 6.7pt ✗ |
| `pct_below_05` | 0.0000 | 0.0000 | 0.0pt ✓ | 0.0000 | 0.0000 | 0.0pt ✓ | 0.0000 | 0.0000 | 0.0pt ✓ |
| `mean_sat` | 0.1715 | 0.1629 | -5.0% ✓ | 0.1713 | 0.1629 | -4.9% ✓ | 0.1716 | 0.1629 | -5.1% ✓ |
| `hue_shadows` | 216.0600 | 216.7418 | 0.7° ✓ | 216.2328 | 216.7404 | 0.5° ✓ | 216.1786 | 216.7447 | 0.6° ✓ |
| `hue_mids` | 215.1615 | 215.6717 | 0.5° ✓ | 215.3444 | 215.6750 | 0.3° ✓ | 215.2936 | 215.6763 | 0.4° ✓ |
| `hue_highlights` | 215.5263 | 214.7280 | -0.8° ✓ | 215.8663 | 214.7343 | -1.1° ✓ | 215.7499 | 214.7234 | -1.0° ✓ |
| `glow_r50` | 22.6562 | 23.5677 | 4.0% ✓ | 22.9167 | 25.3906 | 10.8% ✗ | 22.5260 | 23.5677 | 4.6% ✓ |
| `glow_r25` | 33.9844 | 35.9375 | 5.7% ✓ | 33.9844 | 36.1979 | 6.5% ✓ | 33.5938 | 35.9375 | 7.0% ✓ |
| `glow_r10` | 39.7135 | 41.0156 | 3.3% ✓ | 39.8438 | 41.2760 | 3.6% ✓ | 39.1927 | 41.0156 | 4.7% ✓ |
| `glow_peak` | 0.9440 | 0.9310 | -1.4% ✓ | 0.9449 | 0.9311 | -1.5% ✓ | 0.9449 | 0.9307 | -1.5% ✓ |
| `contrast_top` | 0.1425 | 0.1022 | -28.3% ✗ | 0.1386 | 0.1022 | -26.3% ✗ | 0.1391 | 0.1022 | -26.6% ✗ |
| `contrast_mid` | 0.1517 | 0.0918 | -39.5% ✗ | 0.1523 | 0.0918 | -39.7% ✗ | 0.1517 | 0.0918 | -39.5% ✗ |
| `contrast_bottom` | 0.1386 | 0.1013 | -26.9% ✗ | 0.1352 | 0.1025 | -24.2% ✗ | 0.1386 | 0.1016 | -26.7% ✗ |
| `near_far_ratio` | 0.9725 | 0.9918 | 2.0% ✓ | 0.9758 | 1.0028 | 2.8% ✓ | 0.9959 | 0.9946 | -0.1% ✓ |
| `grain` | 0.0012 | 0.0016 | 31.9% ✗ | 0.0015 | 0.0015 | -0.6% ✓ | 0.0014 | 0.0014 | 1.3% ✓ |
| `detail_lapvar` | 1.3245 | 0.5366 | -59.5% ✗ | 1.2692 | 0.5334 | -58.0% ✗ | 0.9080 | 0.5082 | -44.0% ✗ |
| `vignette` | 0.8147 | 0.8722 | 7.1% ✓ | 0.8156 | 0.8723 | 6.9% ✓ | 0.8145 | 0.8722 | 7.1% ✓ |
| **within target** |  |  | **16/22** |  |  | **16/22** |  |  | **17/22** |

### Look-check sub-agents (step 4A)

Each round used a new general-purpose sub-agent. It was given only the three
reference|mine pairs and the exact step-4A instruction.

**frost-mist**

| Round | Main notes from the sub-agent | What I changed |
| --- | --- | --- |
| 1 | Mine looked like embossed paper or a relief map under raking light from the top left, not translucent ice lit from within. It was brighter, with flat clipped white zones. There was no even milky veil, only separate cloud patches. It had more local contrast, bluer (steel) shadows where the reference is teal, one or two flat central hotspots, a reverse vignette, too few sparkles, and more grain. | Mixed the directional shading with a symmetric "through the ice" term. Added an even `veil` and a `soften` diffusion. Moved the palette toward teal and lowered its saturation. Added a soft highlight shoulder so nothing clips flat. Added more sparkles. Lowered grain. |
| 2 | Still embossed, with thin white glowing edges outlining each cell. A fixed bright central patch plus a vignette, where the reference's soft glows wander and it has almost no vignette. Too cool and saturated. Missing the reference's glassy detail at many scales (ripples, streaks, bubbles, specular flecks). Sparkles now too many and too crisp. | Cut `creaseLines`. Added fine `ripples` and `flecks`. Made the light pool smaller and weaker and lowered the vignette. Mist is now steered by a coarse density guide measured from the reference, so the bright areas move as they do in it. Sparkles are fewer and softer, with tapered arms and a soft window. |
| 3 | The raking-light relief was still the main difference. The reference's whites are large, soft, cloud-like blooms covering a quarter to a third of the frame, while mine were small patches along ridge crests. Still too much local contrast and saturation, the start frame darker, and less depth fade. | Lowered `directionalLight` to 0.45. Raised `mistScale` to 1.6 with more `mistAdditive`, so the blooms are larger and softer. Desaturated the palette. These values were locked after the third round. The remaining gaps (large white blooms at t = 0, slightly more relief) are listed in section 7. |

**data-grid**

| Round | Main notes from the sub-agent | What I changed |
| --- | --- | --- |
| 1 | Mine was darker, more saturated periwinkle with a stronger vignette. It had no depth of field (sharp front to back), few hard white dots instead of large faint bokeh, warm cream node glints (ACES hue shift), thin lines without bloom, and too little fine dust. | Raised the glow centre and the line intensity. Lowered `vignette` (0.1 → 0.05). Raised `aperture` (12 → 20). Made the node colour bluer and dimmer so it no longer shifts warm. Doubled the fine dust. Added larger, dimmer motes. |
| 2 | The depth of field was still too weak. The bokeh read as small, hard, square-edged sprites. It also wanted more haze lifting the lower half, a broader glow reaching down over the grid, a lighter vignette, denser glitter along the plane, and softer nodes. | Fixed the square clipping of the point sprites (the Gaussian is now about 0 at the sprite edge). Made the motes much dimmer and larger. Raised `aperture` to 22, then 40. Added dust (9000 fine specks). Tried a wider glow, but metrics showed it overshot, so it was partly reverted. |
| 3 | Mine was still clearer and crisper than the reference's milky, diffusion-filtered look. The bokeh were few and hard where the reference has many large faint discs overlapping the plane. The hotspot sat too high and too symmetrical. Node pinpoints were too star-like. | Added a diffusion filter (30% of the scene light spread over a 7 px disc) and a milky haze band over the horizon. Moved the glow centre left and down. Lowered `dotIntensity`. **Found from a levels ×4 view of the reference that its large faint discs are the defocused near grid nodes:** the near grid now shows, its lines melt away and its nodes become flat bokeh discs of the same energy. |

Where the metrics and the sub-agents disagreed (for example, B's `pct_above_90` and
the middle-third contrast against "brighter, hazier"), I chose compromise values.
Section 7 lists what remains.


---

## 3. Step 8 checks

All four finals were checked with `scripts/verify.py` (ffprobe specs, duration, full decode, `blackdetect`, `freezedetect`, frame-difference flicker, contact sheet, levels ×4, and `measure-look.py` on 5 frames). Loop: `LoopCheck-data-grid` against frame 0. Determinism: `scripts/determinism.sh` (a warm sequence render up to the middle frame against a cold `remotion still` of that frame). All run on the final renders.

| Check | `01-V1-frost-mist` | `02-V2-frost-mist` | `03-V1-data-grid` | `04-V2-data-grid` |
| --- | --- | --- | --- | --- |
| Resolution | 1920x1080 ✅ | 1920x1080 ✅ | 1920x1080 ✅ | 1920x1080 ✅ |
| Codec / pixel format | h264 / yuv420p ✅ | h264 / yuv420p ✅ | h264 / yuv420p ✅ | h264 / yuv420p ✅ |
| Frame rate | 30/1 ✅ | 30/1 ✅ | 30/1 ✅ | 30/1 ✅ |
| Frame count | 750 (ref 750) ✅ | 750 (ref 750) ✅ | 390 (ref 390) ✅ | 390 (ref 390) ✅ |
| Audio streams | 0 ✅ | 0 ✅ | 0 ✅ | 0 ✅ |
| Duration vs reference | 25.000 s vs 25.031 s (-0.031 s) ✅ | 25.000 s vs 25.031 s (-0.031 s) ✅ | 13.000 s vs 13.013 s (-0.013 s) ✅ | 13.000 s vs 13.013 s (-0.013 s) ✅ |
| Full decode (`ffmpeg -v error`) | no errors ✅ | no errors ✅ | no errors ✅ | no errors ✅ |
| Black / blank frames | 0 segments ✅ | 0 segments ✅ | 0 segments ✅ | 0 segments ✅ |
| Frozen runs (≥ 0.5 s) | 0 segments ✅ | 0 segments ✅ | 0 segments ✅ | 0 segments ✅ |
| Flicker (max mean-luma jump; max / median frame diff vs ref) | 0.671; 0.788 / 0.493 (ref 1.314 / 0.384) ✅ | 0.615; 0.75 / 0.485 (ref 1.314 / 0.384) ✅ | 0.03; 0.187 / 0.065 (ref 0.572 / 0.195) ✅ | 0.074; 0.308 / 0.21 (ref 0.572 / 0.195) ✅ |
| Contact sheet (1 frame/s) | [01-V1-frost-mist-contact.png](qc/checks/01-V1-frost-mist-contact.png)  ✅ | [02-V2-frost-mist-contact.png](qc/checks/02-V2-frost-mist-contact.png)  ✅ | [03-V1-data-grid-contact.png](qc/checks/03-V1-data-grid-contact.png) (13 tiles; the last two slots of the 5×3 sheet are empty) ✅ | [04-V2-data-grid-contact.png](qc/checks/04-V2-data-grid-contact.png) (13 tiles; the last two slots of the 5×3 sheet are empty) ✅ |
| Loop: frame after last = frame 0 | Not applicable: the reference does not loop (section 1). Last-to-first mean diff 11.86 grey levels. | Not applicable: the reference does not loop (section 1). Last-to-first mean diff 10.75 grey levels. | `LoopCheck-data-grid` (frame 390) vs frame 0: pixel-identical (0 differing pixels) ✅ | Same loop code as V1 (only the camera differs); encoded last-to-first mean diff 1.07 grey levels, the size of one frame step ✅ |
| Determinism: cold middle frame = full render | frame 375: cold still = frame from a warm sequence render, byte-identical (0 differing pixels) ✅ | frame 375: cold still = frame from a warm sequence render, byte-identical (0 differing pixels) ✅ | frame 195: cold still = frame from a warm sequence render, byte-identical (0 differing pixels) ✅ | frame 195: cold still = frame from a warm sequence render, byte-identical (0 differing pixels) ✅ |
| Look over time (5 frames) | 0 s: 16/22 · 6.26 s: 13/22 · 12.52 s: 13/22 · 18.77 s: 16/22 · 24.9 s: 12/22 | 0 s: 13/22 · 6.26 s: 11/22 · 12.52 s: 10/22 · 18.77 s: 12/22 · 24.9 s: 9/22 | 0 s: 16/22 · 3.25 s: 17/22 · 6.51 s: 16/22 · 9.76 s: 16/22 · 12.9 s: 16/22 | 0 s: 16/22 · 3.25 s: 15/22 · 6.51 s: 16/22 · 9.76 s: 15/22 · 12.9 s: 16/22 |
| Banding (levels ×4) | [view](qc/checks/01-V1-frost-mist-levels-x4.png) no steps: the ice texture and grain cover every area ✅ | [view](qc/checks/02-V2-frost-mist-levels-x4.png) no steps: the ice texture and grain cover every area ✅ | [view](qc/checks/03-V1-data-grid-levels-x4.png) faint 1-LSB rings in the smooth sky glow, much reduced by the static ±1/255 dither (8-bit H.264 limit; not visible at normal levels) | [view](qc/checks/04-V2-data-grid-levels-x4.png) faint 1-LSB rings in the smooth sky glow, much reduced by the static ±1/255 dither (8-bit H.264 limit; not visible at normal levels) |

Durations: the references are 29.97 fps (750 and 390 frames). The compositions are 30 fps with the same frame counts, so each video is shorter by less than one frame (0.031 s and 0.013 s).

### Look over time (5 frames of each final against the reference)

The same 22 measures as the look table, on frames at 0, 25%, 50%, 75% and the end.

**01-V1-frost-mist**

| measure | 0 s ref / mine / diff | 6.26 s ref / mine / diff | 12.52 s ref / mine / diff | 18.77 s ref / mine / diff | 24.9 s ref / mine / diff |
| --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.7143 / 0.7012 / -1.9 ✓ | 0.7004 / 0.7211 / +3.0 ✓ | 0.6705 / 0.6926 / +3.3 ✓ | 0.7519 / 0.7261 / -3.4 ✓ | 0.7513 / 0.7471 / -0.6 ✓ |
| `lum_p5` | 0.7835 / 0.7639 / -2.5 ✓ | 0.7818 / 0.7916 / +1.3 ✓ | 0.7531 / 0.7984 / +6.0 ✓ | 0.7919 / 0.777 / -1.9 ✓ | 0.7922 / 0.7997 / +0.9 ✓ |
| `lum_p50` | 0.9027 / 0.8727 / -3.3 ✓ | 0.9055 / 0.9041 / -0.2 ✓ | 0.917 / 0.9094 / -0.8 ✓ | 0.9027 / 0.8817 / -2.3 ✓ | 0.9027 / 0.9134 / +1.2 ✓ |
| `lum_p95` | 0.9822 / 0.9331 / -5.0 ✓ | 0.9782 / 0.9569 / -2.2 ✓ | 0.9889 / 0.9586 / -3.1 ✓ | 0.9892 / 0.9416 / -4.8 ✓ | 0.9844 / 0.9617 / -2.3 ✓ |
| `lum_p99` | 0.995 / 0.9491 / -4.6 ✓ | 0.9933 / 0.9684 / -2.5 ✓ | 0.9958 / 0.9684 / -2.8 ✓ | 0.9958 / 0.9606 / -3.5 ✓ | 0.995 / 0.9698 / -2.5 ✓ |
| `pct_above_90` | 51.53 / 27.88 / -23.6 ✗ | 53.85 / 53.78 / -0.1 ✓ | 59.66 / 57.83 / -1.8 ✓ | 52.06 / 34.7 / -17.4 ✗ | 51.82 / 60 / +8.2 ✗ |
| `pct_below_05` | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ |
| `mean_sat` | 0.1475 / 0.1515 / +2.8 ✓ | 0.1456 / 0.1231 / -15.4 ✗ | 0.144 / 0.1185 / -17.7 ✗ | 0.1441 / 0.1436 / -0.4 ✓ | 0.1439 / 0.1144 / -20.5 ✗ |
| `hue_shadows` | 198.5 / 198.2 / -0.3 ✓ | 198.9 / 196.6 / -2.3 ✓ | 198.7 / 196.2 / -2.5 ✓ | 198.9 / 197.8 / -1.0 ✓ | 198.4 / 196.6 / -1.8 ✓ |
| `hue_mids` | 199 / 194.9 / -4.1 ✓ | 199.4 / 193.4 / -6.0 ✓ | 199.4 / 193.8 / -5.7 ✓ | 199.3 / 194.6 / -4.7 ✓ | 198.8 / 193.5 / -5.3 ✓ |
| `hue_highlights` | 196.7 / 193.8 / -2.9 ✓ | 196.9 / 194.7 / -2.2 ✓ | 195.4 / 195.6 / +0.3 ✓ | 196.5 / 194.1 / -2.4 ✓ | 195.6 / 195.4 / -0.2 ✓ |
| `glow_r50` | 17.45 / 4.818 / -72.4 ✗ | 14.06 / 14.84 / +5.6 ✓ | 9.766 / 4.557 / -53.3 ✗ | 9.766 / 4.297 / -56.0 ✗ | 15.1 / 11.46 / -24.1 ✗ |
| `glow_r25` | 41.15 / 8.724 / -78.8 ✗ | 37.24 / 24.35 / -34.6 ✗ | 38.41 / 14.19 / -63.0 ✗ | 38.28 / 5.469 / -85.7 ✗ | 38.28 / 14.84 / -61.2 ✗ |
| `glow_r10` | 48.83 / 72.79 / +49.1 ✗ | 53.52 / 39.97 / -25.3 ✗ | 46.35 / 14.84 / -68.0 ✗ | 53.39 / 78.39 / +46.8 ✗ | 56.64 / 17.19 / -69.7 ✗ |
| `glow_peak` | 0.9988 / 0.9588 / -4.0 ✓ | 0.9954 / 0.9775 / -1.8 ✓ | 0.9966 / 0.969 / -2.8 ✓ | 0.9976 / 0.9682 / -2.9 ✓ | 0.9974 / 0.9688 / -2.9 ✓ |
| `contrast_top` | 0.1685 / 0.1502 / -10.8 ✗ | 0.1354 / 0.1502 / +10.9 ✗ | 0.1542 / 0.1315 / -14.7 ✗ | 0.1643 / 0.1514 / -7.8 ✓ | 0.1709 / 0.1385 / -19.0 ✗ |
| `contrast_mid` | 0.1724 / 0.146 / -15.3 ✗ | 0.1651 / 0.146 / -11.6 ✗ | 0.1698 / 0.1286 / -24.3 ✗ | 0.2048 / 0.1527 / -25.4 ✗ | 0.1846 / 0.1418 / -23.2 ✗ |
| `contrast_bottom` | 0.225 / 0.2128 / -5.4 ✓ | 0.253 / 0.202 / -20.1 ✗ | 0.2963 / 0.2339 / -21.1 ✗ | 0.1984 / 0.1894 / -4.6 ✓ | 0.1962 / 0.1879 / -4.2 ✓ |
| `near_far_ratio` | 1.336 / 1.417 / +6.1 ✓ | 1.868 / 1.345 / -28.0 ✗ | 1.922 / 1.779 / -7.4 ✓ | 1.208 / 1.251 / +3.6 ✓ | 1.148 / 1.357 / +18.2 ✗ |
| `grain` | 0.007 / 0.0067 / -3.6 ✓ | 0.0081 / 0.0055 / -32.5 ✗ | 0.0061 / 0.0052 / -14.3 ✗ | 0.0066 / 0.0069 / +4.2 ✓ | 0.0076 / 0.0047 / -38.7 ✗ |
| `detail_lapvar` | 16 / 17.44 / +9.0 ✓ | 13.99 / 12.52 / -10.4 ✗ | 14.82 / 11.97 / -19.3 ✗ | 14.53 / 15.85 / +9.1 ✓ | 14.37 / 11.23 / -21.9 ✗ |
| `vignette` | 0.9165 / 0.9917 / +8.2 ✓ | 0.9056 / 0.9565 / +5.6 ✓ | 0.8554 / 0.9182 / +7.3 ✓ | 0.8815 / 0.9723 / +10.3 ✗ | 0.8975 / 0.9726 / +8.4 ✓ |
| within target | **16/22** | **13/22** | **13/22** | **16/22** | **12/22** |

**02-V2-frost-mist**: hue and saturation are left out, because the palette is the intended change.

| measure | 0 s ref / mine / diff | 6.26 s ref / mine / diff | 12.52 s ref / mine / diff | 18.77 s ref / mine / diff | 24.9 s ref / mine / diff |
| --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.7143 / 0.6964 / -2.5 ✓ | 0.7004 / 0.7168 / +2.3 ✓ | 0.6705 / 0.6877 / +2.6 ✓ | 0.7519 / 0.7219 / -4.0 ✓ | 0.7513 / 0.7423 / -1.2 ✓ |
| `lum_p5` | 0.7835 / 0.7613 / -2.8 ✓ | 0.7818 / 0.7888 / +0.9 ✓ | 0.7531 / 0.7952 / +5.6 ✓ | 0.7919 / 0.7745 / -2.2 ✓ | 0.7922 / 0.7966 / +0.6 ✓ |
| `lum_p50` | 0.9027 / 0.8737 / -3.2 ✓ | 0.9055 / 0.907 / +0.2 ✓ | 0.917 / 0.9126 / -0.5 ✓ | 0.9027 / 0.8835 / -2.1 ✓ | 0.9027 / 0.9167 / +1.5 ✓ |
| `lum_p95` | 0.9822 / 0.9356 / -4.8 ✓ | 0.9782 / 0.9588 / -2.0 ✓ | 0.9889 / 0.9602 / -2.9 ✓ | 0.9892 / 0.9437 / -4.6 ✓ | 0.9844 / 0.963 / -2.2 ✓ |
| `lum_p99` | 0.995 / 0.9513 / -4.4 ✓ | 0.9933 / 0.9703 / -2.3 ✓ | 0.9958 / 0.9709 / -2.5 ✓ | 0.9958 / 0.9625 / -3.4 ✓ | 0.995 / 0.972 / -2.3 ✓ |
| `pct_above_90` | 51.53 / 30.86 / -20.7 ✗ | 53.85 / 55.53 / +1.7 ✓ | 59.66 / 59.06 / -0.6 ✓ | 52.06 / 37.24 / -14.8 ✗ | 51.82 / 60.88 / +9.1 ✗ |
| `pct_below_05` | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ |
| `glow_r50` | 17.45 / 4.818 / -72.4 ✗ | 14.06 / 15.1 / +7.4 ✓ | 9.766 / 4.427 / -54.7 ✗ | 9.766 / 4.167 / -57.3 ✗ | 15.1 / 11.46 / -24.1 ✗ |
| `glow_r25` | 41.15 / 9.115 / -77.8 ✗ | 37.24 / 24.61 / -33.9 ✗ | 38.41 / 14.06 / -63.4 ✗ | 38.28 / 5.338 / -86.0 ✗ | 38.28 / 14.84 / -61.2 ✗ |
| `glow_r10` | 48.83 / 72.79 / +49.1 ✗ | 53.52 / 40.1 / -25.1 ✗ | 46.35 / 14.71 / -68.3 ✗ | 53.39 / 78.78 / +47.6 ✗ | 56.64 / 17.06 / -69.9 ✗ |
| `glow_peak` | 0.9988 / 0.9625 / -3.6 ✓ | 0.9954 / 0.9792 / -1.6 ✓ | 0.9966 / 0.9712 / -2.5 ✓ | 0.9976 / 0.9705 / -2.7 ✓ | 0.9974 / 0.9715 / -2.6 ✓ |
| `contrast_top` | 0.1685 / 0.156 / -7.4 ✓ | 0.1354 / 0.1535 / +13.4 ✗ | 0.1542 / 0.1361 / -11.7 ✗ | 0.1643 / 0.1555 / -5.4 ✓ | 0.1709 / 0.1434 / -16.1 ✗ |
| `contrast_mid` | 0.1724 / 0.1507 / -12.6 ✗ | 0.1651 / 0.1504 / -8.9 ✓ | 0.1698 / 0.1348 / -20.7 ✗ | 0.2048 / 0.1574 / -23.1 ✗ | 0.1846 / 0.1471 / -20.3 ✗ |
| `contrast_bottom` | 0.225 / 0.2196 / -2.4 ✓ | 0.253 / 0.209 / -17.4 ✗ | 0.2963 / 0.2395 / -19.2 ✗ | 0.1984 / 0.1958 / -1.3 ✓ | 0.1962 / 0.195 / -0.6 ✓ |
| `near_far_ratio` | 1.336 / 1.408 / +5.4 ✓ | 1.868 / 1.361 / -27.1 ✗ | 1.922 / 1.759 / -8.5 ✓ | 1.208 / 1.259 / +4.3 ✓ | 1.148 / 1.359 / +18.4 ✗ |
| `grain` | 0.007 / 0.0065 / -7.0 ✓ | 0.0081 / 0.005 / -38.0 ✗ | 0.0061 / 0.0048 / -21.1 ✗ | 0.0066 / 0.0067 / +2.3 ✓ | 0.0076 / 0.0043 / -44.1 ✗ |
| `detail_lapvar` | 16 / 16.95 / +5.9 ✓ | 13.99 / 11.89 / -15.0 ✗ | 14.82 / 11.34 / -23.5 ✗ | 14.53 / 15.05 / +3.6 ✓ | 14.37 / 10.54 / -26.7 ✗ |
| `vignette` | 0.9165 / 0.9902 / +8.0 ✓ | 0.9056 / 0.9547 / +5.4 ✓ | 0.8554 / 0.9171 / +7.2 ✓ | 0.8815 / 0.9709 / +10.1 ✗ | 0.8975 / 0.9709 / +8.2 ✓ |
| within target | **13/18** | **11/18** | **10/18** | **12/18** | **9/18** |

**03-V1-data-grid**

| measure | 0 s ref / mine / diff | 3.25 s ref / mine / diff | 6.51 s ref / mine / diff | 9.76 s ref / mine / diff | 12.9 s ref / mine / diff |
| --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.742 / 0.7828 / +5.5 ✓ | 0.742 / 0.7828 / +5.5 ✓ | 0.742 / 0.7828 / +5.5 ✓ | 0.742 / 0.7828 / +5.5 ✓ | 0.742 / 0.7828 / +5.5 ✓ |
| `lum_p5` | 0.7602 / 0.7985 / +5.0 ✓ | 0.7607 / 0.7985 / +5.0 ✓ | 0.7607 / 0.7985 / +5.0 ✓ | 0.7618 / 0.7977 / +4.7 ✓ | 0.7602 / 0.7985 / +5.0 ✓ |
| `lum_p50` | 0.8444 / 0.8643 / +2.4 ✓ | 0.8461 / 0.8643 / +2.1 ✓ | 0.845 / 0.8643 / +2.3 ✓ | 0.8444 / 0.8643 / +2.4 ✓ | 0.8444 / 0.8643 / +2.4 ✓ |
| `lum_p95` | 0.9167 / 0.9066 / -1.1 ✓ | 0.9167 / 0.9077 / -1.0 ✓ | 0.9167 / 0.9074 / -1.0 ✓ | 0.9167 / 0.9077 / -1.0 ✓ | 0.9167 / 0.9077 / -1.0 ✓ |
| `lum_p99` | 0.9315 / 0.915 / -1.8 ✓ | 0.9318 / 0.9155 / -1.7 ✓ | 0.9318 / 0.9152 / -1.8 ✓ | 0.9318 / 0.9153 / -1.8 ✓ | 0.9318 / 0.9152 / -1.8 ✓ |
| `pct_above_90` | 10.04 / 15.84 / +5.8 ✗ | 10.22 / 15.78 / +5.6 ✗ | 10.5 / 15.96 / +5.5 ✗ | 10.24 / 15.79 / +5.5 ✗ | 10.38 / 15.74 / +5.4 ✗ |
| `pct_below_05` | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ |
| `mean_sat` | 0.1715 / 0.1639 / -4.4 ✓ | 0.1715 / 0.1638 / -4.5 ✓ | 0.1713 / 0.1638 / -4.4 ✓ | 0.1713 / 0.1639 / -4.3 ✓ | 0.1716 / 0.1639 / -4.5 ✓ |
| `hue_shadows` | 216.1 / 217.1 / +1.0 ✓ | 216.2 / 217.1 / +1.0 ✓ | 216.2 / 217.1 / +0.9 ✓ | 216.2 / 217.1 / +0.9 ✓ | 216.2 / 217.1 / +0.9 ✓ |
| `hue_mids` | 215.2 / 216.1 / +0.9 ✓ | 215.3 / 216.2 / +1.0 ✓ | 215.3 / 216.2 / +0.8 ✓ | 215.3 / 216.2 / +0.9 ✓ | 215.3 / 216.2 / +0.9 ✓ |
| `hue_highlights` | 215.5 / 215.8 / +0.3 ✓ | 215.7 / 215.9 / +0.2 ✓ | 215.9 / 215.9 / -0.0 ✓ | 215.8 / 215.9 / +0.1 ✓ | 215.7 / 215.9 / +0.1 ✓ |
| `glow_r50` | 22.66 / 25.78 / +13.8 ✗ | 22.79 / 23.96 / +5.1 ✓ | 22.92 / 25.52 / +11.4 ✗ | 22.53 / 23.7 / +5.2 ✓ | 22.53 / 25.39 / +12.7 ✗ |
| `glow_r25` | 33.98 / 35.81 / +5.4 ✓ | 34.24 / 35.16 / +2.7 ✓ | 33.98 / 35.94 / +5.8 ✓ | 33.72 / 35.16 / +4.2 ✓ | 33.59 / 35.68 / +6.2 ✓ |
| `glow_r10` | 39.71 / 41.02 / +3.3 ✓ | 39.84 / 40.36 / +1.3 ✓ | 39.84 / 41.28 / +3.6 ✓ | 39.97 / 40.1 / +0.3 ✓ | 39.19 / 40.89 / +4.3 ✓ |
| `glow_peak` | 0.944 / 0.9253 / -2.0 ✓ | 0.9448 / 0.9245 / -2.1 ✓ | 0.9449 / 0.926 / -2.0 ✓ | 0.9479 / 0.9249 / -2.4 ✓ | 0.9449 / 0.9249 / -2.1 ✓ |
| `contrast_top` | 0.1425 / 0.1058 / -25.7 ✗ | 0.1391 / 0.1058 / -23.9 ✗ | 0.1386 / 0.1058 / -23.6 ✗ | 0.1386 / 0.1058 / -23.6 ✗ | 0.1391 / 0.1058 / -23.9 ✗ |
| `contrast_mid` | 0.1517 / 0.0907 / -40.2 ✗ | 0.1523 / 0.0913 / -40.1 ✗ | 0.1523 / 0.0913 / -40.1 ✗ | 0.1523 / 0.0913 / -40.1 ✗ | 0.1517 / 0.0913 / -39.9 ✗ |
| `contrast_bottom` | 0.1386 / 0.1016 / -26.6 ✗ | 0.1386 / 0.1056 / -23.8 ✗ | 0.1352 / 0.1036 / -23.4 ✗ | 0.1352 / 0.1056 / -21.9 ✗ | 0.1386 / 0.1016 / -26.6 ✗ |
| `near_far_ratio` | 0.9725 / 0.9604 / -1.2 ✓ | 0.9959 / 0.9975 / +0.1 ✓ | 0.9758 / 0.9788 / +0.3 ✓ | 0.9758 / 0.9975 / +2.2 ✓ | 0.9959 / 0.9604 / -3.6 ✓ |
| `grain` | 0.0012 / 0.0013 / +9.5 ✓ | 0.0015 / 0.0015 / -3.2 ✓ | 0.0015 / 0.0014 / -7.1 ✓ | 0.0013 / 0.0016 / +18.4 ✗ | 0.0014 / 0.0015 / +7.9 ✓ |
| `detail_lapvar` | 1.325 / 0.4928 / -62.8 ✗ | 1.158 / 0.5971 / -48.4 ✗ | 1.269 / 0.621 / -51.1 ✗ | 1.226 / 0.6304 / -48.6 ✗ | 0.908 / 0.636 / -30.0 ✗ |
| `vignette` | 0.8147 / 0.8742 / +7.3 ✓ | 0.8153 / 0.8738 / +7.2 ✓ | 0.8156 / 0.8739 / +7.1 ✓ | 0.8158 / 0.8735 / +7.1 ✓ | 0.8145 / 0.8736 / +7.2 ✓ |
| within target | **16/22** | **17/22** | **16/22** | **16/22** | **16/22** |

**04-V2-data-grid**: the measures the camera angle changes are left out (glow, regional contrast, near/far ratio, vignette, bright-area share and detail, which all depend on the framing).

| measure | 0 s ref / mine / diff | 3.25 s ref / mine / diff | 6.51 s ref / mine / diff | 9.76 s ref / mine / diff | 12.9 s ref / mine / diff |
| --- | --- | --- | --- | --- | --- |
| `lum_p1` | 0.742 / 0.7868 / +6.0 ✓ | 0.742 / 0.7868 / +6.0 ✓ | 0.742 / 0.7868 / +6.0 ✓ | 0.742 / 0.7868 / +6.0 ✓ | 0.742 / 0.7904 / +6.5 ✓ |
| `lum_p5` | 0.7602 / 0.805 / +5.9 ✓ | 0.7607 / 0.8024 / +5.5 ✓ | 0.7607 / 0.8047 / +5.8 ✓ | 0.7618 / 0.8024 / +5.3 ✓ | 0.7602 / 0.8027 / +5.6 ✓ |
| `lum_p50` | 0.8444 / 0.8671 / +2.7 ✓ | 0.8461 / 0.8674 / +2.5 ✓ | 0.845 / 0.868 / +2.7 ✓ | 0.8444 / 0.8671 / +2.7 ✓ | 0.8444 / 0.868 / +2.8 ✓ |
| `lum_p95` | 0.9167 / 0.9077 / -1.0 ✓ | 0.9167 / 0.9083 / -0.9 ✓ | 0.9167 / 0.9083 / -0.9 ✓ | 0.9167 / 0.9083 / -0.9 ✓ | 0.9167 / 0.9083 / -0.9 ✓ |
| `lum_p99` | 0.9315 / 0.9278 / -0.4 ✓ | 0.9318 / 0.9284 / -0.4 ✓ | 0.9318 / 0.9287 / -0.3 ✓ | 0.9318 / 0.9281 / -0.4 ✓ | 0.9318 / 0.9278 / -0.4 ✓ |
| `pct_below_05` | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ | 0 / 0 / +0.0 ✓ |
| `mean_sat` | 0.1715 / 0.159 / -7.3 ✓ | 0.1715 / 0.1591 / -7.2 ✓ | 0.1713 / 0.1589 / -7.2 ✓ | 0.1713 / 0.1591 / -7.1 ✓ | 0.1716 / 0.1591 / -7.3 ✓ |
| `hue_shadows` | 216.1 / 217.1 / +1.0 ✓ | 216.2 / 217.2 / +1.0 ✓ | 216.2 / 217.1 / +0.9 ✓ | 216.2 / 217.2 / +1.0 ✓ | 216.2 / 217.1 / +1.0 ✓ |
| `hue_mids` | 215.2 / 216.4 / +1.2 ✓ | 215.3 / 216.5 / +1.2 ✓ | 215.3 / 216.4 / +1.1 ✓ | 215.3 / 216.6 / +1.3 ✓ | 215.3 / 216.4 / +1.1 ✓ |
| `hue_highlights` | 215.5 / 216 / +0.4 ✓ | 215.7 / 216.3 / +0.6 ✓ | 215.9 / 216.2 / +0.3 ✓ | 215.8 / 216.3 / +0.5 ✓ | 215.7 / 216.2 / +0.4 ✓ |
| `grain` | 0.0012 / 0.0024 / +93.8 ✗ | 0.0015 / 0.0026 / +71.2 ✗ | 0.0015 / 0.0025 / +63.1 ✗ | 0.0013 / 0.0026 / +97.4 ✗ | 0.0014 / 0.0023 / +64.9 ✗ |
| within target | **10/11** | **10/11** | **10/11** | **10/11** | **10/11** |

### Banding

The first data-grid finals showed clear 8-bit contour rings in the smooth sky at levels ×4. The PNG frames were smooth, so the encoder was the cause: x264 at CRF 16 discards dither that changes every frame (`-tune grain` and dead-zone settings did not help, and a lossless encode kept it). The fix is a triangular ±1/255 dither, identical on R, G and B and **fixed over time**, which H.264 codes once and keeps. The rings are now much fainter but not gone at ×4; at normal levels they are not visible. frost-mist has texture and grain everywhere, so it shows no steps.

---

## 4. Visual-match sub-agents (step 8)

Each round used a new general-purpose sub-agent per video. It was given 3 reference frames (set 1: start, middle, end) and 3 of mine (set 2, same times), extracted at 960 px from the delivered MP4s with `scripts/vm-frames.sh`, and the exact step-8 instruction. For V2 it also got the extra V2 instruction. Round 3 was the last allowed round. Its notes are reported as they came back, and what they still list is carried into section 7.

### frost-mist

| Round | Main notes from the sub-agents | What I changed |
| --- | --- | --- |
| 1 (V1 and V2) | The ice read as crumpled paper or embossed lumps. It had no crystalline veins and no mix of scales. The glow was too weak, the darks too light, and the sparkles were the wrong size and placement. | Rebuilt the ice shader: anisotropic crystal grain at 45°, thin crisp Voronoi-crease veins over 4 octaves, soft streaks and fine crinkles at several scales. Darker deep colour, stronger glow. Sparkle sizes and left/right placement bias retuned. |
| 2 (V1 and V2) | Now wormy, like marble or tie-dye. Too dark and saturated, about half the frame a mid-blue. The mist evolution looked static, the sparkles had round blooms, and there was diagonal banding from the grain direction. **V2:** the palette change was clearly visible, but the same concept and quality were not there, because of the same ice problems. | Lighter, less saturated palette, less grain stretch and fewer streaks (which removed the banding), finer crinkles, stronger mist, and sparkle halos almost removed. The first attempt overshot to an almost-white, flat frame (LookDev saturation −48%, contrast −50%). I pulled it back halfway: palette `#5A9AB5` / `#A0C9DC`, contrast 1.1, more relief, less soften. |
| 3, V1 (final) | **4/10.** Palette and sparkle type are about right. The texture still reads as a procedural filter (soft, cottony streaks with a fine cell net), not photographed ice with crisp cracks and specular sheen. The light/dark layout is an even patchwork of 80–200 px blobs, where the reference has a few large uneven areas (a white glow at upper centre, a bloom at right, a steel-blue lower left). The highlights top out at about 241–247 instead of reaching true white. The first frame is darker and more saturated, so a white haze seems to fade in. Sparkles are spread evenly where the reference keeps them mostly to the edges and the lower half. The vignette is weaker. | None; this was the last round. |
| 3, V2 (final) | Run on the re-rendered, luminance-matched V2. **Palette change clearly visible: yes. Same concept and quality: no.** The same material gap as V1: soft procedural noise ("lilac marble, tie-dye or fur") instead of ice with frost-fern crystals, shiny ridges and caustic lines. No large diagonal forms, flatter contrast (darkest 1% at about 198–208 against 170–190), milky highlights instead of glowing white patches, and less fine detail. It reads the mist build-up as the clip "fading out", with sparkles fainter against the paler later frames. | None; this was the last round. |

### data-grid

| Round | Main notes from the sub-agents | What I changed |
| --- | --- | --- |
| 1 (V1 and V2) | A symmetric diamond lattice where the reference's is skewed. No depth of field in the foreground. Too many bright bokeh. Nodes too big, with a starburst. Dust not on the lines, and particles above the horizon. Background too saturated. | Grid turned to a skewed 34° lattice and the camera lowered (1.4 cells, 11° down). The motion was re-matched by phase correlation against the reference (`loopCells` [0, −2]). Analytic depth of field: defocused near nodes become flat bokeh discs of the same energy. 85% of the fine dust sits on the lines, and the motes stay low over the plane. The background was greyed. |
| 2, V1 | The grid looked static at the middle frame. The lines, nodes and dust were too strong and the near lines too crisp. The bokeh were too defined and the background too saturated. The reference's gentle ripple was missing. | Fainter lines, nodes, specks and dust (`lineIntensity` 4.5 → 3.9, `dotIntensity` 60 → 48, fine dust 9000 → 4000). Stronger near fade and aperture 40 → 48. Fainter motes, greyer edge colour. Added a gentle grid ripple (0.035 cells) that runs one whole wave cycle per loop, so the loop stays seamless. The "static middle" is real but by design: the loop moves exactly two cells, so the middle frame is the start shifted by one whole cell. |
| 2, V2 | No depth of field, haze or bokeh. Harsh lines, star-shaped nodes, dense specks, and it looked static. **The camera change was clearly visible, but not the same concept and quality.** | New V2 camera: 4.5 cells high, 32° down, focus 8.5 (was 6.2 cells, 42°). With that, focus falloff, haze and the horizon glow stay in frame. The V1 fixes apply to V2 too. |
| 3, V1 (final) | **5.5/10.** The agent reads the reference camera as higher than mine (its cells look about 150 px wide, mine about 90–100 px with more rows and a steeper fan of lines). That contradicts round 1, which called the reference lattice flatter and asked for the lower camera. It also notes: much less fine dust in the cells (about 300 vs about 500 sharp specks); half as many large bokeh discs and none behind the grid; brighter, streakier lines and star-like nodes; a vignette about 15–20 levels weaker; a smaller, rounder central haze; little far-distance blur; and about half the drift amplitude. Palette and mood match well. | None; this was the last round. |
| 3, V2 (final) | **Camera change clearly visible: yes. Same concept and quality: no.** The concept matches (a light-blue grid with glowing nodes, dust and a slow drift). But from the high camera the plane is at nearly the same distance everywhere, so the shallow focus band, the large foreground bokeh discs and the empty sky are gone, and the grid looks crisp, brighter and denser. Restoring them would mean a stronger aperture or more haze in V2 only: a second change, which the brief rules out. This is listed in section 7. | None; this was the last round. |

### V1 against V2 (distinctness)

A fresh sub-agent compared V1 and V2 of each project side by side at the start, middle and end (`v1v2-*.png`, built with ffmpeg `hstack`).

| Project | Told apart at a glance? | What differs | Anything besides the intended change? | Fix |
| --- | --- | --- | --- | --- |
| frost-mist (palette) | Yes, immediately: pale icy blue against lavender/violet | Hue only. Blotch shapes, texture, wisps and sparkles are in the same places with the same timing (luminance correlation 0.986–0.993). | **Yes, at first:** V2 was darker, with about 35% more contrast, so it was not a pure hue swap. | Each V2 colour now has the same linear luminance as its V1 counterpart (deep `#8462BE` → `#A67CED`, mid `#BFA9E3` → `#D0B8F7`), and V2 was re-rendered. |
| data-grid (camera angle) | Yes, immediately: a low horizon shot against a grid floor filling the frame | Height, tilt and turn of the camera, so the cells look larger and squarer and the grid runs diagonally | Dust looks denser and the focus falloff weaker. Both follow from the angle: the plane is seen from above, at a more even distance. A bright line at V2's left edge was checked: it is a real grid line that sits at the edge in that frame and moves with the grid. | None needed |

---

## 5. ZIP test

Each ZIP was extracted into an empty scratch folder. In each, `npm ci` ran from the lockfile (339 and 361 packages, 5–7 s), and `npx remotion compositions` listed every composition at 3840×2160. One 4K frame of every composition was then rendered with `--scale=1 --gl=angle`:

| Composition | Result | Time (one `remotion still`, including bundling and browser start-up) |
| --- | --- | --- |
| `V1-frost-mist` | 3840×2160 PNG, exit 0 | 12.09 s |
| `V2-frost-mist` | 3840×2160 PNG, exit 0 | 13.16 s |
| `LookDev-frost-mist` | 3840×2160 PNG, exit 0 | 11.48 s |
| `LookDev-frost-mist-ice` | 3840×2160 PNG, exit 0 | 9.967 s |
| `V1-data-grid` | 3840×2160 PNG, exit 0 | 4.514 s |
| `V2-data-grid` | 3840×2160 PNG, exit 0 | 4.770 s |
| `LookDev-data-grid` | 3840×2160 PNG, exit 0 | 4.490 s |
| `LoopCheck-data-grid` | 3840×2160 PNG, exit 0 | 4.295 s |

ZIP contents: `src/` (both 4K compositions plus LookDev and loop-check), `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`, `README.md`, the lint/format config and `public/` (frost-mist also ships `src/mist-guide.ts` and the guide extractor, no imagery). Left out: `node_modules`, `.git`, `out/`, the reference clips, `lookdev/` (its compare images contain reference frames) and the locally installed agent skills.

After the test, the ZIPs were rebuilt once more to add the measured render times to the READMEs. Nothing else changed.

---

## 6. Render times

Measured in the build sandbox: 4 vCPUs, no GPU, WebGL 2 on SwiftShader through ANGLE. The finals were rendered one after another with the required command (`scripts/render-final.sh`, times in `qc/render-times.txt`).

| Video | Frames | 1080p render | Per frame |
| --- | --- | --- | --- |
| `01-V1-frost-mist.mp4` | 750 | 410 s (6.8 min) | 0.55 s |
| `02-V2-frost-mist.mp4` | 750 | 408 s (6.8 min) | 0.54 s |
| `03-V1-data-grid.mp4` | 390 | 143 s (2.4 min) | 0.37 s |
| `04-V2-data-grid.mp4` | 390 | 134 s (2.2 min) | 0.34 s |

**4K estimate.** Each V1 was rendered for 20 frames at `--scale=1` and at `--scale=0.5` from the ZIP extract. The 1080p run gives the fixed start-up cost (total minus 20 × the per-frame time of the full render); the 4K per-frame time is (4K total − start-up) / 20.

| Project | 20 frames at 4K | 20 frames at 1080p | 4K per frame | Full 4K video (estimate) |
| --- | --- | --- | --- | --- |
| frost-mist | 74 s | 19 s | 3.29 s | about 41 min per version |
| data-grid | 37 s | 10 s | 1.75 s | about 11 min per version |

4K costs about 6× (frost-mist) and 5× (data-grid) the 1080p time per frame: 4× the pixels plus the larger PNG transfer and encode. A GPU machine will be much faster.

---

## 7. What could not be matched

All four videos pass the technical checks. The look is where they fall short. After the third and last visual-match round:

**frost-mist (V1 4/10; V2 "same concept and quality: no")**

- **The ice material.** The reference is a photograph of real ice: frost-fern crystals, crisp cracks and ridges with a specular sheen, caustic lines and translucent depth. Mine is procedural (fbm relief, Voronoi-crease veins, crinkles and streaks) and reads as soft, cottony or marbled. Three rebuilds of the ice shader moved it from "embossed paper" to "tie-dye" to "cotton", but not to photographic ice. This is the main gap. Closing it would take a far more elaborate crystal-growth or ray-marched refraction model, or photographic source material, which the brief rules out (original content, no stock or AI assets).
- **Large-scale layout.** The reference has a few large uneven areas: a white glow at upper centre, a bloom at right, a steel-blue lower left, and diagonal ridges. Mine is a fairly even patchwork of 80–200 px blobs with no dominant direction.
- **Highlights and contrast.** The reference reaches true white (252–253) in glowing patches. Mine tops out around 241–248 and has flatter contrast. The metrics and the sub-agents disagreed here: round 2 asked for lighter and less saturated, round 3 for deeper shadows and brighter whites. The final values are a compromise, and LookDev contrast is 17–41% under target.
- **Mist timing.** The mist builds from about 1 s, peaks at about 12 s and thins by 20 s, following density and placement measured from the reference (`src/mist-guide.ts`). The reviewers read this as "a haze fading in" or "fading out", so the timing is copied but the mist does not look the same.
- **Sparkle placement.** Spread evenly, where the reference keeps them mostly to the edges and the lower half.

**data-grid (V1 5.5/10; V2 "same concept and quality: no")**

- **Camera framing (V1).** Round 1 asked for a lower, more grazing camera and a skewed lattice. Round 3 read the reference as a higher camera with larger cells. The camera was matched by measuring the reference's motion (phase correlation) rather than by eye, and I kept it. The disagreement is noted here, not resolved.
- **Dust and bokeh density.** About 300 sharp specks against about 500, half the large bokeh discs, and no blurred discs behind the grid. The fine dust was cut from 9000 to 4000 in round 2 because the round-2 reviewer found it too strong, so round 3 asked for more again.
- **Lines and nodes.** Slightly brighter and streakier than the reference's faint, dotted lines, with a star-like flare on some nodes.
- **Vignette and haze.** The vignette is weaker and the central haze smaller and rounder.
- **V2 depth of field.** From the high camera the plane sits at nearly one distance, so the shallow focus band, the foreground bokeh and the empty sky drop out, and the grid looks crisp and dense. A V2-only aperture or haze change would bring them back but would be a second change, which the brief forbids. V1 and V2 use identical look settings; only the camera and its focus distance differ.
- **Banding.** Faint sub-LSB contour rings remain in the sky at levels ×4. This is a limit of 8-bit H.264 at CRF 16; see section 3.

**Other**

- **Audio.** None. Reference A's stock audio was not provided for reuse; reference B has none.
- **Watermark.** The stock watermark in the references was ignored and not reproduced.
- **Delivery.** `01` and `02` are just over GitHub's 100 MB file limit, and Git LFS is blocked in the build sandbox. In the repository each is stored in two parts: rejoin with `cat out/01-V1-frost-mist.mp4.part-* > out/01-V1-frost-mist.mp4` (same for `02`). The whole files were also sent directly.
