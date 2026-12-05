# QC report: two references → four videos

| # | File | What it is |
|---|---|---|
| 1 | `01-V1-aurora-streaks.mp4` | Reference A matched (1080p) |
| 2 | `02-V2-aurora-streaks.mp4` | Reference A, **palette** changed (1080p) |
| 3 | `03-V1-voronoi-glow.mp4` | Reference B matched (1080p) |
| 4 | `04-V2-voronoi-glow.mp4` | Reference B, **camera movement** changed (1080p) |
| 5 | `aurora-streaks-project.zip`, `voronoi-glow-project.zip` | Remotion projects (4K compositions, source, data, config, README) |

Rendered with `npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
Supporting images and data are in `qc/` (contact sheets, banding crops, verify JSONs, the
frames given to the visual-match agents, V1-vs-V2 sheets and look-dev side-by-sides).

**Revision 2 (motion):** the first delivery's motion did not match the references. All four
videos were re-made with corrected motion; see §1b for causes, fixes and before/after measurements.

**Revision 3 (no lines in 3 and 4):** videos 3 and 4 were re-rendered with no border line or
streak, only soft glow where cells meet (§1c).

**Summary:** every technical check passes for all four videos:
- specs, duration, decode, black/frozen/flicker scan, banding;
- byte-for-byte determinism;
- the ZIP test.

Look measures stay within ±10% for most of the measures throughout each clip (A V1 20/24,
B V1 16/24 after the border lines were removed, see §1c; see the look table). The fresh visual-match agents found the layout, timing,
colours and particles of **voronoi-glow** close, with a residual difference in border-line
character. Revision 3 then removed all border lines from voronoi-glow, on request (§1c). For **aurora-streaks** they still see clear differences in ray shape (folds versus
straight rays), in the layout late in the clip, and in highlight size. Those were not fully
fixed within the three rounds; see §7.

## 1. Analysis (step 2)

Both references are 898×506 H.264 previews at 60 fps (303 frames, 5.05 s). The 60 fps is
padded: the footage is **24 fps** (122 real source frames), with frames repeated in a 2, 3, 2, 3
cadence. (The first delivery read this as 30 fps with every frame doubled. That error made the
fitted motion stutter; see §1b.) Each has an AAC track that is
digital silence (−91 dB mean and max), so **no audio** is delivered. Each ends on one black
end-card frame (stock-site outro). That frame is not part of the design and is ignored.

**Duration and frame count:** 5.05 s × 30 fps = 151.5. Rounding gives **152 frames (5.067 s)**,
less than one frame longer than the reference. Both projects: 3840×2160, 30 fps, 152 frames.

**Loop:** neither reference loops. The first and last frames differ clearly (in A the curtain
has changed from upright to a diagonal band; in B the cell layout has changed). So no loop was
built, and the loop check doesn't apply.

**Assumptions:** short names `aurora-streaks` (reference 1) and `voronoi-glow` (reference 2).
Ignored: the stock watermark, the black end frame, and the silent audio track.

### Reference A: `aurora-streaks`

| | |
|---|---|
| 2D or 3D | **2D.** It is a flat, locked-off light field with no parallax, perspective, depth of field or lit surfaces: a soft-focus "aurora curtain" of vertical light rays. |
| Content | A curtain of soft vertical rays rises from a moving lower edge over a dark slate sky. At 0 s the rays are upright, bright at the bottom-left and right. Over 1–2.5 s the edge sweeps up into a diagonal band from lower-left to upper-right, with the rays leaning ~15–20° to the right. Around 3–4 s that band holds and drifts. By 5 s it splits into two lit flanks (left and right) around a dark V. Throughout, the whole ray pattern slides steadily left at ~0.09 frame widths per second. No particles, no camera move. |
| Colours (measured) | Darks/sky slate navy `#1a1f36`–`#151a40` (shadow hue ≈232°). Mids royal blue `#2a499b`–`#326dbe`. Ray bases cyan/turquoise `#40a6d1`–`#63c5d2`. Hottest cores pale mint `#a1d9d6` (highlight hue ≈210°). Faint violet in the upper rays. Mean saturation 0.64. |
| Light | Emissive only. Light rises from the curtain's lower edge and fades upward (an exponential fall-off of ≈0.4 frame heights), with a short soft glow below the edge. Highlights never clip (0% above 90% luma). |
| Atmosphere | Heavy defocus: everything is evenly soft, with no sharp lines. There is a faint haze around the curtain, and the dark sky is a desaturated charcoal-navy, not black (p1 ≈ 30/255). |
| Texture | Fine vertical striations (many thin rays) inside broader ray clusters, plus light film grain (high-pass std ≈ 0.19) and compression softness. There is no vignette in the image itself: the bright edges of the light come from where the curtain is. |
| Technology | One full-frame **WebGL 2 fragment shader** inside Remotion (fp32, single pass, ±1/255 dither). The curtain's lower edge and brightness are **measured from the reference**: a two-layer curtain model fitted per frame. Procedural rays, a luminance→colour ramp sampled from the reference, and grain sit on top. |
| V2 choice | **Palette** ("boreal": violet sky, teal/emerald curtain, magenta-violet upper rays). A camera angle or move has little to work with on a flat, depthless light field: it would only crop or skew the rays. Colour is the defining property of an aurora, so a classic green/violet aurora palette is the clearest single change. The V2 ramp keeps the **exact luminance** of every V1 stop, so light, glow, contrast and texture are unchanged. |

### Reference B: `voronoi-glow`

| | |
|---|---|
| 2D or 3D | **2D.** It is a flat field of large, horizontally stretched cells (a soft Voronoi pattern) with no perspective, parallax or lighting from a direction. |
| Content | About 6–8 large cells fill the frame. Each is a deep indigo pit that rises toward teal at its border, and soft teal light glows along the borders, with a faint thin line on the brightest ones. The cells slowly drift, grow and shrink. New cells appear (≈1.5 s top-left, ≈3 s right) and others are squeezed out. Locked-off camera, no particles. |
| Colours (measured) | Cell centres deep indigo `#11093b`–`#19194a` (shadow hue ≈238°). Mids slate-blue/petrol `#1f3f65`–`#215e79` (hue ≈212°). Borders teal `#239c99`–`#29baa8`, peaking at `#45dcc2` (highlight hue ≈188°). Mean saturation 0.71. |
| Light | Emissive only. The borders glow, and brightness falls off smoothly into each cell (a Gaussian-like rise with distance from the cell centre). There is no direction to the light. |
| Atmosphere | Hazy: the glow bleeds deep into the cells, there is smoky mottling in the dark interiors, and faint wispy secondary ridges. |
| Texture | Visible grain (std ≈ 0.33), compression noise, and occasional dust specks. |
| Technology | One full-frame **WebGL 2 fragment shader** in Remotion: an anisotropic, multiplicatively weighted Voronoi distance field. Its 10 seeds (x, y, weight) are **fitted per frame from the reference**, so cells move, grow and vanish as in the reference. A luminance→colour ramp sampled from the reference, plus smooth-min, haze, mottling, grain and dither. |
| V2 choice | **Camera movement**: an eased push-in from 1.12× to 1.55× with a roll from −7° to +11° and a drift toward the upper right. The design is a spatial field, so moving the camera through it reads at once as "the same world, seen differently". The palette is a single tight indigo→teal ramp that defines the piece (and the palette change is already used for A). Because the cells are stretched horizontally, the roll is clearly visible. The camera only zooms in, so it never shows areas outside the measured field. |

### Tech rules (both projects)

WebGL 2 only (no WebGPU). No libraries with their own clock. No AI or stock assets: everything is
procedural or measured. Remotion 4.0.548 (pinned by `create-video`, exact versions in
`package.json` and `package-lock.json`). Every value comes from `useCurrentFrame()` plus a static
JSON data file. There is no `Math.random()` (the noise is a fixed hash of position and frame),
no requestAnimationFrame, `Date.now()` or `useState`, and no TAA. The canvas draws inside a
`delayRender`/`continueRender` pair. three.js was not used, so its skills did not apply.

## 1b. Motion (revision 2)

Feedback on the first delivery was that the motion of all four videos did not look like the
references. Measuring it confirmed three causes.

1. **Wrong source frame rate, so the motion stuttered (all four).** The references are 24 fps
   footage padded to 60 fps (frames repeat 2, 3, 2, 3…; 122 real source frames), not 30 fps
   doubled. Both fits sampled every second 60 fps frame. That showed 31 source frames twice
   and skipped one, so the fitted motion stood still on some frames and jumped on others.
   **Fix:** `scripts/retime-24.py` (in both projects) detects the real source frames, keeps one
   value per source frame and resamples at the true 30 fps times with Catmull-Rom
   interpolation. Light smoothing removes frame-to-frame fit noise (A σ 3, B σ 1.5 source
   frames).
2. **A: the rays did not travel.** In the reference, the whole ray pattern slides steadily left
   at about 0.09 frame widths per second, at every height, for the whole clip. Ours drifted
   at 0.02–0.03 and the rays mostly changed shape in place. **Fix:** `rayDrift` 0.09 (measured)
   and slower ray morphing, so rays persist while they slide. A's first frames (the fit
   settling in) and last frames (pulled by the reference's cut to black) made the curtain
   jump, so `scripts/settle-ends.py` continues them smoothly.
3. **B: cells popped and twitched.** Two things caused this. When the fit relocated a seed, the
   old cell shrank and the new one grew within a few frames, and the seed visibly slid across.
   The fit also parked some seeds almost on top of others, and such a pair draws a false
   border that sweeps across the cell whenever their weights cross. **Fix** in
   `scripts/fix-seed-jumps.py`:
   - relocations now shrink over 16 frames, move only while the cell is at minimum size, and
     grow over 20 frames;
   - relocations in the first 10 frames are treated as the fit settling in and held;
   - near-coincident pairs are merged into one cell.

The same tracks drive V1 and V2 of each project, so all four videos got the fixes.

### Measurements (`scripts/motion-check.py`, `qc/*-motion.png`)

The two videos are measured at 30 fps and 480×270 grey. The measures:
- **Drift:** the speed of the fine texture (rays or border lines) in horizontal bands, in frame
  widths per second; negative means leftward.
- **Flow error:** how far, on average, our block-by-block horizontal motion is from the
  reference's (4×3 blocks per second, watermark blocks excluded).
- **Pops:** the per-frame 99.5th percentile of the second temporal difference. It spikes on
  jumps and stutter; median / p90 / max are given.
- **Jitter ratio:** the share of fast, frame-to-frame change relative to smooth motion (a
  temporal high-pass over a low-pass, σ 2 frames).

| | Drift, band 40–60% / 60–80% / 80–97% height | Flow error | Pops median / p90 / max | Jitter ratio | Mean frame diff |
|---|---|---|---|---|---|
| **Reference A** | −0.084 / −0.097 / −0.089 | — | 10.1 / 16.7 / 25.1 | 0.70 | 2.01 |
| 01 V1, first delivery | −0.032 / −0.031 / −0.017 | 0.056 | 10.8 / 26.0 / 48.1 | 1.12 | 2.42 |
| **01 V1, revision 2** | **−0.079 / −0.084 / −0.088** | **0.040** | **5.3 / 13.8 / 19.3** | **0.70** | **2.00** |
| 02 V2, first delivery | −0.032 / −0.029 / −0.016 | 0.053 | 11.2 / 26.2 / 46.5 | — | 2.39 |
| **02 V2, revision 2** | **−0.079 / −0.083 / −0.088** | **0.038** | **5.4 / 12.2 / 18.2** | — | **1.96** |
| **Reference B** | +0.045 / (watermark) / +0.046 | — | 3.4 / 4.4 / 7.2 | 0.50 | 0.86 |
| 03 V1, first delivery | +0.031 / +0.025 / +0.002 | 0.046 | 3.5 / 8.4 / 19.0 | 0.66 | 1.07 |
| 03 V1, revision 2 | +0.040 / +0.030 / +0.007 | 0.047 | 2.8 / 8.0 / 20.6 | 0.53 | 1.07 |
| **03 V1, revision 3 (no lines)** | +0.004 / +0.012 / +0.013 (no line texture to track) | 0.047 | **1.3 / 3.7 / 8.3** | **0.42** | **0.90** |
| 04 V2, first delivery | (camera move) | (camera move) | 3.1 / 8.6 / 15.7 | — | 1.06 |
| 04 V2, revision 2 | (camera move) | (camera move) | 3.3 / 8.5 / 14.3 | — | 1.07 |
| **04 V2, revision 3 (no lines)** | (camera move) | (camera move) | **1.1 / 3.4 / 9.8** | — | **0.85** |

What the numbers show:

- **aurora-streaks (01, 02):**
  - The drift now matches the reference in every band, within 0.013 frame widths per second
    (it was 2.5–5× too slow).
  - The flow error fell by about 30%.
  - The jitter ratio equals the reference's.
  - The worst pop went from 48 to 19, below the reference's own 25.
  - In the kymographs (`qc/aurora-streaks-motion.png`, one row of pixels over time), the
    reference's rays trace diagonal streaks (steady leftward slide). The first delivery's
    were near-vertical with horizontal flicker; the current ones are diagonal like the
    reference's.
- **voronoi-glow (03, 04):**
  - Revision 2 cut jitter from 0.66 to 0.53. With the border lines removed (revision 3, §1c),
    it is 0.42, a little smoother than the reference's 0.50.
  - Most of the remaining pops were thin lines appearing, sliding and fading as cells grew and
    shrank. Without lines, pops are at the reference's level: p90 3.7 vs 4.4, max 8.3 vs 7.2.
    The first delivery had 8.4 / 19.0.
  - In the kymographs (`qc/voronoi-glow-motion.png`), the sharp horizontal striations
    (twitches) of the first delivery are gone. A few soft ones remain near the bottom, where
    cells grow and shrink.
  - The texture-drift numbers fell in revision 3 because that measure tracks fine texture, and
    the lines were the fine texture. With only soft glow left, it has little to lock onto, so it
    no longer says much for B.
  - **Not fully matched:** the block-flow error is unchanged at 0.047, and the bottom of the
    frame flows right less than in the reference. Both come from the fitted cell layout itself
    (10 seeds cannot follow every border the reference moves), not from timing.

![](qc/aurora-streaks-motion.png)
![](qc/voronoi-glow-motion.png)

## 1c. No border lines in videos 3 and 4 (revision 3)

Feedback on revision 2: in videos 3 and 4, no line or streak should be visible. Two shader
terms drew them along the cell borders:
- a thin crisp core line (`ridgeGain`), added in the visual-match rounds;
- a narrower glow band (`ridgeSharp`).

Both are now 0 in `voronoi-glow/src/look.ts`, so the light where cells meet is only the soft,
wide, rounded crest of the smooth-min field. Without them the frame was about 6 levels darker
on average than the reference, so exposure went from 1.04 to 1.15 (mean luminance at frames
40/76/120: 70/71/69, reference 70/73/68). A wider glow band was also tried and rejected: it
drew hard circular edges around small growing cells, which are lines too.

**Line check** (`scripts/line-check.py`, the 99.9th percentile per frame of a fine-minus-coarse
blur difference, positive part only, in luma levels, watermark box excluded; a visible line
scores well above 6):

| Video | Median | Max | Frames with a visible line (> 6) |
|---|---|---|---|
| reference B | 4.22 | 7.25 | 25% |
| 03 V1, first delivery (revision 2: same lines) | 8.55 | 11.16 | 75% |
| 04 V2, first delivery (revision 2: same lines) | 7.48 | 9.12 | 61% |
| **03 V1, now** | 0.90 | 1.10 | 0% |
| **04 V2, now** | 0.78 | 0.90 | 0% |

The new videos score at grain level in every frame; the first delivery had a visible line
in 61–75% of frames. Even the reference scores higher, from its compression edges.

**Cost:** the lines also supplied the brightest highlights. The peak glow is about 10% dimmer
than the reference's (138 vs 154 levels) and regional contrast is lower, so B V1 now meets
16 of 24 look measures (20 before) and B V2 12 of 14 (14 before). That is the trade for no
lines.

## 2. Look table (`scripts/measure-look.py`)

Tolerance: ±10% relative (with a small absolute floor), hue ±10°. Each value is the mean over 5
moments (frames 0, 38, 76, 113, 150) of the final 1080p video against the same moments of the
reference, after both are resampled to 898×506 with the watermark box excluded from the
grain/detail measures. V2 rows marked "—" are measures the intentional change affects
(A V2: hue and saturation; B V2: glow radius, regional contrast, vignette and detail, because
the camera crops and rotates), so they are not compared.

### aurora-streaks: mean of 5 moments (frames 0, 38, 76, 113, 150)

| Measure | Reference | 01-V1 V1 | ok | 02-V2 V2 | ok |
|---|---|---|---|---|---|
| `lum_p1` | 29.6 | 29.8 | ✅ | 35.5 | ❌ |
| `lum_p5` | 32.2 | 32.2 | ✅ | 37.9 | ❌ |
| `lum_p50` | 60.8 | 56.5 | ✅ | 63.9 | ✅ |
| `lum_p95` | 152.1 | 151.8 | ✅ | 161.2 | ✅ |
| `lum_p99` | 183.9 | 185.7 | ✅ | 198.5 | ✅ |
| `pct_above_90` | 0 | 0 | ✅ | 0.145 | ✅ |
| `pct_below_5` | 0 | 0 | ✅ | 0 | ✅ |
| `sat_mean` | 0.643 | 0.629 | ✅ | — | — |
| `hue_shadows` | 232.1 | 230.1 | ✅ | — | — |
| `hue_mids` | 227.3 | 226.1 | ✅ | — | — |
| `hue_highlights` | 209.7 | 208.5 | ✅ | — | — |
| `glow_r50_pct_h` | 20.5 | 24.7 | ❌ | 25.7 | ❌ |
| `glow_r25_pct_h` | 45.9 | 53.3 | ❌ | 57.5 | ❌ |
| `glow_r10_pct_h` | 89.9 | 88.5 | ✅ | 84.0 | ✅ |
| `glow_peak` | 204.5 | 205.1 | ✅ | 221.5 | ✅ |
| `contrast_top` | 99.5 | 75.4 | ❌ | 78.2 | ❌ |
| `contrast_mid` | 117.4 | 117.8 | ✅ | 122.6 | ✅ |
| `contrast_bot` | 115.3 | 128.8 | ❌ | 130.8 | ❌ |
| `contrast_centre` | 85.4 | 89.4 | ✅ | 92.5 | ✅ |
| `contrast_border` | 126.8 | 124.3 | ✅ | 128.4 | ✅ |
| `grain_std` | 0.192 | 0.247 | ✅ | 0.279 | ✅ |
| `detail_lapvar` | 2.34 | 2.48 | ✅ | 2.51 | ✅ |
| `vignette_ratio` | 1.54 | 1.47 | ✅ | 1.36 | ❌ |
| `mean_lum` | 72.7 | 70.0 | ✅ | 77.5 | ✅ |

V1: 20/24 within tolerance. V2: 13/20 (measures the change affects are not compared).

### voronoi-glow: mean of 5 moments (frames 0, 38, 76, 113, 150)

| Measure | Reference | 03-V1 V1 | ok | 04-V2 V2 | ok |
|---|---|---|---|---|---|
| `lum_p1` | 16.8 | 17.5 | ✅ | 18.2 | ✅ |
| `lum_p5` | 21.0 | 21.5 | ✅ | 22.3 | ✅ |
| `lum_p50` | 61.7 | 60.6 | ✅ | 62.5 | ✅ |
| `lum_p95` | 128.3 | 119.9 | ✅ | 115.8 | ✅ |
| `lum_p99` | 143.7 | 133.0 | ✅ | 128.0 | ❌ |
| `pct_above_90` | 0 | 0 | ✅ | 0 | ✅ |
| `pct_below_5` | 0.255 | 0 | ✅ | 0 | ✅ |
| `sat_mean` | 0.714 | 0.719 | ✅ | 0.72 | ✅ |
| `hue_shadows` | 238.2 | 235.8 | ✅ | 234.5 | ✅ |
| `hue_mids` | 212.1 | 210.2 | ✅ | 209.0 | ✅ |
| `hue_highlights` | 188.2 | 188.4 | ✅ | 188.8 | ✅ |
| `glow_r50_pct_h` | 31.2 | 41.3 | ❌ | — | — |
| `glow_r25_pct_h` | 93.8 | 75.2 | ❌ | — | — |
| `glow_r10_pct_h` | 100.0 | 100.0 | ✅ | — | — |
| `glow_peak` | 154.5 | 138.2 | ❌ | 131.8 | ❌ |
| `contrast_top` | 106.4 | 91.1 | ❌ | — | — |
| `contrast_mid` | 93.1 | 89.8 | ✅ | — | — |
| `contrast_bot` | 89.1 | 75.7 | ❌ | — | — |
| `contrast_centre` | 92.3 | 82.7 | ❌ | — | — |
| `contrast_border` | 109.3 | 101.8 | ✅ | — | — |
| `grain_std` | 0.325 | 0.34 | ✅ | 0.321 | ✅ |
| `detail_lapvar` | 3.61 | 2.39 | ❌ | — | — |
| `vignette_ratio` | 0.945 | 1.25 | ❌ | — | — |
| `mean_lum` | 66.8 | 64.2 | ✅ | 64.8 | ✅ |

V1: 16/24 within tolerance. V2: 12/14 (measures the change affects are not compared).

### Look-dev (step 4A): 3 stills, reference | ours | difference ×3

The final look settings (after the visual-match fixes) on the look-dev moments (frames 0, 76
and 113). Measured on these stills: **aurora-streaks 20/24**, **voronoi-glow 19/24** within
tolerance (`qc/lookdev/*-lookdev-*.json`).

| aurora-streaks | voronoi-glow |
|---|---|
| ![](qc/lookdev/aurora-streaks-compare-start.png) | ![](qc/lookdev/voronoi-glow-compare-start.png) |
| ![](qc/lookdev/aurora-streaks-compare-middle.png) | ![](qc/lookdev/voronoi-glow-compare-middle.png) |
| ![](qc/lookdev/aurora-streaks-compare-peak.png) | ![](qc/lookdev/voronoi-glow-compare-peak.png) |

Measures that stay outside ±10%, and why:

- **aurora-streaks**
  - `glow_r50/r25` (our glow around the brightest point is ~25% wider): the brightest
    point sits inside a broad ray cluster rather than on one thin ray.
  - `contrast_top/mid/centre` (regional contrast): it depends on where the curtain sits in
    each frame, i.e. layout rather than look.
  - `vignette_ratio`: the reference has no lens vignette. Its corner/centre ratio comes from
    where the light is.
- **voronoi-glow**
  - `glow_r25`: radius to 25% of peak, which depends on cell layout.
  - `detail_lapvar`: the reference has H.264 macro-block and contour detail from its low
    bit rate, and we don't add compression artefacts.
  - `vignette_ratio`: layout-driven. Our 0.15 vignette was added at the look-check
    agent's request (bright corners).

## 3. Checks (step 8)

| Check | 01 | 02 | 03 | 04 |
|---|---|---|---|---|
| Specs (1920×1080, h264, yuv420p, 30/1, 152 fr, no audio) | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio |
| Duration vs reference (≤ 1 frame) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) |
| Full decode, no errors | ✅ pass | ✅ pass | ✅ pass | ✅ pass |
| Black frames (mean < 5) | ✅ pass 0 (min mean 55.13) | ✅ pass 0 (min mean 61.58) | ✅ pass 0 (min mean 50.93) | ✅ pass 0 (min mean 51.5) |
| Frozen frames (diff < 0.02) | ✅ pass 0 | ✅ pass 0 | ✅ pass 0 | ✅ pass 0 |
| Flicker (max mean-luma jump < 4) | ✅ pass 2.963 (ref 2.044) | ✅ pass 2.97 (ref 2.044) | ✅ pass 0.811 (ref 1.335) | ✅ pass 1.791 (ref 1.335) |
| Frame-to-frame diff median / max (reference A 2.27 / 6.03, B 1.12 / 1.95 at 30 fps) | 1.947 / 5.363 | 2.018 / 5.412 | 0.949 / 2.061 | 0.891 / 2.443 |
| Look over time (mean of 5 frames) | 20/24 | 13/20 | 16/24 | 12/14 |
| Banding crop: distinct levels / empty gaps | 66 / 1 | 70 / 0 | 70 / 27 | 65 / 0 |

| Check | Result |
|---|---|
| **Determinism** (cold `remotion still` of frame 76 vs frame 76 of a full sequential render `--sequence --frames=0-86`, both PNG at 1080p) | ✅ all 4 byte-identical. `V1-aurora-streaks` sha256 a9a19d0800ae632e… = a9a19d0800ae632e…, 0 differing pixels; `V2-aurora-streaks` sha256 331853dc7b7f0674… = 331853dc7b7f0674…, 0 differing pixels; `V1-voronoi-glow` sha256 fa9409840e319b61… = fa9409840e319b61…, 0 differing pixels; `V2-voronoi-glow` sha256 57e1aa2b2b53d6ce… = 57e1aa2b2b53d6ce…, 0 differing pixels |
| **Loop check** | n/a: neither reference loops (step 2). |
| **Banding** (darkest half-frame region at frame 76, levels stretched ×4: `qc/*-banding.png`) | ✅ no visible steps or contours in any of the four, only smooth gradients and grain. The "empty gaps" count for 03 is histogram gaps in a wide-range crop (sparse extreme levels), not steps; the ×4 view shows none. |
| **Contact sheets** (1 frame/s: `qc/*-contact.png`) | ✅ no black, broken or repeated frames, and steady motion in all four. |
| **Look over time** | See the look table. No measure jumps between the 5 moments beyond what the reference itself does (`qc/*-verify.json` → `look_over_time`). |
| **ZIP test** | ✅ both ZIPs extract into a fresh folder, `npm ci` succeeds, and one 4K frame (3840×2160) of each of the 4 compositions renders with the README command, with no missing files. |
| **V2 distinctness** (`qc/aurora-streaks-V1-vs-V2.png`, `qc/voronoi-glow-V1-vs-V2.png`) | ✅ **A:** blue/cyan vs violet/emerald, clear at a glance with identical shapes and motion. ✅ **B:** the same cells. V2 is close to V1 at frame 0 (1.12×, −7° roll) and clearly pushed in and rolled by mid-clip (cells larger and tilted). The camera move reads at once in motion. All four V2 agents answered "change clearly visible: **yes**". |

![](qc/aurora-streaks-V1-vs-V2.png)
![](qc/voronoi-glow-V1-vs-V2.png)

## 4. ZIP test

Each ZIP was extracted into a new, empty temp folder. The test then ran `npm ci` and the
README's `npx remotion still <Id> out/... --frame=76 --scale=1 --gl=angle` for both
compositions, then timed 4K renders of 1 and 11 frames to estimate the per-frame cost
(`scripts/zip-test.sh`).

```
npm ci: 11 s
V1-aurora-streaks (3840, 2160) still (incl. bundling + browser start): 6.0 s
V2-aurora-streaks (3840, 2160) still (incl. bundling + browser start): 5.3 s
4K per frame (render of 11 frames minus 1 frame, /10): 2.10 s
folder: <fresh temp folder>/aurora-streaks
npm ci: 13 s
V1-voronoi-glow (3840, 2160) still (incl. bundling + browser start): 4.4 s
V2-voronoi-glow (3840, 2160) still (incl. bundling + browser start): 4.7 s
4K per frame (render of 11 frames minus 1 frame, /10): 2.06 s
folder: <fresh temp folder>/voronoi-glow
```

✅ **Pass.** Both projects install from the lockfile and render 3840×2160 frames of V1 and V2
with no missing files. The ZIPs exclude `node_modules`, `.git`, `out/`, the reference clips,
the look-dev images (they contain reference frames) and the Remotion agent-skill folders.

## 5. Sub-agent notes and fixes

Each round used a **new** sub-agent that saw only the images and the exact instruction text from
the brief. (Look check: 3 side-by-side pairs. Visual match: 3 reference frames plus 3 of ours at
0, 76 and 150, i.e. start, middle and end; the V2 agents got the extra sentence naming the
change.)

These sub-agent rounds were run on the first delivery. Revision 2 changed only motion data
and timing, plus A's ray drift and ray morph speed. All look settings are unchanged, and the
look table above is re-measured on the revision-2 videos.

### 5a. Look check on the look-dev stills (step 4A)

#### A — aurora-streaks
- Round 1 (fresh agent): (1) streaks smooth/silky instead of many thin vertical rays; (2) reference brighter, light spread across many columns, attempt has 1–2 hotspots; (3) highlights lack teal/violet variety; (4) one clipped near-white spot; (5) shadows should be greyer slate, deeper; (6) reference has a grey haze veil; (7) streak ends softer; (8) reference grainier; (9) attempt has dark band along the bottom.
  - Fixed: straight vertical fine-ray comb (fineRays), ray lean sign corrected + shared shear geometry refit, per-column gain from the reference, highlight roll-off (shoulder), stronger violet tint in upper rays, haze veil term, more grain.
- Round 2 (fresh agent): highlights still mid-blue with small near-white hotspots; shadows navy and lifted vs neutral slate; reference brighter in the lower half; reference blurrier; no grain; dark band at the bottom.
  - Fixed: exposure up with a gentler shoulder, gain capped at 1.6 (no clipped hotspot), background re-sampled darker/greyer (#1a1f36/#15192a/#151a40), under-edge glow tail so light reaches the frame bottom, finer comb frequency lowered (softer), grain doubled, veil removed (it lifted blacks).
- Round 3 (fresh agent): highlights duller than the reference's near-white mint cores; few violet accents; shadows saturated navy vs neutral charcoal; too little local contrast between rays (smeared wash); fewer fine vertical striations; light should fade faster upward; no grain; slightly dark bottom edge.
  - Fixed: ray contrast 0.6→0.8 and fine comb 0.5→0.6, shoulder 1.0→1.4 with exposure 1.5 (brighter cores), rays fade faster upward (upScale 0.85), darks desaturated toward charcoal (shadowSat 0.6), violet tint 0.45→0.6, under-edge glow 0.18→0.3, grain re-tuned to the measured target. Final look: 21/24 measures within ±10% on the look-dev stills.
#### B — voronoi-glow
- Round 1 (fresh agent): (1) ridges thin/crisp vs wide soft bands; (2) reference hazier, light bleeds into darks; (3) faint wispy internal texture; (4) highlights spread over large areas; (5) shadows lifted by haze; (7) reference grainier; (9) dark blob artefact in peak frame.
  - Fixed: smooth-min F1 (rounded crest), wider soft border glow, false borders between near-duplicate seeds removed, rings from tiny cells faded, second warp octave, tiny growing cells no longer punch a dark dot, more grain.
- Round 2 (fresh agent): hairlines still crisp with small spurs; reference has wispy ghost ridges and mottled smoky interiors; brightest at frame corners in ours; reference grainier.
  - Fixed: fitted hairline weakened (gain 0.3) and widened ×2.5, smoky mottling in dark interiors, 0.15 vignette to calm bright corners, grain doubled.
- Round 3 (fresh agent): ridge cores still crisp; reference glow spreads wider (hazier, mid navy cells); mid-tones slightly brighter; brightness uneven along each ridge; reference grainier and has specks; shadows a touch more violet in ours; a few corners lifted.
  - Fixed: hairline gain 0.3→0.15 and width ×4, soft border glow wider (0.14) and stronger, smooth-min radius 0.05→0.07 (light bleeds further into cells), exposure 1.04, ±40% wispy variation along borders. Final look: 21/24 measures within ±10%. Not changed: specks (compression/dust in the stock clip), shadow hue (already sampled from the reference ramp, within 2°).

### 5b. Visual match of the final videos (step 8B)

- **01** Round 1 (fresh agent): (1) reference = straight, parallel streaks leaning ~15–20° right; ours has curved curtain folds and crossing arcs (X/V) at the end; (2) reference mixes indigo with turquoise-mint bases, ours mostly azure with white-ish hotspots; (3) reference's light rises from the bottom edge in every frame, ours has dark bottom-right at 76/150 and brightest patches upper-right; (4) ours has thin, fairly sharp fold/arc lines on the blur; (5) dark areas similar navy-slate, but ours a rounded blob vs a clean diagonal wedge; (6) ours busier (30–35% empty vs 40–50%); (7) reference holds one diagonal band from 76 to 150, ours breaks into arcs.
- **02** Round 1 (fresh agent): palette change clearly visible: yes; same concept/quality: no. Same structural issues as 01 (light hanging from the top, crossing arcs, jagged comb edges, dark band at the bottom), plus a muddy grey-teal transition between magenta and green and near-white blown highlights.
  - Fixed after round 1 (A, both versions): curtain refit with a strong spatial-smoothness penalty on each edge curve and edges kept in the lower ~55% of the frame (FIT_EDGE_SMOOTH 0.6, FIT_EDGE_MIN 0.45), extra spatial smoothing of the edge control points (σ 0.8), and the ray lean capped (0.8·tanh) so steep edges no longer fold rays into crossing arcs; gain cap 1.6→1.35 with exposure 1.5→1.6 (fewer white hotspots, more cyan cores). V2: hue path re-routed violet→indigo→teal→emerald (no grey stop between magenta and green).
- **03** Round 1 (fresh agent): (1) thin, crisp 2–4 px ridge lines missing (only broad blurred bands); (2) tiny white specks (particles) missing; (3) frame 150 diverges: blobs shifted, upper-right arc dim, ~55% dark vs ~40%; (4) reference's start is dimmer than later; (5) mid-tones greener steel-teal vs slate-blue; (6) darks slightly deeper/flatter; (7) faint contour striations (compression).
- **04** Round 1 (fresh agent): change clearly visible: yes; same concept/quality: no — crisp glowing threads missing, specks missing, ends on a ~85% empty navy frame (brightness runs the wrong way over time), fewer larger cells late in the clip.
  - Fixed after round 1 (B): the fit lost track over the last ~60 frames (brightness 9–14 levels low from frame 90, two seeds collapsed onto one spot), so frames 90–151 were refitted with a new rule that re-uses a wasted seed for any dark cell centre in the reference without a seed nearby (frame-150 fit error 15→12.7, mean brightness now tracks the reference); thin crisp core line restored (ridge gain 0.15→1.5 at 1.6× fitted width) but shown only between full-size cells and where the glow is already bright (no spurs, no line in the dark); warp 0.04→0.055 so borders curve; 6 deterministic dust specks (24-frame life, hashed positions, fade in after ~1 s). V2: push-in end 1.75→1.55× and end framing moved onto the bright arcs (centre offset (0.12,−0.08)→(0.26,−0.04)).
- **01** Round 2 (fresh agent): (1) curtain only loosely diagonal at 76 and a horizontal band with dark below at 150; streaks should always rise from the bottom; (2) hot spots pale blue-white instead of aqua/mint; (3) ~30% dark vs 40–50% (dark column instead of a diagonal wedge); (4) a sharp zig-zag/chevron edge on the bright band at 76; (5) narrow, evenly spaced full-height striations ("combed"); (6) frame 0 misses the bottom-left cyan flame; (7) blues slightly more electric.
- **02** Round 2 (fresh agent): change clearly visible: yes; same concept/quality: no — streaks almost vertical (reference leans 10–20°), scalloped lower edge with a dark band below, regular comb, a blue ring between violet and green, near-white hotspot.
  - Fixed after round 2 (A): ray-lean cap relaxed (0.8→1.0·tanh) and the fine comb now follows the lean too (removes the sawtooth/zig-zag where vertical ray tops met a diagonal edge; rays lean with the band again); fine comb 0.6→0.45 (less combed); under-edge glow 0.3→0.45 (less dark band under the curtain); top of the V1 ramp shifted toward mint (#81d0d4/#a1d9d6/#d4eeeb → #78d2cc/#92dccf/#bdf0e0). V2: mid-ramp blue stops desaturated (no blue ring).
- **03** Round 2 (fresh agent): (1) borders are straight polygon segments meeting at sharp angles ("cracked glass") vs smooth curved arcs; (2) lines are 1–2 px hard hairlines vs 3–6 px soft glowing ridges; (3) faint concentric fringes echoing borders missing; (4) slightly more navy; (5) bright node where arcs meet at frame 0 faint; (6) darks slightly deeper/more violet; (7) teal slightly greener at peaks; (8) a few too many specks, in dark cells; (9) layout and timing match well (within ~30–50 px).
- **04** Round 2 (fresh agent): change visible: yes; same concept/quality: no — straight, crisp polygon edges replace curved, haloed arcs; lines nearly vanish at 150.
  - Fixed after round 2 (B, both versions): a low-frequency bend (0.07 frame heights at ~1.4 cycles/frame height) curves every border into long arcs; the second (fine) warp octave that put kinks into lines removed; line 1.5→1.2 gain at 3× the fitted width (soft 3–6 px ridge instead of a hairline); specks 6→3 slots, dimmer.
- **01** Round 3 (fresh agent, final): (1) streaks now draw wavy S-curved folds (fabric-like) vs straight near-vertical rays; V-shaped notch at 76; (2) the diagonal sweep at 76–150 is weaker: glow on the right half and mid-height blobs at 150 instead of anchored to the bottom; (3) hotspots are larger, rounder mint-white blooms vs thin aqua streaks; (4) bottom-left cyan flame at frame 0 missing; (5) crisper hair-like strands; (6) more saturated cobalt, brighter overall at 150 (reference dims at the end); (7) 25–35% dark vs 40–50%; (8) particles: none in either (match).
- **02** Round 3 (fresh agent, final): change clearly visible: yes; same concept/quality: no — fewer, wider curved curtain sheets ("draped fabric"), near-white hotspots, hard dark band under the green at 76, mid-frame layout at 150.
  - Not fixed (3-round limit reached): see "Couldn't be matched". The round-2 change that brought the lean back (requested in round 2) is what makes the rays bend into folds in round 3; straight rays and correct lean need a ray model with a single global lean per region rather than per-column shear, which was out of scope for the remaining time.
- **03** Round 3 (fresh agent, final): (1) borders are crisp thin bright lines with a few angled corners (frame 76) vs wide soft bands with only a faint core; (2) a sharp diagonal streak at the left edge in frame 0; (3) the bright pointed curve on the right of frame 0 is a dim band; (4) top-right dark cell at 150 too large; (5) ~5–10% more dark area; (6) teal at 76 slightly greener/brighter (#3cc8ab vs #2fa8a0); (7) darkest navy slightly deeper/more purple, reference has ring-like compression banding; (8) particles: count and size similar, placement differs; (9) layout and timing largely match ("arrangement in frame 76 is very close").
- **04** Round 3 (fresh agent, final): change clearly visible: yes; same concept/quality: no — at mid-clip a few straight polygonal edges with kinks; hairlines missing on most ridges at 0 and 150 (the opposite of 03's note: the line is gated to bright, full-size borders); frame 0 matches closely; darks, particles and empty space match.
  - Not fixed (3-round limit reached): the core line's strength is a trade-off the agents disagreed on across rounds (round 1: missing; round 3: too crisp / missing on most ridges). Remaining straightness at some junctions comes from near-equal seed weights (a weighted Voronoi border between equal weights is a straight bisector); the low-frequency bend curves long borders but not short ones.

## 6. Render times

Machine: 4 CPU cores, software WebGL through ANGLE/SwiftShader, no GPU.

| Video | 1080p measured (whole video, 152 frames) | per frame |
|---|---|---|
| `01-V1-aurora-streaks.mp4` | 199 s (3.3 min) | 1.31 s |
| `02-V2-aurora-streaks.mp4` | 196 s (3.3 min) | 1.29 s |
| `03-V1-voronoi-glow.mp4` | 225 s (3.8 min) | 1.48 s |
| `04-V2-voronoi-glow.mp4` | 230 s (3.8 min) | 1.51 s |

**4K estimate:** measured in the ZIP test as 10 extra 4K frames: **2.10 s/frame for aurora-streaks (~5.3 min per 152-frame video)** and **2.06 s/frame for voronoi-glow (~5.2 min)**. The shader always renders at 3840×2160; `--scale=0.5` only
downsamples the screenshot, so 4K costs mainly the larger PNG screenshot and encode.

## 7. What couldn't be matched, and why

- **aurora-streaks: ray shape and late layout.**
  - **Ray shape:** the reference's rays are straight, slightly slanted streaks. Ours are
    sampled through a per-column shear of a fitted curtain edge. With a strong lean they
    bend into fabric-like folds; with a weak one they turn vertical, which an agent
    rejected in round 2. A correct fix needs a ray model with one lean per region, not per
    column. It wasn't feasible within the three rounds.
  - **Layout from about 4 s:** the fitted curtain puts the light in mid-height blobs where
    the reference has a diagonal band rising from the bottom. The model fit error grows at
    the end because the reference cuts to a black card.
  - **Hotspots:** ours are larger mint-white blooms rather than thin aqua streaks.
- **voronoi-glow: border lines and peak glow.**
  - The thin line the reference shows faintly on its brightest borders is deliberately not
    drawn: on request, videos 3 and 4 show no line or streak (§1c).
  - Without it, the peak glow is about 10% dimmer than the reference's.
  - The reference's faint concentric fringes and ring-like banding come from its
    compression and were not reproduced on purpose.
- **Black end card:** the reference's last frame is a black stock-site end card. It is not part
  of the design, so our last frames continue the motion (fits hold or extrapolate there).
- **Watermark:** ignored, as instructed. Nothing of it is in our videos.
- **Audio:** the reference's AAC track is digital silence (−91 dB) and no audio was provided,
  so the videos have no audio stream.
- **Compression detail:** the references are 898×506 previews at ~0.2–0.4 Mbit/s. Their
  macro-blocking, dust specks and contour banding raise `detail_lapvar` and grain-like texture.
  We matched grain with a film-grain pass but did not imitate compression artefacts. We did
  add a few dust specks to B, at the agents' request.
- **Motion:** now matched in timing, drift direction and speed, and smoothness (§1b). What is
  left: B still has somewhat more small pops than the reference (cells growing and shrinking
  where the fit relocates a seed), and B's bottom band drifts right a little more slowly than
  in the reference. A's rays still bend where the reference's are straight (above), which
  changes how individual rays slide, though their speed and direction now match.
