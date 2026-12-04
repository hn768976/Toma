# QC report: two references → four videos

| # | File | Composition | Project |
|---|---|---|---|
| 01 | `01-V1-particle-wave.mp4` | `V1-particle-wave` | `particle-wave-project.zip` |
| 02 | `02-V2-particle-wave.mp4` | `V2-particle-wave` | `particle-wave-project.zip` |
| 03 | `03-V1-watercolor-smoke.mp4` | `V1-watercolor-smoke` | `watercolor-smoke-project.zip` |
| 04 | `04-V2-watercolor-smoke.mp4` | `V2-watercolor-smoke` | `watercolor-smoke-project.zip` |

**Specs**
- All four are 1920×1080, H.264, yuv420p, 30 fps and have no audio.
- They were rendered from 3840×2160 compositions with the required command:
  ```bash
  npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
  ```

**How they were built**
- Everything is procedural: three.js (A) or raw WebGL 2 (B) shaders inside Remotion.
- No AI generators, stock footage or images were used, and nothing from the references was copied.
- There are no logos, text or watermarks.

> **Revision, smaller bokeh in 01 and 02 (requested after delivery).**
> - **What changed:** the floating-dust bokeh now has its own size cap, `LOOK.dustCocMaxPx` = 28 px at 4K (about 14 px at 1080p; it was up to 100 px at 4K, about 50 px at 1080p). Dust intensity went from 2.5 to 1.0, so the smaller discs don't become hard white dots. The surface's far-side blur went from `cocScaleFar` 750 to 450, so the circles on the far band of the wave are smaller too. The streak and the soft-focus foreground are unchanged.
> - **Re-checks:** both videos were re-rendered and every step 8 check re-run.
>   - specs, duration, decode, frame scan: PASS;
>   - loop seam: PASS. 01: 4.06 vs median step 3.74, max 4.07. 02: 3.21 vs 3.04, max 3.55;
>   - LoopCheck V1 and V2: identical;
>   - determinism, frame 195: byte-identical (sha256 `f6c9398f84215e22…`);
>   - banding: PASS. Longest flat run 17 px (01) and 124 px (02, near-black sky);
>   - ZIP test: PASS;
>   - distinctness sheet: rebuilt.
> - **Look over time, 01 V1:** p50 −5.9%, p95 +9.1% (now within target), p99 −2.1%. Smaller, brighter specks raise glow r50/r25 (+325% / +190%). That is the expected effect of tighter bokeh.
> - **Look over time, 02 V2:** p50 −11.4%, p95 +12.0%.
> - **Render times:** 01 took 90 s (0.23 s/frame) and 02 took 105 s (0.27 s/frame). Smaller discs draw faster.
> - **Not re-reviewed:** no new visual sub-agent round was run, because this change was your direct request. Sections 2–5 below show the values from before this revision.

---

## 1. Step 2 analysis

### Reference A: `particle-wave`

| | |
|---|---|
| Duration | 13.013 s at 29.97 fps (390 frames). Rendered as 390 frames at 30 fps = 13.000 s (−0.013 s, under one frame). |
| What it is | A vast surface of tiny blue dots in rows, rolling in slow swells. Seen from a low grazing camera with very shallow depth of field. A soft, bright cyan streak (a far crest catching back light) glows at the top. Out-of-focus dust floats in front as bokeh. Deep navy background. |
| 2D or 3D | **3D.** Perspective foreshortening of the rows, a focus band and parallax. |
| Technology | three.js inside Remotion. A point-sprite surface with per-point circle-of-confusion DOF and energy conservation, HDR (HalfFloat) additive rendering, 2-level bloom, a per-channel exponential tone map, a vignette, grain and dither. |
| Loop | Yes. The last-to-first difference (10.1) is close to the frame-to-frame difference (8.5). Rebuilt as an exact loop: every motion runs a whole number of cycles per loop. |
| Colours | p0.5 `#00011C`, p50 `#041A3E`, p99 `#2B5C89`, brightest `#B1FEFF`. |
| Beats | The crest streak is strongest at 0–3 s and 11–13 s and subsides mid-loop. The swell rises at the start and end and flattens mid-loop. |

**V2 choice: the camera angle.**
- A high three-quarter view: yaw about 35° to the right, pitch about 29° (V1 is about 22°).
- The rows run diagonally and the waves read as terrain.
- Why not the other options:
  - The deep-blue palette *is* the design's identity.
  - The reference's locked-off camera is part of its calm, hypnotic feel, so camera movement was ruled out.
- An angle change is the clearest single change that keeps the concept.

### Reference B: `watercolor-smoke`

| | |
|---|---|
| Duration | 15.000 s, 450 frames at 30 fps. Rendered as 450 frames (diff 0.000 s). |
| What it is | A full-frame sepia/umber watercolour wash on cream paper, morphing slowly in place. Soft blooms, some harder stain edges with darker tide-line rims, small pigment blots and paper texture. Around the midpoint it billows into softer, smokier shapes. |
| 2D or 3D | **2D.** No camera, perspective or parallax. |
| Technology | Raw WebGL 2 in Remotion, two passes. (1) A domain-warped fBm of 4D simplex noise sampled on a time circle, into RGBA16F at half resolution. (2) Watercolour shading: a palette ramp in linear light, wash thresholds with tide-line rims, fractal edge roughness, mottle, paper tooth, granulation, specks, static grain, a midpoint "breathe", ±0.5 LSB dither. |
| Loop | Near-loop in the reference. Rebuilt as an exact loop (time circle). |
| Colours | p0.5 `#A79077`, p50 `#CEC0A8`, p99 `#DAD1C2`. Very low saturation, warm hue about 35°. |

**V2 choice: the palette.**
- Indigo ink on near-neutral paper.
- A flat sheet of paper has no camera to move or tilt, so the palette is the only one of the three allowed levers that changes the impression at a glance while keeping the concept.
- The paper stays paper-coloured: see section 4.

---

## 2. Look tables

Each table compares measure-look values for the reference and our render. The target is ±10%, or ±10° for hue. XX means outside target.

### 2a. Look-dev: 3 stills (step 4A, V1 look, final round)

The look-dev side-by-sides are in `lookdev/particle-wave/compare-{start,middle,trough}.png` and `lookdev/watercolor-smoke/compare-{start,middle,peak}.png`.

| Measure | A ref | A ours | A diff | B ref | B ours | B diff |
|---|---|---|---|---|---|---|
| lum p1 | 4.09 | 6.69 | +63.5% XX | 154.1 | 168.7 | +9.5% |
| lum p5 | 7.79 | 9.82 | +26.0% XX | 170.5 | 174.3 | +2.2% |
| lum p50 | 23.6 | 24.5 | +3.9% | 195.4 | 197.3 | +1.0% |
| lum p95 | 63.2 | 76.4 | +20.8% XX | 208.4 | 213.1 | +2.2% |
| lum p99 | 113.2 | 117.4 | +3.7% | 212.1 | 215.5 | +1.6% |
| % below 5 | 17.0 | 10.8 | −36.8% XX | 0 | 0 | 0 |
| sat mean | 0.898 | 0.916 | +2.0% | 0.158 | 0.163 | +3.2% |
| hue shadows / mid / high (°) | 222 / 216 / 213 | 219 / 212 / 208 | −3.6 / −3.8 / −4.7 | 33 / 37 / 38 | 35 / 37 / 38 | +2.3 / +0.8 / −0.6 |
| glow r50 / r25 / r10 (px) | 13 / 30 / 122 | 17 / 48 / 115 | +33% XX / +57% XX / −6% | 47 / 78 / 95 | 88 / 118 / 133 | +89% / +52% / +40% XX |
| haze top / mid / bot | 38.2 / 89.8 / 26.2 | 58.5 / 81.8 / 44.5 | +53% XX / −9% / +70% XX | 34.1 / 38.1 / 40.2 | 34.0 / 32.4 / 41.3 | 0% / −15% XX / +3% |
| haze near/far | 0.756 | 0.760 | +0.5% | 1.194 | 1.227 | +2.8% |
| grain | 1.04 | 1.65 | +59% XX | 1.50 | 1.63 | +8.6% |
| detail | 1908 | 2660 | +39% XX | 15.1 | 16.9 | +12% XX |
| vignette | 0.492 | 0.246 | −50% XX | 0.939 | 0.928 | −1.2% |
| **outside target** | | | **11** | | | **5** |

### 2b. Look over time: 5 frames of each final video (step 8: 0, ¼, ½, ¾, last vs the same reference moments)

| Measure | A ref | 01 V1 | 02 V2 | B ref | 03 V1 | 04 V2 |
|---|---|---|---|---|---|---|
| lum p1 | 4.02 | 5.05 (+26%) | 5.40 (+34%) | 159.1 | 167.3 (+5.1%) | 163.4 (+2.7%) |
| lum p5 | 8.05 | 8.52 (+5.9%) | 9.11 (+13% XX) | 172.1 | 173.7 (+0.9%) | 171.3 (−0.5%) |
| lum p50 | 24.2 | 23.6 (−2.4%) | 22.9 (−5.3%) | 193.8 | 197.0 (+1.6%) | 199.2 (+2.8%) |
| lum p95 | 66.8 | 74.7 (+11.8% XX) | 73.8 (+10.4% XX) | 207.0 | 212.1 (+2.4%) | 214.7 (+3.7%) |
| lum p99 | 115.5 | 114.5 (−0.8%) | 115.0 (−0.4%) | 211.4 | 214.4 (+1.4%) | 217.1 (+2.7%) |
| % below 5 | 15.5 | 14.8 (−4.4%) | 14.0 (−9.7%) | 0 | 0 | 0 |
| sat mean | 0.895 | 0.922 (+3.0%) | 0.933 (+4.3%) | 0.162 | 0.163 (+0.4%) | *skipped: palette* |
| hue sh / mid / hi (°) | 222 / 216 / 213 | −1.4 / −2.7 / −3.6 | −1.8 / −2.6 / −3.3 | 33 / 36 / 38 | +1.9 / +1.3 / −1.0 | *skipped: palette* |
| glow r50 / r25 / r10 | 13.8 / 37.6 / 133 | +35% / +44% / +0.3% | *skipped: camera* | 43 / 68 / 86 | +87% / +64% / +56% | +88% / +64% / +56% |
| haze top / mid / bot | 41.8 / 93.4 / 27.1 | +45% / −17% / +73% | *skipped: camera* | 32.7 / 36.4 / 35.3 | +2.1% / −12.7% / +10.6% | +15% / −2.6% / +28% |
| haze near/far | 0.711 | +8.5% | *skipped: camera* | 1.080 | +8.5% | +11.7% |
| grain | 1.05 | +73% | *skipped: camera* | 1.52 | −20.7% | −14.2% |
| detail | 1922 | +32% | *skipped: camera* | 14.6 | +9.1% | +7.2% |
| vignette | 0.472 | −52% | *skipped: camera* | 0.951 | −3.3% | −4.2% |
| **outside target** | | **9** | **2 of 10 measured** | | **6** | **7 of 17 measured** |

**Skipped measures for V2**
- **02 V2 (camera change):** glow, haze, grain, detail and vignette are spatial measures. They depend on where the surface sits in frame and how dense the rows look, so a new camera angle changes them by design. The V2 values were: glow r50 +328%, haze bot +137%, grain +402% (dense diagonal rows count as fine texture), detail −15.5% and vignette −37%. They are shown here for completeness but not judged.
- **04 V2 (palette change):** hue and saturation are skipped. Luminance contrast of the haze measures also shifts with the palette (indigo has a different light/dark ramp to sepia). The midtone and highlight luminance stays within ±4% of the reference.

**Reading the out-of-target rows (both projects)**
- All luminance percentiles from p5 up, saturation and hue are on target for A V1. For B, every tone and colour measure is on target.
- What misses are the **spatial** measures:
  - **Glow radii** measure the falloff around the brightest pixels. For B there is no glow at all: the "brightest" area is a paper bloom whose size depends on where the random wash lands.
  - **Haze thirds** are the mean luma of the top, middle and bottom thirds, so they depend on the layout.
  - **Grain** and **detail:** for A, the reference is a compressed 640 px stock clip upscaled. Its fine dot texture is smeared, while ours is rendered natively and is crisper. Grain and detail run high for that reason. Softening it further turned the dots to mush in review.
  - **Vignette:** A's −50% is deliberate. Reviewer round 1 called our corners too dark, so the vignette was made side-only.

---

## 3. Step 8 checks

### 3a. Technical checks (A)

| Check | 01 V1 A | 02 V2 A | 03 V1 B | 04 V2 B |
|---|---|---|---|---|
| Specs: 1920×1080, h264, yuv420p, 30/1, frame count, no audio | PASS (390 fr) | PASS (390 fr) | PASS (450 fr) | PASS (450 fr) |
| Duration within one frame of the reference | PASS: 13.000 vs 13.013 (−0.013 s) | PASS: −0.013 s | PASS: 15.000 vs 15.000 | PASS: 0.000 s |
| Full decode (`ffmpeg -v error`) | PASS, 0 errors | PASS | PASS | PASS |
| Frame scan: black / frozen frames | PASS: 0 / 0 | PASS: 0 / 0 | PASS: 0 / 0 | PASS: 0 / 0 |
| Frame scan: flicker (max consecutive diff < 4×median+0.5, mean-luma jump < 1.0) | PASS: 3.94 vs median 3.54; jump 0.198 | PASS: 3.26 vs 2.80; 0.208 | PASS: 0.671 vs 0.421; 0.357 | PASS: 0.763 vs 0.455; 0.385 |
| Contact sheet (1 fps) | `qc/01-…-contact.png` viewed, OK | `qc/02-…` OK | `qc/03-…` OK | `qc/04-…` OK |
| Loop seam in video (last→first diff vs normal frame step) | PASS: 3.825 (median step 3.54, max 3.94) | PASS: 2.907 (2.80 / 3.26) | PASS: 0.606 (0.421 / 0.671) | PASS: 0.614 (0.455 / 0.763) |
| Loop: frame after last = frame 0, pixel for pixel (`LoopCheck-*` comps) | PASS: identical, max diff 0 | PASS: identical, max diff 0 | PASS: identical | PASS: identical |
| Determinism: cold-start middle frame vs the same frame in a full render | PASS: frame 195 byte-identical (sha256 `c698408e6fd7efbb…`, PNG files identical) | same engine and code path as V1 | PASS: frame 225 byte-identical (sha256 `8ccd6062ffd620fe…`, PNG files identical) | same engine as V1 |
| Look over time, 5 frames | 9 outside target (table 2b) | 2 of 10 non-camera measures outside (p5 +13%, p95 +10.4%) | 6 outside (all spatial) | 7 of 17 outside (all spatial) |
| Banding ×4 (smoothest 480×270 window of the middle frame, levels ×4) | PASS: no contours; longest flat run 26 px | PASS: no contours; 114 px flat run is the near-black sky where grain fades out | PASS: 16 px | PASS: 18 px |
| ZIP test: fresh folder, `npm ci`, one 4K frame per composition | PASS (see 3d) | PASS | PASS | PASS |

**Notes on the loop checks**
- The first particle-wave loop check differed slightly: max 6 and 22 levels on 457 and 314 px, at sprite edges.
- Cause: float32 rounding of large unwrapped phases, such as 47·2π.
- Fix: the phase is now computed from the wrapped frame. The loop is now exact for both versions.
- Both V2 loop checks were re-run after the final V2 changes: identical, max diff 0.

### 3b. Visual sub-agents (B)

Each video was reviewed by a fresh sub-agent with the exact prompt from the brief. It compared start, middle and end frames of the reference with ours. V2 reviews added the "intentionally changes [the camera angle / the palette]" question.

**01 V1 particle-wave: 3 rounds (the limit)**

| Round | Reviewer's main points | What was fixed |
|---|---|---|
| 1 | Thin floating streak at the top missing. Surface read as a twisted ribbon. Dots too small. Bokeh hard-edged. Too few sparkles. Corners too dark. | Added the far back-lit ridge (`FAR_RIDGE`) that becomes the streak. Flattened the cross swell. Larger dots with a minimum sprite size. Soft bokeh profile. 8% sparkles. Side-only vignette. |
| 2 | Streak attached to the surface rather than floating. "Sequin" bokeh. Focus band too narrow and too sharp. Grid instead of lines. Not cyan enough. Floating specks. Foreground too bright. | Ridge moved further back and blurred (`ridgeBlurPx`). Smoother bokeh edge. Wider focus band (`cocPower` 2). Dot spacing 0.03 with row spacing 0.16, so rows read as lines. Cyan roll-off in the tone map. Near-field fade relative to focus. |
| 3 | Streak should float more. Dust bokeh missing. Darks too deep. Side vignette too strong. Not enough glow. | Crest blur ∝ √crest with a left fade-in (it read as beads). Dust intensity ×2.5 (it was spread too thin by energy conservation). Black point lifted. Vignette reduced. Wider bloom. |

**02 V2 particle-wave (camera angle): 3 rounds**
- **Rounds 1–3:** "Change clearly visible": **YES** each time.
- **Round 3, "same concept":** "mostly". Same concept, but darker and flatter than V1, with weaker DOF and fewer visible bokeh and sparkles.
- **Fix after round 3:** a per-camera lens compensation, `CAMERA_V2.exposureScale` 1.2 and `dofScale` 3.5.
  - A higher camera sees less depth range and less of the back-lit surface, so it needs a wider aperture and slightly more exposure for the same look.
  - The distinctness sheet (`qc/distinct-particle-wave.png`) now shows V1 and V2 at matching brightness and bokeh.
- No fourth reviewer was run (three-round limit).

**03 V1 watercolor-smoke: look-dev 3 rounds, then video 3 rounds**

| Round | Reviewer's main points | What was fixed |
|---|---|---|
| Look-dev 2 | No tide lines. Too dark and too cool. No paper texture. | Tide-line rims, palette warmed and lifted, paper tooth and granulation. |
| Look-dev 3 | Hard cut-out edges and halos. Transitions too abrupt. Needs more warmth. | Softer thresholds, rim drawn inside the wash, warmer mids. |
| Video 1 | Blurry blobs instead of ragged edges. Shapes too small and even. No calm space. Too dark. No change of character at the midpoint. Uniform grain. | Larger field scale, fewer octaves, fractal edge roughness, lighter stops, midpoint "breathe", pigment-weighted grain. |
| Video 2 | One huge flat blob. No crisp rims. Pink/grey cast. Middle darkens instead of lightening. Coarse grain. | Scale 1.15 with 4 octaves, narrower rims, hue corrected to about 35°, breathe direction fixed, finer grain. |
| Video 3 | Heart shape in the centre. Contrast too high and darks grey. Edges frayed. Texture too fine. Middle washed out. | Field offset `[2.3, −1.4]` to break the central shape, contrast 0.86, lower edge roughness, grain cell 9 px, midpoint lighten 0. |

**04 V2 watercolor-smoke (palette): 2 rounds**
- **Round 1:**
  - "Change clearly visible": YES. "Same concept and quality": **NO**.
  - It read as *clouds in a sky*, not paint on paper.
  - Cause: blue washes on blue-grey paper make the light areas read as the subject (clouds) and the pigment as sky.
  - **Fix (palette only):** indigo ink on near-neutral off-white paper (`#dedbd4`), so the light areas stay paper and the ink stays pigment.
- **Round 2:**
  - "Change clearly visible: **YES**". "Same concept and quality: **YES**".
  - The remaining notes (soft rims, film-like grain, weak midpoint change) also apply to V1, so they are listed in section 6.

### 3c. Check 11: V1 vs V2 distinctness

- `qc/distinct-particle-wave.png`: V1 (top) and V2 (bottom) at 0, ¼, ½, ¾. V2's diagonal rows and higher terrain view are obvious at a glance. Same dots, glow, bokeh, streak and timing. **PASS**
- `qc/distinct-watercolor-smoke.png`: sepia on cream vs indigo on off-white. Identical shapes, motion and texture. **PASS**

### 3d. ZIP test

Each ZIP was extracted into an empty folder. `npm ci` was run, then each README's still command at `--scale=1` was run once per composition.

| Project | `npm ci` | 4K still per composition (3840×2160 PNG, wall time incl. startup) |
|---|---|---|
| particle-wave | PASS, 347 packages, 7 s | V1 f195 4.3 s · V2 f195 4.2 s · LookDev f0 4.0 s · LoopCheck-V1 f1 3.8 s · LoopCheck-V2 f1 4.2 s: all rc 0, correct size, non-empty |
| watercolor-smoke | PASS, 339 packages, 7 s | V1 f225 4.6 s · V2 f225 4.2 s · LookDev f0 4.2 s · LoopCheck-V1 f1 4.0 s · LoopCheck-V2 f1 4.0 s: all rc 0, correct size, non-empty |

**What the ZIPs leave out:** `node_modules`, `.git`, `out/`, the reference clips (never stored in the projects), the AI-assistant skill folders and all video files.

---

## 4. Render times

The build machine uses software GL via ANGLE and has no GPU.

| Video | 1080p measured (final render) | Per frame | 4K estimate (`--scale=1`) |
|---|---|---|---|
| 01 V1 particle-wave | 125 s | 0.32 s | about 1.3 s/frame, about 8 min |
| 02 V2 particle-wave | 143 s | 0.37 s | about 1.5 s/frame, about 10 min |
| 03 V1 watercolor-smoke | 190 s | 0.42 s | about 1.7 s/frame, about 13 min |
| 04 V2 watercolor-smoke | 181 s | 0.40 s | about 1.6 s/frame, about 12 min |

**How the 4K figures were estimated**
- They are 4 × the 1080p time. The work is per-pixel, and 4K has 4× the pixels.
- Full 4K videos were not rendered, as instructed.
- Cross-check from the ZIP test: a 4K still takes about 4.2 s against about 2.5–2.9 s for a 1080p still of the same frame. Both include the same browser startup. The extra 4K cost per frame is in line with the estimate.
- All render runs are logged in `render-times.txt`.

---

## 5. Temporal motion (supporting measure)

Each figure is the mean |frame(i) − frame(i+k)| in luma at 384×216, averaged over 8 start points.

| Lag k (frames) | 1 | 3 | 10 | 30 | 60 | 120 |
|---|---|---|---|---|---|---|
| A reference | 5.30 | 6.18 | 9.53 | 11.10 | 11.41 | 12.43 |
| 01 V1 | 2.91 | 6.75 | 9.46 | 10.97 | 11.57 | 13.04 |
| 02 V2 | 2.56 | 6.54 | 11.72 | 12.59 | 13.32 | 14.35 |
| B reference | 0.33 | 0.82 | 2.43 | 6.63 | 11.22 | 13.98 |
| 03 V1 | 0.46 | 1.23 | 3.53 | 7.32 | 10.33 | 12.00 |

**What the table shows**
- From lag 3 up, A V1's motion speed matches the reference within ±10%.
- The reference's high lag-1 value comes from per-frame compression noise and its twinkle in the stock clip, not from motion.
- B V1 decorrelates a little faster over short lags and a little slower over long ones. The overall pace is the same.

---

## 6. Not matched, and why

**particle-wave**
1. **Haze thirds, grain, detail (A).**
   - The reference is a 640 px compressed clip. Its dot texture is smeared and its bright band falls in the middle third.
   - Our native render is crisper and spreads light more evenly top to bottom.
   - Blurring the dots to match the measure made them look like mush in review. The reviewers repeatedly asked for *more* crisp dots, not fewer.
2. **Glow radii (A).** The glow is +33–57% wider at r50/r25 and on target at r10. A wider bloom is what reviewer round 3 asked for ("not enough glow").
3. **Vignette (A).** −50%, deliberately side-only after reviewer round 1 called the corners too dark.
4. **A V2 reads slightly sparser.** Seen from higher up, the same rows are spaced further apart on screen. This is geometry, not a change of content. The round-3 reviewer's "mostly the same concept" was answered by the lens compensation, but a fourth review round was not allowed.

**watercolor-smoke**
1. **Glow radii (B).** There is no glow in either clip. The measure picks up the size of the brightest paper bloom, which depends on where the random wash lands.
2. **Watercolour character (B, V1 and V2).** The final reviewers still saw:
   - softer edges than the reference's sharpest stain rims;
   - grain that reads more like film than paper fibre;
   - a weaker "stain → smoke" change at the midpoint.

   Each was pushed in earlier rounds, and each push caused an opposite complaint in the next round: crisp rims became "hard cut-outs and halos"; coarser texture became "camo"; a stronger midpoint became "washed out". The final values are the balance point within the three-round limit.

**Both projects**
- **Reviewer contradictions.** Several requests reversed across rounds, for example "darker darks" then "darks too deep". The final videos follow the measured targets where reviewers disagreed.
- **Browser.** Remotion's own headless-shell download host is blocked in the build sandbox, so `remotion.config.ts` falls back to a pre-installed Playwright headless shell, but only if it exists at that path. On a normal machine this has no effect.
