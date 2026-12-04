# QC report: two references → four videos (Remotion)

**Deliverables** (in `deliverables/`):

- Videos:
  - `01-V1-growth-chart.mp4`
  - `02-V2-growth-chart.mp4`
  - `03-V1-lens-flares.mp4`
  - `04-V2-lens-flares.mp4`
- Project ZIPs: `growth-chart-project.zip` and `lens-flares-project.zip`
- Supporting images: `qc-images/` (look-dev comparisons, contact sheets, ×4 level views, V1/V2 distinctness strips, 4K ZIP-test frames)

**Build:**

- Remotion 4.0.548, React 19.3.1 and TypeScript 5.9.3, all pinned exactly in `package.json` and locked in `package-lock.json`.
- Every composition is 3840×2160 at 30 fps.
- Finals were rendered with the exact command from the brief (`--scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`). No 4K finals were rendered.
- No MCP servers, WebGPU, animation libraries, AI-generated media or stock assets were used.
- The Remotion agent skills (`npx remotion skills add`) are installed in both projects. The three.js skills were not needed (both pieces are 2D).

**Assumptions:**

- The brief's input names were placeholders, so the references were named **growth-chart** (A) and **lens-flares** (B).
- Both references run at 29.97 fps. They are rebuilt at exactly 30 fps with frame *n* = reference frame *n*, so each duration is 7–9 ms shorter (well within one frame).
- The faint stock-agency watermark is not reproduced. It was masked out of the look metrics for B, where it sits over the flare.
- Colour encoding: Remotion's default (`--color-space default`, which is untagged BT.601-style conversion) was kept so the brief's render command is used unchanged. The references are also untagged.

## 1. Analyses

Short names (the prompt's Inputs lines were placeholders): reference A = **growth-chart**, reference B = **lens-flares**.
Both references are 596×336 H.264 previews at 29.97 fps carrying a stock-agency watermark, which was ignored and not reproduced.
All look numbers below come from `scripts/measure-look.py` at 596×336. Luminance is in % of full scale, and hue is in degrees.

### 1A. growth-chart (reference A)

| Item | Finding |
|---|---|
| Duration / frames | 7.007 s at 29.97 fps = 210 frames. Composition: 210 frames at 30 fps = 7.000 s (−0.007 s). Frame *n* of ours = frame *n* of the reference. |
| 2D / 3D | 2D. Flat, front-on HUD with no perspective, parallax or depth, so a 2D pipeline was used: Canvas 2D strokes, then a WebGL 2 glow/texture pass. |
| Loop | No. It starts on an empty glowing screen and ends on the finished chart (frame 0 and frame 209 differ completely), so no loop handling was needed. |
| Content | Black frame with a navy/cyan "monitor" glow. A vertical axis and a baseline draw on (frames ≈4–34). Five cyan gridlines sweep left→right one after another with a strong ease-in (end frames 18, 30, 39, 48, ≈57). 20 white bars grow upward with a 3.95-frame stagger (each takes about 30 frames; heights rise roughly linearly with noise). A neon-green trend line draws from the lower left up to the right (frames ≈9–128) and ends in an arrowhead that pops at frame 128. The chart then holds to the end. |
| Colours | Background hue ≈205° (navy→cyan), saturation ≈73–82 %. Bars near-white with a cyan bloom (highlight hue ≈197°). Gridlines are pale cyan at low opacity. Line pure neon green (≈105°). |
| Light | Emissive only: the strokes are the light sources, with a large soft bloom horizontally wider than tall (≈1.35:1). Background: a flat-topped super-ellipse glow, black in the corners (p5 1.74 %, 15 % of pixels below 5 %), mid p50 ≈11.5 %. p99 goes from 24 % (empty screen) to 99 % (finished chart). 5.5–5.8 % of pixels are above 90 % once the bars are up. |
| Atmosphere | No fog or depth. The "screen" has static brushed horizontal streaks plus faint 2-px scanlines. |
| Texture | Grain plus compression noise (grain metric ≈6.0 in flat areas), moderate detail. No vignette beyond the screen-glow shape (corner/centre 0.016). |
| Technology | Remotion 4.0.548 + React 19.3.1 (scaffold-pinned). Canvas 2D for the vector layers, then a custom WebGL 2 pass (half-float mip chain, 4-radius separable Gaussian bloom, procedural background, grain, ±1/255 dither). No WebGPU, three.js or animation libraries: every value is a pure function of `useCurrentFrame()`. |
| V2 choice | **Camera movement.** It starts at 1.9× on the chart origin, follows the green line tip as it climbs, and eases back to the V1 framing as the arrow lands (frames 128–158). Why: the clip's story is "growth over time", and a camera that rides the line tells it more strongly than a re-colour would. It also ends on the exact V1 frame, so the design is unchanged. |

### 1B. lens-flares (reference B)

| Item | Finding |
|---|---|
| Duration / frames | 9.009 s at 29.97 fps = 270 frames. Composition: 270 frames at 30 fps = 9.000 s (−0.009 s). |
| 2D / 3D | 2D. Screen-space lens flares centred in frame, with a locked camera, no scene and no parallax. A single full-screen WebGL 2 fragment shader evaluates a parametric flare model. |
| Loop | Not designed as a loop. It starts and ends on pure black (frames 0–2 and 244–269 are black), so a wrap would be seamless anyway and no extra handling was needed. |
| Content | Six flashes, starting at frames 3, 43, 88, 131, 171 and 211. Each one pops in at about 50–60 % for 3 frames with one streak, flashes to full on the 4th frame, then fades by intensity to pure black (at frames 28, 68, 113, 156, 196, 243). Between flashes the frame is exactly `#000000` apart from the watermark. Each flash has a wide coloured super-ellipse wash, an elliptical glow, a clipped hot core and two crossed streaks. Some have extra parts: the blue flash has anamorphic double bars, the violet one has a soft lens disc, and the red and green ones have diagonal X-streaks. |
| Colours | 1 warm white/amber (hue ≈32°, sat 23 %). 2 steel blue (≈202°). 3 blue (≈216°, sat 45 %). 4 violet/lavender (≈251°). 5 red (≈0°, sat 98 %). 6 yellow-green (≈98°, sat 60 %). |
| Light | Flash peaks are very bright (p99 97–100 %, 1.3–9.7 % of pixels above 90 %), with p50 between 8 % (red) and 56 % (steel). The cores are clipped white with coloured roll-off. |
| Atmosphere | The wash fills most of the frame like veiling glare. No dust, rays beyond the streaks, or depth. |
| Texture | Smooth, with light compression noise (grain metric ≈1.1–1.3) and low detail (Laplacian variance ≈0.4–0.5). |
| Technology | Remotion 4.0.548 + React 19.3.1, plus one WebGL 2 fragment shader with 2×2 supersampling. Parameters were fitted to the reference by least squares (scipy; the scripts ship in the ZIP). The fade is the measured per-frame intensity curve of each flash. No WebGPU, three.js or animation libraries. |
| V2 choice | **Palette.** Each flash's colours are rotated so its wash lands on a new hue (168°, 40°, 318°, 135°, 222°, 24°). Every component keeps its hue offset from the wash, plus its HSV saturation and value, so shapes, timing, exposure and internal colour contrast stay identical. Why: in the reference only the colour changes from beat to beat, so the palette is the design's main variable. A camera move would break its centred, symmetric framing. |

## 2. Look match

Look metrics come from `scripts/measure-look.py`, comparing each reference with our output scaled to 596×336.

- Luminance figures are percentages of full scale. Δ is the relative difference, except for hue, where it is in degrees.
- Target: ±10%, and ±10° for hue.
- Look-dev images: `lookdev/compare-<moment>.png` in each project, copied to `qc-images/lookdev-<name>-<moment>.png`. Each is a side-by-side of the reference and our still, with a ×4 difference view.

**growth-chart look-dev** (start, middle, peak):

- `qc-images/lookdev-growth-chart-start.png`
- `qc-images/lookdev-growth-chart-middle.png`
- `qc-images/lookdev-growth-chart-peak.png`

**lens-flares look-dev** (start = flash 1 at f6, middle = violet flash at f134, end = green flash at f225):

- `qc-images/lookdev-lens-flares-start.png`
- `qc-images/lookdev-lens-flares-middle.png`
- `qc-images/lookdev-lens-flares-end.png`

### 2.1 Look-dev stills, final settings
#### growth-chart look-dev (stills through H.264 crf 16), reference frames 30 / 105 / 209

| Measure | f030 ref / ours / Δ | f105 ref / ours / Δ | f209 ref / ours / Δ |
|---|---|---|---|
| lum_p5 | 1.74 / 1.74 / +0.0% | 1.74 / 1.74 / +0.0% | 1.74 / 1.74 / +0.0% |
| lum_p50 | 11.45 / 11.67 / +1.9% | 11.56 / 11.84 / +2.4% | 11.65 / 11.84 / +1.6% |
| lum_p95 | 20.25 / 19.69 / -2.8% | 93.33 / 93.06 / -0.3% | 94.47 / 93.85 / -0.7% |
| lum_p99 | 37.51 / 44.55 / +18.8% | 99.02 / 97.87 / -1.2% | 99.02 / 97.87 / -1.2% |
| pct_above_90 | 0.17 / 0.2 / +17.6% | 5.51 / 5.86 / +6.4% | 5.83 / 6.13 / +5.1% |
| pct_below_5 | 15.13 / 15.44 / +2.0% | 15.18 / 15.51 / +2.2% | 15.18 / 15.39 / +1.4% |
| mean_saturation | 80.67 / 80.58 / -0.1% | 73.28 / 72.8 / -0.7% | 72.87 / 72.37 / -0.7% |
| hue_shadows | 207.0 / 206.4 / -0.6° | 206.6 / 206.3 / -0.3° | 206.6 / 206.3 / -0.3° |
| hue_midtones | 204.8 / 204.4 / -0.4° | 204.6 / 204.4 / -0.2° | 204.6 / 204.3 / -0.3° |
| hue_highlights | 203.3 / 202.9 / -0.4° | 198.5 / 199.8 / +1.3° | 197.0 / 198.5 / +1.5° |
| glow_r50 | 0.0034 / 0.0034 / +0.0% | 0.0067 / 0.0067 / +0.0% | 0.0067 / 0.0067 / +0.0% |
| glow_r25 | 0.0101 / 0.0067 / -33.7% | 0.0302 / 0.0319 / +5.6% | 0.0319 / 0.0336 / +5.3% |
| glow_r10 | 0.1208 / 0.1007 / -16.6% | 0.1661 / 0.1829 / +10.1% | 0.1577 / 0.1862 / +18.1% |
| contrast_top | 13.97 / 14.7 / +5.2% | 14.36 / 15.32 / +6.7% | 15.17 / 16.3 / +7.4% |
| contrast_mid | 14.44 / 12.0 / -16.9% | 92.0 / 90.13 / -2.0% | 92.0 / 90.24 / -1.9% |
| contrast_bot | 24.59 / 23.7 / -3.6% | 85.75 / 90.63 / +5.7% | 85.87 / 90.63 / +5.5% |
| contrast_near | 12.18 / 5.89 / -51.6% | 84.48 / 82.38 / -2.5% | 84.43 / 82.33 / -2.5% |
| grain | 6.811 / 5.605 / -17.7% | 5.978 / 6.368 / +6.5% | 5.905 / 6.301 / +6.7% |
| detail_lapvar | 12.111 / 9.238 / -23.7% | 18.185 / 13.577 / -25.3% | 20.45 / 15.454 / -24.4% |
| vignette_ratio | 0.056 / 0.0499 / -10.9% | 0.016 / 0.0154 / -3.7% | 0.016 / 0.0155 / -3.1% |

#### lens-flares look-dev (PNG stills), reference frames 6 / 134 / 225

| Measure | f006 ref / ours / Δ | f134 ref / ours / Δ | f225 ref / ours / Δ |
|---|---|---|---|
| lum_p5 | 16.44 / 16.3 / -0.9% | 23.14 / 23.37 / +1.0% | 21.24 / 21.27 / +0.1% |
| lum_p50 | 24.45 / 24.33 / -0.5% | 35.81 / 37.21 / +3.9% | 34.13 / 33.4 / -2.1% |
| lum_p95 | 66.54 / 69.08 / +3.8% | 86.58 / 88.25 / +1.9% | 79.43 / 81.0 / +2.0% |
| lum_p99 | 98.59 / 98.77 / +0.2% | 100.0 / 100.0 / +0.0% | 98.6 / 99.97 / +1.4% |
| pct_above_90 | 1.91 / 2.17 / +13.6% | 4.4 / 4.63 / +5.2% | 3.43 / 3.75 / +9.3% |
| pct_below_5 | 0.0 / 0.0 / +0.0% | 0.0 / 0.0 / +0.0% | 0.0 / 0.0 / +0.0% |
| mean_saturation | 23.05 / 24.01 / +4.2% | 29.59 / 30.4 / +2.7% | 63.11 / 61.91 / -1.9% |
| hue_shadows | 32.5 / 32.0 / -0.5° | 253.4 / 251.2 / -2.2° | 97.8 / 98.2 / +0.4° |
| hue_midtones | 31.4 / 32.3 / +0.9° | 251.2 / 249.5 / -1.7° | 98.0 / 97.2 / -0.8° |
| hue_highlights | 33.7 / 33.4 / -0.3° | 241.1 / 243.3 / +2.2° | 91.2 / 90.4 / -0.8° |
| glow_r50 | 0.0419 / 0.0436 / +4.1% | 0.0369 / 0.0436 / +18.2% | 0.0587 / 0.057 / -2.9% |
| glow_r25 | 0.1107 / 0.1107 / +0.0% | 0.1309 / 0.1409 / +7.6% | 0.1644 / 0.1544 / -6.1% |
| glow_r10 | 0.2114 / 0.2081 / -1.6% | 0.2315 / 0.2383 / +2.9% | 0.2634 / 0.2601 / -1.3% |
| contrast_top | 21.67 / 22.57 / +4.2% | 34.94 / 37.43 / +7.1% | 37.26 / 36.99 / -0.7% |
| contrast_mid | 71.45 / 73.0 / +2.2% | 73.86 / 73.3 / -0.8% | 76.32 / 77.39 / +1.4% |
| contrast_bot | 22.01 / 22.54 / +2.4% | 35.07 / 37.09 / +5.8% | 36.86 / 36.83 / -0.1% |
| contrast_near | 62.53 / 61.04 / -2.4% | 52.76 / 48.64 / -7.8% | 56.43 / 58.03 / +2.8% |
| contrast_far | 6.63 / 6.69 / +0.9% | 15.41 / 15.6 / +1.2% | 16.22 / 15.16 / -6.5% |
| grain | 1.123 / 1.248 / +11.1% | 1.337 / 1.289 / -3.6% | 1.191 / 1.24 / +4.1% |
| detail_lapvar | 0.39 / 0.339 / -13.1% | 0.509 / 0.36 / -29.3% | 0.407 / 0.376 / -7.6% |
| vignette_ratio | 0.1757 / 0.1706 / -2.9% | 0.211 / 0.2147 / +1.8% | 0.2092 / 0.2068 / -1.1% |
### 2.2 Final videos vs the reference, one representative frame per clip (the delivered 1080p MP4s, decoded)

#### growth-chart (frame 105)

| Measure | Reference | 01-V1-growth-chart | Δ V1 | 02-V2-growth-chart | Δ V2 |
|---|---|---|---|---|---|
| lum_p1 | 0.39 | 0.39 | +0.0% | 0.39 | +0.0% |
| lum_p5 | 1.74 | 1.74 | +0.0% | 2.19 | +25.9% |
| lum_p50 | 11.56 | 11.84 | +2.4% | 14.54 | +25.8% |
| lum_p95 | 93.33 | 93.06 | -0.3% | 97.45 | +4.4% |
| lum_p99 | 99.02 | 97.87 | -1.2% | 98.18 | -0.8% |
| pct_above_90 | 5.51 | 5.86 | +6.4% | 11.36 | +106.2% |
| pct_below_5 | 15.18 | 15.47 | +1.9% | 11.28 | -25.7% |
| mean_saturation | 73.28 | 72.23 | -1.4% | 63.89 | -12.8% |
| hue_shadows | 206.6 | 207.2 | +0.6° | 206.4 | -0.2° |
| hue_midtones | 204.6 | 205.1 | +0.5° | 204.5 | -0.1° |
| hue_highlights | 198.5 | 199.9 | +1.4° | 195.6 | -2.9° |
| glow_r50 | 0.0067 | 0.0067 | +0.0% | 0.0101 | +50.7% |
| glow_r25 | 0.0302 | 0.0302 | +0.0% | 0.0218 | -27.8% |
| glow_r10 | 0.1158 | 0.1191 | +2.8% | 0.1896 | +63.7% |
| contrast_top | 14.36 | 15.26 | +6.3% | 15.12 | +5.3% |
| contrast_mid | 92.0 | 90.16 | -2.0% | 88.78 | -3.5% |
| contrast_bot | 85.75 | 90.53 | +5.6% | 95.68 | +11.6% |
| contrast_near | 84.48 | 82.24 | -2.7% | 81.77 | -3.2% |
| contrast_far | 8.28 | 8.39 | +1.3% | 88.0 | +962.8% |
| grain | 5.978 | 6.278 | +5.0% | 5.892 | -1.4% |
| detail_lapvar | 28.522 | 18.422 | -35.4% | 13.614 | -52.3% |
| vignette_ratio | 0.016 | 0.0154 | -3.7% | 0.1937 | +1110.6% |

#### lens-flares (frame 134)

| Measure | Reference | 03-V1-lens-flares | Δ V1 | 04-V2-lens-flares | Δ V2 |
|---|---|---|---|---|---|
| lum_p1 | 19.73 | 19.73 | +0.0% | 25.11 | +27.3% |
| lum_p5 | 23.14 | 22.83 | -1.3% | 30.35 | +31.2% |
| lum_p50 | 35.81 | 36.81 | +2.8% | 47.47 | +32.6% |
| lum_p95 | 86.58 | 87.68 | +1.3% | 93.29 | +7.8% |
| lum_p99 | 100.0 | 100.0 | +0.0% | 100.0 | +0.0% |
| pct_above_90 | 4.4 | 4.5 | +2.3% | 6.15 | +39.8% |
| pct_below_5 | 0.0 | 0.0 | 0 | 0.0 | 0 |
| mean_saturation | 29.59 | 30.81 | +4.1% | 31.72 | +7.2% |
| hue_shadows | 253.4 | 251.3 | -2.1° | 150.6 | -102.8° |
| hue_midtones | 251.2 | 250.0 | -1.2° | 149.2 | -102.0° |
| hue_highlights | 241.1 | 244.4 | +3.3° | 146.6 | -94.5° |
| glow_r50 | 0.0369 | 0.0436 | +18.2% | 0.0621 | +68.3% |
| glow_r25 | 0.1309 | 0.1443 | +10.2% | 0.1544 | +18.0% |
| glow_r10 | 0.2315 | 0.2383 | +2.9% | 0.2366 | +2.2% |
| contrast_top | 34.94 | 36.92 | +5.7% | 44.02 | +26.0% |
| contrast_mid | 73.86 | 73.36 | -0.7% | 64.66 | -12.5% |
| contrast_bot | 35.07 | 36.57 | +4.3% | 44.08 | +25.7% |
| contrast_near | 52.76 | 49.29 | -6.6% | 36.3 | -31.2% |
| contrast_far | 15.41 | 15.58 | +1.1% | 20.4 | +32.4% |
| grain | 1.337 | 1.598 | +19.5% | 1.455 | +8.8% |
| detail_lapvar | 0.548 | 0.461 | -15.9% | 0.391 | -28.6% |
| vignette_ratio | 0.211 | 0.2099 | -0.5% | 0.2672 | +26.6% |

V2 columns differ by design on the measures that the V2 change touches:

- **growth-chart:** framing (the camera is zoomed and panned at f105). This drives the vignette, far contrast and glow radii.
- **lens-flares:** hue (rotated about 100°). Luminance also moves, because a new hue has a different luma weight at the same HSV value.

### 2.3 Look over time (five frames per video, reference → ours)

#### 01-V1-growth-chart

| Measure | f15 | f60 | f105 | f150 | f200 |
|---|---|---|---|---|---|
| lum_p5 | 1.74 → 1.74 (+0.0%) | 1.74 → 1.74 (+0.0%) | 1.74 → 1.74 (+0.0%) | 1.74 → 1.74 (+0.0%) | 1.74 → 1.74 (+0.0%) |
| lum_p50 | 11.45 → 11.56 (+1.0%) | 11.56 → 11.73 (+1.5%) | 11.56 → 11.84 (+2.4%) | 11.65 → 11.84 (+1.6%) | 11.65 → 11.84 (+1.6%) |
| lum_p95 | 15.88 → 16.67 (+5.0%) | 34.04 → 32.61 (-4.2%) | 93.33 → 93.06 (-0.3%) | 94.41 → 93.93 (-0.5%) | 94.47 → 93.91 (-0.6%) |
| pct_above_90 | 0.01 → 0.03 (+200.0%) | 1.3 → 1.55 (+19.2%) | 5.51 → 5.86 (+6.4%) | 5.83 → 6.14 (+5.3%) | 5.83 → 6.13 (+5.1%) |
| mean_saturation | 81.65 → 80.95 (-0.9%) | 78.62 → 77.65 (-1.2%) | 73.28 → 72.23 (-1.4%) | 72.86 → 71.84 (-1.4%) | 72.87 → 71.82 (-1.4%) |
| hue_midtones | 204.8 → 205.3 (+0.5°) | 204.6 → 205.2 (+0.6°) | 204.6 → 205.1 (+0.5°) | 204.6 → 205.0 (+0.4°) | 204.6 → 205.0 (+0.4°) |
| glow_r25 | 0.0101 → 0.0084 (-16.8%) | 0.0319 → 0.0285 (-10.7%) | 0.0302 → 0.0302 (+0.0%) | 0.0302 → 0.0319 (+5.6%) | 0.0302 → 0.0319 (+5.6%) |
| contrast_mid | 9.73 → 9.48 (-2.6%) | 31.37 → 27.61 (-12.0%) | 92.0 → 90.16 (-2.0%) | 92.0 → 90.24 (-1.9%) | 92.0 → 90.24 (-1.9%) |
| grain | 6.784 → 5.586 (-17.7%) | 6.925 → 5.772 (-16.6%) | 5.978 → 6.278 (+5.0%) | 5.944 → 6.243 (+5.0%) | 5.905 → 6.499 (+10.1%) |
| detail_lapvar | 13.466 → 8.232 (-38.9%) | 26.392 → 16.815 (-36.3%) | 28.522 → 18.422 (-35.4%) | 30.501 → 20.061 (-34.2%) | 30.53 → 20.016 (-34.4%) |

#### 02-V2-growth-chart (camera change: framing-dependent measures differ by design)

| Measure | f15 | f60 | f105 | f150 | f200 |
|---|---|---|---|---|---|
| lum_p5 | 1.74 → 1.74 (+0.0%) | 1.74 → 3.84 (+120.7%) | 1.74 → 2.19 (+25.9%) | 1.74 → 1.74 (+0.0%) | 1.74 → 1.74 (+0.0%) |
| lum_p50 | 11.45 → 11.59 (+1.2%) | 11.56 → 14.93 (+29.2%) | 11.56 → 14.54 (+25.8%) | 11.65 → 12.23 (+5.0%) | 11.65 → 11.84 (+1.6%) |
| lum_p95 | 15.88 → 20.84 (+31.2%) | 34.04 → 87.3 (+156.5%) | 93.33 → 97.45 (+4.4%) | 94.41 → 95.55 (+1.2%) | 94.47 → 93.93 (-0.6%) |
| pct_above_90 | 0.01 → 0.0 (-100.0%) | 1.3 → 4.36 (+235.4%) | 5.51 → 11.36 (+106.2%) | 5.83 → 6.85 (+17.5%) | 5.83 → 6.14 (+5.3%) |
| mean_saturation | 81.65 → 79.79 (-2.3%) | 78.62 → 68.31 (-13.1%) | 73.28 → 63.89 (-12.8%) | 72.86 → 70.56 (-3.2%) | 72.87 → 71.84 (-1.4%) |
| hue_midtones | 204.8 → 205.2 (+0.4°) | 204.6 → 204.6 (+0.0°) | 204.6 → 204.5 (-0.1°) | 204.6 → 204.8 (+0.2°) | 204.6 → 205.0 (+0.4°) |
| glow_r25 | 0.0101 → 0.0151 (+49.5%) | 0.0319 → 0.0151 (-52.7%) | 0.0302 → 0.0218 (-27.8%) | 0.0302 → 0.0319 (+5.6%) | 0.0302 → 0.0319 (+5.6%) |
| contrast_mid | 9.73 → 20.36 (+109.2%) | 31.37 → 40.17 (+28.1%) | 92.0 → 88.78 (-3.5%) | 92.0 → 90.24 (-1.9%) | 92.0 → 90.27 (-1.9%) |
| grain | 6.784 → 5.634 (-17.0%) | 6.925 → 5.377 (-22.4%) | 5.978 → 5.892 (-1.4%) | 5.944 → 6.218 (+4.6%) | 5.905 → 6.353 (+7.6%) |
| detail_lapvar | 13.466 → 7.715 (-42.7%) | 26.392 → 19.73 (-25.2%) | 28.522 → 13.614 (-52.3%) | 30.501 → 20.598 (-32.5%) | 30.53 → 19.966 (-34.6%) |

#### 03-V1-lens-flares

| Measure | f6 | f46 | f91 | f174 | f225 |
|---|---|---|---|---|---|
| lum_p5 | 16.44 → 15.6 (-5.1%) | 37.8 → 36.62 (-3.1%) | 10.57 → 9.84 (-6.9%) | 5.5 → 5.09 (-7.5%) | 21.24 → 20.85 (-1.8%) |
| lum_p50 | 24.45 → 23.66 (-3.2%) | 56.32 → 56.16 (-0.3%) | 20.8 → 20.91 (+0.5%) | 8.09 → 7.42 (-8.3%) | 34.13 → 33.0 (-3.3%) |
| lum_p95 | 66.54 → 68.38 (+2.8%) | 98.66 → 97.26 (-1.4%) | 72.71 → 77.79 (+7.0%) | 18.7 → 18.79 (+0.5%) | 79.43 → 80.47 (+1.3%) |
| pct_above_90 | 1.91 → 2.08 (+8.9%) | 9.66 → 10.55 (+9.2%) | 2.27 → 2.85 (+25.6%) | 1.3 → 1.31 (+0.8%) | 3.43 → 3.67 (+7.0%) |
| mean_saturation | 23.05 → 24.93 (+8.2%) | 21.0 → 22.07 (+5.1%) | 44.67 → 46.14 (+3.3%) | 97.66 → 98.05 (+0.4%) | 63.11 → 62.6 (-0.8%) |
| hue_midtones | 31.4 → 29.9 (-1.5°) | 201.9 → 204.2 (+2.3°) | 217.0 → 214.4 (-2.6°) | 359.8 → 360.0 (+0.2°) | 98.0 → 97.2 (-0.8°) |
| glow_r25 | 0.1107 → 0.1107 (+0.0%) | 0.1611 → 0.1644 (+2.0%) | 0.1409 → 0.1443 (+2.4%) | 0.0252 → 0.0218 (-13.5%) | 0.1644 → 0.1544 (-6.1%) |
| contrast_mid | 71.45 → 73.08 (+2.3%) | 59.34 → 60.74 (+2.4%) | 81.08 → 84.21 (+3.9%) | 69.87 → 58.2 (-16.7%) | 76.32 → 77.67 (+1.8%) |
| grain | 1.123 → 1.196 (+6.5%) | 2.343 → 1.414 (-39.7%) | 1.036 → 1.148 (+10.8%) | 0.451 → 0.335 (-25.7%) | 1.191 → 1.378 (+15.7%) |
| detail_lapvar | 0.43 → 0.368 (-14.4%) | 0.562 → 0.433 (-23.0%) | 0.621 → 0.387 (-37.7%) | 0.304 → 0.082 (-73.0%) | 0.448 → 0.417 (-6.9%) |

#### 04-V2-lens-flares (palette change: hue and luminance measures differ by design)

| Measure | f6 | f46 | f91 | f174 | f225 |
|---|---|---|---|---|---|
| lum_p5 | 16.44 → 16.53 (+0.5%) | 37.8 → 37.92 (+0.3%) | 10.57 → 9.63 (-8.9%) | 5.5 → 6.52 (+18.5%) | 21.24 → 16.45 (-22.6%) |
| lum_p50 | 24.45 → 25.28 (+3.4%) | 56.32 → 59.17 (+5.1%) | 20.8 → 18.98 (-8.8%) | 8.09 → 9.84 (+21.6%) | 34.13 → 25.88 (-24.2%) |
| lum_p95 | 66.54 → 71.29 (+7.1%) | 98.66 → 98.2 (-0.5%) | 72.71 → 64.64 (-11.1%) | 18.7 → 27.54 (+47.3%) | 79.43 → 67.59 (-14.9%) |
| pct_above_90 | 1.91 → 2.22 (+16.2%) | 9.66 → 12.55 (+29.9%) | 2.27 → 1.64 (-27.8%) | 1.3 → 1.46 (+12.3%) | 3.43 → 3.17 (-7.6%) |
| mean_saturation | 23.05 → 23.58 (+2.3%) | 21.0 → 21.99 (+4.7%) | 44.67 → 46.45 (+4.0%) | 97.66 → 97.95 (+0.3%) | 63.11 → 61.66 (-2.3%) |
| hue_midtones | 31.4 → 171.6 (+140.2°) | 201.9 → 40.7 (-161.2°) | 217.0 → 325.2 (+108.2°) | 359.8 → 222.7 (-137.1°) | 98.0 → 25.2 (-72.8°) |
| glow_r25 | 0.1107 → 0.1141 (+3.1%) | 0.1611 → 0.1594 (-1.1%) | 0.1409 → 0.1409 (+0.0%) | 0.0252 → 0.0336 (+33.3%) | 0.1644 → 0.1242 (-24.5%) |
| contrast_mid | 71.45 → 72.65 (+1.7%) | 59.34 → 58.58 (-1.3%) | 81.08 → 78.6 (-3.1%) | 69.87 → 72.49 (+3.7%) | 76.32 → 81.9 (+7.3%) |
| grain | 1.123 → 1.371 (+22.1%) | 2.343 → 1.461 (-37.6%) | 1.036 → 1.094 (+5.6%) | 0.451 → 0.888 (+96.9%) | 1.191 → 1.24 (+4.1%) |
| detail_lapvar | 0.43 → 0.376 (-12.6%) | 0.562 → 0.444 (-21.0%) | 0.621 → 0.314 (-49.4%) | 0.304 → 0.234 (-23.0%) | 0.448 → 0.348 (-22.3%) |
## 3. Step 8 verification

All results below are from the final files. Each item was allowed up to 3 attempts; the final result is shown.

### 3.1 Specs, decode, frame scan, contact sheets

Checks were run with ffprobe, a full `ffmpeg -v error -f null` decode, and a per-frame scan against the reference.

| Check | 01-V1-growth-chart | 02-V2-growth-chart | 03-V1-lens-flares | 04-V2-lens-flares |
|---|---|---|---|---|
| Streams | video only (no audio) ✅ | video only ✅ | video only ✅ | video only ✅ |
| Size / codec / pix fmt | 1920×1080 h264 yuv420p ✅ | 1920×1080 h264 yuv420p ✅ | 1920×1080 h264 yuv420p ✅ | 1920×1080 h264 yuv420p ✅ |
| Frame rate / frames | 30/1, 210 ✅ | 30/1, 210 ✅ | 30/1, 270 ✅ | 30/1, 270 ✅ |
| Duration vs reference | 7.000 s vs 7.007 s (−0.007) ✅ | 7.000 s vs 7.007 s (−0.007) ✅ | 9.000 s vs 9.009 s (−0.009) ✅ | 9.000 s vs 9.009 s (−0.009) ✅ |
| Decode errors | none ✅ | none ✅ | none ✅ | none ✅ |
| Unexpected black frames | none ✅ | none ✅ | none ✅ | none ✅ |
| Non-black where the reference is black | n/a | n/a | none ✅ (113 frames exactly 0 in the gaps, matching the reference) | none ✅ |
| Frozen where the reference moves | none ✅ | none ✅ | none ✅ | none ✅ |
| Mean-brightness curve vs reference (correlation) | 0.9999 ✅ | 0.7431 (camera move, by design) ✅ | 0.9994 ✅ | 0.9982 ✅ |
| Max unexplained frame-to-frame jump | 0.44 (f81→82) ✅ | 2.61 ✅ (axis leaves frame f61–64 during a smooth 4–6 px/frame pan) | 5.52 ✅ (f133→134, the violet flash's peak pop: ours 48.9, ref 43.4) | 8.46 ✅ (same pop; the new hue has a different luma) |
| Contact sheet | `qc-images/contact-01-V1-A.png` ✅ | `qc-images/contact-02-V2-A.png` ✅ | `qc-images/contact-03-V1-B.png` ✅ | `qc-images/contact-04-V2-B.png` ✅ |
| Loop | n/a (not a loop) | n/a | n/a (starts and ends on black) | n/a |

### 3.2 Determinism (cold-start still vs the same frame from a full sequential render; pixels hashed)

| Composition | Frame | Cold sha256 (pixels) | Sequential sha256 | Max diff | Result |
|---|---|---|---|---|---|
| V1-growth-chart | 105 | bb1f23dd0a775d9e… | bb1f23dd0a775d9e… | 0 | ✅ byte-identical |
| V2-growth-chart | 105 | a27353bd2c57baa0… | a27353bd2c57baa0… | 0 | ✅ |
| V1-lens-flares | 134 | 5ef37253cdb1f72a… | 5ef37253cdb1f72a… | 0 | ✅ |
| V2-lens-flares | 134 | e7ed9cc62c7a8cc1… | e7ed9cc62c7a8cc1… | 0 | ✅ |

The rules were confirmed by a code review:

- every animated value is a function of `useCurrentFrame()`;
- the only random number generator is mulberry32 with fixed seeds (`src/random.ts`, `src/chart/random.ts` in growth-chart), plus a frame-keyed integer hash in the shaders;
- no `requestAnimationFrame`, `Date.now`, `Math.random` or `useState` drives the visuals;
- WebGL work runs in `useLayoutEffect`, wrapped in `delayRender`/`continueRender`.

### 3.3 Look over time

The table is in section 2.3, with five frames per video. V1 results:

- **growth-chart:** luminance within ±5% and hue within 1° on all five frames. Grain is −18% to +10%. The detail metric is −34% to −39% (see section 7).
- **lens-flares:** luminance and saturation within ±10%, and hue within 3°, on all five frames. Exceptions: `pct_above_90` +26% at f91, grain −40% and −26% at f46 and f174, and detail lower throughout (see section 7).
- **Temporal stability:** chart grain s.d. over f150–159 is 0.067, with no flicker. Flare fades are monotonic, frame by frame.

### 3.4 Banding (levels ×4)

Each image stretches the darkest 25% of the range by ×4.

| Video | Frame | Image | Result |
|---|---|---|---|
| 01-V1-growth-chart | 105 | `qc-images/levels4-01-f105.png` | ✅ no steps. Flat column runs average 1.3 px. |
| 02-V2-growth-chart | 60 | `qc-images/levels4-02-f60.png` | ✅ no steps |
| 03-V1-lens-flares | 240 (dim tail of the green fade) | `qc-images/levels4-03-f240.png` | ✅ after fix: no rings. Flat runs 4.3–4.9 px. |
| 04-V2-lens-flares | 240 | `qc-images/levels4-04-f240.png` | ✅ after fix |

- **Attempt 1:** the flares failed. H.264 at crf 16 flattened the ±1/255 dither in the dim fades into concentric rings.
- **Fix:** flare mono grain was raised from 0.6 to 1.7 (1/255 units), with colour grain at 2.0. The dither stays ±1/255 as specified.
- Dither and grain both run on half-float targets and are masked off on pure black and on pure white. Pure-black gap frames measure exactly 0.

### 3.5 ZIP test

For each project, the ZIP was unpacked into a fresh folder, `npm ci` was run, and one 4K frame was rendered for each of its compositions.

| Project | `npm ci` | Compositions rendered at 3840×2160 (`--scale=1`) | Result |
|---|---|---|---|
| growth-chart-project.zip (6.84 MB) | 339 packages, 5–6 s, clean | V1-growth-chart, V2-growth-chart, LookDev-growth-chart | ✅ `qc-images/ziptest-growth-chart-4k.png` |
| lens-flares-project.zip (5.63 MB) | 339 packages, 5–6 s, clean | V1-lens-flares, V2-lens-flares, LookDev-lens-flares | ✅ `qc-images/ziptest-lens-flares-4k.png` (re-tested after the final README update) |

The ZIPs contain:

- source;
- `package.json` (exact versions) and `package-lock.json`;
- `remotion.config.ts`;
- `src/look.ts` and `src/config.ts`;
- `scripts/`;
- the `lookdev/` images;
- `.claude/skills`;
- the README.

They exclude `node_modules`, `.git`, `out/` and the reference clips.

### 3.6 V1/V2 distinctness

| Pair | Image | Result |
|---|---|---|
| growth-chart | `qc-images/distinct_A.png` | ✅ Frames 45 and 100 are clearly different (zoomed in and tracking the line tip). Frame 200 is identical by design: the camera settles back to the V1 framing. |
| lens-flares | `qc-images/distinct_B.png` | ✅ Every flash has a different hue. Shapes and timing are unchanged. |

### 3.7 Visual match by a fresh sub-agent per video

A new agent was used each round. It saw only the frames, never our notes.

| Video | Round | Agent's main notes | Fix applied |
|---|---|---|---|
| 01-V1-growth-chart | 1 | Streaks, scanlines, grain and glow tint off. Bar colour, line weight and softness off. | Texture, grain, glow tint, bar colour, line and softness retuned. |
| 01-V1-growth-chart | 2 | Bars start late. Streaks too strong. Bar edges, line, arrow, axes and vignette slightly off. | Bar timing; streak amount; bar side edges; arrow size; axis and baseline widths; background shape. |
| 01-V1-growth-chart | 3 | Bars over-corrected (7–8 px tall at f100). Line pastel and thin. Scanlines too strong. | `barStart` 8.8, line colour [0.2,0.97,0.13] at width 2.9, `scanOverStrokes` 0.012, wider bars. Final. |
| 02-V2-growth-chart | 1 | *Is the camera change clearly visible?* **Yes.** *Same concept and quality?* **Yes.** | — |
| 03-V1-lens-flares | 1 | Core round where the reference is diamond. Green core too smooth. No ring of blobs. Ray tips. | Diamond core blend (`cdia`), angular lump (`uLump`), glow wobble (`glump`). |
| 03-V1-lens-flares | 2 | Green core now too lumpy. Flash 2's lavender oval halo missing. Violet core short. | Lump down to 0.1. Violet core size increased. |
| 03-V1-lens-flares | 3 | Green core slightly too smooth and its halo too saturated. Flash 2's core 17% short. | Final core-size, aspect and glow-blue trims. The round budget was used up; the remaining notes are in section 7. |
| 04-V2-lens-flares | 1 | Yes / yes. It noted that the per-component palette map flattened streak-versus-wash contrast. | V2 palette rebuilt as a hue rotation that keeps each component's hue offset. |
| 04-V2-lens-flares | 2 | **Yes** (palette change clearly visible) / **yes** (same concept and quality). | — |

**Look-dev sub-agent (step 4)**, up to 3 rounds:

- **growth-chart:** three rounds. The fixes were the same family as the V1 rows above (streak and scanline texture, grain, glow tint).
- **lens-flares, round 1:** violet vignette edge and halo too strong. Fixed with a highlight shoulder (knee 0.7), colour grain, a refit of the disc edge (`fit_edge.py`) and glow trims.
- **lens-flares, round 2:** violet core and streak off; green core too clean. Fixed by raising the floor ×1.4 and adding a lump.
- **lens-flares, round 3:** violet oval rim and the streak's spindle shape. Fixed with streak gain ×1.15, bar half-width ×1.3 and glow blue 0.5.

## 4. V2 changes (also in each README)

- **growth-chart — camera movement.** The camera opens at 1.9× on the chart origin, tracks the green line tip as it climbs, and eases back to the V1 framing as the arrow lands (f128–158). The clip's story is growth over time, and riding the line tells it more strongly. It ends on the exact V1 frame.
- **lens-flares — palette.** The flashes are hue-rotated to washes at 168°, 40°, 318°, 135°, 222° and 24°. Hue offsets, saturation, value, shapes and timing are kept. Colour is the design's beat-to-beat variable, and a camera move would break the centred, symmetric framing.

## 5. Render times

All times were measured in this container: software GL (ANGLE/SwiftShader) with no GPU.

| Composition | 1080p full render (measured) | 1080p per frame | 4K per frame (estimated) | 4K full clip (estimated) |
|---|---|---|---|---|
| V1-growth-chart (210 f) | 206.6 s | ≈0.98 s | ≈2.5 s | ≈9 min |
| V2-growth-chart (210 f) | 192.5 s | ≈0.92 s | ≈2.6 s | ≈9 min |
| V1-lens-flares (270 f) | 60.5 s | ≈0.22 s | ≈1.1 s | ≈5 min |
| V2-lens-flares (270 f) | 60.1 s | ≈0.22 s | ≈1.1 s | ≈5 min |

4K estimates come from 60-frame timing runs at `--scale=1`: 153–155 s for the chart and 67 s for the flares. Those test files were discarded; no 4K deliverables were made. A machine with a GPU, using `--gl=angle` on hardware, will be much faster.

## 6. Original content

Neither project contains logos, text, brand names, products or watermarks. The chart has no labels or numbers. Every element is drawn procedurally: Canvas 2D strokes and GLSL shaders, with no image, video or font assets.

## 7. What could not be fully matched, and why

**growth-chart**

- **Detail metric (Laplacian variance) is 25–39% lower.** The reference's fine detail is mostly H.264 ringing and an interlace-like stipple along the line from its low-bitrate 596×336 source. Adding fake ringing would make the 4K master worse, so it was left out. Grain, which is the visible texture, is within about 10% at the held frames.
- **`glow_r10` is 10–18% higher at the held frames, and the vignette is slightly different (−3% to −11%).** These came from a trade-off: tightening the inner glow further made the bars look harder than the reference in the sub-agent checks.
- **Early frames (f15–f30) are off on small bases:** `pct_above_90` +200% means 0.01% → 0.03% of pixels, and grain is −18%.

**lens-flares**

- **Violet flash:** the magenta oval rim of the lens disc is softer than in the reference.
- **Flash 2 (steel blue):** the reference's crisp diamond-shaped core is rounder and softer in ours. A diamond-shaped refit raised the fit error (RMSE 0.0182 → 0.0216), so a milder core-only blend was used instead.
- **Green flash:**
  - the core's irregular "boiling" texture and creamy fringe are only approximated with an angular wobble;
  - the bright cusps where rays meet the core are weaker;
  - small red and green sparkle rays near the core are not reproduced.

  These come from lens-specific optical artefacts with no simple parametric form.
- **Detail is lower and grain differs by up to about 40% on some frames.** The reference's texture is mostly compression noise that changes with each flash's brightness, so a single procedural grain cannot match it everywhere.
- **The violet flash's peak pop (f133→134) is about 13% bigger in ours** (a step of 48.9 vs 43.4 in mean brightness). The intensity curve is the measured one, but the shoulder makes the jump steeper at the top.
- **Glow radius:** `glow_r50` is up to +18% (f134) and +26% (f225, about 1–2 px at 596×336 measurement scale).
- **V2 visual check:** the V2 frames were checked before the last small shape trims to flash 2 and the green flash. Those trims are shared, so they apply to V1 and V2 alike.

**Both**

- **Colour encoding:** the brief's render command produces untagged 1080p BT.601-style YUV (Remotion's default). The references are also untagged, so the comparison is consistent. Some players assume BT.709 for untagged HD, which can shift colours slightly. For a tagged master, add `--color-space=bt709` when rendering.
