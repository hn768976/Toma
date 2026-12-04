# QC report: two references → four videos

| # | File | Composition | Project |
|---|---|---|---|
| 01 | `deliverables/01-V1-cube-lattice-sweep.mp4` | `V1-cube-lattice-sweep` | cube-lattice-sweep (3D) |
| 02 | `deliverables/02-V2-cube-lattice-sweep.mp4` | `V2-cube-lattice-sweep` | cube-lattice-sweep (3D) |
| 03 | `deliverables/03-V1-led-matrix-glow.mp4` | `V1-led-matrix-glow` | led-matrix-glow (2D shader) |
| 04 | `deliverables/04-V2-led-matrix-glow.mp4` | `V2-led-matrix-glow` | led-matrix-glow (2D shader) |
| | `deliverables/cube-lattice-sweep-project.zip` | source, both 4K compositions, README | |
| | `deliverables/led-matrix-glow-project.zip` | source, both 4K compositions, README | |

**Stack:** Remotion 4.0.548, React 19.3.1, three 0.178.0, @react-three/fiber 9.2.0, postprocessing 6.39.6. All versions are pinned exactly, and each project has its lockfile.

**Compositions:** 3840×2160 at 30 fps.

**Deliverables:** 1920×1080 H.264, yuv420p, CRF 16. They were rendered with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.

**Build machine:** a 4-core cloud VM (Intel Xeon 2.1 GHz) with no GPU. WebGL2 runs in software through ANGLE.

---

## 1. Analysis of the references

### Reference A: `cube-lattice-sweep`

**Clip:** 898×506, 29.97 fps, 120 frames, 4.01 s.

**Audio:** the clip carries an AAC track, the stock site's preview music. It was not used; see §8.

**What it shows:** a straight-on, mirror-symmetric view of a wall of frosted glass cubes held in a grey metal truss. The visible grid is about 13×7 cells, with a pitch of about 69 px at 898 wide.

**Light:**
- A train of point lights travels horizontally behind the glass, at about 0.556 cube pitch per frame. The lights alternate cyan-teal and red.
- Four lights pass in 120 frames, so frame 60 looks like frame 0 with the colours swapped. The clip is a seamless 4-second loop.
- Each light produces three things:
  - A hot white core, with bloom that spills over the bars.
  - A soft, column-shaped falloff through the glass. Fitted, it falls off faster vertically than horizontally (absorption length X 11.4, Y 6.5).
  - Thin glints on the rails in the complementary colour: red rails while the light is cyan, and vice versa.

**Structure:**
- A central window of 7 columns stays fixed.
- The side blocks (|column| ≥ 4) step back by about 0.8 pitch and return once per loop, following a cosine. Diagonal depth beams show at the window edge.
- In the side blocks:
  - The vertical rails glow in the complementary colour (the "red neon lines").
  - The horizontal beams glow in the light's own colour (the "cyan strips").

**Look:**
- High-key in the cyan phase: p50 0.64 and almost no true black.
- Low-key and saturated in the red phase.
- Mild video softness, slight grain, and no real vignette.

### Reference B: `led-matrix-glow`

**Clip:** 898×506, 30 fps, 300 frames, 10.0 s, no audio.

**What it shows:** a fixed 13×7 grid of round LEDs on black. Fitted, the pitch is 69 × 80.1 px, and the top and bottom rows are cut by the frame.

**Motion:**
- Each LED's level follows a soft, slowly drifting field.
- About 70% of the LEDs are clearly lit, inside diagonal bands that run from upper-left to lower-right.
- Dark diagonal bands separate them, and those areas are empty black.

**LEDs:**
- Brighter LEDs are bigger and have an over-exposed white core with a green halo.
- Dim LEDs are small and green-tinted.
- Behind each lit region sits a broad, soft green wash of light.

**Loop:** the clip is a seamless loop; frame 300 flows into frame 0.

**Look:** saturated emerald green (hue ≈ 128°), with whitened highlights. It is slightly soft, like compressed video, and has no grain.

---

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow) measures:
- luminance percentiles and clipping;
- saturation, and hue by shadows, midtones and highlights;
- glow falloff (r50, r25, r10);
- haze contrast by zone;
- grain, detail and vignette.

Each project has three key-moment look-dev stills (`LookDev-start`, `-middle`, `-peak`). For each moment, the `lookdev/` folder holds `compare-<moment>.png`, laid out as reference | render | difference ×3. The look settings live in `src/look.ts`.

**How the look was fitted:**
- **A:** the panel falloff and glass absorption were fitted to the reference by least squares (`scripts/fit-panels.py`).
- **B:** the whole LED model was fitted by least squares (`scripts/fit-led-look.py`): core, halo, two fog terms and the highlight-bleed tone curve.
- **Both:** values were then adjusted after the look checks and visual-match rounds.

### Final look-dev measures (mean of the three key moments; target ±10%, hue ±10°)

| measure | A ref | A mine | A diff | B ref | B mine | B diff |
|---|---|---|---|---|---|---|
| lum_p1 | 0.026 | 0.046 | +81% ✗ | 0.009 | 0.009 | −5% |
| lum_p5 | 0.075 | 0.103 | +37% ✗ | 0.020 | 0.018 | −8% |
| lum_p50 | 0.338 | 0.361 | +7% | 0.176 | 0.195 | +10% |
| lum_p95 | 0.904 | 0.902 | −0% | 0.750 | 0.798 | +6% |
| lum_p99 | 0.978 | 0.996 | +2% | 0.994 | 1.000 | +1% |
| pct_above_90 | 9.62 | 10.38 | +8% | 3.79 | 4.50 | +19% ✗ |
| pct_below_5 | 6.05 | 2.97 | −51% ✗ | 25.6 | 25.1 | −2% |
| sat_mean | 0.548 | 0.516 | −6% | 0.699 | 0.706 | +1% |
| hue_shadow | 333.8° | 355.4° | +22° ✗ | 127.0° | 129.0° | +2° |
| hue_mid | 355.6° | 7.1° | +11° ✗ | 128.4° | 126.6° | −2° |
| hue_high | 153.0° | 154.3° | +1° | 119.2° | 126.7° | +8° |
| glow_r50 | 0.211 | 0.224 | +6% | 0.026 | 0.035 | +32% ✗ |
| glow_r25 | 0.325 | 0.331 | +2% | 0.177 | 0.337 | +91% ✗ |
| glow_r10 | 0.552 | 0.685 | +24% ✗ | 0.738 | 0.720 | −2% |
| haze_top / mid / bot | | | −5 / +5 / +2% | | | +6 / −0 / +13% |
| haze_near / far | | | −11 / −22% | | | +12 / −1% |
| grain | 0.272 | 0.273 | +0% | 0.163 | 0.333 | +105% ✗ |
| detail | 491 | 681 | +39% ✗ | 39.0 | 13.6 | −65% ✗ |
| vignette | 0.295 | 0.917 | +211% ✗ | 1.265 | 1.301 | +3% |

**Why the ✗ items remain:**
- **A blacks, hue and vignette.** The reference's darkest pixels in the red phase are maroon-magenta gaps (hue 334°). Ours sit nearer pure red. Pulling the red toward magenta pushed hue_mid to 292°, so it was reverted. The vignette ratio compares the corners with the centre box; it is driven by where the hot core sits, not by a lens vignette (neither image has one).
- **B grain and detail.** The reference is a compressed upscale: soft, and with block noise in flat areas. Ours is clean. Adding fake compression mush was judged worse than leaving it.
- **B glow_r25.** In the reference the brightest pixel often falls in the watermark band. The metric anchors on that peak, so it is unreliable for B (§8).
- **B pct_above_90 (+19%).** Our cores clip slightly more. Lowering them made the cores too grey in the look check.

### Look checks (fresh sub-agent each round; lighting, atmosphere and texture only)

**A1** (pairs: start, middle, peak)
- The reference has a large soft bloom that washes over the bars.
- It has red rim accents and cyan nodes; ours had neither.
- The reference is more saturated; ours was grey and matte, with no glints.

**A2**
- The bloom is too tight and has a hard edge.
- The outer cells are too grey.
- The red accents don't glow.
- The glints are too regular.
- The truss is matte.

**A3**
- The reference is brighter and milkier, with cyan fill.
- Our glow is an ellipse with an edge.
- There is an extra row of glint blobs.
- The red strips are weak.

**Changes made across A1–A3:**
- Bloom (postprocessing, half-resolution).
- Glass transmission with absorption fitted to the reference.
- A hot core with a power falloff (coreBeta).
- Light leaking along the gaps, with a vertical term.
- Rail glints in the complementary colour, irregular per rail.
- Side strips.
- Lower truss albedo, plus a silhouette term.
- Grain and dither.
- Glint width and gain, and leak gain, tuned in the last round.

**Not changed:** the A3 haze fill. Raising it lifted the blacks well past the reference.

**B1**
- Findings:
  - There is far more ambient green haze in the reference.
  - The reference's cores are whiter.
  - Its glows are bigger and softer.
  - Its dim LEDs turn green.
- Fixes:
  - Two-scale fog.
  - Dim-LED tint (`coreDimTint`).
  - Halo refit.

**B2**
- Findings:
  - The haze is still weaker.
  - The halos read as saturated green rings, not white-to-pale green.
  - Dim dots stay white.
- Fixes:
  - A camera-style highlight-bleed tone curve, which desaturates bright light. The full model was refit (cost 1147 → 472).
  - Cubic dim tint.

**B3**
- Findings: the haze is still the largest difference; the cores are slightly mint.
- Fixes: bleed 0.7 / power 2.2.
- Not changed: the haze level. A wider fog raised p1/p5 by 60–90% on the look-dev stills. It was resolved later in the visual-match rounds with the "slab" wash (§4).

---

## 3. Verification (step 8)

### Pass/fail summary

| Check | 01-V1 cube | 02-V2 cube | 03-V1 LED | 04-V2 LED |
|---|---|---|---|---|
| Spec: 1920×1080, h264 High, yuv420p, 30/1, no audio | ✅ | ✅ | ✅ | ✅ |
| Frames / duration vs reference | ✅ 120 / 4.000 s vs 4.010 s (−0.3 frame) | ✅ same | ✅ 300 / 10.000 s vs 10.000 s (0) | ✅ same |
| Full decode (`ffmpeg -f null`), errors | ✅ none | ✅ none | ✅ none | ✅ none |
| Black frames / dark holes / frozen runs / flicker | ✅ 0 / 0 / 0 / 0 | ✅ 0 / 0 / 0 / 0 | ✅ 0 / 0 / 0 / 0 | ✅ 0 / 0 / 0 / 0 |
| Step median / wrap step (last → first) | 0.037 / 0.059 | 0.032 / 0.041 | 0.024 / 0.021 | 0.022 / 0.019 |
| Loop: frame N == frame 0 (`LoopCheck-next` vs `-first`) | ✅ pixel-exact (shared project) | ✅ | ✅ pixel-exact (shared project) | ✅ |
| Determinism: cold still == same frame in the full PNG sequence | ✅ frame 60, SHA-256 equal | ✅ frame 60, SHA equal | ✅ frame 150, SHA equal | ✅ frame 150, SHA equal |
| Banding (×4 levels, smooth dark areas): longest flat run / runs ending in a step | ✅ 29 px / 0 | ✅ 44 px / 7 | ⚠️ 79 px / 79 | ⚠️ 85 px / 127 |
| Look over time (5 frames) | ⚠️ see below | ⚠️ see below | ✅ mostly in range | ⚠️ palette intended |
| Visual match (3 rounds) | ⚠️ partial (§4) | ⚠️ partial | ⚠️ partial; round 3 fixed afterwards | ⚠️ partial; round 3 fixed afterwards |
| V1/V2 distinct, same design | ✅ camera angle | | ✅ palette only | |
| ZIP test: fresh extract, `npm ci`, 4K frame of each composition | ✅ | ✅ | ✅ | ✅ |

**Banding (⚠️ LED).**
- The shader adds a ±1/255 triangular dither, in 2×2-pixel cells at 1080p. It is faded out at pure black, so the black stays exactly `#000`.
- The lossless PNG frames show no banding.
- H.264 at CRF 16 smooths away part of the dither in the very dark green haze. In the ×4 stretched image, faint contour streaks show there; at normal levels they are invisible.
- Coarsening the dither from 1 px to 2 px cut the longest flat run from 253 px to 79 px.
- This residual comes from the encoder. A lower CRF or 10-bit output would remove it, but the prompt fixes CRF 16 and yuv420p.

**Determinism.** Every visual derives from `useCurrentFrame()`:
- noise is seeded (`@remotion/noise`, and mulberry32-style integer hashes for grain and dither);
- nothing uses `Math.random`, `Date.now`, `requestAnimationFrame`, `useFrame`, `useState` or TAA;
- each frame is drawn in a frame-keyed effect behind `delayRender`.

**Loops.** The frame number wraps modulo the duration, and the motion is periodic by construction:
- **Cube:** the lights travel exactly 2 spacings and the side-block recess is a full cosine.
- **LED:** time enters the 4D noise as a point on a circle.

Contact sheets (16 frames each) and the ×4 banding images are in `qc/`:
- `qc/<video>-sheet.jpg`
- `qc/<video>-band.jpg`

### Look over time (5 frames of the final videos vs the same 5 reference frames)

Frames: cube 0, 16, 31, 46, 100; LED 0, 75, 150, 225, 299.

| measure | 01-V1 | 02-V2 | 03-V1 | 04-V2 |
|---|---|---|---|---|
| lum_p1 | +16% | +14% | +18% (0.004 vs 0.003) | +18% |
| lum_p5 | +12% | +6% | +59% (0.013 vs 0.008) | +35% |
| lum_p50 | +11% | +6% | +3% | −14% |
| lum_p95 | +4% | +7% | −5% | −12% |
| pct_above_90 | +19% | +8% | −0% | −6% |
| pct_below_5 | −31% | −62% | +9% | +21% |
| sat_mean | −10% | −19% | +0% | +4% |
| hue_mid | +11° | +11° | −2° | −101° (amber, intended) |
| glow_r50 | +17% | −4% | +2% | −11% |
| haze_near / far | +0 / −37% | −11 / +15% | −2 / −22% | −8 / −27% |
| grain | +18% | +68% | +47% | +48% |
| vignette | +233% | +19% | +44% | +52% |

**How to read it:**
- The LED p1 and p5 values are within 1–2 code values of the reference. The large percentages come from dividing by very small numbers.
- V2 of the cube is a different camera, so its distribution is not expected to match exactly.
- The LED vignette and haze_far depend on where the lit bands happen to be in each frame (different noise, same statistics). Neither video has a lens vignette.

---

## 4. Visual match (fresh sub-agent per video and round, start/middle/end frames)

### 01-V1 cube

**Round 1**
- Findings:
  - No 3D depth: the side blocks were flat.
  - Nothing moved between start and middle.
  - A solid black 80×80 square in the end frame.
  - The glow was too big and blown out, with a circular halo edge.
  - The red was weak; the cyan side strips and nodes were missing.
- Fixes:
  - The 80×80 black square was a half-float overflow or NaN near the light that the bloom smeared into a square. Fixed with a distance floor (`d2 ≥ 0.02`) and an HDR clamp (4000). Frames 117–119 were verified clean, and `qc-video.py` now has a dark-hole detector.
  - Built the window and side-block structure, with the once-per-loop recess and diagonal depth beams.
  - Refit the core.
  - Added complementary vertical side strips and own-colour horizontal side strips.

**Round 2**
- Findings:
  - The core was still a clipped round disc hiding the grid.
  - The cyan horizontal beams were missing.
  - Depth was still weak.
  - The outer areas were too dark and saturated.
- Fixes:
  - The core is now a power falloff behind the glass absorption, so the bars stay visible through it.
  - Stronger horizontal side strips.
  - Truss silhouette term.
  - Bloom at half resolution.

**Round 3**
- Findings (remaining):
  - The side-block perspective reads less 3D than the reference.
  - The cyan horizontal beams are fainter.
  - The bars are thinner and more matte; there is no chrome look.
  - The light leaks at the top and bottom centre are missing.
  - The core shape differs slightly.
  - The hot spots are more uniform.
- Not fixed (rounds used up); listed in §8.

### 02-V2 cube (camera change)

**Round 1**
- The camera change is very clear.
- The very steep angle hid the cube structure.
- Point flares appeared along the light path.
- Red covered about 30% of the frame.

**Round 2**
- A black empty triangle at the top right.
- Red too strong.

**Fixes over rounds 1–2:**
- A gentler camera: position (−7.5, −1.6, 14.5), target (1, 0, 0), 32° field of view.
- A wider grid build (columns −16…90, rows −10…10), so no empty wedge shows.
- The shared look fixes from 01-V1.

**Round 3**
- Findings:
  - The camera change is clearly visible.
  - The concept is "partly the same".
  - There is too much red.
  - The frame is darker than the reference.
  - The cyan accents are missing.
  - Seams show where the side blocks step back. This is the intended once-per-loop motion, which an oblique view reveals.
  - There is a flare at the right edge, where the next light enters close to the lens.
- Documented in §8.

### 03-V1 LED

**Round 1**
- Findings:
  - Too much empty black: about 50 of 91 LEDs lit against about 70 in the reference.
  - The haze was weaker and tighter.
  - The large-scale pattern was different.
- Fixes:
  - Threshold lowered to −0.12.
  - Core response kept nearly flat.
  - Cubic dim tint.
  - Halo scale 7.5.
  - Diffuser-cell texture removed.

**Round 2**
- Findings:
  - Unlit bulbs showed as a faint grid of dark-green dots.
  - Still fewer lit LEDs (≈ 59%).
  - Round blobs instead of diagonal bands.
  - The haze clung to the clusters.
  - The halos read as neon rings.
  - The largest dots were slightly too big.
- Fixes:
  - `coreGate`: barely-on LEDs fade out, so the dark areas are empty.
  - Field rotated and stretched into 45° bands (`bandAngleDeg`, `bandStretch`).
  - Threshold lowered to −0.17.
  - Core growth 8.5 → 7.5.

**Round 3**
- Findings:
  - The broad haze slabs behind lit regions were still missing.
  - Lit regions were small and broken up; the finer octave had been raised to 0.45 in round 2.
  - About 55–60% of the frame was dark.
  - The cores were crisp.
- Fixes, applied after the last round:
  - A new "slab" wash. It is the local average of the level field (compact kernel, radius 160 px), thresholded at 0.40 and raised to the power 2. It fills lit regions with coloured light while the dark bands stay black.
  - Finer octave back to 0.25 and bigger patches (spatial scale 0.13 / 0.15).
  - Threshold −0.14.
  - Exposure 0.92.
- These were tuned against the reference by measurement on 5 frames of the actual animation: p50 +3%, pct_below_5 +9%, saturation 0%. The look-dev stills stayed in range.
- No fourth agent round was run, because the limit is 3.

### 04-V2 LED (palette change)

All rounds confirm that the palette change is clearly visible (green → warm amber) and that the concept is the same. The other findings and fixes are the same as 03, since the content is shared.

### V1/V2 distinctness (fresh sub-agent)

- **Cube:** the camera-angle difference is visible at a glance, and the design is clearly the same. The agent noted that V2 shows a red glow and flare at the right edge, and stronger apparent motion; both come from the oblique view.
- **LED:** palette only, with everything else matching one to one. Re-checked on the final renders: the luma correlation between V1 and V2 is 1.00 at frames 0 and 150. See `qc/distinct-A.jpg` and `qc/distinct-B.jpg`.

---

## 5. What V2 changes and why

- **02-V2 cube: camera angle.**
  - The camera moves left and slightly down and looks back across the wall through a 32° lens.
  - Why: the reference's flat view hides the cube depth, the truss and the side blocks stepping back. The oblique view turns the light train into motion into depth.
  - Everything else is shared: geometry, lights, timing and look.
- **04-V2 LED: palette.**
  - Emerald green becomes warm tungsten amber, `glow (1.0, 0.32, 0.02)`.
  - Why: the identity of the piece is coloured haze around white-hot cores, so recolouring the haze is the clearest single change. Amber has one dominant channel, like the green, so it behaves the same through the tone curve. Magenta was tried and washed out to pale pink.

---

## 6. ZIP test

Steps:
1. Extracted each ZIP into an empty directory (`/home/user/ziptest`).
2. Ran `npm ci`:
   - cube-lattice-sweep: 364 packages, 7 s, exit 0.
   - led-matrix-glow: 341 packages, 6 s, exit 0.
3. Rendered one 4K frame of each composition with `npx remotion still <Id> --frame=N --scale=1 --gl=angle`.

| Composition | 4K still (3840×2160) | 1080p still | Exit |
|---|---|---|---|
| V1-cube-lattice-sweep (frame 60) | 10.3 s | 5.2 s | 0 |
| V2-cube-lattice-sweep (frame 60) | 11.0 s | 5.7 s | 0 |
| V1-led-matrix-glow (frame 150) | 5.4 s | 2.8 s | 0 |
| V2-led-matrix-glow (frame 150) | 4.7 s | 2.9 s | 0 |

The 1080p stills rendered from the extracted projects are **pixel-identical** to the stills from the working projects, for all four compositions.

**ZIP contents:** source, `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`, `public/`, `scripts/`, `lookdev/`, README and LICENSE.

**Excluded:** `node_modules`, `.git`, `out/`, the reference clips, and the agent-skill folders (`.agents/`, `.claude/`, `skills-lock.json`).

---

## 7. Render times (build machine, idle, no GPU)

| Video | 1080p measured | per frame | 4K estimate |
|---|---|---|---|
| 01-V1-cube-lattice-sweep | 175.0 s | 1.46 s | ≈ 6.6 s/frame, ≈ 13 min |
| 02-V2-cube-lattice-sweep | 252.1 s | 2.10 s | ≈ 7.4 s/frame, ≈ 15 min |
| 03-V1-led-matrix-glow | 186.5 s | 0.62 s | ≈ 3.2 s/frame, ≈ 16 min |
| 04-V2-led-matrix-glow | 184.7 s | 0.62 s | ≈ 2.5 s/frame, ≈ 13 min |

The 4K estimate is the 1080p cost per frame plus the extra time the 4K still took over the 1080p still in the ZIP test. Encoding time is not included. A GPU machine is many times faster.

---

## 8. What could not be matched (and decisions)

### Cube
- **Side blocks.** They read flatter than the reference: less perspective on their side faces and fewer chrome reflections. The bars are thinner and more matte.
- **Cyan horizontal beams.** They are fainter than in the reference. Making them brighter also lit the horizontal rails of the central window, which the reference keeps dark.
- **Light leaks.** The leaks at the top and bottom centre of the frame are missing.
- **Red phase.** Our red is more orange-red and the darkest gaps are less magenta (hue_shadow +22°). Shifting the light toward magenta broke the midtone hue.
- **Blacks.** The darkest 1–5% are lighter than the reference (p1 +16% over time). This comes from bloom and leak spill; lowering it cost the glow match.
- **V2 side effects.** From the oblique angle, red covers more of the frame and the side-block recess shows seams. The approaching light makes a flare at the right edge. These are consequences of the camera change, not separate changes.

### LED
- **Softness.** The reference's compression softness and block noise were not imitated (grain and detail measures differ).
- **Halos and cores.** The halos stay a little more saturated, and the cores a little crisper, than the reference.
- **Banding.** Faint residual banding remains in the darkest haze after H.264 at CRF 16 (§3).
- **glow_r25 metric.** It is not reliable for B, because the watermark sits on the brightest band.
- **Last fix not agent-checked.** The final slab-wash fix was made after the third and last visual-match round. It was verified by measurement and by my own side-by-side review, but not by a fourth agent.

### Both
- **Watermark.** The reference's stock watermark was ignored, as instructed.
- **Audio.** Reference A's preview carries a stock music track. It was not reproduced or reused:
  - it is a watermarked stock asset, not a separately provided audio file;
  - the deliverables are silent (0 audio streams).
  - Reference B has no audio.
- **Process.** No MCP servers were used in the build. Remotion skills and threejs skills were installed as instructed; the prompt's determinism rules took precedence over them.
