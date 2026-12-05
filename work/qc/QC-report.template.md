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
difference images), `check-video.py` (frame scan and contact sheet), `look-table.py` (look over
time on 5 frames), `make-zip.sh` (packaging).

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
  - Large-scale light from a light map measured from the reference (final version, see
    section 8). For each reference frame it holds the median colour of 9 rings × 24 sectors
    around the bubble centre, with the stock watermark masked out. It is interpolated in time,
    contrast-expanded slightly and painted onto the sphere by view angle. The first versions
    used one keyframed interior colour plus a single highlight instead.
  - Procedural detail on top: a rim of eight thin film strands that wander, cross and double
    (the inner ones are faint crescents), a soft sheen, short streak highlights, drifting rim
    glints, a slightly darker gap just inside the rim, soft caustic streaks.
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

__LOOKDEV_TABLES__

---

## 3. Step 8 verification

__STEP8_TABLE__

### Look over time (5 frames of each final video vs. the same moments of its reference)

__LOOK_OVER_TIME__

---

## 4. Sub-agent notes and what was fixed

__AGENT_NOTES__

---

## 5. ZIP test

__ZIP_TEST__

---

## 6. Render times

__RENDER_TIMES__

---

## 7. What could not be matched, and why

__UNMATCHED__

---

## 8. Revision after review: bubble V1 and V2 did not look like the reference

__REVISION__
