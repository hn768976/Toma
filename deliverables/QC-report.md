# QC report: two references → four Remotion videos

| # | File | Composition | Project |
|---|---|---|---|
| 1 | `01-V1-heart-bokeh.mp4` | `V1-heart-bokeh` (match) | `heart-bokeh-project.zip` |
| 2 | `02-V2-heart-bokeh.mp4` | `V2-heart-bokeh` (palette: champagne gold) | `heart-bokeh-project.zip` |
| 3 | `03-V1-neon-arc.mp4` | `V1-neon-arc` (match) | `neon-arc-project.zip` |
| 4 | `04-V2-neon-arc.mp4` | `V2-neon-arc` (camera angle: Dutch angle from slightly below) | `neon-arc-project.zip` |

Every composition is 3840×2160 at 30 fps. The finals were rendered at 1080p with
`npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
Stack: Remotion 4.0.548, React 19.3.1, TypeScript 5.9.3, WebGL 2 through ANGLE. There's no WebGPU, no self-clocked
library, no AI or stock media, no audio and no MCP server. All versions are pinned in `package.json` and `package-lock.json`.

> **Update after delivery: perfect hearts.** At the client's request ("heart shape should be perfect"), the hearts in 01 and 02
> are now clean, symmetric classic hearts: two equal round lobes and a pointed tip. The per-heart lobe asymmetry, squash, bulge and
> blunt tip fitted to the reference's lopsided lens bokeh are switched off (`LOOK.lobeAsym = 0`; `squash 1`, `bulge 0`, `tipCut 0`
> in `LAYOUT_LOOK`). Layout, sizes, positions, defocus, colour, timing and the V2 palette are unchanged. Both heart finals were
> re-rendered, and the A1–A8 checks, B11 pair, look tables and the heart ZIP were redone. These shapes deliberately no longer follow the
> reference outlines, so the pixel error against the reference rose from about 6 to about 8/255 (section 2a). B10 was not re-run:
> 01 had used its three rounds, and the shape is now set by the client's direction rather than by the reference.
> The neon-arc videos (03, 04) are unchanged.

**Summary**
- All four videos pass the technical checks A1–A6, A8 and A9: specs, exact frame counts, a clean decode, a seamless neon loop, byte-identical cold-start frames, no visible banding, and clean-install ZIPs.
- Visual review (B10):
  - **03 (neon V1)** matched the reference by round 3.
  - **04 (neon V2)** passed both questions (change visible, same concept and quality) in round 8.
  - **02 (heart V2)** passed both questions in round 1.
  - **01 (heart V1)** did **not** get a "matches" verdict in its three allowed rounds. Colour, layout, brightness curve, timing and dark areas match closely; the remaining gap is the reference's irregular real-lens bokeh outlines (section 7). A final depth-of-field and shape refit was made after round 3; after delivery the shapes were made perfect, symmetric hearts at the client's request (see the note above).
- B11: both V1/V2 pairs differ at a glance and are clearly the same design.

Fit names in the notes: `fit1c`…`fit1f` / `fit2c`…`fit2f` are successive per-heart layout fits of the two heart layouts. They come from a numpy copy of the shader fitted with L-BFGS-B
to the reference frames at 6.2 s and 15.4 s, and the results are written into `src/config.ts` and `src/look.ts`.

Contents:
1. Step-2 analysis
2. Look tables (look-dev and finals)
3. Step-8 checks
4. Sub-agent notes and fixes
5. ZIP test
6. Render times
7. What could not be matched, and why

---

## 1. Step-2 analysis

**Reference A: `heart-bokeh`** (ca707f55, 898×506, 23.976 fps)
- **Duration:** 21.563 s, which is **647 frames** at 30 fps (21.567 s, +0.004 s).
- **2D.** It's a locked-off, defocused shot: phase correlation finds 0 px of motion between any two frames, so there's no parallax or camera to reproduce.
- **Loop:** no. It starts black and ends at full brightness.
- **Content:** about 20 heart-shaped bokeh discs, fixed in place, red `#A00C0E`–`#E6281F`. Where they overlap, highlights clip to orange-yellow `#FDCD60`. Between the hearts is a deep-red haze `#24 00 02`; the left and right edges are near-black `#030204`. Two heart layouts appear:
  - 0–0.55 s: black.
  - 0.55–6.2 s: layout 1 fades up.
  - 6.2–12.0 s: layout 1 fades down to black.
  - 12.0–12.5 s: black.
  - 12.55–15.4 s: layout 2 (one bright golden hero heart, blurrier hearts at varied depths) fades up.
  - 15.4–18.25 s: layout 2 fades down.
  - 18.25–18.6 s: black.
  - 18.6–21.56 s: layout 1 fades up again.
- **Light:** self-luminous sources only. Overlaps add up and clip from red to orange to yellow. Glow is soft (glow50 ≈ 0.17 H), with a red haze behind the cluster, a fall-off to black at the edges, little grain, and soft edges.
- **Tech:** a two-pass WebGL2 fragment shader. Heart SDFs with a defocus edge and a slight rim are summed as HDR light into a half-float target, then passed through a tone curve and a palette LUT sampled from the reference's own pixels.
- **V2 change: palette** (red → champagne gold). The shot is static and its identity is its colour. A camera move would reveal that the bokeh is flat, while a palette change reads at a glance and keeps the same design.

**Reference B: `neon-arc`** (fdda6e2d, 898×506, 24 fps)
- **Duration:** 10.083 s, which is **302 frames** at 30 fps (10.067 s, −0.017 s, half a frame).
- **2D.** It's a flat neon graphic.
- **Loop:** yes. It has a 5.0 s cycle and the clip holds about two cycles, so I'll use two cycles of 151 frames each. That makes the composition loop seamlessly.
- **Content:**
  - A thin lavender-white core `(226,200,255)` with blue glow on an exact `#000021` background.
  - The shape is a circle (centre 0.475 W, 1.083 H; radius 0.6375 H) plus a softer wave that runs into the circle's top tangentially.
  - An angular "eraser" sweeps from 0° to 180° (right to left, over the top) in about 2.5 s. A "re-draw" front follows about 1.5 s behind at the same speed, then the full shape holds for about 1 s.
  - Both fronts taper softly over about 20°.
- **Tech:** a WebGL2 shader with analytic distance fields and a multi-scale glow, using the same LUT approach.
- **V2 change: camera angle.** The design plane is tilted, as if you were looking up at a planetary horizon. A palette change on a single-hue design is trivial, and a tilted view changes the composition clearly while keeping the motion and look the same.


*Change since the analysis:* the neon V2 camera started as the "looking up at a planet's horizon" tilt described above. Visual rounds 1–6
showed that a strong tilt distorts the gull-wing ribbons into an S-shaped strand, or into haze, which is a concept change. It also
reads as a zoom rather than a new angle. The final V2 is a **Dutch angle from slightly below** (roll −16°, pitch −20°), and
line and glow widths are measured on screen. See section 4.

## 2. Look tables

The measurements come from `scripts/measure-look.py`, which ships in both ZIPs. The stock watermark rectangle (x 0.30–0.70, y 0.55–0.73)
is left out of every measure. Targets: ±10% on the measures and ±10° on hue; ✗ marks a value outside the target. Images:

- look-dev comparisons: `heart-bokeh/lookdev/compare-{start,middle,peak}.png` and `neon-arc/lookdev/compare-{start,middle,peak}.png`. Each shows the reference, the render and |difference|×2.
- copies of the comparisons: `deliverables/qc/lookdev-*.png`

### 2a. Look-dev stills vs reference (per moment)

**heart-bokeh** (LookDev stills at 2.0 / 6.2 / 15.4 s; mean absolute pixel difference 7.52 / 8.89 / 8.37 with the perfect hearts; 5.82 / 6.20 / 5.99 with the fitted lens-bokeh shapes)

| measure | start (2.0 s): ref / render / diff | middle (6.2 s): ref / render / diff | peak (15.4 s): ref / render / diff |
|---|---|---|---|
| p5 | 0.016 / 0.017 / +9% | 0.043 / 0.043 / -1% | 0.042 / 0.043 / +1% |
| p50 | 0.068 / 0.066 / -4% | 0.165 / 0.153 / -7% | 0.198 / 0.159 / -20% ✗ |
| p95 | 0.262 / 0.214 / -18% ✗ | 0.519 / 0.495 / -5% | 0.375 / 0.342 / -9% |
| p99 | 0.309 / 0.332 / +8% | 0.753 / 0.684 / -9% | 0.759 / 0.729 / -4% |
| sat | 0.944 / 0.945 / +0% | 0.892 / 0.902 / +1% | 0.901 / 0.908 / +1% |
| hue_sh | 359.5 / 359.5 / -0.0° | 358.5 / 358.7 / +0.2° | 358.5 / 358.7 / +0.2° |
| hue_mid | 359.0 / 358.6 / -0.4° | 359.4 / 359.4 / -0.0° | 359.6 / 359.7 / +0.0° |
| hue_hi | 359.8 / 359.7 / -0.1° | 5.3 / 4.0 / -1.2° | 3.7 / 3.0 / -0.7° |
| glow50 | 0.245 / 0.095 / -61% ✗ | 0.205 / 0.215 / +5% | 0.165 / 0.150 / -9% |
| glow25 | 0.570 / 0.250 / -56% ✗ | 0.515 / 0.450 / -13% ✗ | 0.265 / 0.310 / +17% ✗ |
| glow10 | 0.950 / 0.965 / +2% | 0.955 / 0.985 / +3% | 1.000 / 0.965 / -4% |
| haze_top | 0.223 / 0.266 / +19% ✗ | 0.404 / 0.574 / +42% ✗ | 0.316 / 0.289 / -8% |
| haze_mid | 0.240 / 0.184 / -23% ✗ | 0.449 / 0.429 / -4% | 0.656 / 0.621 / -5% |
| haze_bot | 0.262 / 0.219 / -17% ✗ | 0.572 / 0.515 / -10% | 0.292 / 0.265 / -9% |
| grain | 0.533 / 0.707 / +33% ✗ | 0.544 / 0.753 / +39% ✗ | 0.698 / 0.748 / +7% |
| detail | 0.040 / 0.030 / -26% ✗ | 0.098 / 0.090 / -8% | 0.069 / 0.068 / -1% |
| vignette | 0.150 / 0.245 / +63% ✗ | 0.190 / 0.206 / +8% | 0.202 / 0.250 / +23% ✗ |

**neon-arc** (LookDev stills at 0 / 1.5 / 2.5 s; mean absolute pixel difference 3.94 / 1.73 / 1.67)

| measure | start (0 s): ref / render / diff | middle (1.5 s): ref / render / diff | peak (2.5 s): ref / render / diff |
|---|---|---|---|
| p5 | 0.009 / 0.010 / +3% | 0.009 / 0.009 / +6% | 0.009 / 0.009 / +6% |
| p50 | 0.015 / 0.016 / +6% | 0.009 / 0.010 / +3% | 0.009 / 0.010 / +3% |
| p95 | 0.074 / 0.088 / +19% ✗ | 0.028 / 0.033 / +18% ✗ | 0.029 / 0.033 / +14% ✗ |
| p99 | 0.367 / 0.390 / +6% | 0.085 / 0.087 / +3% | 0.087 / 0.085 / -2% |
| sat | 0.990 / 0.987 / -0% | 0.998 / 0.997 / -0% | 0.998 / 0.997 / -0% |
| hue_sh | 240.5 / 240.4 / -0.1° | 240.0 / 240.0 / +0.0° | 240.0 / 240.0 / +0.0° |
| hue_mid | 241.2 / 242.1 / +0.9° | 240.0 / 240.0 / +0.0° | 240.0 / 240.0 / +0.0° |
| hue_hi | 242.1 / 243.2 / +1.0° | 241.6 / 242.1 / +0.6° | 241.5 / 242.1 / +0.5° |
| glow50 | 0.015 / 0.020 / +33% ✗ | 0.010 / 0.010 / +0% | 0.010 / 0.010 / +0% |
| glow25 | 0.035 / 0.040 / +14% ✗ | 0.025 / 0.035 / +40% ✗ | 0.020 / 0.025 / +25% ✗ |
| glow10 | 0.135 / 0.150 / +11% ✗ | 0.100 / 0.085 / -15% ✗ | 0.065 / 0.105 / +62% ✗ |
| haze_top | 0.008 / 0.009 / +17% ✗ | 0.003 / 0.003 / +10% ✗ | 0.002 / 0.003 / +25% ✗ |
| haze_mid | 0.159 / 0.207 / +30% ✗ | 0.032 / 0.056 / +71% ✗ | 0.021 / 0.037 / +78% ✗ |
| haze_bot | 0.055 / 0.071 / +29% ✗ | 0.022 / 0.018 / -14% ✗ | 0.031 / 0.041 / +34% ✗ |
| grain | 0.240 / 0.391 / +63% ✗ | 0.585 / 0.414 / -29% ✗ | 0.484 / 0.455 / -6% |
| detail | 0.130 / 0.151 / +16% ✗ | 0.069 / 0.083 / +20% ✗ | 0.060 / 0.071 / +20% ✗ |
| vignette | 0.141 / 0.131 / -7% | 0.987 / 1.179 / +19% ✗ | 0.737 / 0.903 / +23% ✗ |

How to read the measures:
- p* are luma percentiles; lo05 is the 5th-percentile brightness.
- hue_sh / mid / hi are hues in the shadows, mid-tones and highlights.
- glow50/25/10 is the glow fall-off radius at 50/25/10% of peak.
- haze_* is the mean haze by region.
- grain is the high-pass noise in flat areas; detail is the edge energy; vignette is the corner fall-off.

The glow-radius and grain/detail misses at single moments are discussed in section 7.

### 2b. Finals vs reference (A7: five frames each, mean)

Frames: heart 2.0, 6.2, 10.0, 15.4, 20.5 s; neon 0, 1.5, 2.5, 3.5, 4.5 s. V2 skips the measures its change affects:
- palette → tone percentiles, saturation, hue and haze colour;
- camera → percentiles that depend on how much of the frame the shape covers, haze regions, detail and vignette.

**01-V1-heart-bokeh**

| measure | reference | render | difference | within target |
|---|---|---|---|---|
| p5 | 0.030 | 0.027 | -9% | yes |
| p50 | 0.128 | 0.111 | -13% | no |
| p95 | 0.370 | 0.328 | -11% | no |
| p99 | 0.533 | 0.546 | +2% | yes |
| lo05 | 21.674 | 21.291 | -2% | yes |
| sat | 0.920 | 0.939 | +2% | yes |
| hue_sh | 358.883 | 359.200 | +0.3° | yes |
| hue_mid | 359.305 | 359.083 | -0.2° | yes |
| hue_hi | 2.134 | 1.569 | -0.6° | yes |
| glow50 | 0.213 | 0.132 | -38% | no |
| glow25 | 0.487 | 0.306 | -37% | no |
| glow10 | 0.962 | 0.973 | +1% | yes |
| haze_top | 0.302 | 0.386 | +28% | no |
| haze_mid | 0.394 | 0.350 | -11% | no |
| haze_bot | 0.364 | 0.331 | -9% | yes |
| haze_near | 0.362 | 0.302 | -17% | no |
| haze_far | 0.336 | 0.315 | -6% | yes |
| grain | 0.534 | 0.628 | +18% | no |
| detail | 0.062 | 0.053 | -15% | no |
| vignette | 0.176 | 0.220 | +25% | no |

**02-V2-heart-bokeh** (palette change; the colour and brightness measures it changes are skipped)

| measure | reference | render | difference | within target |
|---|---|---|---|---|
| p5 | 0.030 | 0.059 | +98% | skipped (V2 change) |
| p50 | 0.128 | 0.272 | +112% | skipped (V2 change) |
| p95 | 0.370 | 0.675 | +82% | skipped (V2 change) |
| p99 | 0.533 | 0.806 | +51% | skipped (V2 change) |
| lo05 | 21.674 | 7.271 | -66% | skipped (V2 change) |
| sat | 0.920 | 0.904 | -2% | skipped (V2 change) |
| hue_sh | 358.883 | 22.860 | +24.0° | skipped (V2 change) |
| hue_mid | 359.305 | 30.929 | +31.6° | skipped (V2 change) |
| hue_hi | 2.134 | 36.372 | +34.2° | skipped (V2 change) |
| glow50 | 0.213 | 0.335 | +57% | no |
| glow25 | 0.487 | 0.794 | +63% | no |
| glow10 | 0.962 | 0.996 | +4% | yes |
| haze_top | 0.302 | 0.685 | +127% | skipped (V2 change) |
| haze_mid | 0.394 | 0.623 | +58% | skipped (V2 change) |
| haze_bot | 0.364 | 0.648 | +78% | skipped (V2 change) |
| haze_near | 0.362 | 0.474 | +31% | skipped (V2 change) |
| haze_far | 0.336 | 0.633 | +89% | skipped (V2 change) |
| grain | 0.534 | 0.971 | +82% | no |
| detail | 0.062 | 0.060 | -3% | yes |
| vignette | 0.176 | 0.220 | +25% | no |

The glow and grain rows above are luma-based, so the brighter gold ramp also moves them. Against **V1** (same design, only the palette differs):

| measure | V1 | render | difference | within target |
|---|---|---|---|---|
| glow50 | 0.155 | 0.365 | +135% | no |
| glow25 | 0.341 | 0.796 | +133% | no |
| glow10 | 0.959 | 0.985 | +3% | yes |
| grain | 0.642 | 0.972 | +51% | no |
| detail | 0.055 | 0.059 | +8% | yes |
| vignette | 0.199 | 0.204 | +2% | yes |

In luma terms, the gold ramp's steeper slope stretches the glow-radius and high-pass grain measures. On screen the grain is scaled to match V1 (`GOLD.grainScale`), and the flicker check puts its grain level at 0.0030 vs V1's 0.0023 (reference 0.0051).

**03-V1-neon-arc**

| measure | reference | render | difference | within target |
|---|---|---|---|---|
| p5 | 0.009 | 0.009 | +0% | yes |
| p50 | 0.012 | 0.011 | -9% | yes |
| p95 | 0.054 | 0.061 | +11% | no |
| p99 | 0.243 | 0.245 | +1% | yes |
| lo05 | 93.650 | 91.777 | -2% | yes |
| sat | 0.994 | 0.993 | -0% | yes |
| hue_sh | 240.163 | 240.000 | -0.2° | yes |
| hue_mid | 240.698 | 240.316 | -0.4° | yes |
| hue_hi | 241.909 | 242.327 | +0.4° | yes |
| glow50 | 0.013 | 0.016 | +23% | no |
| glow25 | 0.030 | 0.034 | +13% | no |
| glow10 | 0.111 | 0.126 | +14% | no |
| haze_top | 0.005 | 0.005 | -9% | yes |
| haze_mid | 0.101 | 0.125 | +25% | no |
| haze_bot | 0.045 | 0.049 | +10% | no |
| haze_near | 0.177 | 0.178 | +1% | yes |
| haze_far | 0.034 | 0.039 | +14% | no |
| grain | 0.355 | 0.292 | -18% | no |
| detail | 0.102 | 0.108 | +6% | yes |
| vignette | 0.429 | 0.483 | +13% | no |

**04-V2-neon-arc** (camera change; framing-dependent measures skipped)

| measure | reference | render | difference | within target |
|---|---|---|---|---|
| p5 | 0.009 | 0.009 | +0% | yes |
| p50 | 0.012 | 0.012 | -7% | skipped (V2 change) |
| p95 | 0.054 | 0.061 | +11% | skipped (V2 change) |
| p99 | 0.243 | 0.239 | -2% | skipped (V2 change) |
| lo05 | 93.650 | 91.867 | -2% | skipped (V2 change) |
| sat | 0.994 | 0.993 | -0% | yes |
| hue_sh | 240.163 | 240.000 | -0.2° | yes |
| hue_mid | 240.698 | 240.349 | -0.3° | yes |
| hue_hi | 241.909 | 242.307 | +0.4° | yes |
| glow50 | 0.013 | 0.013 | +0% | yes |
| glow25 | 0.030 | 0.037 | +23% | no |
| glow10 | 0.111 | 0.115 | +4% | yes |
| haze_top | 0.005 | 0.006 | +17% | skipped (V2 change) |
| haze_mid | 0.101 | 0.097 | -4% | skipped (V2 change) |
| haze_bot | 0.045 | 0.055 | +23% | skipped (V2 change) |
| haze_near | 0.177 | 0.158 | -11% | skipped (V2 change) |
| haze_far | 0.034 | 0.040 | +17% | skipped (V2 change) |
| grain | 0.355 | 0.274 | -23% | no |
| detail | 0.102 | 0.105 | +3% | skipped (V2 change) |
| vignette | 0.429 | 0.444 | +4% | skipped (V2 change) |

## 3. Step-8 checks

Scripts: `qc_video.py`, `measure-look.py`, `look_table.py`, `flicker.py`, `banding.py`, `b11.py` in the work folder. `measure-look.py` also ships in each ZIP.
Each item had at most 3 attempts. The attempt that passed is listed.

### A1–A9 (technical)

| Check | 01-V1-heart-bokeh | 02-V2-heart-bokeh | 03-V1-neon-arc | 04-V2-neon-arc |
|---|---|---|---|---|
| **A1 specs** (1920×1080, h264, yuv420p, 30/1, no audio) | PASS | PASS | PASS | PASS |
| **A2 duration** (exact frame count) | PASS: 647 frames = 21.567 s (ref 21.563 s, +0.0035 s) | PASS: 647 frames, +0.0035 s | PASS: 302 frames = 10.067 s (ref 10.083 s, −0.017 s = half a 30 fps frame) | PASS: 302 frames, −0.017 s |
| **A3 full decode** (`ffmpeg -v error`, every frame) | PASS: no errors | PASS: no errors | PASS: no errors | PASS: no errors |
| **A4 frame scans** (black/frozen frames, jumps) + 1-fps contact sheet | PASS: 52 near-black frames (reference 49) in the intended black gaps at 0, 12.1 and 18.2 s; frozen runs only in those gaps; largest step 2.32/255 at frame 560 (the third fade-in; the reference also steps there). Sheet: `qc/contact-sheet-01-…png` | PASS: 50 near-black frames, same gaps, largest step 3.19/255 at frame 560 (brighter palette). Sheet: `qc/contact-sheet-02-…png` | PASS: no black or frozen frames, largest step 0.41/255. Sheet: `qc/contact-sheet-03-…png` | PASS: no black or frozen frames, largest step 0.45/255. Sheet: `qc/contact-sheet-04-…png` |
| **A5 loop** (frame after the last == frame 0) | n/a: the reference doesn't loop (it starts black and ends bright) | n/a | PASS: frame 302 vs frame 0, 0 pixels differ. In the MP4 the last→first step is 0.21 vs a typical 0.28 | PASS: 0 pixels differ; MP4 last→first step 0.25 vs typical 0.28 |
| **A6 determinism** (cold still == the same frame of a full PNG-sequence render, byte for byte) | PASS: frame 323 identical (647-frame sequence) | PASS: frame 323 identical | PASS: frame 151 identical (302-frame sequence) | PASS: frame 151 identical |
| **A7 look** (5 frames vs the reference; section 2b) | 10/20 measures within ±10% / ±10° (13/20 with the fitted lens shapes); the perfect hearts cover a little less area than the reference's wide lens bokeh, so p50/p95 and the glow radii read lower. Other misses explained in section 7 | colour measures skipped (palette); structure measures vs V1 in section 2b | 11/20 within ±10% / ±10°; misses explained in section 7 | 7/9 non-skipped measures within target |
| **A7 flicker** (99th-percentile frame-to-frame step of mean / haze / grain, vs the reference) | PASS: 0.0052 / 0.0131 / 0.00015 vs ref 0.0094 / 0.0251 / 0.00020 | PASS: 0.0122 / 0.0317 / 0.00031. The steps are larger only because the gold image is about 2× brighter in luma; relative to level, 4.6% vs the reference's 7.2% | PASS: 0.00055 / 0.0031 / 0.00020 vs ref 0.00084 / 0.0031 / 0.00034 | PASS: 0.00060 / 0.0028 / 0.00022 |
| **A8 banding** (levels ×4, flat-run scan) | PASS: no visible steps at ×4 (`qc/levels4-heart-bokeh.png`). Flat runs ≤133 px sit inside smooth fills and are broken up by the dither | PASS: longest flat run 106 px inside smooth fills, no visible steps | PASS: no visible steps. The longest flat runs (356 px) are the exact `#000021` background (17.6% of the frame), with no gradient to band | PASS: longest flat run 33 px |
| **A9 ZIP test** (fresh folder, `npm ci`, one 4K frame per composition with the README commands) | see section 5 | see section 5 | see section 5 | see section 5 |

### B10/B11 (visual)

| Check | 01-V1-heart-bokeh | 02-V2-heart-bokeh | 03-V1-neon-arc | 04-V2-neon-arc |
|---|---|---|---|---|
| **B10** (fresh sub-agent, 3 + 3 frames, exact brief) | Rounds 1–3: "overall impression matches: **no**". Colour, brightness curve, timing, layout and dark areas matched closely from round 1; the remaining gap is heart shape and depth of field. A further fix was made after round 3 (section 4); no round 4 was allowed. **Not passed.** | Round 1: (1) palette change clearly visible **YES**; (2) same concept and quality **YES**. **PASS** | Round 3: "overall impression matches: **yes**". **PASS** | Round 8: (1) camera change clearly visible **YES**; (2) same concept and quality **YES**. **PASS** (rounds 1–6 failed; see section 4) |
| **B11** (V1/V2 side by side) | `qc/B11-heart-bokeh-V1-vs-V2.png`: PASS. Red vs champagne gold reads at a glance; identical perfect heart shapes, layout, timing and light | (same image) | `qc/B11-neon-arc-V1-vs-V2.png`: PASS. The tilted (Dutch) horizon, leaning arch and re-angled ribbon line read at a glance; same shapes, glow and timing | (same image) |


## 4. Sub-agent notes and what was fixed

Every look check and B10 review used a fresh sub-agent. The B10 sub-agents got the exact instruction text from the brief, three reference frames
and three render frames (start / middle / end). For V2 they also got the clause
"The second set intentionally changes [the palette / the camera angle]. Ignore that change. Is the change clearly visible, and is everything else the same concept and quality?"

### neon-arc look-check rounds
- Round 1 (fresh agent): the glow was too wide while the shape was partly erased; bloom at the moving tips; the wave glow was too wide.
  Fix: glows scaled by the lit fraction (uLit); visibility window-averaging for the glows; core/haze coupling.
- Round 2 (fresh agent): brightness within ±4%, background exact. Remaining: whitish bloom at the junction/tips during the sweep; edge haze missing; glow too pure-blue (the reference is more lavender); core cooler.
  Fix: removed the doubled wave core at the tips (now × lit fraction); added edge haze; lavender palette tint (made monotonic); thinner, hotter core.
- Between rounds: the stock watermark was inflating the reference p95/p99. measure-look `--exclude` now removes it from every measure.
  The reference's near glow carries lavender while the shape is partly drawn, so a second "tint energy" channel (RGBA16F .g) was added. It adds lavender around the lit line, strongest while partly drawn.
- Round 3 (fresh agent; verdict "not quite"): the hot core was too fat, clipped and white; the frame edges glowed; there was too little grain and the render looked soft; the wave ribbon was too bright.
  Fix: thinner core (coreWidth 0.0075→0.0068, hotWidth 0.0018→0.0016) without losing p99; edge haze 0.1→0.04 and moved to screen space (this also removes a faint cone in V2's perspective); grain 0.004→0.007; wave glow 0.284→0.24.
  Not matched: the reference's wispy/streaky ribbon texture and its crisper edges come largely from its compression and source resolution, so they were not imitated.

### heart-bokeh look-dev before the look checks
- Refit with heart-shape bulge/round warps (fit1c/fit2c; loss 0.00486 / 0.00412).
- The start (fade-in) frame had too little contrast. A per-frame test showed the reference's ambient haze fades in more slowly than the hearts (loss 170 → 113 with ambient ×0.3 at 2.0 s). Added `LOOK.ambientFade` = 1.8 (ambient × exposure^1.8) and recalibrated the per-frame exposure with it. Start mean diff 8.4 → 6.0.

### heart-bokeh look-check rounds
- Round 1 (fresh agent; verdict "no"): exposure, colour and vignette match within 1–3 levels. Differences:
  1. grain/noise missing (agent's flat-area noise 3–4× lower)
  2. heart edges 2–3× too soft (agent: 10–90% transition about 5–8 px in the reference vs 12–30 px)
  3. hot cores about 10% too dim and too orange
  4. slight blue/magenta lift in the shadows
  Fix:
  - `LOOK.edgeSharpen` 0.6 on the fitted blur. A 512×288 test showed that the reference gradient p99 is 2× the render's; the detail measure went from 0.071 to 0.085 vs 0.098 in the reference.
  - Grain 0.010→0.011 and now also on the near-black background (fade 0.08→0.03).
  - `LOOK.highlightLift` 0.5 above s=0.85: the cores reach yellow-white, middle p99 0.679→0.719 (ref 0.753), highlight hue 5.3° = ref.

#### B10 visual match, round 1
- **01-V1-heart-bokeh.** Layout, coverage, brightness curve, colour grade and end-frame warm-up match: 2.5% vs 3.8% warm highlight pixels, 23% vs 21% of pixels with R>220, the same 25% dark area. Differences:
  1. the reference hearts are lopsided, tilted and blunt-bottomed; ours are symmetric with pointed V tips (the top and top-right hearts are the wrong shapes)
  2. edges are softer (10–90% over 14–16 px vs about 10 px)
  3. the crisp fills are about 10% dimmer at the start and middle
  4. red halo around the crisp hearts
  5. no rim or inner-contour layering
  6. minor tone differences

  Fix: heart layouts refit at 384×216 with blur capped at 0.6× (fit1d/fit2d, see below). The lopsided, irregular bokeh shapes come from the reference's real lens and can't be reproduced by the parametric heart SDF; see "not matched".
- **03-V1-neon-arc.** Very close: arc geometry within 2–6 px, colours, background, and the same 16% of pixels lit. Differences:
  1. the waves pinch into thin strands where they meet the arc
  2. the arc stroke is crisper and thinner
  3. the right leg finishes too early (the reference's lowest right part is still brightening at the end)
  4. the arc tip is too short and hard
  5. the right wave starts later
  6. the upper corners are slightly dark

  Fix: front softness 10°→20° (ring brightness vs time at 7 angles: total error 43.3 → 32.5); wave glow is boosted near the junction (`LOOK.wave.joinGlow` 0.6 over 0.05 H) so it stays a wide ribbon.
- **04-V2-neon-arc** (camera clause). (1) Change visible: "yes, but it reads as a zoom/reframe, not a new viewing angle". (2) Same concept and quality: "no": the line was thinner, the glow about half as strong, the edge haze missing, the waves thinner, and the left end tapered.

  Fix:
  - Much stronger camera tilt (pitch −40°→−58°, FOV 48→60, closer), so the circle becomes a wide, flattened perspective arch.
  - Perspective width compensation (`CAMERA_V2.widthComp` 0.7): line and glow widths stay close to V1 on screen instead of thinning with distance.
  - The junction glow and front-softness fixes carry over.

#### B10 visual match, round 2
- **03-V1-neon-arc** ("very close"): shape, position, colours, darkest tone and timing match within a few px or levels. Remaining:
  1. the lower legs are thinner and harder (core 12–15 px vs 26 px)
  2. the ribbons have one narrow peak where the reference has flat-topped soft bands
  3. the frame-edge glow is weaker
  4. a separate strand where the ribbon crosses the right shoulder
  5. a little extra haze above the right shoulder
  6. the start-frame tail is slightly long

  Fix:
  - the legs widen toward the frame bottom (`LOOK.ring.legWiden` 0.8; the ring near glow widens with them)
  - the ribbon glow profile is now exp(−(d/1.3L)^1.5), flatter-topped
  - edge haze 0.04→0.065
  - join glow 0.6→0.35 (removes the shoulder strand and haze)
  - front softness 20→16

  Arc-top width after the fix: 17/61 px (half/quarter max) vs the reference's 20/59 at 1280 px.
- **04-V2-neon-arc**: (1) change visible "yes" (the arc becomes a wide, lopsided horizon curve). (2) Same quality "no": the line and bloom were about half as wide and about a third dimmer, with less blue haze.

  Fix: width compensation strengthened (`widthComp` 0.7→1.4, clamped 0.5–2×). A full 1/cos compensation was tried and rejected: it blew the glow up near the horizon. The bloom and haze are now V1-like (mean blue 70 vs the reference's 71).

#### B10 visual match, round 3 (last allowed round)
- **03-V1-neon-arc**: "Overall impression matches: **yes**". Background, arc geometry (top y≈326–330, feet x≈156/1061), ribbon paths, timing of the main event and colour family match. Remaining small items, not fixed (no rounds left):
  1. the ribbons still taper to a thin wisp where they cross the arc, where the reference merges as a broad haze
  2. the lowest part of the right leg reaches full brightness about 1 s earlier than in the reference
  3. the lower legs' core is slightly whiter
  4. the ribbons are about 20% brighter at the frame edges
  5. the right ribbon enters the start frame slightly later
  6. the start-frame tip is a clean needle where the reference's is fuzzy and grainy
- **04-V2-neon-arc, round 3**: (1) change visible: yes (the ring is about 1.85× larger and becomes a wide horizon arc; it reads more as a "closer, lower" camera). (2) Same quality: **no**. The glow was tighter and weaker relative to the ring (a 63 px band above the top vs 88), the edge wash was thin, and the ribbon lost its symmetric gull-wing outline (a perspective effect of the tilt).
  Fix: measured the band above the arc top for widthComp 0 / 0.4 / 1.4 / 2.0. The top of the arch is the far, foreshortened part, so more compensation means a wider glow. Set widthComp 2.0 with the clamp raised to 3×: band 41 px vs the reference's 40, B 70 at 80 px vs 80, 54% of pixels lifted vs 62% (was 28 px / 48 / 45%).

#### B10 neon V2 (04), rounds 4 and 5 (low "horizon" camera, pitch -58 then -42)
- Round 4: (1) yes; (2) no. Quality (brightness, glow, haze) now matched; the concept issue was the ribbons, which perspective turned into an S-shaped strand crossing the arch.
  Fix: reframed and reduced the pitch so the ribbons stay beside the arch.
- Round 5: (1) yes; (2) no. The arc's tips ended inside the frame (the arch's base became visible), the ribbons were thin wisps, the edges slightly bright, the core thinner.
  Fix: camera target lowered so both legs run off the bottom; wave width compensation 0.6 (round 6 below).

#### B10 neon V2 (04), round 6 (camera pitch -42, roll 3, legs off the bottom, wave width comp 0.6)
Answers: (1) change clearly visible: NO (reads as "ring got bigger": apex in the same spot); (2) same concept/quality: NO.
Main notes: the gull-wing ribbons became shapeless smoky haze in different positions; more glow overall (16.5% -> 25.7% of pixels > 40); ring core thinner; no fade along the ring.
Fix: rewrote the V2 projection. Line/glow widths are now measured on screen along each line's normal
(analytic screen-space Jacobian of the ray-plane mapping, `widthComp: 1`), so ribbons keep V1's band shape.
Replaced the low "horizon" camera with a Dutch angle: pitch -20, roll -16, fov 40, distance 1.42 (ring stays V1-sized,
so the change reads as a tilt, not a zoom). Variants tried: 13 stills (low pitch / high pitch / roll), high-pitch rejected (the arch's base became visible).

#### B10 neon V2 (04), round 7 (Dutch angle, target 0.87, 0.52)
Answers: (1) YES; (2) YES for concept and overall quality.
Remaining notes: ring weighted right, with its right end visible as a tapered tip at the bottom-right corner; crisp filaments where the wings leave the ring;
wings slightly brighter/wider; weaker edge haze; slight draw-on lag at the start frame.
Fix: recentred the framing (target 1.0, 0.49) so both legs leave through the bottom edge (no visible tip).

#### B10 neon V2 (04), round 8 (final)
Answers: (1) YES (arc shifted/wider, ribbon line strongly re-angled); (2) YES (palette, darkness, glow falloff, line width, emptiness match closely).
Remaining minor notes (not changed): start frame draw-on looks less far along (the roll moves the drawing head relative to the apex);
wave ~15-20% brighter; side-edge haze a little darker; the faint right-edge glint at the start is missing; wave/arc junction ends are slightly sharper.
The agent noted the wave tilts while the arc looks symmetric: this is the roll acting on a wide, nearly level wave versus a circle (a rolled circle is still a circle).

#### B10 heart V1 (01), round 2 (after the fit1d/fit2d refit, edgeSharpen 0.85)
Verdict: overall impression matches: **no**. Colour, brightness curve, timing, dark areas, empty space and heart count/positions match closely.
1. heart shape: the reference's are lopsided lens bokeh (one big lobe, one thin "flick" lobe, short blunt bottoms, wider than tall); ours were neat symmetric icon hearts with deep V points
2. edges blurrier and each heart sat in a soft halo (just outside the left heart: 58-67 vs 31-34 in the reference; edge gradient p99 about half)
3. fills slightly dimmer (167-178 vs ~192)
4. no lens-bokeh rim / double edge
5. end frame a little more pastel (3.7% vs 2.5% of pixels with G > 120)
6. overlaps blur together instead of showing each heart's edge
Fix: the shape model gained a per-heart lobe asymmetry (fitted, signed: one lobe narrower) and a per-layout blunt tip cut;
both layouts were refit with the halo capped at 0.15 (was 0.50/0.60), a rim floor of 0.08 and every edge blur capped at 0.008 H
(fit1e/fit2e). A hand-tuned global version (fixed asymmetry, blur x0.45, halo x0.3) was tried first and rejected: pixel error doubled (5.8 -> 11.5) because the halo had been carrying fill light.

#### B10 heart V1 (01), round 3 (fit1e/fit2e: crisp, lopsided, blunt tips) - last allowed round
Verdict: overall impression matches: **no**. Layout, colour (means 101/9/9 vs 98/7/7 at start, 150/24/20 vs 148/23/19 at end), darkness, vignette, timing and empty space match closely.
1. shapes: all the same plump rounded "emoji" heart with rounded bottoms; the reference's have deep V notches, pointed lobes and pointed tips (note: round 2 had asked for blunter bottoms)
2. no depth-of-field variation: background hearts in the reference are heavily blurred (10-90% edge 44-66 px) with soft halos; ours were all crisp (8-25 px)
3. no bright rims (the reference's top-right heart shows layered outlines)
4. overlaps too bright (top 0.5%: 128 vs 101 at start)
5. end-frame warm cores too broad and orange (3.96% vs 2.46% of pixels with G > 120)
6. a few individual size/position differences (top-centre heart narrower, an extra full heart at the bottom-right)
7. a round background glow at the top in the end frame; right edge slightly brighter
Fix after round 3 (no further B10 round allowed for V1; documented here):
- depth of field restored: hearts the soft fit (fit1d/fit2d) found strongly defocused (blur > 0.024 H) keep that blur, the rest stay crisp (<= 0.008 H) (fit1f/fit2f)
- tip cut limited to <= 0.05 (near-pointed tips again)
- highlight lift 0.5 -> 0.25 (smaller, less orange overlap cores); grain 0.014 -> 0.011 (A7 grain had risen to +43%)

#### B10 heart V2 (02), round 1 (final look: fit1f/fit2f, gold palette)
Answers: (1) palette change clearly visible: **YES** (red -> amber/gold on dark brown; G/R ratio 0.07-0.17 vs 0.58-0.79);
(2) everything else the same concept and quality: **YES** (heart masks IoU 0.88-0.89, brightness correlation 0.96-0.98,
mean brightness 101/85/150 vs 98/85/148, the same dark share and darkest levels, same timing, about 20 hearts in both).
Remaining styling notes (not changed): a few hearts are reshaped (one centre heart lost its notch, the top-centre heart is smaller);
no "onion ring" rim on the top-right heart; some stacked mid-soft hearts became one crisp heart over a large soft ghost
(a wider blur range than the reference); end-frame hot cores are paler cream and less local than the reference's yellow-orange blow-outs.


## 5. ZIP test

Both ZIPs were extracted into a fresh, empty folder, then `npm ci` and the README's 4K still commands (`--scale=1`) were run for every composition:

```
heart-bokeh npm ci exit 0 (7 s), packages: 207
heart-bokeh: 'npx remotion still V1-heart-bokeh out/frame.png --frame=186 --scale=1 --gl=angle' -> exit 0, out/frame.png (3840, 2160), 7 s
heart-bokeh: 'npx remotion still V2-heart-bokeh out/frame-v2.png --frame=186 --scale=1 --gl=angle' -> exit 0, out/frame-v2.png (3840, 2160), 6 s
neon-arc npm ci exit 0 (6 s), packages: 207
neon-arc: 'npx remotion still V1-neon-arc out/frame.png --frame=75 --scale=1 --gl=angle' -> exit 0, out/frame.png (3840, 2160), 4 s
neon-arc: 'npx remotion still V2-neon-arc out/frame-v2.png --frame=75 --scale=1 --gl=angle' -> exit 0, out/frame-v2.png (3840, 2160), 4 s
V1-heart-bokeh frame 186 (4K): clean-install still byte-identical to the working project's
V2-heart-bokeh frame 186 (4K): clean-install still byte-identical to the working project's
V1-neon-arc frame 75 (4K): clean-install still byte-identical to the working project's
V2-neon-arc frame 75 (4K): clean-install still byte-identical to the working project's
```

**PASS.**
- Both installs are clean.
- All four compositions render 3840×2160 stills.
- Each still is byte-identical to the same frame rendered from the working project, which shows the ZIPs are complete and the output is deterministic.
- Preview: `qc/ziptest-4k-stills.png`.

ZIP contents: `src/`, `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`, ESLint/Prettier config, `public/`
(empty: no external assets, everything is procedural), `scripts/measure-look.py`, `lookdev/compare-*.png` and `README.md`.
They exclude node_modules, .git, out/, the reference clips and the editor-agent skill folders.
Sizes: heart-bokeh-project.zip 3.3 MB (rebuilt and re-tested after the perfect-heart change: clean `npm ci`, both 4K stills byte-identical), neon-arc-project.zip 1.7 MB (mostly the look-dev PNGs).

## 6. Render times

Build machine: 4 vCPU, no GPU (WebGL runs in software through SwiftShader/ANGLE). Nothing else was running during the measurements.

| Video | Frames | 1080p render (measured) | Per frame | 4K render (estimated) | 4K per frame (measured on 30 frames) |
|---|---|---|---|---|---|
| 01-V1-heart-bokeh | 647 | **355 s** (5.9 min) | 0.55 s | **~45 min** | 4.16 s |
| 02-V2-heart-bokeh | 647 | **353 s** (5.9 min) | 0.55 s | **~41 min** | 3.77 s |
| 03-V1-neon-arc | 302 | **62 s** | 0.20 s | **~6.5 min** | 1.26 s |
| 04-V2-neon-arc | 302 | **63 s** | 0.21 s | **~6.7 min** | 1.30 s |

Method: a timed full 1080p render. The same 30 frames were then rendered at 1080p and at 4K; that separates the start-up overhead (5–9 s)
from the per-frame cost, and gives 4K estimate = overhead + frames × measured 4K seconds per frame.
Re-rendering 03 and 04 for the timing gave MP4s byte-identical to the delivered files. On a machine with a GPU, expect renders several times faster.
The heart 1080p times are from the perfect-heart re-render. The earlier fitted-shape renders took 528 s each. The heart 4K estimates come from the earlier 30-frame 4K measurement, so they are probably on the high side.

## 7. What could not be matched, and why

**heart-bokeh**
- **Heart shapes (the main reason B10 V1 never said "matches"; since delivery, perfect symmetric hearts by client request).** The reference hearts are real lens bokeh: light through a heart-shaped
  aperture, with irregular, lopsided outlines, crescent "flick" lobes, deep V notches and onion-ring rims from the lens.
  - Ours are a parametric signed-distance heart. It was first fitted per heart to the reference frames (squash, bulge, lobe asymmetry, tip cut), which got within about 6/255 mean pixel error and the same layout but couldn't reproduce each lens outline.
  - The client then asked for perfect heart shapes, so the delivered hearts are symmetric classic hearts (about 8/255). Setting `LOOK.lobeAsym = 1` and the fitted shape values in `look.ts` (listed in the README) restores the lens-bokeh fit.
  - Matching it more closely would mean drawing about 40 bespoke outlines, i.e. tracing the reference's content.
  - The three B10 rounds also disagreed with each other on tips: round 2 asked for blunter bottoms, round 3 for pointed ones.
- **Depth-of-field balance.** Background hearts take their blur from the soft fit and foreground hearts are capped crisp.
  The 02 reviewer saw a wider blur range than the reference in two stacked clusters.
- **Glow radius (A7 glow50/25 −27/−30% on 01).** The reference's soft red light around the cluster comes partly from
  in-lens scatter and partly from video compression. Our halo is held low (≤0.15) because the B10 reviewers objected to haloed hearts.
- **Grain/detail.** The A7 grain measure is +20% (V1). It counts all high-frequency energy in flat areas.
  - The reference's noise is mostly smeared away by its heavy compression, which also adds a vertical stripe pattern and blockiness.
  - We didn't imitate that, because those are artefacts. The frame-to-frame grain level is in fact lower than the reference's (flicker check).
- **haze_top +27%.** The reference's upper band is darker in layout 1's fade-down. Our ambient blobs are fitted on the peak frames only.
- **End-frame highlights** are slightly more pastel than the reference's local yellow blow-outs: 3.7% vs 2.5% of pixels with G > 120 before the highlight-lift reduction.

**neon-arc**
- **Ribbon texture and junction.** Where the reference's wave ribbons cross the arc they dissolve into broad, streaky haze. Ours stay
  slightly more defined at the junction. Much of the reference's streakiness is compression texture at 898×506.
- **Timing of the lowest right leg.** The reference's lowest right part keeps brightening for about 1 s after the rest. That is a
  feature of its eraser curve below the frame edge, which our angular sweep model only approximates.
- **A7 on 03 (11/20 within ±10%).**
  - Glow radii +13–23%: 0.016 vs 0.013 H at 50%, which is about 3 px at 1080p and 1.5 px at the reference's 506 px height.
  - Mid haze +25% and far haze +14%: our ribbons keep a slightly wider soft band than the reference's compressed, streaky ones.
  - Grain −18%: the reference's noise is compression texture.
  - Vignette +13%.
  - These were not pushed further: the three look-check rounds were used up, and the B10 reviewer judged the overall impression a match.
- **V2 perspective.** A camera change on a flat design moves where the ribbons cross the frame edge and tilts the ribbon line. The 04
  reviewer noted the start-frame draw-on appears less far along (the roll shifts the drawing head relative to the apex) and that the wave is about 15–20% brighter.
  Both follow from the camera, not from a change in the sweep.

**Both**
- The stock watermark in both references was ignored as instructed. It is left out of every measurement.
- The references are 23.976 fps and 24 fps; the compositions are 30 fps with the nearest frame count (647 and 302), so
  the durations differ by 0.0035 s and 0.017 s.

