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
