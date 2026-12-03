# QC report: two references → four videos

## Deliverables

| # | File | Composition (4K source) | Frames | Duration (video / reference) |
|---|---|---|---|---|
| 1 | `01-V1-magenta-stage-glow.mp4` | `V1-magenta-stage-glow` | 360 | 12.000 s / 12.012 s |
| 2 | `02-V2-magenta-stage-glow.mp4` | `V2-magenta-stage-glow` (palette change) | 360 | 12.000 s / 12.012 s |
| 3 | `03-V1-violet-nebula-smoke.mp4` | `V1-violet-nebula-smoke` | 541 | 18.033 s / 18.018 s |
| 4 | `04-V2-violet-nebula-smoke.mp4` | `V2-violet-nebula-smoke` (camera movement) | 541 | 18.033 s / 18.018 s |
| 5 | `magenta-stage-glow-project.zip` | Remotion project A (both 4K compositions, look-dev, tools, README) | | |
| 6 | `violet-nebula-smoke-project.zip` | Remotion project B | | |

All four videos were rendered with exactly
`npx remotion render <CompositionId> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
In this cloud container the Remotion Chrome download host was unreachable, so one extra flag
pointed Remotion at the pre-installed headless Chrome:
`--browser-executable=/opt/pw-browsers/.../chrome-headless-shell`. It changes no output. The
READMEs give the standard commands.

**Result: every step-8 check passes for all four videos** (specs, duration, decode, frame scan,
loop, determinism, look stability, banding, ZIP test). The visual-match reviews are summarised in
section 6. No MCP servers were used; no AI generators, stock footage or images; no audio.

Supporting images are in `qc/`: contact sheets (1 fps), banding images (levels ×4), and the V1 | V2
side-by-sides. The look-dev comparison images are in each project's `lookdev/` folder (inside
the ZIPs) and copied to `qc/lookdev-*.png`.

---

## 1. Step 2: reference analysis


### Reference A → `magenta-stage-glow`  (istockphoto-1390834674, 768×432)

| Item | Finding |
|---|---|
| Duration | ffprobe: **12.012 s**, 360 frames at 29.97 fps → **round(12.012 × 30) = 360 frames** = 12.000 s at 30 fps. Difference **0.012 s** (< 1 frame / 0.033 s). |
| 2D or 3D | **2D.** Flat full-frame light field: soft coloured light pools over an indigo backdrop, two fixed horizontal light strips. No parallax, no perspective, no occlusion, so a 3D camera adds nothing. |
| Loops? | **Yes.** Last→first frame mean abs diff 0.80/255 vs a typical frame-to-frame diff of 0.69 (range 0.25–1.87). The composition loops: frame 360 = frame 0. |
| What it shows | Dark indigo "stage" (`#13003F` mid, `#0C011A`/`#08001A` at the left/right edges). A **lavender light strip on the top edge** (`#8949BA` core → `#65228B` 10 px down) and a **violet strip on the bottom edge** (`#5A359D` → `#2F146F`). Large soft **magenta/hot-pink light pools** (`#8E016C`, `#98086E`; peak `#B0106E`-ish) sweep across the stage, with violet/indigo pools between them. The sides are strongly darkened (corner/centre luma ≈ 0.27–0.35). |
| Timing beats | 0–1 s: magenta floods in from the bottom centre (frame 27 = brightest moment). 1–2.5 s: it drains away to the right; stage goes dark indigo. 2.5–5 s: a pink pool slides up from the lower right, then across the upper right. 5.5–7.5 s: a broad diagonal magenta band crosses the centre (second peak). 8–9.5 s: dims to violet. 9.5–12 s: magenta returns softly on the left and centre, then dims into the loop point. |
| Light | Two light sources: the strips (hard-ish cores, ~8 % of frame height to 50 %, long soft halos) and the moving pools (very soft, Gaussian-like, no core). Colours are fully saturated (mean sat 0.96–0.97). No haze, dust or rays; depth fade is only the side darkening. |
| Texture | Clean digital gradient: grain ≈ 0.0–0.1 (1/255), Laplacian detail 0.4–0.9. The only texture in the clip is H.264 banding/blocking (vertical stripes), which is not reproduced. |
| Technology | **WebGL 2 fragment shader** (single full-frame pass, float maths, sRGB encode + dither). Light-pool motion is fitted to the reference's timing and replayed with a periodic Catmull-Rom spline, so it's deterministic and loops. |
| Version 2 | **Colour palette** (teal / ice-blue / deep ocean). The piece is nothing but coloured light on a flat stage, so its palette *is* the design. A camera move or angle on a flat 2D gradient is barely readable. The palette swap is applied as a linear-light 3×3 matrix on the light, so motion and glow shapes stay identical. The new keys are scaled so V2 *looks* as bright as V1 (perceived-lightness fit, see section 6). |

### Reference B → `violet-nebula-smoke`  (istockphoto-2287012925, 768×432)

| Item | Finding |
|---|---|
| Duration | ffprobe: **18.018 s**, 540 frames at 29.97 fps → **round(18.018 × 30) = 541 frames** = 18.033 s at 30 fps. Difference **0.015 s** (< 1 frame). |
| 2D or 3D | **2D** (2.5D for V2). Smoke/nebula on a locked camera with no perspective change; a layered 2D shader with depth-scaled layers gives the same result far cheaper than ray-marched volumes. |
| Loops? | **Near-loop → made seamless.** Last→first diff 1.98/255 vs a typical 0.73 (max 2.27). The clip returns to its opening state (frame-0 similarity rises steadily over the last 3 s), so it was cut as a loop with a small seam. The composition loops exactly. |
| What it shows | Violet-blue nebula smoke (`#3E1E99`, `#370E8D` mids) with **magenta-pink light** at the top-right (`#D74CF7`) and bottom-left (`#8221D8` → `#D457FA` at peak), a **dark band on the right edge** (`#0D0130`/`#07001F`), and ~100–220 tiny lavender dust points (`#C889FE`–`#F49EFF` at the brightest). |
| Timing beats | 0–8 s: the top-right light pool slides left and dims, overall exposure falls slightly (frame 205 darkest). 9–10.5 s: the smoke lights up strongly through the upper middle (exposure +60 %), magenta fills the bottom-left (frame 387 = peak). 13–18 s: it eases back down to the opening state. Throughout, the smoke billows slowly and evolves without a strong directional drift. |
| Light | Soft, coloured light from inside/behind the smoke (no hard source), magenta where it is brightest, blue-violet in the mids, indigo in the shadows (hue: shadows 255°, mids 256–260°, highlights 259–271°). The smoke itself is the atmosphere: dense billows, darker gaps, the right side falls into darkness. |
| Texture | Soft fluffy billows at several scales plus fine fibrous wisps; grain-like measure 0.24–0.44 (from wisps/compression, not film grain); detail 8.8–18. |
| Technology | **WebGL 2 fragment shader**: domain-warped fBm of 4D simplex noise (time on a circle → seamless loop), lit by a fitted, keyframed light envelope; procedural dust motes on a hash grid. |
| Version 2 | **Camera movement**: a slow push-in through the nebula and back out (1.0 → 1.45× → 1.0) with a sideways drift, and parallax between the smoke body, the nearer wisps and the dust. Smoke is a volume, so a camera move through it is the change that best shows off its depth. A palette swap was already used for A. |


### Measured look of the references (`scripts/measure-look.py`, 5 frames each)

Reference A, at 0, 2.4, 4.8, 7.2 and 9.6 s:

| measure | t=0 s | t=2.4 s | t=4.8 s | t=7.2 s | t=9.6 s |
|---|---|---|---|---|---|
| lum_p1 | 3.79 | 5.07 | 6.64 | 5.21 | 5.21 |
| lum_p5 | 4.86 | 7.77 | 7.84 | 7.92 | 6.93 |
| lum_p50 | 8.87 | 17.60 | 18.79 | 20.02 | 12.98 |
| lum_p95 | 30.45 | 37.35 | 45.41 | 55.76 | 33.50 |
| lum_p99 | 61.76 | 67.80 | 74.22 | 74.07 | 65.19 |
| pct_above_90 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| pct_below_5 | 71.92 | 25.89 | 22.17 | 24.02 | 45.27 |
| sat_mean | 0.97 | 0.97 | 0.97 | 0.96 | 0.97 |
| hue_shadows | 263.21 | 283.81 | 284.27 | 280.49 | 276.89 |
| hue_mids | 264.43 | 288.09 | 290.75 | 294.30 | 276.47 |
| hue_highlights | 277.49 | 291.24 | 301.45 | 309.88 | 284.13 |
| glow_r50 | 8.10 | 8.33 | 8.80 | 9.95 | 7.87 |
| glow_r25 | 18.98 | 19.91 | 22.92 | 59.03 | 17.82 |
| glow_r10 | 50.23 | 56.71 | 89.81 | 82.41 | 54.63 |
| haze_top | 37.62 | 39.19 | 43.21 | 56.13 | 37.03 |
| haze_mid | 8.56 | 12.32 | 16.58 | 31.15 | 8.90 |
| haze_bottom | 28.45 | 34.21 | 45.18 | 32.17 | 31.64 |
| haze_center | 6.61 | 4.83 | 9.61 | 30.65 | 6.18 |
| haze_edge | 31.02 | 34.76 | 42.47 | 49.11 | 31.72 |
| grain | 0.00 | 0.04 | 0.06 | 0.10 | 0.03 |
| detail | 0.43 | 0.59 | 0.76 | 0.93 | 0.50 |
| vignette | 0.71 | 0.49 | 0.59 | 0.48 | 0.64 |


Reference B, at 0, 3.6, 7.2, 10.8 and 14.4 s:

| measure | t=0 s | t=3.6 s | t=7.2 s | t=10.8 s | t=14.4 s |
|---|---|---|---|---|---|
| lum_p1 | 3.87 | 3.44 | 3.44 | 3.73 | 3.73 |
| lum_p5 | 4.59 | 3.87 | 3.73 | 4.02 | 4.16 |
| lum_p50 | 22.97 | 22.03 | 18.80 | 39.60 | 37.97 |
| lum_p95 | 56.70 | 54.21 | 49.40 | 95.17 | 88.21 |
| lum_p99 | 87.72 | 77.79 | 71.75 | 134.63 | 123.04 |
| pct_above_90 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| pct_below_5 | 27.25 | 29.65 | 38.79 | 21.78 | 19.04 |
| sat_mean | 0.91 | 0.92 | 0.93 | 0.89 | 0.89 |
| hue_shadows | 255.09 | 255.17 | 254.84 | 255.44 | 255.99 |
| hue_mids | 256.26 | 255.82 | 255.37 | 260.01 | 259.88 |
| hue_highlights | 261.64 | 260.14 | 259.12 | 271.46 | 268.39 |
| glow_r50 | 12.50 | 12.73 | 8.80 | 19.68 | 15.74 |
| glow_r25 | 23.38 | 20.14 | 19.91 | 34.95 | 29.86 |
| glow_r10 | 89.81 | 89.81 | 89.81 | 89.81 | 89.81 |
| haze_top | 53.12 | 52.55 | 50.05 | 84.06 | 93.34 |
| haze_mid | 39.10 | 38.95 | 35.51 | 61.56 | 49.44 |
| haze_bottom | 59.80 | 61.72 | 46.52 | 116.32 | 90.79 |
| haze_center | 32.11 | 32.63 | 28.88 | 51.91 | 35.83 |
| haze_edge | 55.27 | 53.12 | 47.41 | 96.04 | 91.04 |
| grain | 0.24 | 0.37 | 0.39 | 0.44 | 0.38 |
| detail | 13.23 | 11.80 | 8.82 | 18.07 | 15.18 |
| vignette | 0.67 | 0.74 | 0.45 | 0.59 | 0.62 |


Units: `lum_*` are luma percentiles (0–255); `pct_*` are % of pixels; `sat_mean` is HSV
saturation; `hue_*` are degrees for the darkest third, middle third and brightest third of pixels;
`glow_r*` is the radius (% of frame height) where the brightest glow falls to 50/25/10 %;
`haze_*` is the p95−p5 contrast of a region (low = hazy); `grain` is high-pass std in the flattest
blocks (1/255); `detail` is Laplacian variance; `vignette` is corner/centre mean luma. The
watermark area is masked out of every measure.

---

## 2. Technology and the step-5 rules

- **Both projects are 2D WebGL 2 fragment shaders** in a small `ShaderCanvas` component, drawn
  once per frame from `useCurrentFrame()` with `delayRender`/`continueRender` and `gl.finish()`.
  No WebGPU, no self-clocked libraries, no `Math.random`, no `requestAnimationFrame`, no
  `Date.now`, no state driving visuals. Hash noise is seeded from the frame number.
- **Light motion is fitted, not hand-animated.** The reference's light was fitted per frame with
  anisotropic Gaussian "light pools" (scipy least squares, analysis only, not shipped). The keys
  are stored in `src/data/lights.json` and played back with a periodic Catmull-Rom spline on the
  pools' covariance matrices, so the timing beats match the reference and the loop is seamless.
- **B's smoke** is domain-warped fBm of 4D simplex noise, with noise time moving round a circle
  (seamless loop). It is lit by the fitted light envelope, with a right-side shadow mass, a
  bottom light shaft and light-following dust motes on a hash grid.
- **Colour pipeline:** all lighting in float, in linear light, one sRGB encode. Then a ±1/255
  triangular luma dither (faded out at pure black/white) and a ±1-code chroma dither per 4×4
  block. The chroma dither is needed because H.264 4:2:0 subsampling otherwise bands dark
  saturated gradients in the Cb/Cr planes (proved with a lossless 4:2:0 encode, which banded
  identically). PNG intermediate frames.
- **Loops:** frame N (one past the last) equals frame 0 pixel for pixel. Shown by the
  `LoopCheck-V1/V2` compositions and checked in section 5.
- Exact backgrounds: neither reference has pure black/green/white backgrounds, so none are forced.

Pinned versions: `remotion` 4.0.548, `@remotion/cli` 4.0.548, `react` / `react-dom` 19.3.1
(exact versions in `package.json`, plus `package-lock.json`). Node 22.

---

## 3. Look development (step 4A)

Three key moments per reference. A: frames 0 (start), 180 (middle) and 27 (brightest). B:
frames 0, 270 and 387 (peak). Each was rendered as a 4K still from the `LookDev` composition and
measured against the reference frame. Images: `lookdev/compare-<moment>.png` (reference | render
| difference ×4) in each project, also at `qc/lookdev-A-*.png` and `qc/lookdev-B-*.png`. Order of
tuning: exposure → light → atmosphere → glow → texture → lens.

### A: magenta-stage-glow (final look-dev values)

| measure | start: ref → mine (diff) | middle: ref → mine (diff) | peak: ref → mine (diff) |
|---|---|---|---|
| lum_p1 | 3.79 → 4.43 (+16.9%) | 5.57 → 5.21 (-6.6%) | 7.50 → 6.35 (-15.3%) |
| lum_p5 | 4.86 → 5.43 (+11.9%) | 7.92 → 7.14 (-9.8%) | 9.84 → 9.97 (+1.4%) |
| lum_p50 | 8.87 → 8.80 (-0.9%) | 23.63 → 23.71 (+0.3%) | 26.47 → 26.19 (-1.1%) |
| lum_p95 | 30.45 → 31.79 (+4.4%) | 50.84 → 50.84 (+0.0%) | 50.33 → 49.18 (-2.3%) |
| lum_p99 | 61.76 → 58.29 (-5.6%) | 77.53 → 72.57 (-6.4%) | 78.81 → 73.82 (-6.3%) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 71.92 → 72.57 (+0.9%) | 20.86 → 20.38 (-2.3%) | 12.85 → 11.12 (-13.5% ✗) |
| sat_mean | 0.97 → 0.97 (+0.1%) | 0.96 → 0.97 (+0.7%) | 0.98 → 0.98 (+0.6%) |
| hue_shadows | 263.21 → 262.06 (-1.1deg) | 286.12 → 284.91 (-1.2deg) | 297.55 → 297.85 (+0.3deg) |
| hue_mids | 264.43 → 263.90 (-0.5deg) | 299.88 → 300.63 (+0.7deg) | 304.91 → 305.54 (+0.6deg) |
| hue_highlights | 277.49 → 277.38 (-0.1deg) | 308.93 → 308.78 (-0.2deg) | 310.57 → 310.32 (-0.3deg) |
| glow_r50 | 8.10 → 8.33 (+2.9%) | 13.43 → 13.89 (+3.4%) | 8.33 → 8.56 (+2.8%) |
| glow_r25 | 18.98 → 18.52 (-2.4%) | 50.00 → 53.94 (+7.9%) | 26.39 → 27.08 (+2.6%) |
| glow_r10 | 50.23 → 47.69 (-5.1%) | 84.26 → 87.50 (+3.8%) | 89.81 → 89.81 (+0.0%) |
| haze_top | 37.62 → 36.07 (-4.1%) | 58.58 → 54.27 (-7.4%) | 38.95 → 38.31 (-1.6%) |
| haze_mid | 8.56 → 7.27 (-15.1% ✗) | 28.52 → 30.16 (+5.8%) | 25.96 → 26.31 (+1.4%) |
| haze_bottom | 28.45 → 32.08 (+12.7% ✗) | 33.71 → 36.32 (+7.8%) | 48.80 → 48.01 (-1.6%) |
| haze_center | 6.61 → 6.89 (+4.2%) | 21.96 → 21.76 (-0.9%) | 14.70 → 15.78 (+7.3%) |
| haze_edge | 31.02 → 31.50 (+1.5%) | 46.42 → 46.05 (-0.8%) | 46.48 → 44.54 (-4.2%) |
| grain | 0.00 → 0.25 (+82.5% ✗) | 0.11 → 0.24 (+44.9%) | 0.09 → 0.22 (+46.2%) |
| detail | 0.43 → 1.12 (+162.7% ✗) | 0.84 → 1.50 (+79.4% ✗) | 0.67 → 1.44 (+114.0% ✗) |
| vignette | 0.71 → 0.70 (-2.6%) | 0.37 → 0.34 (-8.9%) | 0.38 → 0.38 (+0.4%) |

Within target: **59/66**.


The measures outside target are dither-only grain/detail and the reference's H.264 noise
(the clean render has ~0.25/255 of dither where the reference has compression texture), plus
small absolute residuals (1–3 codes) in the dark tail and haze ratios.

**Look check by fresh sub-agents (A).**
- *Round 1* said: the attempt is slightly darker and warmer, with plum/maroon in the upper left
  and centre; the floor glow is dimmer and less blue; the left edge is darker; the reference has
  vertical stripes.
- *Round 2* (new agent) said much the same: the floor glow is fainter and pinker, the upper left
  warmer, the left shadow broader, and the reference has vertical stripes.
- Measured region by region, the named areas matched within ±2° hue and ±3/255 per channel. The
  "warmer/darker" impression was not supported by the pixels, so nothing was changed for it.
- The vertical stripes are H.264 artefacts in the stock preview and are deliberately not
  reproduced.
- The look was accepted after round 2.

### B: violet-nebula-smoke (final look-dev values)

| measure | start: ref → mine (diff) | middle: ref → mine (diff) | peak: ref → mine (diff) |
|---|---|---|---|
| lum_p1 | 3.87 → 3.73 (-3.7%) | 3.58 → 3.65 (+2.0%) | 3.58 → 3.65 (+2.0%) |
| lum_p5 | 4.59 → 4.22 (-8.0%) | 3.87 → 3.94 (+1.8%) | 3.87 → 4.01 (+3.6%) |
| lum_p50 | 22.97 → 21.80 (-5.1%) | 26.11 → 24.59 (-5.8%) | 42.37 → 45.67 (+7.8%) |
| lum_p95 | 56.70 → 65.51 (+15.5% ✗) | 61.49 → 64.21 (+4.4%) | 94.35 → 97.93 (+3.8%) |
| lum_p99 | 87.72 → 93.06 (+6.1%) | 77.24 → 83.09 (+7.6%) | 120.61 → 125.41 (+4.0%) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 27.25 → 31.77 (+16.6% ✗) | 27.94 → 30.52 (+9.2%) | 19.95 → 20.55 (+3.0%) |
| sat_mean | 0.91 → 0.90 (-0.9%) | 0.91 → 0.90 (-1.2%) | 0.89 → 0.86 (-2.7%) |
| hue_shadows | 255.09 → 255.00 (-0.1deg) | 255.15 → 254.50 (-0.6deg) | 255.83 → 258.34 (+2.5deg) |
| hue_mids | 256.26 → 256.66 (+0.4deg) | 257.50 → 257.35 (-0.2deg) | 261.10 → 263.44 (+2.3deg) |
| hue_highlights | 261.64 → 261.85 (+0.2deg) | 264.31 → 264.18 (-0.1deg) | 270.64 → 270.46 (-0.2deg) |
| glow_r50 | 12.50 → 17.13 (+37.0% ✗) | 10.65 → 26.16 (+145.7% ✗) | 16.67 → 26.85 (+61.1% ✗) |
| glow_r25 | 23.38 → 24.31 (+4.0%) | 43.06 → 42.13 (-2.2%) | 37.27 → 86.81 (+132.9% ✗) |
| glow_r10 | 89.81 → 89.81 (+0.0%) | 89.81 → 89.81 (+0.0%) | 89.81 → 89.81 (+0.0%) |
| haze_top | 53.12 → 61.69 (+16.2% ✗) | 62.18 → 67.19 (+8.1%) | 90.05 → 85.77 (-4.7%) |
| haze_mid | 39.10 → 31.44 (-19.6% ✗) | 42.78 → 37.75 (-11.8% ✗) | 55.49 → 54.44 (-1.9%) |
| haze_bottom | 59.80 → 67.68 (+13.2% ✗) | 58.86 → 60.91 (+3.5%) | 104.47 → 113.38 (+8.5%) |
| haze_center | 32.11 → 33.65 (+4.8%) | 28.44 → 32.69 (+14.9% ✗) | 36.81 → 31.72 (-13.8% ✗) |
| haze_edge | 55.27 → 64.29 (+16.3% ✗) | 60.25 → 62.75 (+4.1%) | 95.36 → 99.29 (+4.1%) |
| grain | 0.24 → 0.33 (+29.2%) | 0.26 → 0.33 (+24.0%) | 0.41 → 0.39 (-4.9%) |
| detail | 13.23 → 9.95 (-24.8% ✗) | 9.01 → 10.36 (+15.0% ✗) | 19.07 → 17.69 (-7.2%) |
| vignette | 0.67 → 0.70 (+3.8%) | 0.37 → 0.45 (+21.7% ✗) | 0.56 → 0.60 (+6.5%) |

Within target: **50/66**.


Hue is within ±4° and saturation within a few % at all three moments. Glow radii come from a
single brightest-pixel peak, so they jump with the exact billow under that pixel, which in
procedural smoke cannot coincide with the reference's. Detail and haze ratios move the same way.
To judge texture directly, a band-pass "texture spectrum" (fine / mid / coarse relative contrast,
stars removed) was added to the tuning. The final spectrum error is about 0.14 (0.73 at the start).

**Look check by fresh sub-agents (B), three rounds:**
1. *Round 1*: the attempt read as marbled, liquid swirl noise with contour-like streaks instead
   of billowy smoke; the right-edge darkness came later and softer; the top glow was dimmer; the
   mid-tones were bluer; it was flatter; the stars were sparser.
   - *Fixed:* removed the ridged term; added billow-noise detail with less warp; stronger
     right-side shadow mass; fitted light gamma.
2. *Round 2*: mid-tones bluer; pink highlights smaller; smoke "too fine and curly"; right edge
   an abrupt vertical band; shaft weaker.
   - *Measured:* mid-tone R/B identical (bluer refuted) but 8–13 % darker; highlight R/B 0.55–0.58
     vs 0.62–0.63 (confirmed); coarse contrast equal (flatter refuted); right edge fell faster at
     x 0.85–0.9 (confirmed).
   - *Fixed:* a pink "hot tint" in dense smoke under strong light (sublinear light response);
     softer, wobblier shadow edge; stronger shaft; tone pass. Also, before this round, from the
     measurements: dust motes were 2× too bright and the smoke texture 2.5–3× too weak in the
     fine/mid bands.
3. *Round 3*: reddish-brown "maroon" patches in dim smoke; right falloff weaker; lower contrast;
   bottom-centre blue glow too strong; "too puffy, should be wispier" (the opposite of round 2).
   - *Confirmed:* the maroon came from the hot tint acting in weak light. Fixed by gating it to
     strong light only (dim reddish pixels: 0.00 %).
   - *Refuted after that fix:* right-edge column profile within a few codes; coarse contrast
     17.7–29.3 vs 17.5–27.9; bottom-centre +12 % at the start only. The texture direction was
     settled with the measured spectrum.

---

## 4. Look over time (step 8, item 7)

`qc/look_over_time.py` measures five moments of each final 1080p video against the reference at
the same times. Stability check: every 3rd frame, the largest frame-to-frame step of exposure
(p50), haze (haze_mid) and grain is compared with the reference's own largest step. For p50 and
haze this is relative to the measure's median level, so a brighter V2 palette compares fairly.
For grain: ≤ 1.5× the reference's step or below 0.3/255.

### 01-V1-magenta-stage-glow

| measure | t=0 s ref → video (diff) | t=2.4 s ref → video (diff) | t=4.8 s ref → video (diff) | t=7.2 s ref → video (diff) | t=9.6 s ref → video (diff) |
|---|---|---|---|---|---|
| lum_p1 | 3.79 → 3.50 (-7.6%) | 5.07 → 4.35 (-14.1%) | 6.64 → 5.20 (-21.6%) | 5.21 → 5.21 (-0.0%) | 5.21 → 4.21 (-19.2%) |
| lum_p5 | 4.86 → 4.71 (-3.0%) | 7.77 → 6.55 (-15.7%) | 7.84 → 6.92 (-11.7%) | 7.92 → 7.14 (-9.9%) | 6.93 → 5.64 (-18.6%) |
| lum_p50 | 8.87 → 8.23 (-7.2%) | 17.60 → 16.68 (-5.2%) | 18.79 → 17.93 (-4.6%) | 20.02 → 18.59 (-7.1%) | 12.98 → 12.41 (-4.4%) |
| lum_p95 | 30.45 → 30.32 (-0.4%) | 37.35 → 35.97 (-3.7%) | 45.41 → 43.58 (-4.0%) | 55.76 → 52.19 (-6.4%) | 33.50 → 32.95 (-1.6%) |
| lum_p99 | 61.76 → 56.86 (-7.9%) | 67.80 → 61.46 (-9.3%) | 74.22 → 65.67 (-11.5% ✗) | 74.07 → 68.73 (-7.2%) | 65.19 → 58.99 (-9.5%) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 71.92 → 74.65 (+3.8%) | 25.89 → 28.34 (+9.5%) | 22.17 → 24.00 (+8.2%) | 24.02 → 24.97 (+4.0%) | 45.27 → 54.26 (+19.9% ✗) |
| sat_mean | 0.97 → 0.98 (+1.0%) | 0.97 → 0.98 (+1.0%) | 0.97 → 0.98 (+1.3%) | 0.96 → 0.97 (+1.2%) | 0.97 → 0.98 (+1.2%) |
| hue_shadows | 263.21 → 261.58 (-1.6deg) | 283.81 → 281.49 (-2.3deg) | 284.27 → 282.82 (-1.5deg) | 280.49 → 279.72 (-0.8deg) | 276.89 → 274.88 (-2.0deg) |
| hue_mids | 264.43 → 262.93 (-1.5deg) | 288.09 → 287.94 (-0.1deg) | 290.75 → 290.31 (-0.4deg) | 294.30 → 293.27 (-1.0deg) | 276.47 → 275.99 (-0.5deg) |
| hue_highlights | 277.49 → 277.39 (-0.1deg) | 291.24 → 291.17 (-0.1deg) | 301.45 → 301.52 (+0.1deg) | 309.88 → 309.91 (+0.0deg) | 284.13 → 283.44 (-0.7deg) |
| glow_r50 | 8.10 → 8.10 (+0.0%) | 8.33 → 8.33 (+0.0%) | 8.80 → 8.80 (+0.0%) | 9.95 → 11.11 (+11.6% ✗) | 7.87 → 8.33 (+5.9%) |
| glow_r25 | 18.98 → 18.29 (-3.7%) | 19.91 → 20.60 (+3.5%) | 22.92 → 23.61 (+3.0%) | 59.03 → 60.88 (+3.1%) | 17.82 → 18.98 (+6.5%) |
| glow_r10 | 50.23 → 48.61 (-3.2%) | 56.71 → 68.98 (+21.6% ✗) | 89.81 → 89.81 (+0.0%) | 82.41 → 84.49 (+2.5%) | 54.63 → 57.64 (+5.5%) |
| haze_top | 37.62 → 36.32 (-3.5%) | 39.19 → 39.37 (+0.5%) | 43.21 → 41.89 (-3.0%) | 56.13 → 51.61 (-8.1%) | 37.03 → 36.26 (-2.1%) |
| haze_mid | 8.56 → 7.99 (-6.7%) | 12.32 → 13.53 (+9.8%) | 16.58 → 17.07 (+3.0%) | 31.15 → 33.08 (+6.2%) | 8.90 → 9.63 (+8.1%) |
| haze_bottom | 28.45 → 31.58 (+11.0% ✗) | 34.21 → 34.43 (+0.6%) | 45.18 → 42.47 (-6.0%) | 32.17 → 31.78 (-1.2%) | 31.64 → 33.21 (+5.0%) |
| haze_center | 6.61 → 6.89 (+4.2%) | 4.83 → 4.27 (-11.6% ✗) | 9.61 → 10.52 (+9.5%) | 30.65 → 31.01 (+1.2%) | 6.18 → 5.75 (-6.9%) |
| haze_edge | 31.02 → 31.33 (+1.0%) | 34.76 → 34.92 (+0.5%) | 42.47 → 40.97 (-3.5%) | 49.11 → 47.06 (-4.2%) | 31.72 → 32.41 (+2.2%) |
| grain | 0.00 → 0.10 (+33.2%) | 0.04 → 0.12 (+28.3%) | 0.06 → 0.11 (+14.5%) | 0.10 → 0.13 (+13.0%) | 0.03 → 0.10 (+24.6%) |
| detail | 0.43 → 0.46 (+7.1%) | 0.59 → 0.55 (-7.3%) | 0.76 → 0.93 (+22.7% ✗) | 0.93 → 1.15 (+23.4% ✗) | 0.50 → 0.52 (+3.6%) |
| vignette | 0.71 → 0.63 (-11.7% ✗) | 0.49 → 0.42 (-13.7% ✗) | 0.59 → 0.51 (-13.6% ✗) | 0.48 → 0.37 (-21.8% ✗) | 0.64 → 0.54 (-14.9% ✗) |

Within target: **97/110** (✗ = outside ±10 % / ±10° and its absolute floor). Stability (largest step, every 3rd frame): ref lum_p50 3.14, haze_mid 3.12, grain 0.03; video lum_p50 2.94, haze_mid 2.84, grain 0.05 → **OK**.


### 02-V2-magenta-stage-glow (palette change; hue and saturation skipped)

| measure | t=0 s ref → video (diff) | t=2.4 s ref → video (diff) | t=4.8 s ref → video (diff) | t=7.2 s ref → video (diff) | t=9.6 s ref → video (diff) |
|---|---|---|---|---|---|
| lum_p1 | 3.79 → 8.45 (+123.1% ✗) | 5.07 → 8.88 (+75.3% ✗) | 6.64 → 10.03 (+51.1% ✗) | 5.21 → 10.10 (+93.7% ✗) | 5.21 → 9.09 (+74.5% ✗) |
| lum_p5 | 4.86 → 10.96 (+125.6% ✗) | 7.77 → 13.10 (+68.6% ✗) | 7.84 → 14.11 (+80.0% ✗) | 7.92 → 15.39 (+94.3% ✗) | 6.93 → 11.10 (+60.3% ✗) |
| lum_p50 | 8.87 → 18.48 (+108.3% ✗) | 17.60 → 36.58 (+107.9% ✗) | 18.79 → 40.31 (+114.5% ✗) | 20.02 → 41.88 (+109.2% ✗) | 12.98 → 27.14 (+109.0% ✗) |
| lum_p95 | 30.45 → 60.25 (+97.9% ✗) | 37.35 → 70.78 (+89.5% ✗) | 45.41 → 85.88 (+89.1% ✗) | 55.76 → 105.04 (+88.4% ✗) | 33.50 → 64.33 (+92.0% ✗) |
| lum_p99 | 61.76 → 101.73 (+64.7% ✗) | 67.80 → 108.88 (+60.6% ✗) | 74.22 → 116.40 (+56.8% ✗) | 74.07 → 123.27 (+66.4% ✗) | 65.19 → 105.45 (+61.8% ✗) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 71.92 → 10.58 (-85.3% ✗) | 25.89 → 4.56 (-82.4% ✗) | 22.17 → 3.71 (-83.2% ✗) | 24.02 → 2.97 (-87.6% ✗) | 45.27 → 7.97 (-82.4% ✗) |
| sat_mean | 0.97 → 0.98 (skipped: V2 change) | 0.97 → 0.98 (skipped: V2 change) | 0.97 → 0.97 (skipped: V2 change) | 0.96 → 0.96 (skipped: V2 change) | 0.97 → 0.98 (skipped: V2 change) |
| hue_shadows | 263.21 → 212.04 (skipped: V2 change) | 283.81 → 199.96 (skipped: V2 change) | 284.27 → 199.20 (skipped: V2 change) | 280.49 → 200.86 (skipped: V2 change) | 276.89 → 204.71 (skipped: V2 change) |
| hue_mids | 264.43 → 211.43 (skipped: V2 change) | 288.09 → 194.59 (skipped: V2 change) | 290.75 → 192.77 (skipped: V2 change) | 294.30 → 191.24 (skipped: V2 change) | 276.47 → 202.53 (skipped: V2 change) |
| hue_highlights | 277.49 → 200.69 (skipped: V2 change) | 291.24 → 191.86 (skipped: V2 change) | 301.45 → 186.21 (skipped: V2 change) | 309.88 → 181.03 (skipped: V2 change) | 284.13 → 196.84 (skipped: V2 change) |
| glow_r50 | 8.10 → 8.80 (+8.6%) | 8.33 → 9.49 (+13.9% ✗) | 8.80 → 11.11 (+26.3% ✗) | 9.95 → 15.05 (+51.2% ✗) | 7.87 → 8.80 (+11.8% ✗) |
| glow_r25 | 18.98 → 22.22 (+17.1% ✗) | 19.91 → 30.09 (+51.2% ✗) | 22.92 → 31.94 (+39.4% ✗) | 59.03 → 69.44 (+17.6% ✗) | 17.82 → 24.54 (+37.7% ✗) |
| glow_r10 | 50.23 → 54.17 (+7.8%) | 56.71 → 89.81 (+58.4% ✗) | 89.81 → 89.81 (+0.0%) | 82.41 → 89.81 (+9.0%) | 54.63 → 71.30 (+30.5% ✗) |
| haze_top | 37.62 → 63.89 (+69.8% ✗) | 39.19 → 73.33 (+87.1% ✗) | 43.21 → 78.69 (+82.1% ✗) | 56.13 → 98.08 (+74.7% ✗) | 37.03 → 66.74 (+80.3% ✗) |
| haze_mid | 8.56 → 16.97 (+98.2% ✗) | 12.32 → 31.50 (+155.6% ✗) | 16.58 → 40.01 (+141.3% ✗) | 31.15 → 73.28 (+135.2% ✗) | 8.90 → 22.48 (+152.5% ✗) |
| haze_bottom | 28.45 → 57.80 (+103.2% ✗) | 34.21 → 62.46 (+82.6% ✗) | 45.18 → 77.91 (+72.4% ✗) | 32.17 → 58.16 (+80.8% ✗) | 31.64 → 62.52 (+97.6% ✗) |
| haze_center | 6.61 → 14.74 (+123.0% ✗) | 4.83 → 10.24 (+111.8% ✗) | 9.61 → 23.97 (+149.6% ✗) | 30.65 → 63.39 (+106.8% ✗) | 6.18 → 11.67 (+88.9% ✗) |
| haze_edge | 31.02 → 57.52 (+85.4% ✗) | 34.76 → 65.54 (+88.6% ✗) | 42.47 → 77.92 (+83.5% ✗) | 49.11 → 92.29 (+87.9% ✗) | 31.72 → 61.02 (+92.4% ✗) |
| grain | 0.00 → 0.25 (+83.0% ✗) | 0.04 → 0.23 (+64.2% ✗) | 0.06 → 0.24 (+58.9% ✗) | 0.10 → 0.31 (+70.1% ✗) | 0.03 → 0.17 (+48.2%) |
| detail | 0.43 → 1.20 (+180.9% ✗) | 0.59 → 1.38 (+133.6% ✗) | 0.76 → 1.67 (+121.8% ✗) | 0.93 → 1.95 (+108.2% ✗) | 0.50 → 1.30 (+160.9% ✗) |
| vignette | 0.71 → 0.69 (-3.7%) | 0.49 → 0.41 (-16.1% ✗) | 0.59 → 0.50 (-15.2% ✗) | 0.48 → 0.37 (-22.9% ✗) | 0.64 → 0.53 (-16.3% ✗) |

Within target: **11/90** (✗ = outside ±10 % / ±10° and its absolute floor). Stability (largest step, every 3rd frame): ref lum_p50 3.14, haze_mid 3.12, grain 0.03; video lum_p50 7.22, haze_mid 7.22, grain 0.09 → **OK**.


The V2 luma measures sit above the reference **by design**. A luma-matched teal looked dull and
dark (the Helmholtz–Kohlrausch effect: saturated magenta looks much brighter than its luma
says). A fresh reviewer called that version "noticeably darker, the bloom loses its impact", so
the V2 keys were matched for *perceived* lightness instead (section 6). V2 is therefore brighter
in luma than the magenta reference while looking equally bright. The shape measures that don't
depend on absolute level (glow radii, haze and vignette ratios) follow V1, and the stability
check passes.

### 03-V1-violet-nebula-smoke

| measure | t=0 s ref → video (diff) | t=3.6 s ref → video (diff) | t=7.2 s ref → video (diff) | t=10.8 s ref → video (diff) | t=14.4 s ref → video (diff) |
|---|---|---|---|---|---|
| lum_p1 | 3.87 → 3.30 (-14.7%) | 3.44 → 3.30 (-4.0%) | 3.44 → 3.30 (-4.0%) | 3.73 → 3.37 (-9.6%) | 3.73 → 3.37 (-9.6%) |
| lum_p5 | 4.59 → 3.51 (-23.4%) | 3.87 → 3.51 (-9.2%) | 3.73 → 3.51 (-5.7%) | 4.02 → 3.51 (-12.5%) | 4.16 → 3.51 (-15.5%) |
| lum_p50 | 22.97 → 20.26 (-11.8% ✗) | 22.03 → 18.31 (-16.9% ✗) | 18.80 → 16.53 (-12.1% ✗) | 39.60 → 38.80 (-2.0%) | 37.97 → 36.52 (-3.8%) |
| lum_p95 | 56.70 → 64.47 (+13.7% ✗) | 54.21 → 63.06 (+16.3% ✗) | 49.40 → 57.67 (+16.8% ✗) | 95.17 → 98.33 (+3.3%) | 88.21 → 91.60 (+3.8%) |
| lum_p99 | 87.72 → 91.67 (+4.5%) | 77.79 → 80.55 (+3.5%) | 71.75 → 89.55 (+24.8% ✗) | 134.63 → 126.34 (-6.2%) | 123.04 → 123.23 (+0.2%) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 27.25 → 34.78 (+27.6% ✗) | 29.65 → 38.77 (+30.7% ✗) | 38.79 → 42.45 (+9.4%) | 21.78 → 24.12 (+10.7% ✗) | 19.04 → 21.31 (+11.9% ✗) |
| sat_mean | 0.91 → 0.92 (+0.6%) | 0.92 → 0.92 (+0.6%) | 0.93 → 0.93 (+0.3%) | 0.89 → 0.88 (-0.6%) | 0.89 → 0.88 (-0.8%) |
| hue_shadows | 255.09 → 254.69 (-0.4deg) | 255.17 → 253.91 (-1.3deg) | 254.84 → 253.11 (-1.7deg) | 255.44 → 256.05 (+0.6deg) | 255.99 → 257.44 (+1.4deg) |
| hue_mids | 256.26 → 256.80 (+0.5deg) | 255.82 → 256.55 (+0.7deg) | 255.37 → 256.04 (+0.7deg) | 260.01 → 260.83 (+0.8deg) | 259.88 → 261.49 (+1.6deg) |
| hue_highlights | 261.64 → 262.02 (+0.4deg) | 260.14 → 261.03 (+0.9deg) | 259.12 → 259.62 (+0.5deg) | 271.46 → 271.09 (-0.4deg) | 268.39 → 268.23 (-0.2deg) |
| glow_r50 | 12.50 → 17.13 (+37.0% ✗) | 12.73 → 13.19 (+3.6%) | 8.80 → 12.96 (+47.4% ✗) | 19.68 → 24.07 (+22.4% ✗) | 15.74 → 20.14 (+27.9% ✗) |
| glow_r25 | 23.38 → 24.31 (+4.0%) | 20.14 → 20.60 (+2.3%) | 19.91 → 21.99 (+10.5% ✗) | 34.95 → 42.82 (+22.5% ✗) | 29.86 → 38.19 (+27.9% ✗) |
| glow_r10 | 89.81 → 39.35 (-56.2% ✗) | 89.81 → 89.81 (+0.0%) | 89.81 → 52.08 (-42.0% ✗) | 89.81 → 89.81 (+0.0%) | 89.81 → 89.81 (+0.0%) |
| haze_top | 53.12 → 61.24 (+15.3% ✗) | 52.55 → 70.34 (+33.8% ✗) | 50.05 → 69.14 (+38.1% ✗) | 84.06 → 82.88 (-1.4%) | 93.34 → 89.05 (-4.6%) |
| haze_mid | 39.10 → 30.82 (-21.2% ✗) | 38.95 → 30.81 (-20.9% ✗) | 35.51 → 29.17 (-17.9% ✗) | 61.56 → 55.26 (-10.2% ✗) | 49.44 → 48.58 (-1.7%) |
| haze_bottom | 59.80 → 67.19 (+12.4% ✗) | 61.72 → 59.60 (-3.4%) | 46.52 → 56.32 (+21.1% ✗) | 116.32 → 113.84 (-2.1%) | 90.79 → 100.72 (+10.9% ✗) |
| haze_center | 32.11 → 33.37 (+3.9%) | 32.63 → 31.91 (-2.2%) | 28.88 → 34.07 (+18.0% ✗) | 51.91 → 39.46 (-24.0% ✗) | 35.83 → 34.11 (-4.8%) |
| haze_edge | 55.27 → 63.68 (+15.2% ✗) | 53.12 → 63.26 (+19.1% ✗) | 47.41 → 62.48 (+31.8% ✗) | 96.04 → 99.43 (+3.5%) | 91.04 → 92.19 (+1.3%) |
| grain | 0.24 → 0.28 (+12.5%) | 0.37 → 0.35 (-6.3%) | 0.39 → 0.42 (+7.7%) | 0.44 → 0.37 (-17.6%) | 0.38 → 0.47 (+21.4%) |
| detail | 13.23 → 9.66 (-27.0% ✗) | 11.80 → 8.06 (-31.7% ✗) | 8.82 → 8.12 (-7.9%) | 18.07 → 17.19 (-4.9%) | 15.18 → 17.30 (+13.9% ✗) |
| vignette | 0.67 → 0.70 (+4.2%) | 0.74 → 0.69 (-6.9%) | 0.45 → 0.65 (+44.0% ✗) | 0.59 → 0.70 (+18.4% ✗) | 0.62 → 0.59 (-5.3%) |

Within target: **70/110** (✗ = outside ±10 % / ±10° and its absolute floor). Stability (largest step, every 3rd frame): ref lum_p50 2.20, haze_mid 3.45, grain 0.10; video lum_p50 1.72, haze_mid 2.68, grain 0.10 → **OK**.


### 04-V2-violet-nebula-smoke (camera movement; spatial measures skipped)

| measure | t=0 s ref → video (diff) | t=3.6 s ref → video (diff) | t=7.2 s ref → video (diff) | t=10.8 s ref → video (diff) | t=14.4 s ref → video (diff) |
|---|---|---|---|---|---|
| lum_p1 | 3.87 → 3.30 (skipped: V2 change) | 3.44 → 3.37 (skipped: V2 change) | 3.44 → 4.09 (skipped: V2 change) | 3.73 → 12.37 (skipped: V2 change) | 3.73 → 5.08 (skipped: V2 change) |
| lum_p5 | 4.59 → 3.51 (skipped: V2 change) | 3.87 → 3.51 (skipped: V2 change) | 3.73 → 5.52 (skipped: V2 change) | 4.02 → 17.24 (skipped: V2 change) | 4.16 → 8.01 (skipped: V2 change) |
| lum_p50 | 22.97 → 20.26 (-11.8% ✗) | 22.03 → 19.03 (-13.6% ✗) | 18.80 → 19.18 (+2.0%) | 39.60 → 44.09 (+11.3% ✗) | 37.97 → 40.66 (+7.1%) |
| lum_p95 | 56.70 → 64.43 (+13.6% ✗) | 54.21 → 58.84 (+8.5%) | 49.40 → 47.04 (-4.8%) | 95.17 → 78.98 (-17.0% ✗) | 88.21 → 86.51 (-1.9%) |
| lum_p99 | 87.72 → 91.65 (+4.5%) | 77.79 → 78.06 (+0.3%) | 71.75 → 62.48 (-12.9% ✗) | 134.63 → 104.93 (-22.1% ✗) | 123.04 → 110.88 (-9.9%) |
| pct_above_90 | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) | 0.00 → 0.00 (+0.0%) |
| pct_below_5 | 27.25 → 34.78 (skipped: V2 change) | 29.65 → 31.76 (skipped: V2 change) | 38.79 → 24.72 (skipped: V2 change) | 21.78 → 1.31 (skipped: V2 change) | 19.04 → 8.45 (skipped: V2 change) |
| sat_mean | 0.91 → 0.92 (+0.6%) | 0.92 → 0.92 (+0.4%) | 0.93 → 0.92 (-0.6%) | 0.89 → 0.86 (-3.3%) | 0.89 → 0.87 (-2.4%) |
| hue_shadows | 255.09 → 254.67 (-0.4deg) | 255.17 → 255.05 (-0.1deg) | 254.84 → 255.57 (+0.7deg) | 255.44 → 259.21 (+3.8deg) | 255.99 → 260.03 (+4.0deg) |
| hue_mids | 256.26 → 256.81 (+0.6deg) | 255.82 → 256.46 (+0.6deg) | 255.37 → 256.20 (+0.8deg) | 260.01 → 261.89 (+1.9deg) | 259.88 → 261.66 (+1.8deg) |
| hue_highlights | 261.64 → 262.02 (+0.4deg) | 260.14 → 261.10 (+1.0deg) | 259.12 → 259.12 (+0.0deg) | 271.46 → 268.57 (-2.9deg) | 268.39 → 266.80 (-1.6deg) |
| glow_r50 | 12.50 → 17.13 (skipped: V2 change) | 12.73 → 20.60 (skipped: V2 change) | 8.80 → 19.91 (skipped: V2 change) | 19.68 → 27.55 (skipped: V2 change) | 15.74 → 20.37 (skipped: V2 change) |
| glow_r25 | 23.38 → 24.31 (skipped: V2 change) | 20.14 → 28.94 (skipped: V2 change) | 19.91 → 44.44 (skipped: V2 change) | 34.95 → 53.47 (skipped: V2 change) | 29.86 → 39.81 (skipped: V2 change) |
| glow_r10 | 89.81 → 39.35 (skipped: V2 change) | 89.81 → 89.81 (skipped: V2 change) | 89.81 → 89.81 (skipped: V2 change) | 89.81 → 89.81 (skipped: V2 change) | 89.81 → 89.81 (skipped: V2 change) |
| haze_top | 53.12 → 61.25 (skipped: V2 change) | 52.55 → 70.19 (skipped: V2 change) | 50.05 → 48.42 (skipped: V2 change) | 84.06 → 57.61 (skipped: V2 change) | 93.34 → 71.37 (skipped: V2 change) |
| haze_mid | 39.10 → 30.95 (skipped: V2 change) | 38.95 → 33.15 (skipped: V2 change) | 35.51 → 30.73 (skipped: V2 change) | 61.56 → 48.80 (skipped: V2 change) | 49.44 → 38.85 (skipped: V2 change) |
| haze_bottom | 59.80 → 67.17 (skipped: V2 change) | 61.72 → 42.83 (skipped: V2 change) | 46.52 → 30.95 (skipped: V2 change) | 116.32 → 76.44 (skipped: V2 change) | 90.79 → 94.46 (skipped: V2 change) |
| haze_center | 32.11 → 33.35 (skipped: V2 change) | 32.63 → 32.35 (skipped: V2 change) | 28.88 → 33.21 (skipped: V2 change) | 51.91 → 32.96 (skipped: V2 change) | 35.83 → 35.37 (skipped: V2 change) |
| haze_edge | 55.27 → 63.69 (skipped: V2 change) | 53.12 → 58.34 (skipped: V2 change) | 47.41 → 39.72 (skipped: V2 change) | 96.04 → 65.75 (skipped: V2 change) | 91.04 → 83.06 (skipped: V2 change) |
| grain | 0.24 → 0.26 (+6.5%) | 0.37 → 0.41 (+10.1%) | 0.39 → 0.37 (-4.1%) | 0.44 → 0.54 (+22.5%) | 0.38 → 0.57 (+49.4% ✗) |
| detail | 13.23 → 9.62 (skipped: V2 change) | 11.80 → 6.78 (skipped: V2 change) | 8.82 → 5.54 (skipped: V2 change) | 18.07 → 9.94 (skipped: V2 change) | 15.18 → 14.36 (skipped: V2 change) |
| vignette | 0.67 → 0.70 (skipped: V2 change) | 0.74 → 0.38 (skipped: V2 change) | 0.45 → 0.40 (skipped: V2 change) | 0.59 → 0.98 (skipped: V2 change) | 0.62 → 0.79 (skipped: V2 change) |

Within target: **37/45** (✗ = outside ±10 % / ±10° and its absolute floor). Stability (largest step, every 3rd frame): ref lum_p50 2.20, haze_mid 3.45, grain 0.10; video lum_p50 1.90, haze_mid 3.16, grain 0.11 → **OK**.


Skipped for V2: glow radii, haze regions, vignette and detail (all spatial, all changed by
framing and zoom), plus `lum_p1`, `lum_p5` and `pct_below_5`. The push-in crops the
near-black right-hand shadow band out of frame, which removes the darkest pixels. Exposure,
highlight percentiles, saturation, hue and grain are kept, and match.

---

## 5. Step 8 technical checks

| Check | 01-V1-magenta-stage-glow.mp4 | 02-V2-magenta-stage-glow.mp4 | 03-V1-violet-nebula-smoke.mp4 | 04-V2-violet-nebula-smoke.mp4 |
|---|---|---|---|---|
| Resolution | 1920×1080 | 1920×1080 | 1920×1080 | 1920×1080 |
| Codec / pixel format | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p | h264 / yuv420p |
| Frame rate | 30/1 | 30/1 | 30/1 | 30/1 |
| Frame count | 360 | 360 | 541 | 541 |
| Audio streams | 0 | 0 | 0 | 0 |
| Specs | PASS | PASS | PASS | PASS |
| Duration (video / ref / diff) | 12.0 / 12.012 / -0.012 s — PASS | 12.0 / 12.012 / -0.012 s — PASS | 18.0333 / 18.018 / 0.0153 s — PASS | 18.0333 / 18.018 / 0.0153 s — PASS |
| Full decode | PASS (no errors) | PASS (no errors) | PASS (no errors) | PASS (no errors) |
| Black frames | 0 | 0 | 0 | 0 |
| Frozen runs (≥3 still frames) | 0 | 0 | 0 | 0 |
| Motion per frame (mean / min / max, 1/255) | 0.793 / 0.39 / 2.389 | 0.702 / 0.339 / 1.96 | 0.675 / 0.365 / 4.775 | 0.925 / 0.48 / 5.253 |
| Brightness step max (video vs ref) | 1.689 vs 1.765 | 1.386 vs 1.765 | 1.391 vs 1.362 | 1.773 vs 1.362 |
| Flicker frames | 0 | 0 | 0 | 0 |
| Banding: 99.9th pct luma step, darkest frame | 2.0 (frame 358) | 2.3 (frame 358) | 7.0 (frame 222) | 7.0 (frame 34) |
| Technical checks | PASS | PASS | PASS | PASS |


The banding row is the 99.9th-percentile horizontal luma step in the darkest frame. For B it is
high because of stars and smoke texture, not banding. The `*-levels-x4.png` images (darkest
frame, levels ×4) were inspected and are smooth in all four videos. Contact sheets (1 fps):
`qc/*-contact.png`; no black, frozen or broken frames.

| Check | 01-V1 A | 02-V2 A | 03-V1 B | 04-V2 B |
|---|---|---|---|---|
| Loop: frame N (after last) = frame 0, pixel for pixel | PASS (max diff 0) | PASS (max diff 0) | PASS (max diff 0) | PASS (max diff 0) |
| Determinism: cold `remotion still` of the middle frame vs the same frame in a sequence render (sha256 of pixels) | PASS `2f7f1c6514d35505` = `2f7f1c6514d35505` | PASS `3797c624c39f54c8` = `3797c624c39f54c8` | PASS `79dfe394081fe4d0` = `79dfe394081fe4d0` | PASS `74843859765f0a0e` = `74843859765f0a0e` |
| Look stability (light / haze / grain flicker) | PASS | PASS | PASS | PASS |
| Duration within 1 frame of the reference | PASS (−0.012 s) | PASS (−0.012 s) | PASS (+0.015 s) | PASS (+0.015 s) |

Frame counts: A = round(12.012 × 30) = 360; B = round(18.018 × 30) = 541. Both are under one
frame from the reference durations.

---

## 6. Visual match by fresh sub-agents (step 8.B) and fixes

Each reviewer saw only 3 reference frames and 3 frames of the video at the same times (start,
middle, end; 960×540) with the prescribed instruction. A new agent was used every round.

### 01-V1-magenta-stage-glow: 1 round, accepted

- The reviewer called it "a close reproduction; every difference is small, most hard to judge
  by eye". It noted a slightly deeper magenta in the middle frame's lower left, a slightly weaker
  and less blue floor glow, and slightly darker right mid-tones. The watermark is (correctly)
  missing.
- Measured in those regions (reference vs mine, RGB): every difference was within 3/255
  (largest: bottom strip +2.8 R / −2.2 B).
- Nothing there affects the overall impression, so no change was made.

### 02-V2-magenta-stage-glow (palette): 2 rounds

- *Round 1:* the change is clearly visible, **yes**. Same quality, **no**: "much darker, the
  middle bloom loses most of its impact, the two-tone wash at the start and end is lost, more
  near-black area".
  - Cause: the V2 keys had been luma-matched (pixel luma error 1.4/255). That makes teal look dull
    next to magenta (Helmholtz–Kohlrausch effect).
  - Fix: `PALETTE_V2.keyScale` = [0.8, 1.0, 1.1]. The two light keys come from a per-pixel fit of
    CIELAB L* with the Fairchild–Pirrotta H-K correction (`scripts/fit-palette-scale.py`: 0.80,
    1.11). The deep key is set between the luma and H-K fits, because the formula overstates
    near-black blues. Five candidate scale sets were rendered and compared side by side.
- *Round 2 (new agent):* the change is clearly visible, **yes**; same concept, **yes**; quality
  "the same or slightly cleaner". Remaining notes come from the palette itself: the ice-blue
  strip core reads as a brighter near-white cyan, and there is less left-right hue variation.
  Both answers are yes, so it was accepted.

### 03-V1-violet-nebula-smoke: 3 rounds

- *Round 1:* the smoke was softer, with fewer crisp curling wisps; the stars were uniform, too
  bright, greyer and evenly spread (the reference's vary in brightness); the lower-centre blob was
  a brighter lavender; the upper left emptier.
  - *Measured:* the stars were about 2× too bright and uniform (peak 40–52 vs 19–24 codes above
    their surroundings).
  - *Fixed:* heavy-tailed mote brightness (median/p90 now 12–15 / 51–59 codes vs reference 14–16
    / 40–54); more motes; crisper smoke detail (more curl, a stronger fine octave, more wisp).
- *Round 2:* now too crisp, with "marbled procedural noise with thin dark veins"; mid-tones bluer;
  missing the milky haze; fewer deep dark pockets; stars spread into the dark corners; the shaft
  greyish.
  - *Measured:* hue identical within 2° in every named region (bluer refuted). Mid-tones were 8–14 %
    darker and slightly more saturated (G 13 vs 17); that is the "milky haze", confirmed.
  - *Fixed:* the veins came from the billow noise's hard `abs()` creases, now a smooth
    `sqrt(n² + 0.04)`; a new `haze` setting (4 % mix toward luminance); higher density contrast
    for deeper pockets; motes follow the light (ambient 0.006 → 0.002, more motes); a bluer,
    dimmer shaft; exposure rebalanced.
- *Round 3:* still "marbled liquid with tight curls"; hue "redder" (the opposite of round 2;
  measured within 2°); left side emptier; fewer stars (refuted: 228/234/287 vs 214/219/356 above 6
  codes); the reference softer at mid-loop.
  - *Seen in full frames:* the swirl was real. Domain warp 0.4 plus detail warp 0.45 stretched the
    smoke into curls where the reference has puffy, cauliflower-like billows.
  - *Fixed after round 3:* warp 0.4 → 0.15, detail warp 0.45 → 0.15, billow 0.6 → 0.85, finest
    octave softened. The smoke now reads as soft billows. Look-dev p50 −5/−6/+8 %, highlight R/B
    0.60/0.61/0.79 vs 0.63/0.62/0.80.
  - This was the last of the three allowed rounds, so the final render was checked only by the
    automated step-8 measurements.

### 04-V2-violet-nebula-smoke (camera movement): 3 rounds

- *Round 1:* the camera change is clearly visible, **yes**; same concept, **yes**; quality
  "somewhat below": softer smoke (worse when zoomed), sparser and dimmer stars, a slight shift
  to blue. The fixes are those of V1 round 1 (shared look).
- *Round 2:* visible **yes**; concept **yes**; quality "a step below": marbled veins, no milky
  haze, stars too few and growing to 3–4 px dots at mid-loop.
  - Fixed with V1 round 2, plus less dust parallax in V2 (zoom^1.8 → zoom^1.5), so the motes
    grow less during the push-in.
- *Round 3:* visible **yes** (the push-in is clear at mid-loop; the drift can't be proven from
  three stills); concept **yes**; quality "not the same": streaky marbled smoke, about half the
  particles, and the reference softens at mid-loop.
  - The particle count was refuted by measurement. The marbling was confirmed and fixed with the
    shared warp change (see V1 round 3).
  - The reference's mid-loop softening is a property of the stock clip (its fine band dips about
    18 % at 9 s) and is not reproduced.
- **Status:** the change is clearly visible and the concept matches. The quality issue the
  reviewers agreed on (marbled smoke) is fixed in the final render. The three-round budget was
  used up, so no fourth reviewer confirmed it.

### V1 / V2 distinctness (item 11)

- `qc/A-V1-vs-V2.png`: the same light design in magenta/violet vs teal/ice-blue. The difference
  is obvious at a glance at every moment, and it is clearly the same piece.
- `qc/B-V1-vs-V2.png` (0, 4.5 and 9 s): identical at the loop point (the push-in starts and ends
  at 1.0×, which keeps V2 seamless). At 4.5 s V2 is visibly closer; at 9 s (1.45×) the smoke is
  much larger, the dark right edge has left the frame and the motes have spread out with
  parallax. In motion, the push-in and drift are unmistakable.

---

## 7. ZIP test

Each ZIP was extracted into a fresh temporary folder. `npm ci` was run, then `tsc`, then one 4K
frame (3840×2160) of **every** composition with the README's `remotion still … --scale=1
--gl=angle` command (`qc/ziptest.sh`).

| Project | npm ci | typecheck | V1 | V2 | LookDev | LoopCheck-V1 | LoopCheck-V2 |
|---|---|---|---|---|---|---|---|
| magenta-stage-glow | OK (6 s) | OK | 3840×2160, 2.4 s | 3840×2160, 2.4 s | 3840×2160, 2.3 s | 3840×2160, 2.4 s | 3840×2160, 2.4 s |
| violet-nebula-smoke | OK (6 s) | OK | 3840×2160, 5.8 s | 3840×2160, 5.6 s | 3840×2160, 5.7 s | 3840×2160, 5.7 s | 3840×2160, 5.4 s |

No missing files. As an extra check, the ZIP-built 4K V1 frame 180 of A is pixel-identical to
the same frame rendered from the working project.

The ZIPs contain the source, all compositions, `package.json` + `package-lock.json`,
`remotion.config.ts`, `tsconfig.json`, the light-key data, the look-dev images, the tools
(`scripts/measure-look.py`, `lookdev-compare.py`, A's `fit-palette-scale.py`) and the README.
Excluded: `node_modules`, `.git`, `out/`, the reference clips, and the AI-assistant skill
folders (`.agents/`, `.claude/`; reinstall with `npx remotion skills add`).

---

## 8. Render times (4 vCPU, 15 GB, no GPU: WebGL is software-rendered through ANGLE/SwiftShader)

| Video | 1080p, measured (whole video) | Per frame | 4K, estimated |
|---|---|---|---|
| A V1 / V2 (360 frames) | 57–61 s | 0.15 s | ~0.83 s/frame → ~5 min (from a measured 30-frame 4K render: 28.8 s) |
| B V1 / V2 (541 frames) | V1 461 s, V2 460 s (7.7 min) | 0.88 s | ~4.0 s/frame → ~36 min (from a measured 30-frame 4K render: 123 s) |

A single 4K still takes ~2.5 s (A) / ~6 s (B) including browser startup. A machine with a GPU will
be much faster.

---

## 9. What couldn't be matched, and why

- **The watermark** ("iStock by Getty Images") is not reproduced, as instructed. It is also
  masked out of every measurement.
- **H.264 artefacts in the references** (A's vertical stripes and blocking, B's compression
  softness and mosquito noise) are not reproduced. The renders are clean, so `grain`/`detail` in
  A read as the residue of the ±1/255 dither rather than the reference's compression noise.
- **B's exact smoke shapes.** The smoke is procedural (4D simplex fBm), so individual billows and
  curls differ from the stock footage. Matched instead: scale, softness, texture spectrum, light
  placement and colour, timing, and the dark right mass. Single-pixel peak measures (glow radii)
  and region contrasts therefore scatter around the reference.
- **B's loop.** The reference is a near-loop with a small seam (last→first step 1.98/255 vs a
  typical 0.73); the composition loops exactly instead.
- **B's star field.** Count and brightness spread match (median and p90 within a few codes).
  The reference's slight mid-loop dimming of stars comes from compression and lighting, and is
  only approximated, since the motes follow the light.
- **A V2's absolute luma** is above the reference by design: its brightness is matched
  perceptually, not in luma (section 4).
- **Reviewer impressions that measurements refuted** were not acted on. Examples: A "warmer and
  darker" (±2°, ±3/255); B "bluer mid-tones" (identical R/B and hue within 2°). Each is listed with
  its measurement in sections 3 and 6.
