# QC report — two references → four videos

| # | File | Reference | Composition (4K source) |
|---|------|-----------|-------------------------|
| 1 | `01-V1-iridescent-bubble.mp4` | A (iStock 502480663) | `V1-iridescent-bubble` |
| 2 | `02-V2-iridescent-bubble.mp4` | A | `V2-iridescent-bubble` |
| 3 | `03-V1-fluted-glass.mp4` | B (iStock 2283415451) | `V1-fluted-glass` |
| 4 | `04-V2-fluted-glass.mp4` | B | `V2-fluted-glass` |

Project ZIPs: `iridescent-bubble-project.zip`, `fluted-glass-project.zip`. All four MP4s are
1920×1080 H.264 yuv420p, 30/1 fps, no audio, rendered with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.

Tools written for this job (in the repo's `scripts/`; not part of the ZIPs):
`measure-look.py` (look measures and ref-vs-mine compare), `side-by-side.py` (reference | mine |
difference images), `lookdev-table.py` (look-dev tables), `check-video.py` (frame scan and contact
sheet), `look-table.py` (look over time on 5 frames), `qc-images.py` (banding and V1/V2 distinctness
images), `step8-table.py` (the technical table below), `make-zip.sh` (packaging). QC images are in
`work/qc/`.

---

## 1. Step 2 analysis

### Reference A → `iridescent-bubble`

- **Source:** 768×432, H.264, **25 fps, 350 frames, 14.000 s**. Rebuilt at 30 fps:
  **420 frames = 14.000 s**.
- **2D or 3D: 3D.** A single sphere seen from a fixed camera. Its look comes from view-angle
  effects: a fresnel-bright iridescent rim, thin-film colour that swirls over a curved surface,
  a highlight that sits on the volume and shading that wraps around it. Doing it in 3D also
  makes the V2 camera move real rather than a 2D fake.
- **Loop:** no. Frame 1 (dim blue) and the last frame (dim neutral) differ, and the light follows
  an irregular sequence that does not repeat.
- **What it shows:** a bubble about 0.26 frame heights in radius, centred, on pure black (0,0,0
  over about 90% of the frame). A thin iridescent rim (cyan `#4B6B7D` to `#9FD1D1`, with
  lilac/pink and green glints). The interior is lit by a soft, drifting light whose colour and
  brightness flicker quickly (relative std-dev ≈ 0.33 at 25 fps) on top of slower swells.
  Interior colour beats, from the 0.2 s keyframes:

  | time | interior (sRGB) | beat |
  |---|---|---|
  | 0.0 s | `#28456F` | dim cobalt, highlight upper-left |
  | 1.0 s | `#4C5B36` | olive-green dip |
  | ≈2.0 s | `#B8D4CF` | **first flash**, pale aqua |
  | 3.0 s | `#6275C1` | periwinkle |
  | 5.0 s | `#17231E` | near-dark |
  | 7.0 s | `#2D4D57` | teal |
  | 10.0 s | `#111521` | darkest moment |
  | ≈12.0 s | `#93E3D9` | **second, brightest flash**, saturated aqua |
  | 13.0 s | `#766083` | violet |
  | 14.0 s | `#323431` | dim neutral |

  The rim stays at about `#5A7A85`–`#9FD1D1` and swells with the flashes. A stock watermark sits
  in the centre and is ignored.
- **Light, atmosphere, texture** (`measure-look.py`, 5 frames: 1, 88, 176, 263, 350):
  - Background exactly black: p1 = p5 = p50 = 0, 88–92% of pixels below 5%.
  - Bubble p99 170–250 (the flashes reach 250).
  - Hues cyan-blue: 184–215° in shadows, 188–200° in highlights. Saturation 0.38–0.54.
  - No haze, fog, rays or vignette (haze_far = 0).
  - Grain ≈ 0.4–0.8, essentially compression noise.
  - Glow tight: the halo falls to 0 within about 0.15 R of the edge.
- **Technology:** three.js r187, imperative, with a custom `ShaderMaterial`:
  - Simplex-noise wobble.
  - Thin-film interference for the rim and the reflections.
  - Interior light from measured keyframes.
  - Post-processing: half-float 4× MSAA composer, `UnrealBloomPass` with tightened mip weights,
    and a custom finish pass (softness, saturation, highlight shoulder, exact-black clamp,
    grain, dither).

  All of it is driven by `useCurrentFrame()`. WebGL 2 only, with `--gl=angle`.
- **V2 choice: camera movement.** The reference is one 3D object on black. A palette change
  would discard its defining cyan-blue light, and a different fixed angle on a sphere looks
  almost identical. An eased push-in plus orbit (azimuth +28° → −34°, elevation +14° → −6°,
  distance 8.4 → 4.9, framing drifting from left of centre to right of centre) changes the
  whole composition at a glance. It also shows that the bubble is a real 3D object: the film
  and the light reflections slide across it as the camera orbits.

### Reference B → `fluted-glass`

- **Source:** 768×432, H.264, **30 fps, 300 frames, 10.000 s** → **300 frames**.
- **2D or 3D: 2D.** A flat, frame-filling texture: vertical fluted glass in front of a moving
  light pattern. There is no depth, parallax or perspective, so a single full-screen fragment
  shader reproduces it exactly and is cheaper and more controllable than a 3D scene.
- **Loop:** yes, **every 150 frames (5 s)**, so the 10 s clip is exactly two cycles. Measured by
  frame differencing: frame 151 ≈ frame 1 to within compression noise. The light pattern is
  periodic (period 2.85 frame widths) and drifts sideways.
- **What it shows:** 25 vertical flutes, pitch 0.0403 frame widths. Each flute is an inverted
  magnifier (M ≈ −8) of an amber light field: soft vertical bands of light slide through the
  flutes, with a diagonal lag of about 15 frames from top to bottom. Every flute seam carries a
  thin hot line (`#FFE45C` core). Toward the frame edges, lateral chromatic aberration splits it
  into gold/olive cores with pure red fringes (`#F60C16`).

  Palette, a luminance → colour ramp: dark `#801F05` → mid `#CC5406` → bright `#FE9507`.

  The light swells in the middle of each cycle (median luminance 103 → 118 at frames 76 and
  226) and falls back by frames 151 and 300. The centre is brighter than the edges (vignette
  ≈ 0.55).
- **Light, atmosphere, texture** (5 frames: 1, 76, 151, 226, 300):
  - Luminance p5 61–65, p50 103–118, p95 181–187.
  - Saturation ≈ 0.9.
  - Hues: shadows 16°, mids 25–27°, highlights 48–49°.
  - Grain 0.6–0.7, rising to ≈5 on the brighter frames: H.264 noise on the brighter
    content, not film grain.
  - No haze.
- **Technology:** raw WebGL 2 fragment shader (`GlCanvas`), with a periodic Fourier light
  pattern fitted to the reference. It adds:
  - flute lens mapping;
  - edge lines with per-channel width;
  - lateral chromatic aberration;
  - a palette ramp;
  - 4× horizontal supersampling;
  - hashed grain and dither.
- **V2 choice: palette** (amber → cobalt/cyan with ice-blue lines). The reference is a flat
  abstract texture with no subject, so a camera angle or move has nothing to reveal and would
  only crop or skew the pattern. Its identity is its colour, so recolouring it is instantly
  visible and still obviously the same design.

---

## 2. Look development (step 4A)

Tuned in the `LookDev-*` compositions at three key moments. The order was exposure/tone
mapping, then light, atmosphere, glow, texture/grain and lens. Targets were ±10% per measure
and ±10° hue. The comparison images (reference | mine | |difference|×3) are in each project's
`lookdev/` folder.

### fluted-glass — look-dev moments

| measure | frame 0: ref / mine / diff | frame 75: ref / mine / diff | frame 120: ref / mine / diff |
|---|---|---|---|
| lum_p1 | 51.9 / 57.7 / +11% ✗ | 51 / 53.1 / +4% | 51.1 / 52.2 / +2% |
| lum_p5 | 65.4 / 68.2 / +4% | 63.1 / 64.1 / +2% | 62.7 / 64.9 / +4% |
| lum_p50 | 104 / 107 / +2% | 121 / 121 / -0% | 105 / 107 / +3% |
| lum_p95 | 184 / 187 / +2% | 189 / 189 / -0% | 185 / 186 / +0% |
| lum_p99 | 218 / 209 / -4% | 220 / 210 / -5% | 217 / 208 / -4% |
| pct_above_90 | 0.079 / 0 / -100% | 0.121 / 0 / -100% | 0.0639 / 0 / -100% |
| pct_below_5 | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| sat_mean | 0.944 / 0.951 / +1% | 0.938 / 0.951 / +1% | 0.941 / 0.95 / +1% |
| hue_shadow | 16.6 / 16.7 / +0.1° | 16.1 / 16 / -0.0° | 16.2 / 16.6 / +0.4° |
| hue_mid | 24.8 / 24.7 / -0.1° | 27.1 / 27.4 / +0.4° | 25.1 / 24.9 / -0.2° |
| hue_high | 47.6 / 46.3 / -1.3° | 47.4 / 45.6 / -1.7° | 49.2 / 46.7 / -2.5° |
| glow_r50 | 0.1 / 0.0156 / -84% ✗ | 0.268 / 0.362 / +35% ✗ | 0.109 / 0.154 / +40% ✗ |
| glow_r25 | 0.392 / 0.38 / -3% | 0.422 / 0.422 / +0% | 0.418 / 0.421 / +1% |
| glow_r10 | 0.422 / 0.422 / +0% | 0.422 / 0.422 / +0% | 0.422 / 0.422 / +0% |
| haze_top | 117 / 115 / -2% | 129 / 125 / -3% | 123 / 127 / +3% |
| haze_mid | 116 / 117 / +1% | 126 / 125 / -1% | 122 / 119 / -2% |
| haze_bot | 122 / 124 / +1% | 120 / 117 / -2% | 122 / 119 / -3% |
| haze_near | 112 / 99.4 / -12% ✗ | 98.7 / 91 / -8% | 106 / 94.8 / -11% ✗ |
| haze_far | 114 / 116 / +1% | 122 / 123 / +0% | 118 / 120 / +1% |
| grain | 0.717 / 0.726 / +1% | 5.73 / 3.82 / -33% ✗ | 0.553 / 0.781 / +41% |
| grain_black | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| detail | 232 / 163 / -30% ✗ | 182 / 145 / -20% ✗ | 187 / 165 / -12% ✗ |
| vignette | 0.586 / 0.619 / +6% | 0.523 / 0.505 / -3% | 0.537 / 0.575 / +7% |

Within tolerance: frame 0 19/23, frame 75 20/23, frame 120 20/23. ✗ = outside ±10% / ±10°.

Images: `fluted-glass/lookdev/compare-frame000.png`, `compare-frame075.png`, `compare-frame120.png`.

### iridescent-bubble — look-dev moments

| measure | frame 0: ref / mine / diff | frame 210: ref / mine / diff | frame 360: ref / mine / diff |
|---|---|---|---|
| lum_p1 | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| lum_p5 | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| lum_p50 | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| lum_p95 | 45.8 / 51.7 / +13% ✗ | 99.8 / 88.2 / -12% ✗ | 221 / 231 / +4% |
| lum_p99 | 195 / 163 / -17% ✗ | 169 / 180 / +6% | 247 / 236 / -5% |
| pct_above_90 | 0.418 / 0.0658 / -84% | 0.186 / 0.104 / -44% | 3.49 / 5.94 / +70% ✗ |
| pct_below_5 | 91.7 / 91.8 / +0% | 90 / 90.2 / +0% | 89.1 / 85.2 / -4% |
| sat_mean | 0.544 / 0.625 / +15% ✗ | 0.434 / 0.478 / +10% ✗ | 0.384 / 0.417 / +9% |
| hue_shadow | 215 / 210 / -4.9° | 184 / 195 / +10.2° ✗ | 180 / 176 / -4.0° |
| hue_mid | 201 / 212 / +10.5° ✗ | 190 / 196 / +6.1° | 179 / 176 / -3.3° |
| hue_high | 188 / 201 / +12.7° ✗ | 191 / 193 / +2.4° | 178 / 173 / -4.4° |
| glow_r50 | 0.0221 / 0.0312 / +41% | 0.0221 / 0.0234 / +6% | 0.043 / 0.0469 / +9% |
| glow_r25 | 0.0378 / 0.0612 / +62% ✗ | 0.082 / 0.0911 / +11% | 0.102 / 0.115 / +13% ✗ |
| glow_r10 | 0.0664 / 0.108 / +63% ✗ | 0.122 / 0.124 / +1% | 0.288 / 0.29 / +1% |
| haze_top | 48.8 / 36.6 / -25% ✗ | 84 / 102 / +22% ✗ | 139 / 218 / +58% ✗ |
| haze_mid | 116 / 88 / -24% ✗ | 142 / 123 / -13% ✗ | 236 / 233 / -1% |
| haze_bot | 3.73 / 2.72 / -27% | 52.2 / 53.1 / +2% | 173 / 227 / +31% ✗ |
| haze_near | 189 / 161 / -15% ✗ | 167 / 172 / +3% | 246 / 235 / -4% |
| haze_far | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 3.43 / +3.43 ✗ |
| grain | 0.449 / 0.473 / +5% | 0.752 / 0.456 / -39% | 0.493 / 0.429 / -13% |
| grain_black | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |
| detail | 12.4 / 11.8 / -4% | 14.4 / 14.5 / +1% | 18.7 / 13.7 / -27% ✗ |
| vignette | 0 / 0 / +0 | 0 / 0 / +0 | 0 / 0 / +0 |

Within tolerance: frame 0 13/23, frame 210 18/23, frame 360 17/23. ✗ = outside ±10% / ±10°.

Images: `iridescent-bubble/lookdev/compare-frame000.png`, `compare-frame210.png`, `compare-frame360.png` (the reference's watermark area is excluded from the bubble measures).

Three look-check rounds by a fresh sub-agent were run per project (notes in section 4). Fluted-glass ended at 19–22 of 23 measures within tolerance per moment during look-dev, 19/20/20 on the final look (the small drop is the panel streaks and shimmer added after the V1 visual match, which move `detail` and `grain`). The bubble ends at 13/18/17. Its misses are mostly `detail`, `grain` and the glow radii, which the reference's H.264 noise, motion smear and watermark drive (section 7). The frame-0 moment is also the reference's large cyan wash, which the rebuild only partly reproduces.

---

## 3. Step 8 verification

| check | 01-V1-iridescent-bubble | 02-V2-iridescent-bubble | 03-V1-fluted-glass | 04-V2-fluted-glass |
|---|---|---|---|---|
| resolution | 1920×1080 ✓ | 1920×1080 ✓ | 1920×1080 ✓ | 1920×1080 ✓ |
| codec / pixel format | h264 / yuv420p ✓ | h264 / yuv420p ✓ | h264 / yuv420p ✓ | h264 / yuv420p ✓ |
| fps | 30/1 ✓ | 30/1 ✓ | 30/1 ✓ | 30/1 ✓ |
| frames | 420 | 420 | 300 | 300 |
| duration (ref) | 14.000 s (14.000 s) ✓ | 14.000 s (14.000 s) ✓ | 10.000 s (10.000 s) ✓ | 10.000 s (10.000 s) ✓ |
| audio streams | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| decode errors | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| near-black frames | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| longest frozen run | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| max / p99 brightness jump (ref) | 5.29 / 3.94 (10.06 / 6.85) ✓ | 8.98 / 7.02 (10.06 / 6.85) ✓ | 0.57 / 0.56 (0.82 / 0.75) ✓ | 0.62 / 0.58 (0.82 / 0.75) ✓ |

Brightness jump = largest / 99th-percentile change of mean frame luminance between consecutive frames (0–255), against the
same measure on the reference. Near-black = a whole frame below 2% mean (the bubble's black background is intended;
`--black-ok` checks the bubble is still present).

| further check | 01-V1-iridescent-bubble | 02-V2-iridescent-bubble | 03-V1-fluted-glass | 04-V2-fluted-glass |
|---|---|---|---|---|
| loop (frame after the last = frame 0) | not a loop (the reference does not loop) | not a loop | ✓ `LoopCheck-fluted-glass`: frame 300 byte-identical to frame 0 | ✓ same frame logic, only the palette differs |
| determinism: cold single frame vs. the same frame of a range render | ✓ frame 210 byte-identical | ✓ frame 210 byte-identical | ✓ frame 150 byte-identical | ✓ frame 150 byte-identical |
| black stays exactly black | ✓ 82.5% of pixels exactly (0,0,0); smallest lit value 2/255 (clamp below 1.5/255) | ✓ 80.6% exactly 0 | n/a (no black in the design) | n/a |
| banding at ×4 levels (`work/qc/banding-*.png`) | ✓ smooth, no steps | ✓ smooth | ✓ smooth | ✓ smooth |
| contact sheet (`work/qc/sheet-*.png`) | ✓ | ✓ | ✓ | ✓ |
| look over time, 5 frames | 81/115 (70%) | 42/50 (84%; size/position measures skipped) | 101/115 (88%) | 78/95 (82%; hue/saturation skipped) |
| visual match by a fresh sub-agent | 3 rounds (the limit): 55–60% → "moderate" → ≈60%, fixes after each; later V2 fixes also apply | round 4 on the final render: **YES / YES** | round 2: "very close" | round 2: **YES / YES** |
| V1/V2 distinct (`work/qc/distinct-*.png`) | ✓ clearly different composition at every moment | | ✓ amber vs cobalt at a glance | |
| ZIP test (section 5) | ✓ | ✓ | ✓ | ✓ |

The bubble's V2 answers were YES / NO in rounds 1 and 2. They were YES / YES in round 3, and again in round 4 on the final
render, after a last bloom change. The determinism, banding and scan checks above were all run on the final renders.

### Look over time (5 frames of each final video vs. the same moments of its reference)

**01-V1-iridescent-bubble** — frames 0,105,210,315,419 (video) vs the same moments of the reference

| measure | reference | video | diff | within ±10% (or ±10° hue) |
|---|---|---|---|---|
| lum_p1 | 0 | 0 | +0 | 5/5 |
| lum_p5 | 0 | 0 | +0 | 5/5 |
| lum_p50 | 0 | 0 | +0 | 5/5 |
| lum_p95 | 72.3 | 75 | +7% | 1/5 |
| lum_p99 | 177 | 174 | -1% | 3/5 |
| pct_above_90 | 0.277 | 0.154 | -31% | 5/5 |
| pct_below_5 | 90.5 | 90.7 | +0% | 5/5 |
| sat_mean | 0.412 | 0.453 | +8% | 2/5 |
| hue_shadow | 210 | 210 | -0.4° | 4/5 |
| hue_mid | 211 | 213 | +2.7° | 3/5 |
| hue_high | 198 | 201 | +3.2° | 3/5 |
| glow_r50 | 0.0195 | 0.0247 | +27% | 4/5 |
| glow_r25 | 0.0505 | 0.0599 | +21% | 3/5 |
| glow_r10 | 0.104 | 0.129 | +28% | 2/5 |
| haze_top | 48.9 | 50.5 | +22% | 1/5 |
| haze_mid | 117 | 105 | -9% | 1/5 |
| haze_bot | 50 | 45.9 | -18% | 2/5 |
| haze_near | 169 | 170 | +1% | 3/5 |
| haze_far | 0 | 0 | +0 | 5/5 |
| grain | 0.596 | 0.457 | -20% | 5/5 |
| grain_black | 0 | 0 | +0 | 5/5 |
| detail | 15.2 | 13.3 | -11% | 4/5 |
| vignette | 0 | 0 | +0 | 5/5 |

Overall: 81/115 measure-frames within tolerance (70%).

**02-V2-iridescent-bubble (size/position-driven measures skipped: the camera move is the V2 change)** — frames 0,105,210,315,419 (video) vs the same moments of the reference

| measure | reference | video | diff | within ±10% (or ±10° hue) |
|---|---|---|---|---|
| lum_p1 | 0 | 0 | +0 | 5/5 |
| lum_p5 | 0 | 0 | +0 | 5/5 |
| lum_p50 | 0 | 0 | +0 | 5/5 |
| lum_p95 | 72.3 | 98.3 | — | skipped (the V2 change) |
| lum_p99 | 177 | 177 | — | skipped (the V2 change) |
| pct_above_90 | 0.277 | 0.17 | — | skipped (the V2 change) |
| pct_below_5 | 90.5 | 85.5 | — | skipped (the V2 change) |
| sat_mean | 0.412 | 0.463 | +10% | 2/5 |
| hue_shadow | 210 | 211 | +0.7° | 4/5 |
| hue_mid | 211 | 213 | +2.2° | 3/5 |
| hue_high | 198 | 202 | +3.6° | 4/5 |
| glow_r50 | 0.0195 | 0.0312 | — | skipped (the V2 change) |
| glow_r25 | 0.0505 | 0.0742 | — | skipped (the V2 change) |
| glow_r10 | 0.104 | 0.21 | — | skipped (the V2 change) |
| haze_top | 48.9 | 62.8 | — | skipped (the V2 change) |
| haze_mid | 117 | 112 | — | skipped (the V2 change) |
| haze_bot | 50 | 69.4 | — | skipped (the V2 change) |
| haze_near | 169 | 158 | — | skipped (the V2 change) |
| haze_far | 0 | 43.3 | — | skipped (the V2 change) |
| grain | 0.596 | 0.44 | -23% | 4/5 |
| grain_black | 0 | 0 | +0 | 5/5 |
| detail | 15.2 | 14.8 | — | skipped (the V2 change) |
| vignette | 0 | 0 | +0 | 5/5 |

Overall: 42/50 measure-frames within tolerance (84%).

**03-V1-fluted-glass** — frames 0,75,150,225,299 (video) vs the same moments of the reference

| measure | reference | video | diff | within ±10% (or ±10° hue) |
|---|---|---|---|---|
| lum_p1 | 51.2 | 54 | +6% | 5/5 |
| lum_p5 | 63.3 | 64.6 | +2% | 5/5 |
| lum_p50 | 109 | 108 | -1% | 5/5 |
| lum_p95 | 185 | 185 | -0% | 5/5 |
| lum_p99 | 217 | 207 | -5% | 5/5 |
| pct_above_90 | 0.0486 | 0 | -100% | 5/5 |
| pct_below_5 | 0 | 0 | +0 | 5/5 |
| sat_mean | 0.945 | 0.956 | +1% | 5/5 |
| hue_shadow | 16.4 | 16.4 | +0.1° | 5/5 |
| hue_mid | 25.6 | 25.6 | -0.0° | 5/5 |
| hue_high | 48.7 | 46 | -2.7° | 5/5 |
| glow_r50 | 0.196 | 0.159 | -43% | 2/5 |
| glow_r25 | 0.422 | 0.4 | -5% | 5/5 |
| glow_r10 | nan | 0.422 | +0% | 4/5 |
| haze_top | 122 | 119 | -3% | 5/5 |
| haze_mid | 117 | 116 | -1% | 5/5 |
| haze_bot | 122 | 121 | -1% | 5/5 |
| haze_near | 107 | 96.2 | -10% | 2/5 |
| haze_far | 118 | 119 | +1% | 5/5 |
| grain | 2.48 | 1.81 | +1% | 3/5 |
| grain_black | 0 | 0 | +0 | 5/5 |
| detail | 199 | 158 | -20% | 0/5 |
| vignette | 0.625 | 0.6 | -4% | 5/5 |

Overall: 101/115 measure-frames within tolerance (88%).

**04-V2-fluted-glass (hue and saturation skipped: the palette is the V2 change)** — frames 0,75,150,225,299 (video) vs the same moments of the reference

| measure | reference | video | diff | within ±10% (or ±10° hue) |
|---|---|---|---|---|
| lum_p1 | 51.2 | 48.5 | -5% | 5/5 |
| lum_p5 | 63.3 | 60.7 | -4% | 5/5 |
| lum_p50 | 109 | 108 | -1% | 5/5 |
| lum_p95 | 185 | 177 | -4% | 5/5 |
| lum_p99 | 217 | 201 | -8% | 5/5 |
| pct_above_90 | 0.0486 | 0 | -100% | 5/5 |
| pct_below_5 | 0 | 0 | +0 | 5/5 |
| sat_mean | 0.945 | 0.726 | — | skipped (the V2 change) |
| hue_shadow | 16.4 | 227 | — | skipped (the V2 change) |
| hue_mid | 25.6 | 220 | — | skipped (the V2 change) |
| hue_high | 48.7 | 186 | — | skipped (the V2 change) |
| glow_r50 | 0.196 | 0.255 | +133% | 2/5 |
| glow_r25 | 0.422 | 0.42 | -0% | 5/5 |
| glow_r10 | nan | nan | +0% | 4/5 |
| haze_top | 122 | 114 | -7% | 5/5 |
| haze_mid | 117 | 113 | -4% | 5/5 |
| haze_bot | 122 | 119 | -3% | 5/5 |
| haze_near | 107 | 95.8 | -10% | 2/5 |
| haze_far | 118 | 114 | -3% | 5/5 |
| grain | 2.48 | 1.92 | +13% | 2/5 |
| grain_black | 0 | 0 | +0 | 5/5 |
| detail | 199 | 144 | -27% | 0/5 |
| vignette | 0.625 | 0.557 | -11% | 3/5 |

Overall: 78/95 measure-frames within tolerance (82%).

Bubble, per-second colour series over the whole clip (`work/bubble_series.py`; interior r < 0.75 R, rim 0.88–1.0 R, mean RGB):
reference interior 85/101/114, rim 101/128/139; V1 interior 86/110/127, rim 84/102/117.

---

## 4. Sub-agent notes and what was fixed

Every round used a new sub-agent that had not seen earlier rounds. It was given only the reference and candidate frames. The full notes are in `work/agent-notes/`.

#### B-lookdev-round1

Round 1 look check (fresh sub-agent, 3 lookdev pairs only). Key findings:
1. Line cores weaker/duller (ref ~215 luma, clipped saturated gold ~(255,225,76); attempt ~200, paler lemon); attempt lines identical, ref varies line to line.
2. Chromatic fringes much stronger in ref (vivid green G-R up to 150; ~2x more pure-red pixels), esp. toward edges.
3. Shadows: ref brown (G/R 0.31), attempt crimson (G/R 0.225).
4. Glow shape: ref symmetric ~4-5 px each side with thin dark ring next to core; attempt asymmetric.
5. Attempt surfaces too clean: ref has faint secondary vertical streaks, uneven gradients.
6. Grain negligible both (attempt dither monochrome).
7. Ref centre slightly brighter (part watermark), slightly stronger vertical falloff.
8. No haze/fog in either. 9. Sharpness and vignette match.

#### B-lookdev-round2

Round 2 look check (new sub-agent). Lighting direction/falloff/shadow colour/glow size match well; no haze in either.
Visible differences: (1) line cores near frame edges pale lime-green in attempt vs gold+red fringe in ref;
(2) ref highlights ~8% brighter/whiter (peaks 186-189 L vs 172); (3) attempt ~4% darker, slightly redder; (4) ref panels near edges have more amber sheen.
Only under measurement: grain (attempt faint uniform noise), vertical falloff range, line width.

#### B-lookdev-round3

Round 3 look check (new sub-agent). Verdict: "At normal viewing size the two images read as essentially the same look."
Remaining: ref lines hotter (top 2% ~249/223/91 vs 230/210/93) and fringes more vivid at outer 25% (green px 2-4x fewer in attempt, red narrower);
ref has faint mottled streaks, attempt slightly smoother + finer even grain; centre band 4-5 levels lower in attempt.

#### A-lookdev-round1

Round 1 look check (fresh sub-agent, 3 lookdev pairs):
1. Ref ~28% brighter on frames 1-2 (lit-pixel mean 104 vs 75); ref hot spots clip to white, attempt never clips.
2. Light distribution: ref broad diffuse cyan-white wash / vertical gradient; attempt one compact hard-edged highlight (reads as a softbox reflection). Flash frame: ref side-lit from the right, attempt radially symmetric.
3. Attempt less saturated / greyer (ref saturated cobalt / cyan / emerald / aqua), more magenta in rims.
4. Shadows: same level, but ref stays saturated blue; attempt flat blue-black.
5. Rim: ref broken, bright, sharp streaks, thicker on limbs, soft 10-15 px outer glow; attempt thin even pastel ring cut off in 2-3 px.
6. Interior texture: ref swirling streaky caustic detail; attempt smooth airbrushed.
7. Ref has compression artefacts; attempt clean. 8. Attempt interior softer. 9. No haze/fog/vignette in either; bg pure black in both.

#### A-lookdev-round2

Round 2 look check (fresh sub-agent, pairs agentpairs/A_lookdev_r2_pair{1..3}.png). Ref = left.
1. No clipped white specular hot spots in attempt (ref: 8.5k px >200 upper-left on pair 1, white blowout right side on pair 3; attempt tops ~201).
2. Lower hemisphere too dark (pair 1 lower-left 135 ref vs 64; pair 2 lower half ~105 vs ~60); attempt has a hard-edged bright cap, ref light wraps gradually.
3. Core too dark/grey on pairs 1-2 (ref (87,130,192) vs (44,82,132)); pair 3 matches.
4. Iridescence: ref thin crisp rim with fine streaks; attempt wide wavy saturated band and large magenta/olive/green blotches inside.
5. Glow outside the edge wider on pair 2 (attempt 49 at 1.05R vs 6).
6. Less fine detail inside (Laplacian 1.6 vs 3-4; partly ref JPEG + watermark).
7. Ref rim uneven/broken and brighter on the right; attempt even.
8. Background pure black in both; no haze, rays, vignette or visible grain in either.
Fixes applied: white specular core added to the highlight (spotWhite), shadeOpposite 0.85->0.5, spotRadius 0.33->0.45, innerEdgeLift 0.5->0.15, specGain 1.1->0.5, rimSaturation 0.45->0.35, rimWidth 0.034->0.026, rim noise frequency x1.8, bloomStrength 0.22->0.14.

#### A-lookdev-round3

Round 3 look check (fresh sub-agent, pairs agentpairs/A_lookdev_r3_pair{1..3}.png). Ref = left.
1. Ref highlights clip to white (max 254/255/255), attempt peaks 204/222/241; needs ~15-25% more highlight and a few clipped speculars.
2. Pair 1 interior about half as bright at the centre (137 vs 68); ref has a broad cyan-white wash over the upper-left third.
3. Rim: ref thin, broken, sparkly, fading to nothing in places; attempt an even bright ring with a cellular texture.
4. Pair 1 ref has a wider smeared halo (32 at 1.05r vs 2); pairs 2-3 similar.
5. Colour: attempt highlights lean lavender; ref cyan/teal. Pair 2 attempt more uniform/greyer.
6. Ref has broad streaky swirls with more local contrast; attempt has faint concentric ring artefacts.
7. Shadows similar in depth (pair 1 p5 30 vs 29).
Background pure black in both; no haze, rays, vignette or grain in either.
Final fixes applied (no further rounds; 3-round limit reached): spotWhite 1.0->1.7 and less white mix toward lavender, spotRadius 0.45->0.55, rimGain 0.45->0.34 with a broken (gated) rim mottle, concentric caustic term frequency lowered (rho*4 -> rho*2.2) to remove the ring artefacts.

#### B-V1-visualmatch-round1

V1 fluted-glass visual match, round 1 (fresh sub-agent; 3 reference frames + 3 V1 frames at 0/150/299).
Verdict: "very close"; layout, line count (25), spacing (within 1 px), brightest cores (255,217,84 vs 249,217,79), fringe sides, edge darkening all match; nothing missing.
Differences listed:
1. Line cores at the frame edges more pastel/lime (ref saturated gold on the left, olive-green on the right).
2. Ref has a broad warm glow ramp (~6-10 px at 768 wide) on the left side of each line; V1 rises only 2-3 px (flatter pleat shading).
3. V1 centre ~5% darker (luma 109 vs 115); left/right thirds match.
4. Red fringes slightly more orange and softer-edged in V1.
5. Ref changes 2-3x more frame to frame (partly compression noise); V1 reads a little more frozen.
6. Darks match; right-edge darks slightly redder in V1.
7. Ref has compression grain; V1 clean.
Fixes: added a soft asymmetric glow ramp leading into each line (lineGlow 14, width 7/768), centre lift 3%, and a blue-only fade of the line core toward the frame edges (coreFade [0,0,0.45]) so the edge cores read gold/olive instead of pale lime.
A stronger core fade (G 30%, B 90%) and a wider glow (26) were tried and rejected: they cut the measured detail by 30-45% (line contrast), see look-dev numbers.
Look-dev after fixes: 19/23, 22/23, 22/23 within tolerance (before: 20, 21, 21).

#### B-V1-visualmatch-round2

V1 fluted-glass visual match, round 2 (fresh sub-agent, after the round-1 fixes).
Verdict: "very close in layout, line positions, palette and brightness". Overall mean colour (204,91,12) vs (203,91,10); p5, centre-to-edge falloff (within 1-5 levels), line count/positions/thickness and the vertical profile all match.
Remaining differences:
1. Edge line cores pale lime (G >= R) instead of golden yellow (ref ~230,185,20); olive core beside the red fringe missing on the right.
2. Less frame-to-frame shimmer (ref 3.4-4.0 mean diff, partly compression; V1 1.3-1.9).
3. Panels smoother: the ref has faint vertical streaks (texture std 6.1 vs 4.0).
4. Centre line peaks slightly dimmer (p99 177 vs 187).
5. Right edge slightly lighter (169 vs 160 R).
6. Red fringes a little less pure / tidier.
7. Two faint extra lines near the edges in the ref (27 vs 25 detectable).
Fixes:
- Line core keeps more of its own red (coreRedKeep 0.45 -> 0.7) and loses green and blue toward the frame edges (coreFade [0, 0.16, 0.75]). Edge cores measure 237/202/54 vs ref 241/206/47 on the left.
- Panel streaks 3.5 -> 5.5.
- Slow looping shimmer: the streak field drifts with the loop phase, so frame 300 still equals frame 0 byte for byte.
Not changed: the extra shimmer is mostly H.264 noise in the 768x432 source, and the faint extra lines come from compression ringing near the edges.

#### B-V2-visualmatch-round1

V2 fluted-glass visual match, round 1 (fresh sub-agent; 3 reference frames + 3 V2 frames; "intentional palette change" clause).
Answers: palette change clearly visible: YES. Everything else the same concept and quality: YES (concept); quality "close, a little short".
Differences listed:
1. Colour-split fringe much weaker in V2 (magenta fringe reads as a shadow; ref red fringe is almost as bright as the line). Correct side in both.
2. Line cores less hot (ref clips to near-white yellow ~1.9x median; V2 cyan cores ~1.6x).
3. Soft halo beside each line narrower/fainter in V2.
4. Ref lines shift yellow->yellow-green along their length on side slats; V2 lines uniform.
5. V2 vertical shading slightly flatter (top 0.96x vs 0.93x of middle); left/right falloff and darkest areas match.
6. Ref has compression noise; V2 cleaner (neutral).
7. Motion/timing match (near-static, change concentrated at the far left in both).
8. No element missing; 25 lines at the same positions, frame filled edge to edge in both.

#### B-V2-visualmatch-round2

V2 fluted-glass visual match, round 2 (fresh sub-agent, final render with the V1 round-2 fixes; "intentional palette change" clause).
Answers: palette change clearly visible: YES. Everything else the same concept and quality: YES ("mostly"; concept, layout, line count/spacing, sharpness and shading effectively identical).
Remaining small differences:
1. Side fringes dimmer/less saturated (magenta ~140,45,140 vs the ref's clipped red 255,0,10). In V2 the fringe is the lateral-CA red channel of a blue palette, so it is physically weaker there.
2. Fringe sits slightly farther from its line.
3. About half the frame-to-frame shimmer (ref includes compression noise).
4. Right edge slightly darker; brightest line cores a little lower (p98 196 vs 210).
5. Line cores a bit more pastel.
Matches: 25 lines at identical positions and spacing, line width and sharpness, pleat shading, lighter centre, frame filled edge to edge, no particles.
Both answers are yes, so no further V2 round was needed.

#### A-V1-visualmatch-round1

V1 iridescent-bubble visual match, round 1 (fresh sub-agent; reference frames at 0 s / 7 s / 14 s vs V1 at the same times).
Verdict: "moderately close, about 55-60%": layout, size, black background (about 87% empty in both), no particles, and the colour progression over time all match.
Differences listed:
1. Rim: ref is a glossy, uneven band of smeared white/cyan/pink/green reflection streaks (mostly right and top, dark gaps, clipping to white); V1 a thin even band of fine net-like noise, lilac/green, max ~210-225.
2. Highlight: ref broad diffuse washes; V1 a compact round disc that moves around, and a large blown-out white disc at the end with no counterpart.
3. No outer glow in V1 (ring just outside: 3-7 in ref vs <1); V1 outline perfectly round, ref slightly wobbly.
4. Interior duller at start (V1 ~30% darker, slate vs royal blue) and flatter teal in the middle (ref cyan->blue->green gradient).
5. Purple/green/red blotches inside the V1 sphere at the start (film reflections).
6. Ref bubble swells ~7% over the clip and is slightly non-round; V1 fixed circle.
7. Ref rim bright from the start; V1 rim only comparably bright at the end.
Also found by comparing contact sheets (1 frame/s) myself: in the darker moments the ref rim is the dominant, bright rainbow element.
Fixes applied:
- Interior gain 1.0 -> 0.66 and rim retuned after a per-second colour series of both clips (work/bubble_series.py). Overall interior 89/110/125 vs ref 85/101/114, which the ref's watermark inflates.
- Rim rebuilt as long smeared streaks along the circumference, brighter upper right, hottest streaks going white. rimGain 0.75, rimSaturation 0.62, rimWidth 0.032. The fine 3D net noise was removed.
- White highlight wash now scales with the current key luminance (it had a fixed strength, which caused the blown disc in dark frames). It is broader (radius 0.22) and warped by slow noise so it reads as a wash, not a disc. spotRadius 0.65.
- Bloom 0.22 with wider mips [1, 0.45, 0.12] for a soft outer glow.
- Wobble 0.016 at lower frequency, plus a slow eased swell of 0.975 -> 1.02 over the clip.
- specGain 0.5 -> 0.3 (fewer interior film blotches).
Result: mean frame luminance over the clip 15.33 vs 15.15 for the ref.

#### A-V1-visualmatch-round2

V1 iridescent-bubble visual match, round 2 (fresh sub-agent; same 3 reference frames vs the re-rendered V1).
Verdict: "moderate match". Size, position, black background, no particles and colour order all close.
Differences listed:
1. Interior reads as cloudy blotches (smoke / hazy planet) instead of glass: smooth shading plus a soft reflected highlight.
2. Rim soft, even and 2-3x too wide with colour blotches; ref rim thin and crisp with many short sharp glints (white/cyan/green/magenta), brightest upper-left and right.
3. Dimmer and flatter (interior p99 187 vs 238; typical 60 vs 93 at the start); ref start centre violet-blue (82,108,190) vs navy.
4. Rim leans lilac/lime; ref rim mostly cyan and white. Middle frame murky teal vs ref blue-to-green gradient.
5. Halo wider than the ref's tight edge glow.
6. Outline lumpy (dents, flat spots); ref near-perfect circle with a ragged, sparkly edge.
7. Size/position match (~31% of width); 12-14% of the frame lit in both.
Fixes applied:
- Highlight wash rebuilt as a smooth tangentially-stretched reflection (no noise warp).
- caustics 0.4 -> 0.25, spotAmount 14 -> 9, shadeOpposite 0.5 -> 0.35.
- Rim: width 0.032 -> 0.021, added short sharp glints, white threshold lowered, rimSaturation 0.62 -> 0.45, rimGain 0.95.
- Bloom 0.16 with mips [1, 0.3, 0.05].
- Wobble 0.016 -> 0.008.
- innerGain 0.8, saturation 1.15 -> 1.3.
Per-second series after the fix: rim 103/130/149 vs ref 101/128/139; interior 95/120/137 vs ref 85/101/114 (the ref interior includes its grey watermark).

#### A-V1-visualmatch-round3

V1 iridescent-bubble visual match, round 3 (fresh sub-agent; the last round allowed).
Verdict: "moderate match, about 60%". Layout, scale (~31% of width), colour progression, black background, halo and empty area all close.
Differences listed:
1. Rim: ref a thick ragged band of overlapping smeared arcs, with bright arcs 5-15 px inside the edge and a wobbling, doubled silhouette. V1 a thin even circular ring. (Round 2 had asked for thinner and crisper.)
2. Interior: ref full of refracted crescents and glints; V1 one smooth gradient plus one large, fairly hard-edged highlight (a horizon band in the middle frame, a flat blob at the end).
3. Start frame flatter, greyer blue (ref deep royal blue with a cyan smear); middle frame less green; end frame slightly green-grey vs warm grey.
4. Rim pastel lavender/mint, evenly bright; ref strong rainbow with white hotspots.
5. V1 ring crisp; ref smeared, almost motion-blurred.
6. Small four-point star glints on the V1 rim, which the ref doesn't have.
7. V1 4-7% narrower at the start (the ref is slightly wider than tall).
Final fixes (no further round allowed):
- Added inner refraction arcs: a second broken, smeared band just inside the rim.
- Rim width 0.021 -> 0.027 (between rounds 2 and 3), rimSaturation 0.45 -> 0.58, rimGain 0.85.
- Glints halved and softened (no star shapes).
- Highlight wash softer and wider (spotWhite 7 -> 5, radius 0.22 -> 0.28).
Left as is, and why: the ref's smeared/doubled rim and per-frame refraction clutter come largely from motion blur and the footage's compression. The interior's busy refraction would need a full environment map behind a real refractive bubble, beyond what a single shaded sphere reproduces; noted in the QC report.

#### A-V2-visualmatch-round1

V2 iridescent-bubble visual match, round 1 (fresh sub-agent; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (obvious push-in plus a left-to-right drift, the bubble nearly doubles in size). Same concept and quality: NO.
Differences (shared with V1, i.e. look issues, not camera issues):
1. Interior milky/opaque rather than glassy (ref: dark see-through centre and edges, soft inner glow). Hard horizontal "horizon" band at 7 s, grey fog blob at the end.
2. Rim weaker: ref rim reaches pure white with streaky blown-out highlights that bloom outward; V2 rim even pastel, crisp edge, little outer glow; small four-point star sparkles.
3. Rim colours over-saturated pink/green at the end (ref mostly white/cyan/teal).
4. Start frame darker and duller (no bright spot).
5. Colour progression over time matches.
Fixes (applied to the shared look, so V1 gets them too):
- innerEdgeLift 0.15 -> 0.6 (darker see-through centre, light toward the edge); innerMottle 0.12 -> 0.06.
- Removed the short-glint noise (the star sparkles).
- Rim hot streaks blend smoothly to white (x1.35); rimSaturation 0.58 -> 0.45.
- Highlight wash strength now follows the light level with a saturating curve (0.9 * L / (L + 0.08)): visible in dim moments, never a clipped plateau.
- caustics 0.25 -> 0.08.
- Found the cause of the hard "horizon" contour: UnrealBloomPass's luminance high-pass uses a 0.01-wide threshold knee, so bloom switched on along a hard contour across the highlight. The knee is now 0.5 wide (LOOK.bloomKnee). Bloom 0.22 with mips [1, 0.45, 0.12].

#### A-V2-visualmatch-round2

V2 iridescent-bubble visual match, round 2 (fresh sub-agent on the render made after the round-1 fixes; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (start 189 px wide, left of centre -> end 345 px wide, right of centre; push-in plus left-to-right drift). Same concept and quality: NO.
Differences listed:
1. No crisp white-hot glints on the rim (ref peaks 253-255, streaks and spikes); V2 highlights soft blobs, p99 inside the bubble 185/213/225 vs 238/231/241.
2. Softer overall (edge energy inside the bubble ~4-5 vs 9-13); rim a smooth pastel band with blotchy "cloud" patches on its inner edge instead of fine swirling bands.
3. End frame: flat hazy grey interior with a broad bright patch, no defined reflections (ref dark glassy interior with distinct reflected highlights).
4. Outer bloom weaker at the start and end (faint-halo pixel count 1.4k / 4.7k vs 8.1k / 9.9k).
5. Start darker and duller (mean 47,80,123 vs 71,109,144), weaker rim colour.
6. Colour progression over time matches (7 s teal 72,116,134 vs 79,125,140; end grey 79,91,93 vs 82,89,92).
7. Outline a smooth even line; ref broken up by flares, thicker and more luminous.
Fixes (shared look, so V1 gets them too):
- Rim rebuilt as a crisp main line (0.6x width) plus two thinner, broken, wavy arcs just inside it (gated by angular noise), so the silhouette reads doubled and streaky like the reference; the inner refraction arc is now a thin line, which removes the cloud patches. rimGain 0.85 -> 1.1 to keep the rim energy (the per-second series had it ~20% under the reference).
- Crisp rim glints: 5 short hot streaks along the circumference (config GLINTS, look glintGain 1.8) that drift and pulse slowly; they clip to white and bloom. (Square "window" reflections were tried first and rejected: they read as small artefacts inside the bubble.)
- Lens softness 0.3 -> 0.12 px.
- Bloom strength 0.22 -> 0.3, mip weights [1, 0.45, 0.12, 0, 0] -> [1, 0.55, 0.25, 0.08, 0] (wider halo).
- rimSaturation 0.45 -> 0.55.
- innerEdgeLift 0.6 -> 0.9 (darker see-through centre), highlight wash spotWhite 0.9 -> 1.2 with radius 0.28 -> 0.2 (a more defined reflection, not a broad haze).

#### A-V2-visualmatch-round3

V2 iridescent-bubble visual match, round 3 (fresh sub-agent on the render with the round-2 fixes; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (locked-off centred ~245 px bubble in the reference; V2 starts 200 px wide left of centre, ends 360 px wide right of centre, a pan plus push-in). Same concept and quality: YES ("quality equal or better... stylistic tone variations, not a change of concept").
Remaining differences listed:
1. Start frame darker/more muted inside (mean 48,80,120 vs 71,109,144); the reference's large bright cyan wash upper-left is a smaller, dimmer highlight in V2.
2. End frame: V2 grey-green interior with one large soft glow lower right; the reference is dark charcoal with small sharp white reflections.
3. Rim cleaner and more pastel; the reference's is thick, chunky, neon cyan/green/magenta/white streaks.
4. Rim brightness by frame: brighter than the reference at the start, dimmer at 7 s, close at the end.
5. Faint soft halo outside the edge in V2 (luminance 3-4 at 1.05-1.3 R vs <1); the reference glow is tighter.
6. 7 s: close match (teal with a bright top-centre glow); the reference leans slightly more green-cyan.
7. Colour arc blue -> teal -> grey and pure black background preserved.
8. The reference is soft and compressed; V2 clean and sharp.
Both answers yes. Afterwards the bloom was tightened (item 5, and the measured glow radii were +30-150% over the reference): bloomStrength 0.3 -> 0.24, mips [1, 0.55, 0.25, 0.08, 0] -> [1, 0.4, 0.1, 0, 0]; caustics 0.08 -> 0.14 for interior detail (detail measure -20..-46% -> -2..-32%). V1 and V2 were re-rendered and V2 re-checked (round 4).

#### A-V2-visualmatch-round4

V2 iridescent-bubble visual match, round 4 (fresh sub-agent on the FINAL render, after the bloom/caustics change; "intentional camera movement change" clause).
Answers: camera change clearly visible: YES (static ~245 px bubble in the reference; V2 grows 194 -> 257 -> 347 px while its centre moves x 291 -> 361 -> 432, a push-in with a left-to-right drift). Same concept and quality: YES ("comparable: sharper and cleaner, rim sparkle and inside reflections a bit simpler and less glassy").
Remaining differences listed:
1. Inside: the reference's large bright cyan reflection upper-left at the start, second green glow at 7 s and separate reflections at the end are simpler in V2 (one highlight each).
2. Rim: the reference's is wider, more broken, spilling past the outline; V2 thinner and perfectly round.
3. Rim hot spots p99 227-232 vs 246-251. Faint halo outside the edge now similar (2.6-4.5 vs 1.6-3.8).
4. Start interior darker navy (32,66,108) vs royal blue (76,110,175, partly watermark); 7 s and end colours match.
5. Rim colours: the same rainbow mix, slightly more saturated at the start.
6. Background pure black, single bubble, nothing extra; colour arc blue -> teal -> clear grey matches.
Both answers yes: no further change.

---

## 5. ZIP test

Both ZIPs were unpacked into a fresh, empty folder (`/tmp/.../ziptest`). Then `npm ci` ran in each project, and one 4K
still per composition was rendered with `npx remotion still <Id> out/frame0.png --frame=0 --scale=1 --gl=angle`.

| project | contents | `npm ci` | composition | 4K still | exit | wall time |
|---|---|---|---|---|---|---|
| `fluted-glass-project.zip` | 25 entries: source, `package.json`, lockfile, configs, README, look-dev images | ✓ 339 packages, 9 s | `V1-fluted-glass` | 3840×2160 | 0 | 8.5 s |
| | | | `V2-fluted-glass` | 3840×2160 | 0 | 6.9 s |
| `iridescent-bubble-project.zip` | 23 entries: same | ✓ 349 packages, 7 s | `V1-iridescent-bubble` | 3840×2160 | 0 | 10.9 s |
| | | | `V2-iridescent-bubble` | 3840×2160 | 0 | 8.0 s |

Neither ZIP contains `node_modules`, `.git`, `out/` or the reference clips (checked with `unzip -l`). The four stills were
also inspected: amber flutes, cobalt flutes, centred bubble and left-framed bubble (`work/qc/ziptest-4k-stills.png`).

---

## 6. Render times

Measured on the build machine (software GL through ANGLE/SwiftShader, no GPU; some renders shared the CPU with other jobs):

| video | 1080p render (`--scale=0.5`), measured | per frame | 4K (`--scale=1`), estimated | per frame |
|---|---|---|---|---|
| 01-V1-iridescent-bubble (420 frames) | 5 min 47 s | ≈ 0.83 s | ≈ 21–25 min | ≈ 3.2 s (10-frame vs 1-frame 4K run: 39.6 s − 10.6 s over 9 frames) |
| 02-V2-iridescent-bubble (420 frames) | 6 min 08 s | ≈ 0.87 s | ≈ 21–25 min | ≈ 3.2 s |
| 03-V1-fluted-glass (300 frames) | 6 min 39 s | ≈ 1.3 s | ≈ 23–28 min | ≈ 5.4 s (same method) |
| 04-V2-fluted-glass (300 frames) | 5 min 07 s | ≈ 1.0 s | ≈ 23–28 min | ≈ 5.4 s |

On a machine with a GPU both are much faster. The same numbers are in each project's README.

---

## 7. What could not be matched, and why

**iridescent-bubble (A)**

- **Per-frame refraction clutter and the smeared, doubled rim.** The reference is a filmed (or
  heavily motion-blurred) bubble: its rim is a thick band of overlapping smeared arcs that changes
  shape every frame, and its interior is full of small refracted crescents and glints. The
  rebuild has a crisp main rim line with two broken, wavy arcs inside it, five rim glints and slow
  caustic streaks. That reads as the same kind of rim at a glance, but it is calmer and cleaner
  frame to frame. Matching the clutter exactly would mean simulating real refraction of an
  unknown studio, so it was not attempted.
- **Exact flicker phase.** The interior colour and brightness follow the reference's measured
  keyframes every 0.2 s, plus seeded noise for the fast flicker (relative std-dev ≈ 0.3). The
  noise does not reproduce the reference's frame-by-frame flicker sequence, only its strength and
  speed.
- **Start-frame wash and end-frame reflections.** At 0 s the reference has a large, bright cyan
  wash across the upper left; V1/V2 have a smaller, dimmer highlight there. At 14 s the
  reference's interior is darker, with a few small, sharp white reflections; ours is a lighter
  grey with one soft glow at the lower right. Making the wash larger flattened the volume in the
  other frames, and the reflections were tried as small "window" glints but read as artefacts.
- **Rim level.** Over the whole clip the measured rim annulus is ≈ 17% darker than the
  reference's (84/102/117 vs 101/128/139 RGB). The reference rim is lifted by its blur and
  compression. Raising ours further made it read as a neon ring (tried and rejected).
- **Look measures.** Several numbers stay outside ±10%:
  - `detail` and `grain` are lower than the reference's, which carries H.264 block noise and a
    watermark.
  - The glow radii differ: the reference's halo comes partly from compression smear.
  - `haze_top` / `haze_bot` move with where the highlight sits in a given frame.
- **The watermark** is ignored, as instructed. The reference's interior means are inflated by
  it, so our interior is ≈ 2–10% brighter on average (86/110/127 vs 85/101/114).

**fluted-glass (B)**

- **Shimmer.** The reference changes 2–3× more from frame to frame. Most of that is H.264 noise
  in a 768×432 source; the rebuild has a slow looping shimmer instead, so the loop stays
  byte-exact.
- **Two faint extra lines near the frame edges** in the reference are compression ringing and
  were not reproduced.
- **Glow measures.** `glow_r50` swings far from the reference on two of the three look-dev
  moments. The measure is unstable on a frame-filling texture with no dark background (its
  radius is defined by a brightness fall-off that barely exists here). `detail` is 7–28% lower
  because the reference's line contrast is sharpened by compression.
- **V2 fringes.** In the cobalt palette the chromatic fringe is the red channel of a blue image,
  so it is physically weaker than the reference's pure red fringe on amber (the V2 reviewer's
  only remaining note).
