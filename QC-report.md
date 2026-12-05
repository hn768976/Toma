# QC report: two references → four videos

| # | File | Project / composition | Frames | What it is |
| --- | --- | --- | --- | --- |
| 1 | `out/01-V1-frost-mist.mp4` | frost-mist / `V1-frost-mist` | 750 | Closest match to reference A |
| 2 | `out/02-V2-frost-mist.mp4` | frost-mist / `V2-frost-mist` | 750 | A with one change: **palette** (amethyst ice) |
| 3 | `out/03-V1-data-grid.mp4` | data-grid / `V1-data-grid` | 390 | Closest match to reference B |
| 4 | `out/04-V2-data-grid.mp4` | data-grid / `V2-data-grid` | 390 | B with one change: **camera angle** (high and steep) |

There is one project ZIP per reference: `frost-mist-project.zip` and `data-grid-project.zip`.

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
| V2 change | **Palette**: aqua ice → amethyst/lavender ice, with the same luminance structure. A flat 2D macro shot has no depth for a camera angle to reveal, and a camera move would break its stillness. |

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

CHECKS_SECTION

---

## 4. Visual-match sub-agents (step 8)

VISUAL_SECTION

---

## 5. ZIP test

ZIP_SECTION

---

## 6. Render times

TIMES_SECTION

---

## 7. What could not be matched

UNMATCHED_SECTION
