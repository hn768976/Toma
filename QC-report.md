# QC report: two references → four videos

Deliverables (in `deliverables/`):

| File | Composition | Project |
|---|---|---|
| `01-V1-ribbed-curtain.mp4` | `V1-ribbed-curtain`: match the reference | `ribbed-curtain-project.zip` |
| `02-V2-ribbed-curtain.mp4` | `V2-ribbed-curtain`: **palette** change (ember/coral) | `ribbed-curtain-project.zip` |
| `03-V1-neon-tubes.mp4` | `V1-neon-tubes`: match the reference | `neon-tubes-project.zip` |
| `04-V2-neon-tubes.mp4` | `V2-neon-tubes`: **camera movement** change (orbit, rise, push-in) | `neon-tubes-project.zip` |

All four files are 1920×1080 H.264 yuv420p, 30 fps, 301 frames (10.03 s), with no audio. They are rendered
from 3840×2160 compositions with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`,
plus `--browser-executable` pointing at the pre-installed Chromium headless shell. This container cannot
download Remotion's own browser.

Short names chosen: Reference A → **ribbed-curtain**, Reference B → **neon-tubes**. The brief's input lines were
placeholders, so the names describe what each clip shows.

---

## 1. Step-2 analyses

### Reference A: ribbed-curtain

| Item | Finding |
|---|---|
| Source | 898×506, 29.97 fps (30000/1001), 301 frames, 10.043 s. H.264 with a stock-agency watermark (ignored and masked out of every measurement). |
| Output | 301 frames at 30 fps = 10.033 s, which is within one frame of the reference. |
| 2D / 3D | **2D.** A flat pane of fluted or ribbed glass seen face-on. No parallax and no camera move. |
| Loop | **Yes.** The brightness and light-pool drift repeat about every 150 frames: two cycles per 301 frames. Frame 300 is very close to frame 0. Our clip is built as an exact loop: frame 301 is identical to frame 0. |
| Contents | About 35–40 evenly spaced vertical rounded ribs across the full frame. Each rib has a thin bright catch-line next to a darker cobalt trough. Ribs are crisp and thin on the left, wider and softer on the right (a depth-of-field-like ramp). There is a faint lavender/magenta fringe on the highlights. Nothing else is in frame: no particles and no empty space. |
| Colours (luminance-ranked ramp) | #394EEB → #5B65E7 → #7769EC → #9B93FE → #C1B4FF. Troughs are about #3A50F0, and highlights are pale lavender with a pink tint near the bottom. |
| Beats | A soft light pool drifts slowly on a closed path while the overall brightness breathes (mean luminance 136–147). It has two cycles per loop. Ribs sway sideways by a few px. There are no cuts or events. |
| Light / atmosphere / texture | Exposure is mid-bright with no clipping (no pixels above 90 % or below 5 %). Saturation is about 0.62. Hue is 236–245° from shadows to highlights. There is no haze and no vignette (corner/centre ratio about 0.95). The fine texture is mostly H.264 compression noise. |
| Tech choice | Remotion with one **WebGL 2 full-screen fragment shader** (no 3D needed). Seeded PCG hash noise is sampled on a circle in time for exact loops. Linear-light palette ramp, ±1/255 triangular dither. |
| V2 choice | **Palette** → ember/coral. Why: the clip's identity is the material and the slow light, which a palette swap keeps intact. A camera change reads poorly on a flat face-on pane, and changing the motion would break the breathing rhythm. Each V2 stop is chosen to have the same Rec.709 luma as the matching V1 stop, so contrast is preserved. |

### Reference B: neon-tubes

| Item | Finding |
|---|---|
| Source | 596×336, 29.97 fps, 301 frames, 10.043 s, watermark (masked). |
| 2D / 3D | **3D.** A studio room (back wall plus glossy floor, floor line at 0.74 H) with six vertical neon tubes and a locked-off camera. |
| Loop | **Yes.** The clip starts dark and ends dark, so frame 301 ≡ frame 0. |
| Contents | Two mirrored groups at x = 0.104 / 0.181 / 0.272 and 0.716 / 0.805 / 0.898 of the width: blue, magenta, cyan (mirrored). Tops are at 0.14 H, bottoms at the floor. Each tube has a thin near-white core, a coloured halo, a wash of light on the wall and a glossy floor reflection. |
| Colours | Wall centre #1E0359, edges #0A0020. Blue core #3EC4D4 with halo #1352FF. Magenta core #FFA4FF with halo #C918FF. Cyan core #68FFFF with halo #04BAEC. |
| Beats | Tubes grow top-down with an ease-out, fitted to the lit length measured at f5/10/15/20/25: blue f0–20, magenta f9–29, cyan f18–36. Then a steady ±1.5 % hum. Flicker bursts at f61–69, f174–182 and f287–300, where the tubes drop out in a fixed pattern. The clip ends with all tubes off. Measured frame by frame from the reference: 26 brightness jumps above 3 levels, all inside the bursts. |
| Light / atmosphere / texture | Dark: median luminance about 16. Very saturated (about 0.94). Hue 245–260°. Clean CG with grain std about 0.02. Bloom halo; the vignette comes from the soft-box falloff. |
| Tech choice | **Imperative three.js 0.178** (WebGL 2) with custom GLSL: analytic line-light spill, a wall wash, glossy floor reflection from the reflected ray's closest approach to the tube axis, and an emissive tube shader. Post-processing uses **pmndrs postprocessing 6.39.6**: half-float composer, 4× MSAA, mip-map bloom, neutral tone mapping, vignette and ±1/255 dither. |
| V2 choice | **Camera movement.** A slow orbit (±1.1 m), a rise (+0.25 m) and a push-in (0.8 m) over the loop, returning to the V1 pose at the loop point. Why: the scene is real 3D, and parallax between tubes, wall and reflections shows that. It also keeps the palette and flicker choreography that define the clip. |

**Assumptions and deviations, stated up front:**
- Remotion's own Chrome download is blocked here, so every render uses the pre-installed headless shell through `--browser-executable`.
- **Imperative three.js, not React Three Fiber.** R3F's `useFrame` loop is clock-driven. Each frame is instead rendered explicitly from `useCurrentFrame()` inside `useLayoutEffect` behind `delayRender`.
- **Neutral tone mapping, not ACES or AgX.** ACES bleached the saturated neon hues towards white (look-check round 1). Khronos PBR Neutral keeps them.
- The watermark box is excluded from every measurement: A `0.30,0.58,0.70,0.73`, B `0.21,0.55,0.79,0.75`.

---

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow) measures:
- luminance p1/p5/p50/p95/p99, and % above 90 / below 5
- mean saturation, and shadow/mid/highlight hue
- glow falloff radii (50/25/10 % of peak)
- p95–p5 contrast per third and centre/edges (haze)
- grain (high-pass std in the flattest block) and Laplacian variance (detail)
- vignette (corner/centre)

`scripts/lookdev.py` renders the LookDev still composition at three moments and writes
`lookdev/compare-<moment>.png` (reference | ours | ×4 difference).

Look settings live in `src/look.ts`. Colours, counts and timings live in `src/config.ts`.

### ribbed-curtain: final look-dev table (moments: start f0, mid f50, dark f104)

Images: `ribbed-curtain/lookdev/compare-start.png`, `compare-mid.png`, `compare-dark.png`

```
measure         |    start ref     ours      diff |      mid ref     ours      diff |     dark ref     ours      diff 
lum_p1          |       82.510   85.580     +3.7% |       83.990   90.300     +7.5% |       76.640   85.430    +11.5% 
lum_p5          |       87.420   87.010     -0.5% |       90.860   91.150     +0.3% |       80.950   85.580     +5.7% 
lum_p50         |      103.260  101.840     -1.4% |      106.590  104.690     -1.8% |       91.250   94.930     +4.0% 
lum_p95         |      141.640  148.770     +5.0% |      144.150  149.190     +3.5% |      117.820  120.140     +2.0% 
lum_p99         |      168.530  176.230     +4.6% |      169.900  172.950     +1.8% |      148.920  142.630     -4.2% 
pct_above_90    |        0.000    0.000    +0.000 |        0.000    0.000    +0.000 |        0.000    0.000    +0.000 
pct_below_5     |        0.000    0.000    +0.000 |        0.000    0.000    +0.000 |        0.000    0.000    +0.000 
mean_sat        |        0.620    0.625     +0.7% |        0.610    0.609     -0.1% |        0.675    0.670     -0.7% 
hue_shadows     |      235.800  234.700   -1.1deg |      237.300  235.300   -2.0deg |      240.100  234.600   -5.5deg 
hue_mids        |      237.900  239.200   +1.3deg |      239.400  241.000   +1.6deg |      240.400  235.200   -5.2deg 
hue_highlights  |      243.300  247.900   +4.6deg |      244.500  248.600   +4.1deg |      245.400  243.200   -2.2deg 
glow_r50        |        0.009    0.018   +101.1% |        0.012    0.018    +50.4% |        0.015    0.015     +0.0% 
glow_r25        |        0.015    0.030   +100.0% |        0.045    0.211   +373.8% |        0.024    0.027    +12.6% 
glow_r10        |        0.131    0.592   +352.1% |        0.280    0.595   +112.7% |        0.030    0.449  +1408.1% 
contrast_top    |       34.380   44.840    +30.4% |       30.020   42.350    +41.1% |       24.320   21.510    -11.6% 
contrast_mid    |       52.770   59.400    +12.6% |       45.190   55.320    +22.4% |       26.540   31.500    +18.7% 
contrast_bot    |       73.870   75.030     +1.6% |       74.450   71.170     -4.4% |       61.230   45.350    -25.9% 
contrast_centre |       52.330   48.440     -7.4% |       42.480   47.140    +11.0% |       25.660   23.860     -7.0% 
contrast_edges  |       46.650   78.670    +68.6% |       47.970   72.950    +52.1% |       33.200   48.480    +46.0% 
grain_std       |        4.301    3.948     -8.2% |        5.189    4.064    -21.7% |        2.738    2.214    -19.1% 
laplacian_var   |      186.840  162.010    -13.3% |      152.940  162.720     +6.4% |       56.770   56.010     -1.3% 
vignette_ratio  |        0.912    1.054    +15.6% |        0.990    1.064     +7.5% |        1.007    1.043     +3.6%
```

### neon-tubes: final look-dev table (moments: empty f0, lit f150, flicker f66)

Images: `neon-tubes/lookdev/compare-empty.png`, `compare-lit.png`, `compare-flicker.png`

```
measure         |    empty ref     ours      diff |      lit ref     ours      diff |  flicker ref     ours      diff 
lum_p1          |        4.150    4.160     +0.2% |        4.290    5.450    +27.0% |        4.290    4.240     -1.2% 
lum_p5          |        5.290    5.300     +0.2% |        5.580    7.020    +25.8% |        5.580    5.620     +0.7% 
lum_p50         |       10.300   12.440    +20.8% |       16.030   16.730     +4.4% |       12.520   14.370    +14.8% 
lum_p95         |       15.310   17.020    +11.2% |       84.700   87.360     +3.1% |       56.390   50.610    -10.3% 
lum_p99         |       16.160   17.370     +7.5% |      179.190  176.800     -1.3% |      100.830  123.010    +22.0% 
pct_above_90    |        0.000    0.000    +0.000 |        0.217    0.000   -100.0% |        0.222    0.000   -100.0% 
pct_below_5     |       73.309   52.061    -29.0% |       25.824   21.917    -15.1% |       52.688   36.204    -31.3% 
mean_sat        |        0.981    1.000     +1.9% |        0.933    0.960     +2.8% |        0.958    0.988     +3.2% 
hue_shadows     |      259.900  257.700   -2.2deg |      258.100  254.500   -3.6deg |      258.400  250.900   -7.5deg 
hue_mids        |      259.000  261.300   +2.3deg |      255.700  259.900   +4.2deg |      257.800  260.000   +2.2deg 
hue_highlights  |      258.900  262.500   +3.6deg |      243.700  251.700   +8.0deg |      247.900  247.200   -0.7deg 
glow_r50        |        0.286    0.316    +10.4% |        0.024    0.018    -24.8% |        0.009    0.018   +101.1% 
glow_r25        |        0.423    0.616    +45.8% |        0.051    0.045    -11.9% |        0.042    0.051    +21.3% 
glow_r10        |        0.640    0.679     +6.0% |        0.113    0.086    -23.7% |        0.092    0.086     -6.5% 
contrast_top    |        9.510   11.860    +24.7% |       69.070   72.220     +4.6% |       30.710   34.270    +11.6% 
contrast_mid    |        9.090   11.860    +30.5% |      101.550  101.420     -0.1% |       76.490   67.110    -12.3% 
contrast_bot    |       10.590   12.210    +15.3% |       67.690   57.790    -14.6% |       46.150   31.410    -31.9% 
contrast_centre |        3.720    3.790     +1.9% |      121.520   75.580    -37.8% |        3.930    3.780     -3.8% 
contrast_edges  |        4.290    7.790    +81.6% |       82.010   94.240    +14.9% |       84.170   95.030    +12.9% 
grain_std       |        0.018    0.102   +466.7% |        0.020    0.125   +525.0% |        0.032    0.079   +146.9% 
laplacian_var   |        0.270    0.160    -40.7% |      170.550   58.300    -65.8% |       65.990   18.120    -72.5% 
vignette_ratio  |        0.461    0.494     +7.1% |        1.083    0.607    -44.0% |        1.089    0.563    -48.3%
```

### Look checks by fresh sub-agents (3 rounds each, a new agent every round)

Full notes are in `qc/<short>-lookcheck-round{1,2,3}.md`. Summary:

| Round | ribbed-curtain | neon-tubes |
|---|---|---|
| 1 | Ribs read as flat barcode stripes; too grainy; shadows lifted; missing violet tint in valleys. → Rounded flute shading, grain moved to a 2-px grid, deeper gaps. | Vignette too weak; tube cores white/pastel; glow narrow and even; reflections smooth cones. ACES was bleaching hues. → Neutral tone mapping, saturated cores, lopsided wall spill, streaky reflections. |
| 2 | Rib contrast low; gaps too violet; right side falls off; oversized glow column. → Crisper catch-lines, cooler gaps, no right fall-off, smaller pool. | Wall glow should be a wide saturated wash; cores lavender; reflections too mirror-like; contact-shadow band. → Wider wash, thinner cores, broader reflections, crisp seam. |
| 3 | Colour and exposure close. Catch-lines a little too hairline; slight shadow lift; dark frame slightly flat. → Softness ramp, shadow trim. | Background within ~15 %. Cores slightly thick/white; reflections need a hot contact spot; directional wall wedges. → Brighter base contact, offset wash. |

Look-dev was then reopened after the visual-match reviews (§4). The final tables above are from the final source.

---

## 3. Step-8 checks

| Check | 01-V1-ribbed-curtain | 02-V2-ribbed-curtain | 03-V1-neon-tubes | 04-V2-neon-tubes |
|---|---|---|---|---|
| A1 | PASS — 1920x1080 h264 yuv420p 30/1, 301 frames, 0 audio | PASS — 1920x1080 h264 yuv420p 30/1, 301 frames, 0 audio | PASS — 1920x1080 h264 yuv420p 30/1, 301 frames, 0 audio | PASS — 1920x1080 h264 yuv420p 30/1, 301 frames, 0 audio |
| A2 | PASS — 10.033 s vs ref 10.043 s (Δ -0.01 s) | PASS — 10.033 s vs ref 10.043 s (Δ -0.01 s) | PASS — 10.033 s vs ref 10.043 s (Δ -0.01 s) | PASS — 10.033 s vs ref 10.043 s (Δ -0.01 s) |
| A3 | PASS — 301 frames decoded, errors: none | PASS — 301 frames decoded, errors: none | PASS — 301 frames decoded, errors: none | PASS — 301 frames decoded, errors: none |
| A4 | PASS — black 0, frozen runs 0, no flicker (max jump 0.58) | PASS — black 0, frozen runs 0, no flicker (max jump 0.48) | PASS — black 0, frozen runs 0; brightness jumps >3: 25 (ref 26, all flicker-burst frames) | PASS — black 0, frozen runs 0; brightness jumps >3: 25 (ref 26, all flicker-burst frames) |
| A5 | PASS — frame 301 vs 0 max abs diff = 0 | PASS — frame 301 vs 0 max abs diff = 0 | PASS — frame 301 vs 0 max abs diff = 0 | PASS — frame 301 vs 0 max abs diff = 0 |
| A6 | PASS — cold vs sequence frame 150 max abs diff = 0 (sha 4e420c6d60179b81) | PASS — cold vs sequence frame 150 max abs diff = 0 (sha dd7eab36e7bd46f4) | PASS — cold vs sequence frame 150 max abs diff = 0 (sha 724c8db409650c25) | PASS — cold vs sequence frame 150 max abs diff = 0 (sha 6c4fd0797e61f0b3) |
| A7 | 14/22 measures within tolerance (see look table) | 8/18 measures within tolerance (see look table) | 12/22 measures within tolerance (see look table) | 8/13 measures within tolerance (see look table) |
| A8 | PASS — smoothest 320×180 area: range 43 levels, no hard contours at ×4 (dithered 1-level steps only) | PASS — smoothest 320×180 area: range 45 levels, no hard contours at ×4 (dithered 1-level steps only) | PASS — smoothest 320×180 area: range 2 levels, no hard contours at ×4 (dithered 1-level steps only) | PASS — smoothest 320×180 area: range 3 levels, no hard contours at ×4 (dithered 1-level steps only) |

- A1–A4 come from `scripts/qc-video.py` (ffprobe, full decode, frame scan, contact sheets `qc/sheet-0N.png`).
- A5 and A6 come from `scripts/det-loop-check.py`:
  - A5 renders `LoopCheck-<short>` (timeline frames 0 and 301) as PNG stills. V1 and V2 share one timeline. The ribbed loop comp uses the V1 palette; the palette does not affect timing. The neon loop comp uses the V2 camera move, the superset, since V1's camera is static.
  - A6 compares a cold single-frame render of frame 150 with frame 150 inside a continuous 11-frame sequence render, byte for byte on the RGB data.
- A7 comes from `scripts/look-over-time.py` (frames 15/75/150/225/285 of the final vs the reference). The tables are in §3.1.
- A8 comes from `scripts/banding-check.py`. It takes the smoothest 320×180 region at frames 75/150/225 and stretches levels ×4; the images are `qc/banding-0N.png`.
- B11 is the V1|V2 side-by-side at frames 30/150/270: `qc/v1v2-ribbed-curtain.png`, `qc/v1v2-neon-tubes.png`.

**B11 distinctness**

| Pair | Mean abs. pixel difference V1 vs V2 at f30 / f150 / f270 (0–255) | Image |
|---|---|---|
| ribbed-curtain | 115.52, 119.35, 123.85 | `qc/v1v2-ribbed-curtain.png` |
| neon-tubes | 14.65, 30.46, 15.25 | `qc/v1v2-neon-tubes.png` |

PASS: both pairs are clearly distinct. ribbed-curtain differs everywhere (palette), with an identical rib layout. neon-tubes is identical at the loop point (V2 returns to the V1 pose) and differs most at mid-loop (f150, full push-in), which is what the camera move intends.

### 3.1 Look over time (A7)

**01-V1-ribbed-curtain** (mean of frames 15/75/150/225/285; tolerance ±10 %, hue ±10°)

| Measure | Reference | Ours | Diff | Status |
|---|---|---|---|---|
| lum_p1 | 81.134 | 84.714 | +4.4 % | ok |
| lum_p5 | 86.726 | 86.036 | -0.8 % | ok |
| lum_p50 | 101.68 | 99.31 | -2.3 % | ok |
| lum_p95 | 142.69 | 139.78 | -2.0 % | ok |
| lum_p99 | 165.574 | 163.22 | -1.4 % | ok |
| pct_above_90 | 0.0 | 0.0 | +0.0 | ok |
| pct_below_5 | 0.0 | 0.0 | +0.0 | ok |
| mean_sat | 0.624 | 0.639 | +2.4 % | ok |
| hue_shadows | 237.12 | 234.88 | -2.2° | ok |
| hue_mids | 238.52 | 238.66 | +0.1° | ok |
| hue_highlights | 244.32 | 246.8 | +2.5° | ok |
| glow_r50 | 0.013 | 0.017 | +31.9 % | off |
| glow_r25 | 0.051 | 0.037 | -27.9 % | off |
| glow_r10 | 0.42 | 0.533 | +26.9 % | off |
| contrast_top | 33.24 | 36.224 | +9.0 % | ok |
| contrast_mid | 47.052 | 51.398 | +9.2 % | ok |
| contrast_bot | 75.496 | 65.828 | -12.8 % | off |
| contrast_centre | 45.226 | 41.084 | -9.2 % | ok |
| contrast_edges | 48.312 | 68.39 | +41.6 % | off |
| grain_std | 4.709 | 3.792 | -19.5 % | off |
| laplacian_var | 168.994 | 129.648 | -23.3 % | off |
| vignette_ratio | 0.946 | 1.051 | +11.1 % | off |

**02-V2-ribbed-curtain** (mean of frames 15/75/150/225/285; tolerance ±10 %, hue ±10°)

| Measure | Reference | Ours | Diff | Status |
|---|---|---|---|---|
| lum_p1 | 81.134 | 84.36 | +4.0 % | ok |
| lum_p5 | 86.726 | 85.66 | -1.2 % | ok |
| lum_p50 | 101.68 | 98.996 | -2.6 % | ok |
| lum_p95 | 142.69 | 139.956 | -1.9 % | ok |
| lum_p99 | 165.574 | 162.954 | -1.6 % | ok |
| pct_above_90 | 0.0 | 0.0 | +0.0 | ok |
| pct_below_5 | 0.0 | 0.0 | +0.0 | ok |
| mean_sat | 0.624 | 0.85 | +36.2 % | skip |
| hue_shadows | 237.12 | 8.78 | +131.7° | skip |
| hue_mids | 238.52 | 11.74 | +133.2° | skip |
| hue_highlights | 244.32 | 14.14 | +129.8° | skip |
| glow_r50 | 0.013 | 0.017 | +32.1 % | off |
| glow_r25 | 0.051 | 0.066 | +29.1 % | off |
| glow_r10 | 0.42 | 0.552 | +31.4 % | off |
| contrast_top | 33.24 | 37.028 | +11.4 % | off |
| contrast_mid | 47.052 | 52.02 | +10.6 % | off |
| contrast_bot | 75.496 | 66.044 | -12.5 % | off |
| contrast_centre | 45.226 | 41.98 | -7.2 % | ok |
| contrast_edges | 48.312 | 68.49 | +41.8 % | off |
| grain_std | 4.709 | 3.835 | -18.6 % | off |
| laplacian_var | 168.994 | 129.136 | -23.6 % | off |
| vignette_ratio | 0.946 | 1.051 | +11.2 % | off |

**03-V1-neon-tubes** (mean of frames 15/75/150/225/285; tolerance ±10 %, hue ±10°)

| Measure | Reference | Ours | Diff | Status |
|---|---|---|---|---|
| lum_p1 | 4.29 | 4.952 | +15.4 % | off |
| lum_p5 | 5.58 | 6.376 | +14.3 % | off |
| lum_p50 | 15.612 | 15.904 | +1.9 % | ok |
| lum_p95 | 81.104 | 79.67 | -1.8 % | ok |
| lum_p99 | 167.216 | 166.824 | -0.2 % | ok |
| pct_above_90 | 0.209 | 0.0 | -0.2 | ok |
| pct_below_5 | 29.687 | 25.696 | -4.0 | off |
| mean_sat | 0.938 | 0.969 | +3.3 % | ok |
| hue_shadows | 258.14 | 253.42 | -4.7° | ok |
| hue_mids | 256.14 | 260.2 | +4.1° | ok |
| hue_highlights | 244.78 | 252.6 | +7.8° | ok |
| glow_r50 | 0.023 | 0.016 | -28.8 % | off |
| glow_r25 | 0.052 | 0.042 | -19.5 % | off |
| glow_r10 | 0.158 | 0.146 | -7.5 % | ok |
| contrast_top | 68.372 | 66.2 | -3.2 % | ok |
| contrast_mid | 99.19 | 93.824 | -5.4 % | ok |
| contrast_bot | 63.392 | 50.34 | -20.6 % | off |
| contrast_centre | 105.608 | 60.246 | -43.0 % | off |
| contrast_edges | 81.284 | 92.69 | +14.0 % | off |
| grain_std | 0.022 | 0.021 | -2.7 % | ok |
| laplacian_var | 156.556 | 53.71 | -65.7 % | off |
| vignette_ratio | 1.083 | 0.591 | -45.4 % | off |

**04-V2-neon-tubes** (mean of frames 15/75/150/225/285; tolerance ±10 %, hue ±10°)

| Measure | Reference | Ours | Diff | Status |
|---|---|---|---|---|
| lum_p1 | 4.29 | 4.962 | +15.7 % | off |
| lum_p5 | 5.58 | 6.96 | +24.7 % | off |
| lum_p50 | 15.612 | 15.99 | +2.4 % | ok |
| lum_p95 | 81.104 | 81.908 | +1.0 % | ok |
| lum_p99 | 167.216 | 170.83 | +2.2 % | ok |
| pct_above_90 | 0.209 | 0.0 | -0.2 | ok |
| pct_below_5 | 29.687 | 21.831 | -7.9 | off |
| mean_sat | 0.938 | 0.966 | +3.0 % | ok |
| hue_shadows | 258.14 | 255.1 | -3.0° | ok |
| hue_mids | 256.14 | 260.52 | +4.4° | ok |
| hue_highlights | 244.78 | 252.26 | +7.5° | ok |
| glow_r50 | 0.023 | 0.02 | -13.2 % | skip |
| glow_r25 | 0.052 | 0.051 | -2.3 % | skip |
| glow_r10 | 0.158 | 0.227 | +43.2 % | skip |
| contrast_top | 68.372 | 71.74 | +4.9 % | skip |
| contrast_mid | 99.19 | 99.486 | +0.3 % | skip |
| contrast_bot | 63.392 | 52.764 | -16.8 % | skip |
| contrast_centre | 105.608 | 49.186 | -53.4 % | skip |
| contrast_edges | 81.284 | 93.502 | +15.0 % | skip |
| grain_std | 0.022 | 0.017 | -21.8 % | off |
| laplacian_var | 156.556 | 54.086 | -65.5 % | off |
| vignette_ratio | 1.083 | 0.729 | -32.7 % | skip |

**Reading the A7 tables:**
- *ribbed-curtain V1*: luminance (all percentiles), saturation, all three hues, and top and middle contrast are within tolerance.
  - **Out of tolerance:**
    - Glow radii: noise on this content. There is no glow source, so the 50/25/10 % radii jump between one rib and the next (per-frame values swing from −90 % to +2000 %).
    - Edge contrast +42 %: our right edge has the brighter lavender ribs.
    - Bottom contrast −13 %.
    - Grain −20 % and Laplacian −23 %: the reference's fine texture is mostly H.264 compression noise. Raising our grain further made the reviewers call it "grainy" (look-check round 1).
- *ribbed-curtain V2*: hue and saturation are skipped because the palette is the intended change. Luminance stays within tolerance because each V2 stop has the same luma as its V1 stop. The contrast and glow differences are the same as V1's.
- *neon-tubes V1*: median and highlight luminance, saturation, all three hues, top and middle contrast, and the empty-room levels are within tolerance.
  - **Out of tolerance:**
    - Deepest shadows (p1/p5): +14 to +15 %, which is about 0.7 code values.
    - Corner/centre vignette (−45 %) and centre contrast (−43 %): the reference's corner patches catch more floor-reflection light, and its centre box carries compression texture. Darkening our corners further made reviewers call the wall "too dark/plum".
    - Bottom contrast −21 %: our reflections are softer, a deliberate post-round-3 trade against the "mirror-like" note.
    - Laplacian −66 %: compression detail in the 596-px reference.
- *neon-tubes V2*: glow radii, all contrast-by-region measures and vignette are skipped because the camera move changes framing. The remaining misses are the same shadow-level and texture items as V1.

---

## 4. Visual-match reviews (B10) and fixes

Each round used a **new** sub-agent with the brief's instruction. It saw three reference and three output frames at start/middle/end:
- ribbed-curtain: frames 0 / 150 / 300.
- neon-tubes: frames 20 / 150 / 280. Frames 0 and 300 are fully dark in both clips, so the start frame is taken during the tube growth and the end frame just before the last flicker burst.

Full notes are in `qc/vmatch-0N-roundR.md`.

| Video | Round | Verdict | Main findings → fixes |
|---|---|---|---|
| 01 V1 ribbed | 1 | (major) | Ribs looked like random streaks; seam at x≈0.45; no sharp-left/soft-right ramp. → Rib model rebuilt: 38 regular ribs, fixed key light (no seam), x-dependent edge width and softness, magenta edge fringe. |
| 01 V1 ribbed | 2 | moderate | Flat, no dark troughs; too many fine stripes; troughs greyer than cobalt. → Exposure down (troughs onto palette stop 0), steeper flutes, crisper catch-lines, fewer fine lines. |
| 01 V1 ribbed | 3 | moderate | A few standout bright ribs; right third too magenta; slight bend at the top. → Rib-brightness jitter 0.45→0.2, fringe 0.28→0.16, sway 0.16→0.1, and coincident catch-lines no longer add up (see 02 round 3). |
| 02 V2 ribbed | 1 | change visible **yes** / same quality **no** | Same rib issues as 01. → Same rebuild. |
| 02 V2 ribbed | 2 | yes / no | Much harsher contrast than the reference; seam-like line at x≈655. → V2 palette stops re-derived to match V1 stop luma. |
| 02 V2 ribbed | 3 | yes / **no ("close")** | Seam at x≈655; left lines low contrast; bottom brightening. → The seam was a fine-flute edge lining up with a main-rib edge and the two catch-lines adding. They now combine screen-style. Bottom brightening reduced. |
| 03 V1 neon | 1 | (moderate) | Growth too fast at f20; glow narrow; cores thick; reflections blobby. → Growth re-fitted to the reference's measured lit length (f5/10/15/20/25), tubes thinner, wall wash added, reflection lobes reworked. |
| 03 V1 neon | 2 | moderate | Timing now matches. Capsule glows; wall too dark; reflections weak; hard floor seam. → Per-group wash strength and offset, brighter ambient, stronger reflections, weaker contact shadow. |
| 03 V1 neon | 3 | moderate | Capsule domes; magenta/cyan hue; contact line. → Glow hues adjusted, contact shadow 0.18→0.08 (then the 04 round-3 fix below). |
| 04 V2 neon | 1 | yes / no | Same as 03 round 1. → Same fixes. |
| 04 V2 neon | 2 | yes / no | Pill-shaped halos, purple cast, mirror floor. → Same as 03 round 3. |
| 04 V2 neon | 3 | yes / **no** (concept yes) | Hard-edged pill halos; mirror-sharp reflections with a boxy wide lobe. → Wall wash rebuilt as an edge-free exponential core plus a wide faint haze. Reflections blurrier. The wide lobe, which was saturating into a flat box, was dimmed and widened. |

The three-round limit was reached for all four videos. The post-round-3 fixes are in the final renders and were
verified with the look-dev metrics and by eye, but **not** by a further sub-agent round. Neither V2 reached
"yes / yes" within the limit. See §6.

---

## 5. ZIP test (A9) and render times

**ZIP test.** Each ZIP was extracted into a fresh folder, followed by `npm ci` and one 4K frame of each composition (`npx remotion still <comp> --frame=150 --scale=1`). Log: `qc/ziptest.log`.

```
== ribbed-curtain: npm ci
npm ci ok
V1-ribbed-curtain 4K still: 3840x2160 in 8.1 s
V2-ribbed-curtain 4K still: 3840x2160 in 7.0 s
== neon-tubes: npm ci
npm ci ok
V1-neon-tubes 4K still: 3840x2160 in 6.0 s
V2-neon-tubes 4K still: 3840x2160 in 5.4 s
```

**Render times.** Measured in this container: software GL through ANGLE/SwiftShader, no GPU. The 1080p times include bundling and browser start-up.

| Composition | 1080p total (301 frames) | 1080p per frame | 4K per frame (measured on V1: 60-frame minus 30-frame render, /30) |
|---|---|---|---|
| V1-ribbed-curtain | 5.9 min (354 s) | 1.18 s | 5.28 s → about 26 min for 301 frames |
| V2-ribbed-curtain | 6.0 min (363 s) | 1.21 s | 5.28 s → about 26 min for 301 frames |
| V1-neon-tubes | 2.4 min (144 s) | 0.48 s | 2.36 s → about 12 min for 301 frames |
| V2-neon-tubes | 2.4 min (147 s) | 0.49 s | 2.36 s → about 12 min for 301 frames |

On a machine with a GPU, expect these to be much shorter.

---

## 6. What could not be matched, and why

- **ribbed-curtain fine texture:** the reference's grain and Laplacian detail are mostly compression noise in an 898-px stock preview. Matching them numerically made the shader look grainy to the reviewers, so ours is slightly cleaner (grain −20 %, Laplacian −23 %).
- **ribbed-curtain rib irregularity:** the reference's ribs are real glass with slightly irregular spacing (reviewers disagree on whether it gets denser to the left or the right). Ours are procedural and slightly more regular.
- **V2 ribbed "same quality" not reached within 3 rounds:**
  - The last reviewer still saw the x≈655 line. After the fix it is one crisp catch-line at column peak 152 against a median rib peak of 119, no longer a seam.
  - The warm palette also looks more corrugated than the blue one at the same luma (red troughs read darker to the eye).
- **neon-tubes glow realism:** the reference is an offline photoreal render. Ours is a real-time analytic approximation:
  - line-light spill
  - an analytic wall wash
  - a two-lobe glossy reflection
  - bloom

  Three reviewers in a row asked for softer, more "photographic" halos. The final version removes the hard pill edges, but the bloom is still more uniform than path-traced light.
- **neon-tubes vignette and centre contrast metrics** (−43 to −45 %): partly how the metric is defined (the corner patches include reflection light in the reference). Darkening our corners further made the wall read "too dark/plum" to reviewers.
- **Wall texture:** the reference wall shows faint tile or blocking. Most of it is compression, and it was not reproduced.
- **No AI or stock footage** was used. Everything is procedural, there are no image assets (`public/` is empty), and there is no audio.
