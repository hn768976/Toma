# QC report: two references → 4 videos (Remotion)

| # | File | Composition | Project |
|---|---|---|---|
| 1 | `01-V1-neon-coming-soon.mp4` | `V1-neon-coming-soon` | `neon-coming-soon-project.zip` |
| 2 | `02-V2-neon-coming-soon.mp4` | `V2-neon-coming-soon` (palette: amber/red neon) | 〃 |
| 3 | `03-V1-satin-folds.mp4` | `V1-satin-folds` | `satin-folds-project.zip` |
| 4 | `04-V2-satin-folds.mp4` | `V2-satin-folds` (camera movement: push-in + tilt + bank) | 〃 |

**Specs:**
- Compositions are 3840×2160 at 30 fps.
- Deliveries are rendered at `--scale=0.5` → 1920×1080, H.264, CRF 16, yuv420p, no audio, with `--gl=angle`.
- Render command per the brief: `npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.

**Tools used:**
- Remotion 4.0.548 (`npx create-video@latest`, `npx remotion skills add`), React 19.3.1. All dependencies are pinned to exact versions.
- WebGL 2 shaders plus Canvas 2D for the text layer. No WebGPU, no MCP servers, no AI generators, no stock footage.

**Environment note:** Remotion's browser download host is blocked in this sandbox. Renders therefore use the pre-installed Chrome headless shell via `REMOTION_BROWSER_EXECUTABLE`; `remotion.config.ts` uses it only when the variable is set. ANGLE runs on CPU (SwiftShader) here, so render times are CPU times.


## 1. Step 2 analysis (reported before building)

### Reference A: `neon-coming-soon` (file 826a080c-1038547460.mp4)

| Item | Value |
|---|---|
| Source | 596×336, 29.97 fps, H.264, no audio |
| Duration (ffprobe) | 11.544867 s |
| Frames at 30 fps | round(11.544867 × 30) = **346**, i.e. 11.5333 s. The difference is 0.0115 s, or 0.35 of a frame (< 1 frame ✓) |
| 2D / 3D | **2D**: a flat title card with no parallax. The only "camera" is a slow uniform scale (push-in). |
| Loops? | **No**: it starts and ends on black, and first frame ≠ last frame in content. |

**Elements:**
- The words "COMING SOON" in a condensed sans-serif. Each letter is drawn as a **double outline**: a bright tube stroke with a hot core, around a darker, cloudy "glass" fill.
- About 0.64 of the frame wide, centred at y = 0.50.
- Soft cyan bloom and an oval haze around the text.
- Two blue **anamorphic lens flares** (horizontal streaks with hot spots) on the left and right edges of the word.
- Faint dust motes in the glow.
- Watermark text: ignored (excluded box 0.2,0.55 – 0.8,0.77).

**Colours (sampled, sRGB):**

| Part | Hex |
|---|---|
| core | `#adffff` |
| tube | `#76dff9` |
| glass | `#3d87a7` |
| haze | `#0e1924` |
| background | `#010002` → `#04060a` / `#060a11` in the haze |

The background is *not* pure black while the haze is on (lifted navy). It is effectively black (≤ 2/255) in the lead-in and tail, and we keep those frames at pure 0.

**Motion beats:**

| Time | Beat |
|---|---|
| 0 – 1.12 s | black |
| 1.12 – 3.0 s | flicker reveal: letters stutter on in fragments, smoky and partly lit |
| 2.45 – 2.85 s | flares and haze switch on |
| 3 – 9.3 s | steady glow with a slow push-in, scale ≈ 1 + 0.0094·(t − 3) |
| throughout | flare hot spots drift: left x 0.235, y 0.44 → 0.53; right x 0.75, y 0.56 → 0.49 |
| 8.75 – 9.55 s | flares fade |
| 9.3 – 10.6 s | outro: letters dissolve with blur from both ends towards the centre. Measured half-width 0.327 @ 9.34 s, 0.285 @ 9.68, 0.176 @ 10.0, 0.038 @ 10.34 |
| 10.6 – 11.54 s | black |

**Light, atmosphere, texture (measure-look.py, 5 frames: 1.5, 3, 6, 9, 10.5 s):**
- At 6 s: p50 0.035, p95 0.64, 1.0 % of pixels above 90 %, mean saturation 0.62, highlight hue 199°.
- The glow falls off over ~0.1 W.
- Strong compression noise but almost no film grain.
- The full table is in §3.

**Technology:**
- Canvas 2D draws the text as channel-coded masks: R = tube, G = glass, B = core. Font: Bebas Neue (OFL).
- WebGL 2 then runs:
  1. emission at half-float;
  2. a 7-level dual-filter bloom;
  3. a final pass with anamorphic flares, haze, a filmic tone map, grain and ±1/255 dither.
- Bloom, flares and smoky glass are image-space light effects, which is natural in shaders and impossible to get this soft in SVG. No 3D is needed.

**V2 choice: colour palette (amber/red neon).** The shot is a locked-off, centred 2D title. A camera angle or move would fight the flat typography and add nothing. Neon is defined by its colour, so a new palette is the clearest single change that keeps the concept.

**Assumptions:**
- The text is replaced by our own typeface: no brand fonts, original content.
- The flicker pattern is our own seeded pattern, not a frame-by-frame copy.

### Reference B: `satin-folds` (file c1cf7fcd-4046327217.mp4)

| Item | Value |
|---|---|
| Source | 898×506, 23.976 fps, H.264, no audio |
| Duration (ffprobe) | 15.015 s |
| Frames at 30 fps | round(15.015 × 30) = **450**, i.e. 15.000 s. The difference is 0.015 s, or 0.45 of a frame (< 1 frame ✓) |
| 2D / 3D | **3D look** (lit cloth folds), shot with a locked-off camera. Built as a 2.5D height field with a real 3D camera ray, so V2 can move the camera for real. |
| Loops? | **No**: first vs last frame differ (mean abs diff ≈ 30/255), and the light sweep happens once. The fold flow itself repeats every 10 s (0.6 folds/s). |

**Elements:**
- One sheet of satin with about 10–12 diagonal folds. They arc around the top-left and bend into right-leaning diagonals towards the bottom-right.
- The folds flow slowly towards the top-left at 0.60 folds/s.
- A soft travelling light passes along the bottom from right to left.
- Watermark: ignored (excluded box 0.3,0.57 – 0.7,0.72).

**Colours (sampled, sRGB):**

| Part | Hex |
|---|---|
| troughs | `#120038` |
| body | `#3b0d84` → `#773fc9` → `#a37adc` |
| highlights | `#e6cdf0` |
| top-left folds | blue tint |
| lit flanks | magenta/pink at the sweep peak |

**Motion beats:**

| Time | Beat |
|---|---|
| 0 – 15 s | steady fold flow |
| 4.1 s | the light sweep rises |
| 6.2 – 7.3 s | sweep peaks at the bottom, moving right to left |
| ~8.7 s | sweep has gone |

**Light, atmosphere, texture:**
- Very dark overall: p50 ≈ 0.042, 53 % of pixels below 5 % at 1 s.
- Highly saturated (mean saturation ≈ 0.9), hue 260–266°.
- Light pools on the lower-right flanks. No haze, little grain, soft satin highlights.
- Frames measured: 1, 4, 7, 10, 13 s.

**Technology:**
- One WebGL 2 fragment shader:
  - camera ray → plane;
  - fold height field from a polynomial fitted to crest lines traced on the reference;
  - anisotropic satin BRDF with a key, a cool fill and a travelling point light;
  - tone map, grain and dither.
- A shader gives exact control of the fold geometry and the light. Using a real camera ray means V2's camera move is true perspective.

**V2 choice: camera movement** (push-in + 30° tilt + bank). The cloth has real depth, and a moving camera shows it, with changing perspective and highlights. The violet is the shot's identity, so a palette change would weaken it.

**Assumptions:**
- The fold layout is approximated by a smooth field. Individual creases and small drapes are not copied one by one.
- 15.000 s instead of 15.015 s (frame-rounding, < 1 frame).

## 2. Look-dev (step 4A)


Look-dev was done in a `LookDev-<name>` composition that renders only the key moments. `scripts/lookdev.sh` renders it, takes the same moments from the reference and runs `scripts/compare.py`. That script builds a *reference | ours | difference ×4* sheet and prints a measure table. The target is ±10 % per measure (hue ±10°), with small absolute floors for measures near zero. All look settings are in `src/look.ts`. The sheets and tables below come from the **final** code.

| Project | Key moment | Why this moment | Within target | Sheet |
|---|---|---|---|---|
| neon-coming-soon | 2.0 s | Mid-reveal: flicker, partly lit letters | 16 / 22 | [`lookdev/neon-coming-soon-compare-2.0.png`](lookdev/neon-coming-soon-compare-2.0.png) |
| neon-coming-soon | 6.0 s | Steady glow with flares: bloom, haze, highlights | 17 / 24 | [`lookdev/neon-coming-soon-compare-6.0.png`](lookdev/neon-coming-soon-compare-6.0.png) |
| neon-coming-soon | 8.0 s | Late push-in, brightest flares | 18 / 24 | [`lookdev/neon-coming-soon-compare-8.0.png`](lookdev/neon-coming-soon-compare-8.0.png) |
| satin-folds | 1.0 s | Opening: key light only, no sweep | 18 / 24 | [`lookdev/satin-folds-compare-1.0.png`](lookdev/satin-folds-compare-1.0.png) |
| satin-folds | 7.0 s | Travelling light sweep at full strength | 15 / 24 | [`lookdev/satin-folds-compare-7.0.png`](lookdev/satin-folds-compare-7.0.png) |
| satin-folds | 10.0 s | After the sweep, folds settling | 16 / 24 | [`lookdev/satin-folds-compare-10.0.png`](lookdev/satin-folds-compare-10.0.png) |

The full measure tables are in the matching `lookdev/*.txt` files.

**Main remaining misses (final code):**
- **neon 2.0 s.** Saturation is 0.14 against 0.71 in the reference. Brightness matches (p95 0.28 vs 0.26, mean 0.035 vs 0.041). But at this frame our lit pixels are mostly the near-white tube cores, and the cyan glow around them is still faint, while the reference is already lit cyan. So the shadow and mid hue bands are empty (`nan`), and the top and border contrast is low. The flicker is our own pattern, not a frame-by-frame copy (see §8). From 3 s on, saturation is within target in the video look table (§3).
- **neon 6.0 s and 8.0 s.**
  - Highlights are hotter than the reference: p95 0.73 vs 0.64, and 1.7–1.8 % vs 1.0 % of pixels above 90 %.
  - The far glow (r50) is a little wider.
  - Grain and detail are lower. The reference's texture is H.264 compression noise.
- **satin, all moments.**
  - The top and middle thirds are more contrasty (+0.08 to +0.16).
  - The broad glow falloff (r50, r25) does not match: the reference has wider light pools.
  - Detail is lower: our cloth is smoother than the reference's fine weave and compression noise.
  - The vignette ratio differs.
- **satin 7.0 s.** The deepest shadows are slightly less dark (28 % vs 33 % of pixels below 5 %), and bottom contrast is lower.

The fresh sub-agent look checks for these sheets, with the fixes made after each round, are in §5a.


## 3. Look over time: reference vs each video (measure-look.py, 5 frames)

Each cell is *reference / ours*. ✓ means within target: ±10 % (hue ±10°, with absolute floors for near-zero measures, the same rule as `scripts/compare.py`). Our frames are taken from the delivered 1080p H.264 files and resized to the reference size. The watermark box is excluded. For V2, the measures that the V2 change affects are skipped. `nan` hue means the frame has no pixels in that band (black frame).


### 01-V1-neon-coming-soon

| measure | 1.5 s ref / ours | 3 s ref / ours | 6 s ref / ours | 9 s ref / ours | 10.5 s ref / ours | in target |
|---|---|---|---|---|---|---|
| p5 | 0.0000 / 0.0000 ✓ | 0.016 / 0.0079 ✗ | 0.018 / 0.0079 ✗ | 0.0056 / 0.0079 ✓ | 0.0000 / 0.0000 ✓ | 3/5 |
| p50 | 0.0039 / 0.0000 ✓ | 0.033 / 0.027 ✓ | 0.035 / 0.027 ✓ | 0.031 / 0.027 ✓ | 0.0014 / 0.0000 ✓ | 5/5 |
| p95 | 0.064 / 0.176 ✗ | 0.650 / 0.702 ✓ | 0.640 / 0.727 ✗ | 0.682 / 0.724 ✓ | 0.035 / 0.0000 ✗ | 2/5 |
| mean | 0.016 / 0.020 ✓ | 0.110 / 0.112 ✓ | 0.116 / 0.117 ✓ | 0.119 / 0.117 ✓ | 0.0080 / 0.0002 ✗ | 4/5 |
| pct_above_90 | 0 / 0 ✓ | 1 / 1 ✗ | 1 / 2 ✗ | 1 / 2 ✗ | 0 / 0 ✓ | 2/5 |
| pct_below_5 | 94 / 92 ✓ | 69 / 69 ✓ | 65 / 69 ✓ | 65 / 71 ✓ | 96 / 100 ✓ | 5/5 |
| mean_sat | 0.734 / 0.081 ✗ | 0.633 / 0.679 ✓ | 0.625 / 0.675 ✓ | 0.639 / 0.682 ✓ | 0.603 / 0.0062 ✗ | 3/5 |
| hue_shadows | 269 / nan ✗ | 227 / 230 ✓ | 224 / 230 ✓ | 233 / 230 ✓ | 271 / nan ✗ | 3/5 |
| hue_mids | 214 / nan ✗ | 218 / 222 ✓ | 219 / 222 ✓ | 221 / 222 ✓ | 282 / nan ✗ | 3/5 |
| hue_highs | 195 / 195 ✓ | 199 / 204 ✓ | 199 / 203 ✓ | 199 / 202 ✓ | 201 / 204 ✓ | 5/5 |
| glow_r25 | 0.017 / 0.062 ✗ | 0.146 / 0.092 ✗ | 0.092 / 0.099 ✓ | 0.099 / 0.107 ✓ | 0.094 / 0.0084 ✗ | 2/5 |
| glow_r10 | 0.044 / 0.156 ✗ | 0.191 / 0.158 ✗ | 0.171 / 0.174 ✓ | 0.178 / 0.178 ✓ | 0.129 / 0.025 ✗ | 2/5 |
| contrast_top | 0.025 / 0.0000 ✗ | 0.072 / 0.072 ✓ | 0.075 / 0.070 ✓ | 0.093 / 0.066 ✗ | 0.0039 / 0.0000 ✓ | 3/5 |
| contrast_mid | 0.138 / 0.330 ✗ | 0.811 / 0.862 ✓ | 0.840 / 0.875 ✓ | 0.848 / 0.869 ✓ | 0.151 / 0.0000 ✗ | 3/5 |
| contrast_bot | 0.0048 / 0.0000 ✓ | 0.037 / 0.037 ✓ | 0.046 / 0.033 ✓ | 0.054 / 0.033 ✗ | 0.0039 / 0.0000 ✓ | 4/5 |
| grain | 0.0011 / 0.0000 ✗ | 0.0002 / 0.0002 ✓ | 0.0002 / 0.0002 ✓ | 0.0005 / 0.0002 ✓ | 0.0012 / 0.0000 ✗ | 3/5 |
| detail_lapvar_e3 | 0.606 / 0.875 ✗ | 0.808 / 1.755 ✗ | 2.349 / 1.674 ✗ | 2.222 / 1.701 ✗ | 0.033 / 0.0079 ✓ | 1/5 |
| vignette_corner_over_center | 0.029 / 0.0000 ✓ | 0.025 / 0.011 ✓ | 0.029 / 0.011 ✓ | 0.0086 / 0.010 ✓ | 0.0077 / 0.0000 ✓ | 5/5 |

**Within target: 58/90 (64 %)**


### 02-V2-neon-coming-soon

| measure | 1.5 s ref / ours | 3 s ref / ours | 6 s ref / ours | 9 s ref / ours | 10.5 s ref / ours | in target |
|---|---|---|---|---|---|---|
| p5 | 0.0000 / 0.0000 ✓ | 0.016 / 0.0053 ✗ | 0.018 / 0.0053 ✗ | 0.0056 / 0.0053 ✓ | 0.0000 / 0.0000 ✓ | 3/5 |
| p50 | 0.0039 / 0.0000 ✓ | 0.033 / 0.020 ✗ | 0.035 / 0.023 ✗ | 0.031 / 0.016 ✗ | 0.0014 / 0.0000 ✓ | 2/5 |
| p95 | 0.064 / 0.172 ✗ | 0.650 / 0.719 ✗ | 0.640 / 0.744 ✗ | 0.682 / 0.744 ✓ | 0.035 / 0.0000 ✗ | 1/5 |
| mean | 0.016 / 0.020 ✓ | 0.110 / 0.110 ✓ | 0.116 / 0.114 ✓ | 0.119 / 0.115 ✓ | 0.0080 / 0.0002 ✗ | 4/5 |
| pct_above_90 | 0 / 0 ✓ | 1 / 2 ✗ | 1 / 2 ✗ | 1 / 2 ✗ | 0 / 0 ✓ | 2/5 |
| pct_below_5 | 94 / 92 ✓ | 69 / 71 ✓ | 65 / 70 ✓ | 65 / 71 ✓ | 96 / 100 ✓ | 5/5 |
| mean_sat | — | — | — | — | — | skipped (V2 change) |
| hue_shadows | — | — | — | — | — | skipped (V2 change) |
| hue_mids | — | — | — | — | — | skipped (V2 change) |
| hue_highs | — | — | — | — | — | skipped (V2 change) |
| glow_r25 | 0.017 / 0.062 ✗ | 0.146 / 0.086 ✗ | 0.092 / 0.101 ✓ | 0.099 / 0.107 ✓ | 0.094 / 0.010 ✗ | 2/5 |
| glow_r10 | 0.044 / 0.156 ✗ | 0.191 / 0.151 ✗ | 0.171 / 0.173 ✓ | 0.178 / 0.178 ✓ | 0.129 / 0.025 ✗ | 2/5 |
| contrast_top | 0.025 / 0.0000 ✗ | 0.072 / 0.065 ✓ | 0.075 / 0.064 ✓ | 0.093 / 0.060 ✗ | 0.0039 / 0.0000 ✓ | 3/5 |
| contrast_mid | 0.138 / 0.324 ✗ | 0.811 / 0.876 ✓ | 0.840 / 0.886 ✓ | 0.848 / 0.885 ✓ | 0.151 / 0.0000 ✗ | 3/5 |
| contrast_bot | 0.0048 / 0.0000 ✓ | 0.037 / 0.031 ✓ | 0.046 / 0.030 ✓ | 0.054 / 0.027 ✗ | 0.0039 / 0.0000 ✓ | 4/5 |
| grain | 0.0011 / 0.0000 ✗ | 0.0002 / 0.0004 ✓ | 0.0002 / 0.0004 ✓ | 0.0005 / 0.0004 ✓ | 0.0012 / 0.0000 ✗ | 3/5 |
| detail_lapvar_e3 | 0.606 / 0.888 ✗ | 0.808 / 1.791 ✗ | 2.349 / 1.700 ✗ | 2.222 / 1.746 ✗ | 0.033 / 0.0070 ✓ | 1/5 |
| vignette_corner_over_center | 0.029 / 0.0000 ✓ | 0.025 / 0.0085 ✓ | 0.029 / 0.0087 ✓ | 0.0086 / 0.0077 ✓ | 0.0077 / 0.0000 ✓ | 5/5 |

**Within target: 40/70 (57 %)**


### 03-V1-satin-folds

| measure | 1 s ref / ours | 4 s ref / ours | 7 s ref / ours | 10 s ref / ours | 13 s ref / ours | in target |
|---|---|---|---|---|---|---|
| p5 | 0.031 / 0.025 ✓ | 0.031 / 0.025 ✓ | 0.031 / 0.026 ✓ | 0.031 / 0.025 ✓ | 0.031 / 0.025 ✓ | 5/5 |
| p50 | 0.042 / 0.043 ✓ | 0.091 / 0.045 ✗ | 0.113 / 0.104 ✓ | 0.044 / 0.044 ✓ | 0.044 / 0.043 ✓ | 4/5 |
| p95 | 0.433 / 0.449 ✓ | 0.425 / 0.455 ✓ | 0.627 / 0.570 ✓ | 0.448 / 0.456 ✓ | 0.456 / 0.436 ✓ | 5/5 |
| mean | 0.113 / 0.109 ✓ | 0.125 / 0.116 ✓ | 0.196 / 0.178 ✓ | 0.117 / 0.111 ✓ | 0.119 / 0.108 ✓ | 5/5 |
| pct_above_90 | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 5/5 |
| pct_below_5 | 54 / 55 ✓ | 37 / 53 ✗ | 33 / 31 ✓ | 53 / 54 ✓ | 53 / 55 ✓ | 4/5 |
| mean_sat | 0.913 / 0.917 ✓ | 0.901 / 0.903 ✓ | 0.824 / 0.812 ✓ | 0.909 / 0.914 ✓ | 0.907 / 0.917 ✓ | 5/5 |
| hue_shadows | 259 / 257 ✓ | 261 / 257 ✓ | 263 / 259 ✓ | 259 / 257 ✓ | 260 / 257 ✓ | 5/5 |
| hue_mids | 266 / 259 ✓ | 262 / 259 ✓ | 267 / 263 ✓ | 266 / 259 ✓ | 266 / 259 ✓ | 5/5 |
| hue_highs | 264 / 264 ✓ | 265 / 265 ✓ | 272 / 271 ✓ | 264 / 264 ✓ | 264 / 264 ✓ | 5/5 |
| glow_r25 | 0.060 / 0.047 ✓ | 0.196 / 0.227 ✗ | 0.098 / 0.158 ✗ | 0.198 / 0.024 ✗ | 0.203 / 0.029 ✗ | 1/5 |
| glow_r10 | 0.282 / 0.282 ✓ | 0.282 / 0.282 ✓ | 0.282 / 0.282 ✓ | 0.282 / 0.282 ✓ | 0.282 / 0.282 ✓ | 5/5 |
| contrast_top | 0.216 / 0.349 ✗ | 0.205 / 0.359 ✗ | 0.374 / 0.383 ✓ | 0.204 / 0.357 ✗ | 0.205 / 0.354 ✗ | 1/5 |
| contrast_mid | 0.362 / 0.453 ✗ | 0.361 / 0.464 ✗ | 0.566 / 0.525 ✓ | 0.385 / 0.473 ✗ | 0.394 / 0.469 ✗ | 1/5 |
| contrast_bot | 0.471 / 0.440 ✓ | 0.473 / 0.439 ✓ | 0.747 / 0.654 ✗ | 0.495 / 0.432 ✗ | 0.503 / 0.387 ✗ | 2/5 |
| grain | 0.0002 / 0.0002 ✓ | 0.0004 / 0.0003 ✓ | 0.0009 / 0.0023 ✗ | 0.0001 / 0.0003 ✓ | 0.0001 / 0.0003 ✓ | 4/5 |
| detail_lapvar_e3 | 0.406 / 0.245 ✗ | 0.256 / 0.250 ✓ | 0.613 / 0.265 ✗ | 0.414 / 0.231 ✗ | 0.389 / 0.238 ✗ | 1/5 |
| vignette_corner_over_center | 0.843 / 0.715 ✗ | 1.022 / 0.825 ✗ | 0.651 / 0.393 ✗ | 0.735 / 1.001 ✗ | 0.764 / 0.900 ✗ | 0/5 |

**Within target: 63/90 (70 %)**


### 04-V2-satin-folds

| measure | 1 s ref / ours | 4 s ref / ours | 7 s ref / ours | 10 s ref / ours | 13 s ref / ours | in target |
|---|---|---|---|---|---|---|
| p5 | 0.031 / 0.025 ✓ | 0.031 / 0.025 ✓ | 0.031 / 0.027 ✓ | 0.031 / 0.026 ✓ | 0.031 / 0.027 ✓ | 5/5 |
| p50 | 0.042 / 0.039 ✓ | 0.091 / 0.045 ✗ | 0.113 / 0.111 ✓ | 0.044 / 0.063 ✗ | 0.044 / 0.072 ✗ | 2/5 |
| p95 | 0.433 / 0.435 ✓ | 0.425 / 0.457 ✓ | 0.627 / 0.593 ✓ | 0.448 / 0.514 ✗ | 0.456 / 0.513 ✗ | 3/5 |
| mean | 0.113 / 0.103 ✓ | 0.125 / 0.116 ✓ | 0.196 / 0.189 ✓ | 0.117 / 0.136 ✗ | 0.119 / 0.146 ✗ | 3/5 |
| pct_above_90 | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 5/5 |
| pct_below_5 | 54 / 57 ✓ | 37 / 53 ✗ | 33 / 29 ✗ | 53 / 44 ✗ | 53 / 40 ✗ | 1/5 |
| mean_sat | 0.913 / 0.923 ✓ | 0.901 / 0.903 ✓ | 0.824 / 0.805 ✓ | 0.909 / 0.881 ✓ | 0.907 / 0.866 ✓ | 5/5 |
| hue_shadows | 259 / 257 ✓ | 261 / 257 ✓ | 263 / 259 ✓ | 259 / 258 ✓ | 260 / 258 ✓ | 5/5 |
| hue_mids | 266 / 259 ✓ | 262 / 259 ✓ | 267 / 263 ✓ | 266 / 260 ✓ | 266 / 260 ✓ | 5/5 |
| hue_highs | 264 / 264 ✓ | 265 / 265 ✓ | 272 / 271 ✓ | 264 / 265 ✓ | 264 / 265 ✓ | 5/5 |
| glow_r25 | — | — | — | — | — | skipped (V2 change) |
| glow_r10 | — | — | — | — | — | skipped (V2 change) |
| contrast_top | — | — | — | — | — | skipped (V2 change) |
| contrast_mid | — | — | — | — | — | skipped (V2 change) |
| contrast_bot | — | — | — | — | — | skipped (V2 change) |
| grain | 0.0002 / 0.0002 ✓ | 0.0004 / 0.0003 ✓ | 0.0009 / 0.0020 ✗ | 0.0001 / 0.0005 ✓ | 0.0001 / 0.0007 ✓ | 4/5 |
| detail_lapvar_e3 | — | — | — | — | — | skipped (V2 change) |
| vignette_corner_over_center | — | — | — | — | — | skipped (V2 change) |

**Within target: 43/55 (78 %)**


## 4. Technical checks (step 8A)

| Check | 01-V1-neon-coming-soon | 02-V2-neon-coming-soon | 03-V1-satin-folds | 04-V2-satin-folds |
|---|---|---|---|---|
| Spec: 1920×1080, h264, yuv420p, 30/1, no audio | PASS: 1920×1080, h264, yuv420p, 30/1, audio streams 0 | PASS: 1920×1080, h264, yuv420p, 30/1, audio streams 0 | PASS: 1920×1080, h264, yuv420p, 30/1, audio streams 0 | PASS: 1920×1080, h264, yuv420p, 30/1, audio streams 0 |
| Frame count | PASS: 346 | PASS: 346 | PASS: 450 | PASS: 450 |
| Duration vs reference (< 1 frame = 0.0333 s) | PASS: 11.5333 s vs 11.5449 s (Δ 0.0115 s) | PASS: 11.5333 s vs 11.5449 s (Δ 0.0115 s) | PASS: 15.0 s vs 15.015 s (Δ 0.015 s) | PASS: 15.0 s vs 15.015 s (Δ 0.015 s) |
| Full decode (`ffmpeg -v error`) | PASS: no errors | PASS: no errors | PASS: no errors | PASS: no errors |
| Black frames (mean luma < 1 %) | PASS (intended): 0.0–1.233 s, 1.267–1.333 s, 10.4–11.533 s; ref: 0.0–1.168 s, 10.611–11.545 s | PASS (intended): 0.0–1.233 s, 1.267–1.333 s, 10.4–11.533 s; ref: 0.0–1.168 s, 10.611–11.545 s | PASS: none; ref: none | PASS: none; ref: none |
| Frozen runs (≥ 3 frames, Δ < 0.04 % at 160×90) | PASS (explained): 34 slow 3-frame runs in the steady glow; at full res every frame changes (≈11 % of pixels, max Δ 12 levels); see §4 note | PASS (explained): 35 slow 3-frame runs in the steady glow; at full res every frame changes (≈11 % of pixels, max Δ 12 levels); see §4 note | PASS: none | PASS: none |
| Flicker (Δ mean luma > 0.02 between frames) | PASS: 0 events (ref 0); max Δ 0.0111 | PASS: 0 events (ref 0); max Δ 0.0103 | PASS: 0 events (ref 0); max Δ 0.0034 | PASS: 0 events (ref 0); max Δ 0.0034 |
| Banding at ×4 levels | PASS: no level gaps (3.0 s: 0%, 6.0 s: 10%, 10.5 s: 0%); no visible contours in `qc/01-V1-neon-coming-soon-banding.png` | PASS: no level gaps (3.0 s: 0%, 6.0 s: 0%, 10.5 s: 0%); no visible contours in `qc/02-V2-neon-coming-soon-banding.png` | PASS: no level gaps (4.0 s: 0%, 7.0 s: 0%, 13.0 s: 0%); no visible contours in `qc/03-V1-satin-folds-banding.png` | PASS: no level gaps (4.0 s: 0%, 7.0 s: 0%, 13.0 s: 0%); no visible contours in `qc/04-V2-satin-folds-banding.png` |
| Loop check | N/A: the reference does not loop | N/A: the reference does not loop | N/A: the reference does not loop | N/A: the reference does not loop |
| Determinism: cold-start middle frame vs sequence render (byte compare) | PASS: cold=d1b94916f4bfdf4f sequence=d1b94916f4bfdf4f identical=True | PASS: cold=98d5e2f25d8de004 sequence=98d5e2f25d8de004 identical=True | PASS: cold=b0e9bd3328ae7cc8 sequence=b0e9bd3328ae7cc8 identical=True | PASS: cold=fee6d26713c36242 sequence=fee6d26713c36242 identical=True |
| Contact sheet | `qc/01-V1-neon-coming-soon-contact.png` | `qc/02-V2-neon-coming-soon-contact.png` | `qc/03-V1-satin-folds-contact.png` | `qc/04-V2-satin-folds-contact.png` |
| Render time 1080p (whole clip / per frame) | 763 s / 2.21 s | 806 s / 2.33 s | 2325 s / 5.17 s | 2639 s / 5.86 s |


**Notes on the checks:**
- **Black frames (neon):** the reference is black from 0 to 1.17 s and from 10.61 s to the end. Ours is black (mean luma < 1 %) from 0 to 1.33 s and from 10.40 s, 6 frames before the reference (the outro is timed to match its brightness from 9.3 to 10.3 s; see §8). The first fragments light at 1.17 s, but they stay below the 1 % threshold until 1.33 s. The reference's black floor is lifted by compression and the watermark, so it crosses the threshold earlier. The mean-brightness curve matches within about 15 % from 1.4 s on.
- **Frozen runs (neon):** the slow push-in (0.94 %/s) moves less than 0.04 % mean luma per frame at 160×90. At full resolution every frame differs from the next: about 11 % of pixels change, by up to 12 levels. The motion is slow, not frozen, and it is as slow as the reference's push-in.
- **Banding:** ±1/255 triangular dither is applied in the shader, except on pure black. After H.264 at CRF 16, the ×4 level images show no hard contours. The neon haze shows only very faint soft steps far out in the glow. Long flat runs are the uniform background or the trough colour, not stepped gradients.
- **Determinism:** a single frame rendered from a cold start (`remotion still`) is byte-identical to the same frame rendered inside a sequence (`remotion render --sequence`), compared as RGBA pixel bytes. The delivered H.264 files can't be compared byte for byte, because encoding is lossy and depends on context.
- **V2 measures:**
  - neon V2 skips saturation and hue (the palette is the change).
  - satin V2 skips glow, per-third contrast, detail and vignette, because the camera move changes framing and scale. Its later frames are brighter than the reference because the push-in frames the lit lower-right.


## 5. Sub-agent reviews and fixes

Each review used a **new** sub-agent. Each one got only the images and a fixed instruction, with no history and none of our numbers.

### 5a. Look-dev checks (step 4A): lighting, atmosphere and texture only, 3 image pairs

**neon-coming-soon** (moments 2.0 / 6.0 / 8.0 s):

Three rounds were run. Their notes are combined below (per-round wording was not kept):

| Rounds | Main notes across rounds 1–3 | Fixes |
|---|---|---|
| 1–3 | The glow should be a cloudy, uneven oval, not a clean halo. Light along the tubes is too even (it should be uneven and hot in places). The glass fill should be darker, with bright edges. Remove the star spikes. Flare streaks too long. Image a little too crisp. Too much dust. Hue reads aqua rather than cyan-blue. | Cloudy smoke glow from a low bloom mip × fbm. Light varies along the letters, with hot spots near the flares. Glass fill = cloudy noise × edge proximity, gain lowered. Starburst removed; flares shortened. Softening mix with the half-res mip. Dust cut to 2 % strength at 7 % cell density. Glow and flare tint moved towards blue. One fix overshot (p95 0.88, detail 0.69): exposure, smoke and the hot term were pulled back, and the glass fill was taken out of the hot term (it looked milky). Final: within target 18/24, 17/24, 18/24. |

**satin-folds** (moments 1.0 / 10.0 / 7.0 s):

| Round | Main notes | Fixes |
|---|---|---|
| 1 | Too pastel and greyish (green in the sheen). Needs blue sheen at the top-left, crisp specular streaks along the folds, light pooling lower-right with a darker left and top, and grain. Highlights at 7 s are pink-magenta. | Saturated palette. Anisotropic satin BRDF aligned to the fold tangent. Key gradient towards the lower-right, cool fill from the top-left, left/top falloff, grain. Pink sweep colour. Fold spacing refitted with crest constraints on all four edges. |
| 2 | Highlights are thin and sharp; the reference has broad, soft, pale satin sheen. The upper-left should be darker, with less cyan on the rims. Slight overall softness wanted. At 7 s: big white-lavender patches in the lower-left and centre, and darker troughs. | Wider sheen lobe with a paler sheen colour. Broad soft "light pools" on the lower-right flanks. Wider normal footprint for softer edges. Cool fill and its rims reduced; left falloff deeper. Sweep narrowed, re-pathed and made more saturated. |
| 3 | Light is still too even across the folds; it should gather lower-right. Midtones about 10 % too bright. At 7 s the sweep was pale and washed out and lit too much of the frame. Add grain. | Key gradient made steeper (low end 0.12), pools ×0.9, exposure −8 %, sweep more saturated (#de86f2) with a tighter lobe and stronger intensity. Grain left as is: our measured grain already exceeds the reference, whose texture is compression noise. Final: within target 18/24, 16/24, 15/24. |

### 5b. Final video checks (step 8B): 3 reference frames and 3 of ours, fixed instruction

| Video | Round | Verdict | Notes | Action |
|---|---|---|---|---|
| 01-V1-neon-coming-soon | 1 | **fail** | Hard rectangular crop on the outer letters at 10 s (the reference fades them softly). "Doubled, offset copies" of letters at 2 s. Missing smoke texture. Paler colour and hollower letters. Type a little narrow at 2 s. | Debugged layer by layer: text layer and emission were clean. The "doubles" were each letter's inner and outer contour lit as separate thin slivers by a fine reveal mask, plus an early glass fill. Fixes: coarser reveal chunks, glass fill delayed to 2.4–3.2 s, edge glow switched from offset taps to a mip-mapped blur, smoke moved to a coarser mip (finer mips aliased into letter shapes), outro feathered with a blur ghost and smoke. |
| 01-V1-neon-coming-soon | 2 | **fail** | Hollow letters at 6 s (wants translucent glass fill). Dark blotches at 2 s (unlit segments pitch black). Outro still clips C and N. Colour should be more saturated. Haze. | Unlit tube segments get a dim floor (14 %). Outro feather widened to −0.20…+0.18 around the radius, with a wider blur ghost. Outro radius retimed to keep the measured brightness curve. Glass fill gain 0.38 → 0.52. |
| 01-V1-neon-coming-soon | 3 | **pass** | Remaining: the 2 s build-up should be more broken and glitchy, with smoke wisps. More smoke and turbulence through the letters. A brighter centre hot spot in the outro. Letter fill a little pale. Faint ring where the outer glow meets pure black. | None. Three rounds used; remaining items are listed in §8. |
| 02-V2-neon-coming-soon | 1 | **pass** | Palette change clearly visible; same concept. Polish: outro edge fade (later fixed in V1 round 2), stronger flare hot spot, more smoke, inner fill, flicker texture. | Shared fixes from the V1 rounds apply to V2 (same code). |
| 02-V2-neon-coming-soon | 2 (after the shared fixes) | **pass** | Palette change clearly visible; same concept and quality. Polish: more broken build-in, more glass volume, stronger flare hot spot, outer letters slightly too bright in the outro. | None. |
| 03-V1-satin-folds | 1 | **pass** ("only just") | Folds read a bit thinner and more numerous than the soft drapes. A small S-wiggle on the right-hand folds. Crisp dark gaps between folds. Not enough cobalt blue at the top-left. | Not changed; it passed. An automatic bright-crest count at 1 s does not agree well: x = 2 % → ref 9 / ours 12; x = 50 % → 13 / 4; x = 94 % → 10 / 3. The peak picker also counts sheen streaks, so these numbers are only a rough guide. Fold geometry is an approximation; recorded in §8. |
| 04-V2-satin-folds | 1 | **pass** | The camera change is clearly visible (tighter, tilted framing with perspective). Same concept and quality. Polish: sharper satin highlights, more blue at the top-left, fewer and wider folds. | None. |

**V1 vs V2 distinctness:** see `qc/neon-coming-soon-V1-vs-V2.png` and `qc/satin-folds-V1-vs-V2.png`.
- **neon:** the palette swap is obvious in every frame: cyan vs amber/red. The mean absolute difference is small (4–15/255) because most of the frame is black.
- **satin:** the framing diverges more and more as the camera moves (mean absolute difference 34 → 49 → 45/255 at 1 / 7 / 13 s). By 13 s the 30° tilt shows clear perspective.


## 6. ZIP test

```
neon-coming-soon-project.zip: 838 files, 1.1M; satin-folds-project.zip: 834 files, 1008K.
Contents checked: no node_modules, .git, out/, look-dev renders or reference clips: 0 matching entries.
neon/neon-coming-soon: unzipped into a fresh empty folder, npm ci rc=0 (6 s)
satin/satin-folds: unzipped into a fresh empty folder, npm ci rc=0 (6 s)
  npx remotion still V1-neon-coming-soon --frame=180 --scale=1 --gl=angle: rc=0, 3840x2160 PNG, mean 36.4/255, 5 s incl. bundling + browser start
  npx remotion still V2-neon-coming-soon --frame=180 --scale=1 --gl=angle: rc=0, 3840x2160 PNG, mean 35.4/255, 6 s incl. bundling + browser start
  npx remotion still V1-satin-folds --frame=225 --scale=1 --gl=angle: rc=0, 3840x2160 PNG, mean 69.5/255, 9 s incl. bundling + browser start
  npx remotion still V2-satin-folds --frame=225 --scale=1 --gl=angle: rc=0, 3840x2160 PNG, mean 72.8/255, 9 s incl. bundling + browser start

Re-check after the final README edits: both ZIPs were rebuilt from the same source. Only README.md text changed. Contents were re-checked: 0 excluded entries. The npm ci and 4K still results above still apply.
```


## 7. Render times

All renders ran in a 4-core cloud container. WebGL 2 ran through ANGLE on the CPU (SwiftShader), with no GPU, at Remotion concurrency 2.

| Video | Frames | 1080p render (whole clip) | 1080p per frame | 4K per frame (estimated) | 4K whole clip (estimated) |
|---|---|---|---|---|---|
| 01-V1-neon-coming-soon | 346 | 763 s (13 min) | 2.21 s | ≈ 2.29 s | ≈ 13 min |
| 02-V2-neon-coming-soon | 346 | 806 s (13 min) | 2.33 s | ≈ 2.42 s | ≈ 14 min |
| 03-V1-satin-folds | 450 | 2325 s (39 min) | 5.17 s | ≈ 5.18 s | ≈ 39 min |
| 04-V2-satin-folds | 450 | 2639 s (44 min) | 5.86 s | ≈ 5.87 s | ≈ 44 min |

**How the 4K estimate was made:** the shader always renders to a 3840×2160 canvas (the composition size); `--scale=0.5` only downsizes the captured frame. A 60-frame test render at `--scale=1` against `--scale=0.5` measured:
- neon V1, frames 160–219: 153.4 s at 4K vs 147.5 s at 1080p (×1.04)
- satin V1, frames 200–259: 339.3 s at 4K vs 338.7 s at 1080p (×1.00)

The 4K estimate is the 1080p time multiplied by that ratio. On a machine where ANGLE uses a real GPU, both are many times faster.

Some clips were rendered more than once, after fixes. The times above are for the final delivered render. All attempts are logged in `render-times.txt`.

## 8. What is not matched, and why

**neon-coming-soon**
- **Smoke and turbulence:** the reference's reveal and outro have wispy volumetric smoke through the letters. Ours has a cloudy glow, haze and blur ghosts, but no real wisps. Every review round flagged this.
- **Letter body:**
  - The reference tubes look like thicker filled glass. Ours read as outlines with a translucent fill.
  - The reference reveal is more broken and glitchy.
  - We use our own condensed typeface (Bebas Neue, OFL), not the reference's font.
- **Flicker:** the reveal is our own seeded flicker pattern, not a frame-by-frame copy. Its brightness curve tracks the reference within about 15 % from 1.4 s on. Before that (1.17–1.33 s) ours is slightly darker, so ours leaves the "black" threshold 5 frames later.
- **Outro timing:** to match the reference's brightness at 9.3–10.3 s, the last flicker of light ends at 10.40 s, against 10.61 s in the reference (6 frames early).
- **Measured differences:**
  - Saturation in the steady glow is about 0.68 vs 0.63 in the reference (within target), after a saturation control was added. H.264 adds about +0.08 here.
  - Highlights are slightly hotter in the steady glow: p95 0.70–0.73 vs 0.64–0.68, and 1.4–1.6 % vs about 1.0 % of pixels above 90 %.
  - Detail is lower than the reference's compressed-noise texture.
  - Grain is lower: the reference's "grain" is compression noise.
- **Faint ring:** at ×8 gain, a 1–2 level step shows where the outermost glow meets pure black. Dither is switched off on pure black, as the brief requires, so this edge can't be dithered.

**satin-folds**
- **Fold geometry:** an approximation. The fold layout is a smooth polynomial field fitted to crest lines traced on the reference. Individual creases, drapes and the varying fold widths are not copied one by one. Reviewers note the folds read a little more ribbed and numerous than the reference's soft drapes. There is a small S-bend in the right-hand folds.
- **Light:**
  - The reference has more cobalt-blue sheen on the top-left folds. A round-2 reviewer asked to reduce it and later reviewers asked to bring it back; we kept a middle setting.
  - The reference's light pools are broader. Our glow-falloff and per-third contrast measures stay off target, with our top third more contrasty.
  - The vignette ratio differs.
- **Duration:** 15.000 s (450 frames at 30 fps) against 15.015 s in the reference. The 0.015 s difference comes from rounding to whole frames and is under 1 frame, as the brief allows.
- **V2 brightness:** in the second half, V2 is brighter than the reference. The camera pushes in towards the lit lower-right, so this is a result of the intended camera change, not a look change.

**Both**
- The stock-agency watermark in the references was ignored and excluded from every measurement.
- No audio, by brief.
