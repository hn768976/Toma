# QC report: two references → four videos

| # | File | Composition | What |
|---|---|---|---|
| 1 | `01-V1-reeded-glow.mp4` | `V1-reeded-glow` | Reference A, matched |
| 2 | `02-V2-reeded-glow.mp4` | `V2-reeded-glow` | Reference A, **palette change** (amber → glacial) |
| 3 | `03-V1-glass-orb.mp4` | `V1-glass-orb` | Reference B, matched |
| 4 | `04-V2-glass-orb.mp4` | `V2-glass-orb` | Reference B, **camera movement** (orbit + push-in) |

All four were rendered with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`
from 3840×2160 compositions (1920×1080 output, 30 fps, 300 frames, 10.000 s, no audio).
Projects: `reeded-glow-project.zip`, `glass-orb-project.zip` (Remotion 4.0.548, React 19.3.1,
TypeScript 5.9.3, all versions pinned exactly; raw WebGL 2, no WebGPU, no self-clocked libraries,
no footage, images or generated assets).

Supporting images are in `qc/` (contact sheets, loop seams, reference/ours pairs at 5 frames,
banding ×4, V1-vs-V2 sheets) and in each project's `lookdev/` folder (look-dev compare images;
these contain reference frames, so they are kept out of the ZIPs). The full, verbatim sub-agent
reports are in `qc/subagent-reports.md`.

## Assumptions

- The stock watermark in both references is ignored: it is excluded from every measurement
  (relative box x 0.37–0.63, y 0.40–0.69) and the rebuilds have no text or logos.
- Reference B is 60 fps; the 30 fps rebuild keeps its 10.000 s duration (300 frames) and is
  measured against every second reference frame.
- "Look over time" for V2 skips the measures its change affects by design: for the palette change
  (A) the hue measures; for the camera move (B) the size- and position-driven measures
  (luminance p95/p99, % above 90 / below 5, glow radii, haze, detail, vignette).
- The renderer is `--gl=angle` as the prompt requires. This container has no GPU, so ANGLE falls
  back to SwiftShader on the CPU, which is what makes byte-exact determinism possible here.


## Step 2: Reference analysis

Both references carry a stock-agency watermark in the centre; it is ignored and is excluded from
every measurement (relative box x 0.37–0.63, y 0.40–0.69). Neither reference has audio, text,
logos or people, so I needed nothing clarified.

Raw measurements: `scripts/measure-look.py` on frames 0, 75, 150, 225 and 299 (30 fps frame
indices). All frames are resampled to the reference's 768×432 before measuring.

---

### Reference A: `reeded-glow` (`istockphoto-2234435877`)

| Item | Finding |
|---|---|
| **Duration** | `ffprobe`: 10.000 s, 30/1 fps, 300 frames. At 30 fps: round(10.000 × 30) = **300 frames**, so the difference is 0. |
| **2D or 3D** | **2D.** There is no perspective, parallax or camera. It is a flat, full-frame light field seen through vertical reeded (fluted) glass. |
| **Loops?** | **Yes, seamlessly.** The last→first frame difference (5.52 mean abs, at 192×108) equals a normal frame step (5.39). The fitted motion is also exactly periodic: each flute's band drifts **−4.000 cycles** per 300 frames, and the arch travels across exactly 13 flutes (one full width) per loop. |

#### What it shows
- **13 equal vertical flutes** (59.08 px each at 768 px wide, so exactly 13 across the frame).
  Each flute shows one vertical light profile: the content does not vary across a flute's width,
  except for the sheen described below.
- **Light field:** one bright horizontal band per wavelength of **1.379 × frame height**
  (fitted k = 0.725 cycles per frame height). The band profile is symmetric: a sharp-ish peach
  crest, falling through orange and rust to a wide, near-black maroon trough.
  - Fitted ramp (crest → trough): `#f3cfb2` `#f2c4a0` `#eea678` `#ea8e5b` `#e57b45` `#dc6028`
    `#ca4210` `#ae300a` `#912306` `#761904` `#5a0f03` `#410701` `#310301` `#280100` `#230100`
    `#210000`.
  - Template plus phase model reproduces the reference at **4.6 RMS (0–255)**.
- **Motion:** in every flute the bands scroll **downward**, 4 cycles in 10 s (one crest passes
  every 2.5 s, roughly 0.018 H per frame). The phase across the 13 flutes forms an **arch**: a dip
  about 0.47 cycles deep and about 4 flutes wide, which makes the crests bow downward. The arch
  **travels right→left** at exactly 13 flutes per loop and wraps from the left edge back to the
  right. Fitted as a 3-harmonic travelling wave plus a small once-per-loop global and edge term:
  residual 0.021 cycles RMS (≈12 px at 432p; the outer two flutes account for most of it).
- **Timing beats:** none; it is continuous, even motion. At 0 s the arch is centred
  (V-shape of crests), at 2.5 s it is at the left third, at 5 s it straddles the left and right
  edges, and at 7.5 s it is at the right third.

#### Light, atmosphere and texture

| Measure (mean of 5 frames) | Value |
|---|---|
| luminance p1 / p5 / p50 / p95 / p99 | 0.025 / 0.030 / 0.250 / 0.816 / 0.838 |
| % > 90% / % < 5% | 0.00 / 21.8 |
| mean saturation | 0.806 |
| hue shadows / mids / highlights | 5.1° / 17.5° / 25.1° |
| grain (high-pass σ, 0–255) | 0.49 (compression noise; no film grain) |
| detail (Laplacian variance) | 56.5 (almost all from the flute seams) |
| vignette (corner/centre) | 0.72, but this varies with the band position, so there's no lens vignette |

- **Light:** self-luminous. The light field *is* the light source, seen through glass. It's warm
  (a peach-white crest, orange body, deep maroon trough), soft and with no hard falloff. Nothing
  clips: p99 is 0.84 and no pixel exceeds 90%. The black level is a lifted maroon `#1b0000`–`#210000`,
  never pure black.
- **Glass optics:** each flute is brighter toward its edges. A warm sheen is added, rising
  roughly quadratically toward each edge: about +30 R, +11 G, +6 B at the edge, slightly
  desaturating the brights there. Each seam between flutes is a 1–2 px brighter line (about
  +55 R, +30 G, +24 B). Within a flute the crest row shifts by at most about 3 px, so refraction
  is almost flat.
- **Atmosphere:** none. No haze, fog, dust or rays, and no depth.
- **Texture:** clean and smooth with no grain or paper texture. The gradients are soft; the only
  sharp detail is the seam lines.

#### Technology
**One WebGL 2 fragment shader** (full frame). The light field is analytic (template ramp
indexed by a phase field), and the flute optics (sampling at the flute centre, edge sheen and
seam lines) are computed per pixel, all in fp32 with a ±1/255 triangular dither on output. A
shader keeps it resolution-independent at 4K and exactly periodic. Canvas 2D would need
3840×2160 per-pixel gradient work on the CPU, and SVG can't express the per-flute ramps cleanly.

#### Version 2: **palette change**
The design is a flat, front-on, camera-less colour field; its identity is the warm light and the
fluted glass. A camera angle or move on a flat full-frame panel would either expose the panel's
edges or just skew the stripes, which would change the design, not vary it. A palette swap keeps
every motion and timing beat identical, and the difference reads instantly. V2 uses a **cool
glacial palette**: an ice-white crest, aqua, then teal, then deep ink-blue trough, with the sheen
and seams retinted to match. It is the complementary hue to the original's amber.

---

### Reference B: `glass-orb` (`istockphoto-2225941034`)

| Item | Finding |
|---|---|
| **Duration** | `ffprobe`: 10.000 s, **60/1 fps**, 600 frames. At 30 fps: round(10.000 × 30) = **300 frames**, giving 10.000 s, so the difference is 0 (well under one frame). |
| **2D or 3D** | **3D.** A transparent glass/soap-bubble sphere whose rim light comes from view-dependent Fresnel reflections of coloured lights, with inward-folding reflections where the surface is perturbed, and faint reflections of the inner back wall. These need a real sphere, normals and a perspective camera. V2 also moves the camera. |
| **Loops?** | **Yes.** The last→first difference (0.88 at 60 fps) is about two 60 fps steps (≈ one 30 fps step) with no cut. The rebuild loops exactly: lights orbit by whole turns and the noise is sampled on a time circle. |

#### What it shows
- **One sphere**, centred at (0.501 W, 0.495 H) with radius **0.413 × frame height** (178.5 px at
  432p). The radius is constant; the centre floats gently by about ±3 px. (Calibration over the
  whole loop later refined these to radius 0.4145 H and a 2-harmonic drift path; see
  `src/config.ts`.)
- **Rim:** a thin, bright Fresnel rim. In its bright parts (luma > 120) about 68% is warm and
  about 30% is magenta/lilac/violet. There are dark gaps between segments. Median colours sampled
  from the rim, per hue family:
  - gold `#fccd63`;
  - orange `#d4754a`;
  - red `#993d39`;
  - magenta `#7c465f`;
  - lilac `#5c4271`;
  - blue `#2d2960`;
  - hot spots `#fff3e3`, saturating to `#fffefb` at the core.

  The brightest parts of each hue family wash toward cream: gold `#fff8d1`, magenta `#f8dfed`,
  lilac `#e0ccec`. The time-averaged rim is `#5c373b`, and rim luma p99 is about 239.
- **Interior:** nearly the background colour at the centre (`#0d071a`), brightening toward the
  rim (`#1a102a` at 0.84 r, `#452530` at 0.95 r). It also has soft **blue-violet wisps**
  (median `#2a2150`, brightest `#9c7ec4`, hue 240–270°), which are back-wall reflections, plus occasional flame-like warm
  reflections that curl inward from the rim.
- **Background:** a dark indigo-violet gradient: `#0f0c20` top-left, `#0e071c` left,
  `#10051d` bottom-centre, falling to `#06040e` on the right edge. The mean is `#0b0617`. It is
  not pure black, so no exact-value keying constraint applies.
- **Motion:** the rim highlight segments slide around the circumference at about 1°/frame, in
  both directions, appearing, stretching and fading. The bright hot spot is at the top at 0 s and
  10 s, and at the lower left around 5 s. The surface ripples slowly. There are no cuts or beats.

#### Light, atmosphere and texture

| Measure (mean of 5 frames) | Value |
|---|---|
| luminance p1 / p5 / p50 / p95 / p99 | 0.016 / 0.018 / 0.038 / 0.111 / 0.436 |
| % > 90% / % < 5% | 0.13 / 83.9 |
| mean saturation | 0.733 |
| hue shadows / mids / highlights | 260.8° / ≈345° (330–360°) / ≈20° (varies 340–35°) |
| glow r50 / r25 / r10 (× H) | 0.029 / 0.053 / 0.132 |
| grain | 0.00 (no grain; the flat areas are perfectly smooth) |
| detail | 68.4 |
| vignette | 0.53–0.90 (driven by where the rim highlight is) |

- **Light:** three or four soft coloured "area lights" reflected in the bubble. A warm gold key
  sits mainly above and to the left, a magenta/lilac light comes from below and the right, and a
  dim blue fill produces the interior wisps. The highlights are hard at their core and soft in
  their falloff. There is no pure-white light; even the peaks are cream or peach.
- **Glow:** tight. The halo outside the rim falls from 62 to background luma within about 12 px
  at 432p (≈0.03 H). It's a narrow bloom around the hot spots, not a wide haze.
- **Atmosphere:** a slight lift and a gradient in the background, with no fog or rays. On close
  inspection (first visual-match round) there are 1–3 tiny, very faint dust specks per frame,
  drifting slowly up-left; the rebuild adds seeded ones.
- **Texture:** clean, with no grain. The rim is sharp; the interior wisps are very soft.

#### Technology
**WebGL 2 fragment shaders with a true 3D perspective camera**, ray-traced analytically. The
bubble is one exactly solvable ray–sphere intersection per pixel: front and back surfaces with
Schlick Fresnel, thin-film iridescence, noise-perturbed normals for the folds, and a procedural
HDR environment (coloured soft lights on the environment sphere plus the gradient backdrop).
This renders into a **half-float** target, followed by a dual-filter **bloom** (half-float),
**ACES filmic** tone mapping, vignette and a ±1/255 dither. A three.js mesh would only
rasterise the same sphere and still need this custom shader for the thin film and back-face
reflections. The pmndrs bloom runs on its own render loop, which the determinism rules forbid, so
the bloom is a small custom pass.

#### Version 2: **camera movement**
The orb is a real 3D object whose look is entirely view-dependent (Fresnel rim and reflections).
A palette change would only recolour it, and a fixed new angle of a sphere looks identical. A
moving camera is the change that shows its 3D nature. V2 does a slow, looping **orbit with a
push-in/pull-out**: the camera arcs about 35° around the orb while dollying from wide (orb
≈0.41 H, the V1 framing) to close (≈0.50 H) and back. Because the environment lights stay fixed in world space,
the reflections slide across the surface as the camera moves, and the backdrop gradient pans.
Everything else is identical, and the move loops seamlessly.

## Look tables

Measures from `scripts/measure-look.py`, which works at 768×432 with the watermark box excluded. Targets are ±10% (hue ±10°); ✓ means within target (a few near-zero measures pass on an absolute tolerance), ✗ means outside it, and skip means the measure is not compared for that video.

### Look-dev, `reeded-glow` (V1 look vs reference, final settings)

| measure | f000: ref → ours (diff) | f150: ref → ours (diff) | f225: ref → ours (diff) |
|---|---|---|---|
| lum_p1 | 0.024 → 0.028 (+13.8%) ✓ | 0.028 → 0.028 (+0.0%) ✓ | 0.029 → 0.028 (-3.9%) ✓ |
| lum_p5 | 0.029 → 0.031 (+7.7%) ✓ | 0.031 → 0.032 (+3.7%) ✓ | 0.034 → 0.031 (-7.4%) ✓ |
| lum_p50 | 0.223 → 0.225 (+0.6%) ✓ | 0.292 → 0.273 (-6.3%) ✓ | 0.277 → 0.260 (-6.2%) ✓ |
| lum_p95 | 0.813 → 0.810 (-0.4%) ✓ | 0.820 → 0.817 (-0.3%) ✓ | 0.820 → 0.817 (-0.3%) ✓ |
| lum_p99 | 0.837 → 0.830 (-0.8%) ✓ | 0.839 → 0.832 (-0.8%) ✓ | 0.840 → 0.830 (-1.1%) ✓ |
| lum_mean | 0.314 → 0.318 (+1.3%) ✓ | 0.359 → 0.356 (-0.8%) ✓ | 0.354 → 0.348 (-1.6%) ✓ |
| pct_above_90 | 0.000 → 0.000 (+inf%) ✓ | 0.000 → 0.000 (+inf%) ✓ | 0.000 → 0.000 (+inf%) ✓ |
| pct_below_5 | 23.150 → 20.105 (-13.2%) ✗ | 19.058 → 17.315 (-9.1%) ✓ | 19.193 → 19.060 (-0.7%) ✓ |
| mean_sat | 0.823 → 0.819 (-0.5%) ✓ | 0.789 → 0.787 (-0.3%) ✓ | 0.785 → 0.791 (+0.7%) ✓ |
| glow_r50 | 0.433 → 0.414 (-4.3%) ✓ | 0.590 → 0.292 (-50.6%) ✗ | 0.454 → 0.287 (-36.7%) ✗ |
| glow_r25 | 0.796 → 0.697 (-12.5%) ✗ | 0.898 → 0.898 (+0.0%) ✓ | 0.674 → 0.898 (+33.3%) ✗ |
| glow_r10 | 0.898 → 0.898 (+0.0%) ✓ | 0.898 → 0.898 (+0.0%) ✓ | 0.898 → 0.898 (+0.0%) ✓ |
| haze_top | 0.745 → 0.725 (-2.7%) ✓ | 0.637 → 0.641 (+0.7%) ✓ | 0.718 → 0.725 (+1.0%) ✓ |
| haze_mid | 0.701 → 0.704 (+0.5%) ✓ | 0.776 → 0.777 (+0.2%) ✓ | 0.793 → 0.793 (-0.0%) ✓ |
| haze_bot | 0.459 → 0.454 (-0.9%) ✓ | 0.343 → 0.331 (-3.6%) ✓ | 0.527 → 0.522 (-0.9%) ✓ |
| haze_near | 0.725 → 0.734 (+1.2%) ✓ | 0.430 → 0.437 (+1.6%) ✓ | 0.797 → 0.793 (-0.5%) ✓ |
| haze_far | 0.782 → 0.775 (-0.9%) ✓ | 0.791 → 0.791 (+0.0%) ✓ | 0.785 → 0.783 (-0.3%) ✓ |
| grain | 0.431 → 0.425 (-1.4%) ✓ | 0.569 → 0.329 (-42.2%) ✓ | 0.537 → 0.430 (-19.9%) ✓ |
| detail | 61.517 → 48.594 (-21.0%) ✗ | 53.172 → 44.637 (-16.1%) ✗ | 50.198 → 43.239 (-13.9%) ✗ |
| vignette | 0.697 → 0.696 (-0.2%) ✓ | 0.676 → 0.780 (+15.4%) ✗ | 0.769 → 0.780 (+1.4%) ✓ |
| hue_shadows | 5.380 → 5.680 (+0.3deg) ✓ | 5.456 → 5.892 (+0.4deg) ✓ | 5.124 → 5.601 (+0.5deg) ✓ |
| hue_mids | 17.508 → 17.272 (-0.2deg) ✓ | 17.525 → 17.407 (-0.1deg) ✓ | 17.399 → 17.467 (+0.1deg) ✓ |
| hue_highs | 25.153 → 24.692 (-0.5deg) ✓ | 25.195 → 24.785 (-0.4deg) ✓ | 24.860 → 24.756 (-0.1deg) ✓ |

Side-by-side (reference | ours | difference ×2): `reeded-glow/lookdev/compare-f000.png`, `compare-f150.png`, `compare-f225.png` (mean abs diff 3.83, 4.53, 4.58 of 255).

### Look-dev, `glass-orb` (V1 look vs reference, final settings)

| measure | f000: ref → ours (diff) | f075: ref → ours (diff) | f150: ref → ours (diff) |
|---|---|---|---|
| lum_p1 | 0.015 → 0.017 (+13.1%) ✓ | 0.015 → 0.017 (+13.1%) ✓ | 0.017 → 0.017 (-1.7%) ✓ |
| lum_p5 | 0.018 → 0.019 (+6.4%) ✓ | 0.018 → 0.019 (+6.4%) ✓ | 0.018 → 0.019 (+3.1%) ✓ |
| lum_p50 | 0.038 → 0.039 (+3.7%) ✓ | 0.038 → 0.036 (-3.7%) ✓ | 0.037 → 0.036 (-1.5%) ✓ |
| lum_p95 | 0.109 → 0.093 (-14.8%) ✓ | 0.103 → 0.095 (-7.7%) ✓ | 0.090 → 0.080 (-11.8%) ✓ |
| lum_p99 | 0.344 → 0.413 (+20.2%) ✗ | 0.714 → 0.617 (-13.6%) ✗ | 0.305 → 0.400 (+31.1%) ✗ |
| lum_mean | 0.048 → 0.048 (+1.0%) ✓ | 0.053 → 0.050 (-5.8%) ✓ | 0.044 → 0.045 (+1.8%) ✓ |
| pct_above_90 | 0.054 → 0.054 (-1.2%) ✓ | 0.421 → 0.230 (-45.4%) ✓ | 0.051 → 0.054 (+7.1%) ✓ |
| pct_below_5 | 81.782 → 80.248 (-1.9%) ✓ | 85.785 → 86.435 (+0.8%) ✓ | 87.974 → 88.426 (+0.5%) ✓ |
| mean_sat | 0.735 → 0.745 (+1.3%) ✓ | 0.735 → 0.741 (+0.8%) ✓ | 0.738 → 0.742 (+0.5%) ✓ |
| glow_r50 | 0.032 → 0.023 (-28.6%) ✓ | 0.039 → 0.030 (-23.5%) ✓ | 0.021 → 0.023 (+11.1%) ✓ |
| glow_r25 | 0.053 → 0.049 (-8.7%) ✓ | 0.076 → 0.058 (-24.2%) ✓ | 0.039 → 0.044 (+11.8%) ✓ |
| glow_r10 | 0.139 → 0.176 (+26.7%) ✗ | 0.164 → 0.155 (-5.6%) ✓ | 0.106 → 0.095 (-10.9%) ✓ |
| haze_top | 0.139 → 0.114 (-18.5%) ✗ | 0.212 → 0.137 (-35.3%) ✗ | 0.103 → 0.065 (-36.9%) ✗ |
| haze_mid | 0.087 → 0.066 (-23.9%) ✗ | 0.076 → 0.088 (+16.2%) ✓ | 0.054 → 0.061 (+13.5%) ✓ |
| haze_bot | 0.044 → 0.035 (-20.6%) ✓ | 0.049 → 0.030 (-38.5%) ✓ | 0.052 → 0.061 (+16.6%) ✓ |
| haze_near | 0.121 → 0.100 (-17.3%) ✗ | 0.217 → 0.221 (+2.0%) ✓ | 0.120 → 0.161 (+34.0%) ✗ |
| haze_far | 0.069 → 0.060 (-13.0%) ✓ | 0.057 → 0.050 (-12.2%) ✓ | 0.053 → 0.038 (-28.9%) ✓ |
| grain | 0.000 → 0.108 (+33869.1%) ✓ | 0.000 → 0.107 (+28106.2%) ✓ | 0.000 → 0.107 (+145106.7%) ✓ |
| detail | 80.047 → 63.461 (-20.7%) ✗ | 55.239 → 46.379 (-16.0%) ✗ | 57.153 → 52.956 (-7.3%) ✓ |
| vignette | 0.532 → 0.669 (+25.6%) ✗ | 0.901 → 0.839 (-6.9%) ✓ | 0.857 → 0.863 (+0.7%) ✓ |
| hue_shadows | 260.789 → 260.357 (-0.4deg) ✓ | 260.935 → 260.546 (-0.4deg) ✓ | 260.660 → 260.227 (-0.4deg) ✓ |
| hue_mids | 354.996 → 358.602 (+3.6deg) ✓ | 344.618 → 359.613 (+15.0deg) ✗ | 324.691 → 327.985 (+3.3deg) ✓ |
| hue_highs | 26.282 → 20.267 (-6.0deg) ✓ | 32.133 → 38.319 (+6.2deg) ✓ | 340.199 → 345.317 (+5.1deg) ✓ |

Side-by-side: `glass-orb/lookdev/compare-f000.png`, `compare-f075.png`, `compare-f150.png` (mean abs diff 4.36, 4.45, 3.80 of 255).

### Look table, `reeded-glow`, frame 150 of the finals (reference → ours, difference)

| measure | reference | `01-V1-reeded-glow` | `02-V2-reeded-glow` |
|---|---|---|---|
| lum_p1 | 0.028 | 0.027 (-3.0%) ✓ | 0.037 (+32.8%) ✓ |
| lum_p5 | 0.031 | 0.028 (-10.8%) ✓ | 0.040 (+31.2%) ✓ |
| lum_p50 | 0.292 | 0.269 (-7.7%) ✓ | 0.312 (+7.0%) ✓ |
| lum_p95 | 0.820 | 0.811 (-1.1%) ✓ | 0.807 (-1.5%) ✓ |
| lum_p99 | 0.839 | 0.830 (-1.1%) ✓ | 0.824 (-1.7%) ✓ |
| lum_mean | 0.359 | 0.351 (-2.2%) ✓ | 0.370 (+3.2%) ✓ |
| pct_above_90 | 0.000 | 0.000 (+inf%) ✓ | 0.000 (+inf%) ✓ |
| pct_below_5 | 19.058 | 18.755 (-1.6%) ✓ | 12.553 (-34.1%) ✗ |
| mean_sat | 0.789 | 0.792 (+0.4%) ✓ | 0.783 (-0.8%) ✓ |
| glow_r50 | 0.590 | 0.292 (-50.6%) ✗ | 0.303 (-48.6%) ✗ |
| glow_r25 | 0.898 | 0.898 (+0.0%) ✓ | 0.898 (+0.0%) ✓ |
| glow_r10 | 0.898 | 0.898 (+0.0%) ✓ | 0.898 (+0.0%) ✓ |
| haze_top | 0.637 | 0.645 (+1.4%) ✓ | 0.591 (-7.2%) ✓ |
| haze_mid | 0.776 | 0.773 (-0.4%) ✓ | 0.749 (-3.5%) ✓ |
| haze_bot | 0.343 | 0.329 (-4.1%) ✓ | 0.358 (+4.3%) ✓ |
| haze_near | 0.430 | 0.435 (+1.0%) ✓ | 0.447 (+3.9%) ✓ |
| haze_far | 0.791 | 0.787 (-0.5%) ✓ | 0.767 (-3.0%) ✓ |
| grain | 0.569 | 0.255 (-55.1%) ✗ | 0.413 (-27.5%) ✓ |
| detail | 53.172 | 44.853 (-15.6%) ✗ | 42.277 (-20.5%) ✗ |
| vignette | 0.676 | 0.772 (+14.2%) ✗ | 0.800 (+18.4%) ✗ |
| hue_shadows | 5.456 | 5.265 (-0.2deg) ✓ | 212.884 (-) skip |
| hue_mids | 17.525 | 17.279 (-0.2deg) ✓ | 201.211 (-) skip |
| hue_highs | 25.195 | 24.594 (-0.6deg) ✓ | 192.134 (-) skip |

### Look table, `glass-orb`, frame 150 of the finals (reference → ours, difference)

| measure | reference | `03-V1-glass-orb` | `04-V2-glass-orb` |
|---|---|---|---|
| lum_p1 | 0.017 | 0.014 (-19.7%) ✓ | 0.013 (-24.6%) ✓ |
| lum_p5 | 0.018 | 0.015 (-18.4%) ✓ | 0.014 (-24.6%) ✓ |
| lum_p50 | 0.037 | 0.030 (-18.3%) ✓ | 0.031 (-16.7%) ✓ |
| lum_p95 | 0.090 | 0.076 (-15.9%) ✓ | 0.100 (-) skip |
| lum_p99 | 0.305 | 0.394 (+29.2%) ✗ | 0.488 (-) skip |
| lum_mean | 0.044 | 0.040 (-9.0%) ✓ | 0.044 (-0.2%) ✓ |
| pct_above_90 | 0.051 | 0.050 (-1.9%) ✓ | 0.077 (-) skip |
| pct_below_5 | 87.974 | 90.629 (+3.0%) ✓ | 89.929 (-) skip |
| mean_sat | 0.738 | 0.791 (+7.1%) ✓ | 0.807 (+9.3%) ✓ |
| glow_r50 | 0.021 | 0.023 (+11.1%) ✓ | 0.023 (-) skip |
| glow_r25 | 0.039 | 0.044 (+11.8%) ✓ | 0.046 (-) skip |
| glow_r10 | 0.106 | 0.095 (-10.9%) ✓ | 0.100 (-) skip |
| haze_top | 0.103 | 0.063 (-38.8%) ✗ | 0.136 (-) skip |
| haze_mid | 0.054 | 0.061 (+13.5%) ✓ | 0.084 (-) skip |
| haze_bot | 0.052 | 0.061 (+15.9%) ✓ | 0.071 (-) skip |
| haze_near | 0.120 | 0.159 (+32.8%) ✗ | 0.036 (-) skip |
| haze_far | 0.053 | 0.038 (-29.4%) ✓ | 0.102 (-) skip |
| grain | 0.000 | 0.007 (+9738.5%) ✓ | 0.018 (+24462.8%) ✓ |
| detail | 57.153 | 51.587 (-9.7%) ✓ | 41.493 (-) skip |
| vignette | 0.857 | 0.884 (+3.2%) ✓ | 0.794 (-) skip |
| hue_shadows | 260.660 | 260.819 (+0.2deg) ✓ | 262.607 (+1.9deg) ✓ |
| hue_mids | 324.691 | 327.559 (+2.9deg) ✓ | 319.911 (-4.8deg) ✓ |
| hue_highs | 340.199 | 345.080 (+4.9deg) ✓ | 338.247 (-2.0deg) ✓ |

## Step 8 verification

| Check | `01-V1-reeded-glow` | `02-V2-reeded-glow` | `03-V1-glass-orb` | `04-V2-glass-orb` |
|---|---|---|---|---|
| Specs (h264, 1920×1080, yuv420p, 30 fps, no audio) | PASS: h264 1920×1080 yuv420p 30 fps, 0 audio | PASS: h264 1920×1080 yuv420p 30 fps, 0 audio | PASS: h264 1920×1080 yuv420p 30 fps, 0 audio | PASS: h264 1920×1080 yuv420p 30 fps, 0 audio |
| Frames / duration (300 / 10.000 s ± 1 frame) | PASS: 300 / 10.000 s | PASS: 300 / 10.000 s | PASS: 300 / 10.000 s | PASS: 300 / 10.000 s |
| Full decode, no errors | PASS | PASS | PASS | PASS |
| Black frames (mean luma < 2) | PASS: 0 (mean luma 61.8–104.1) | PASS: 0 (mean luma 67.7–108.6) | PASS: 0 (mean luma 9.2–12.7) | PASS: 0 (mean luma 8.8–15.3) |
| Frozen frames (step < 0.001) | PASS: 0 (median step 5.42) | PASS: 0 (median step 5.30) | PASS: 0 (median step 0.27) | PASS: 0 (median step 0.41) |
| Flicker frames | PASS: 0 | PASS: 0 | PASS: 0 | PASS: 0 |
| Loop seam (last→first vs normal step) | PASS: 5.48 vs median 5.42, max 6.35 | PASS: 5.36 vs median 5.30, max 6.11 | PASS: 0.31 vs median 0.27, max 0.38 | PASS: 0.34 vs median 0.41, max 0.55 |
| Determinism (cold start = full render, byte for byte) | PASS: frame 137, cold ×2 = in-sequence (SHA-256 4d45c24b3a…) | PASS: frame 211, cold ×2 = in-sequence (SHA-256 6930f20105…) | PASS: frame 137, cold ×2 = in-sequence (SHA-256 feb3217f30…) | PASS: frame 211, cold ×2 = in-sequence (SHA-256 b727b7e538…) |
| Loop exact (frame 300 = frame 0) | PASS: frame 300 ≡ frame 0 | PASS: frame 300 ≡ frame 0 | PASS: frame 300 ≡ frame 0 | PASS: frame 300 ≡ frame 0 |
| Look over time (5 frames): frames passing all measures | f0:✗ f75:✗ f150:✗ f225:✗ f299:✗ | f0:✗ f75:✗ f150:✗ f225:✗ f299:✗ | f0:✗ f75:✗ f150:✗ f225:✗ f299:✗ | f0:✓ f75:✗ f150:✓ f225:✗ f299:✓ |
| Mean abs diff vs reference (0–255), 5 frames | 3.8 / 5.1 / 4.8 / 5.0 / 3.9 | 74.5 / 75.2 / 73.7 / 74.5 / 74.3 | 4.6 / 4.8 / 4.2 / 5.3 / 4.5 | 5.3 / 10.8 / 8.7 / 12.6 / 5.2 |
| Banding: longest flat run p99 (px, 1080p row) | 135 | 115 | 453 | 381 |
| V2 distinct from V1 (mean abs diff; × frame step) | — | PASS: 74.8 (14.1×) | — | PASS: 8.0 (19.7×) |

### Look over time (failing measures per frame)

| Video | f0 | f75 | f150 | f225 | f299 |
|---|---|---|---|---|---|
| `01-V1-reeded-glow` | glow_r25 -12.5%, detail -21.8% | pct_below_5 -11.5%, detail -19.0% | glow_r50 -50.6%, grain -55.1%, detail -15.6%, vignette +14.2% | glow_r50 -36.7%, glow_r25 +33.3%, detail -13.2% | glow_r50 +24.4%, glow_r25 +12.9%, detail -23.7% |
| `02-V2-reeded-glow` | lum_p1 +51.1%, lum_p50 +18.2%, pct_below_5 -35.9%, glow_r25 -11.9%, detail -26.8% | lum_p1 +68.6%, lum_p50 +20.5%, pct_below_5 -41.4%, detail -24.3% | pct_below_5 -34.1%, glow_r50 -48.6%, detail -20.5%, vignette +18.4% | pct_below_5 -28.4%, glow_r50 -34.2%, glow_r25 +33.3%, detail -18.3% | lum_p1 +51.1%, lum_p50 +18.9%, pct_below_5 -38.1%, glow_r50 +21.8%, glow_r25 +31.7%, detail -27.1% |
| `03-V1-glass-orb` | lum_p95 -19.9%, lum_p99 +18.8%, glow_r10 +26.7%, haze_top -20.2%, haze_mid -23.1%, haze_near -19.4%, detail -23.3%, vignette +19.7% | lum_p99 -14.1%, haze_top -36.2%, haze_bot -45.1%, detail -23.0%, hue_mids +14.2deg | lum_p99 +29.2%, haze_top -38.8%, haze_near +32.8% | lum_p99 +14.3%, haze_top +43.2%, haze_near +68.9%, haze_far -30.9%, detail -20.1%, hue_mids -20.2deg | lum_p95 -22.0%, lum_p99 +13.0%, glow_r10 +23.3%, haze_top -24.9%, haze_mid -28.7%, haze_near -22.1%, vignette +17.5% |
| `04-V2-glass-orb` | all pass | lum_p1 +71.6%, lum_p5 +57.2%, hue_highs -21.6deg | all pass | hue_mids -22.3deg, hue_highs +10.8deg | all pass |

### Notes on the checks

- **Frame scan** runs on every frame at 384×216: black = mean luma below 2; frozen = mean step
  below 0.001; flicker = a frame's brightness departing from the mean of its neighbours by more
  than max(1, 6× the median departure). Contact sheets: `qc/<video>-contact.png` (every 16th
  frame) and `qc/<video>-loopseam.png` (frames 297, 298, 299, 0, 1, 2).
- **Determinism** (`shared-scripts/determinism.sh`): the frame is rendered twice cold with
  `remotion still` in fresh processes, and once inside a sequence render of the frames around it.
  The decoded RGBA bytes are SHA-256 hashed, and all three hashes match. "Loop exact" renders
  frame 300 (via a `frameOverride` prop) and compares it with frame 0 byte for byte. Results:
  `qc/determinism/results.jsonl`.
- **Banding**: `qc/<video>-banding-x4.png` and `-crop.png` show a mid frame with levels
  stretched ×4. reeded-glow shows no steps. glass-orb's lossless render is step-free (longest flat
  run p99 30 px), but the mandated H.264 CRF 16 encode flattens the very dark backdrop into
  ±1-level blocks (453 px runs). `qc/03-V1-glass-orb-banding-png-vs-h264.png` shows the two side
  by side (left PNG, right H.264, both ×4). The fine rim line is continuous with no stair-steps
  (16× supersampling at the silhouette).
- **Look over time** compares frames 0, 75, 150, 225 and 299 of each final with the same
  reference frames (`qc/<video>-pair-XXX.png`: reference left, ours right). V2 skips the
  measures its change affects; those show as `skip` in the tables.
- **V2 distinctness**: mean absolute difference between V1 and V2 over every frame, relative to
  the normal frame-to-frame change (`qc/<video>-vs-v1.png`: V1 top row, V2 bottom row).

## Sub-agent reviews and what was fixed

Every review was a fresh sub-agent given only the images and the prescribed instruction. The
full reports are in `qc/subagent-reports.md`; below is each one's gist and the response.

### Look checks (Step 4A), three key moments per reference

| Round | Main notes | What I changed |
|---|---|---|
| A1 | Very close in light and colour. Our seam lines a bit brighter and harder; our shadows slightly deeper and larger; reference has faint compression grain, ours smoother; highlights ~10–20% smaller. | Softened the seam line; added fine grain (1.4, the measured encode noise of the reference) so the flat areas are not unnaturally clean. |
| A2 | Ours has fine vertical streaks inside the reeds that the reference lacks; seams ~3 px and glowing instead of ~1 px crisp; mid-tones slightly darker. | Streaks switched off (`streaks: 0`); seam made a 1 px line with a faint separate halo. |
| A3 | Seams still the main difference: reference is a thin, pinker, desaturated line with a soft halo; ours had a darker groove next to it (bevel look). | Removed the groove (`shadow: 1`), retinted the seam toward pale rose (`add [50,34,31]`), kept a 4–3 px halo. |
| B1 | Inner reflections pink instead of blue; interior fill too even; rim not golden enough; highlights too bright and too big. | Inner glints given a fixed cool lavender colour (`innerColour`), rim tinted toward gold (`rimTint`), ring maps given a floor and contrast so the gaps between highlights go dark, peak brightness reduced. |
| B2 | Rim too thin and hard (2–3× less glow than the reference); highlight cores too white; interior flat. | Raised bloom and the rim's radial profile tail; warmer tint on the cores. |
| B3 | Now the rim too soft and wide; interior too saturated blue. | Settled between rounds 2 and 3 (bloom 0.45, narrower profile tail ÷1.3); veil reduced. The rim width feedback oscillated across rounds, so the final value sits in the middle. |

### Visual-match checks (Step 8), start / middle / end frames

| Video | Round | Verdict and main notes | What I changed |
|---|---|---|---|
| 01-V1-reeded-glow | 1 | Very close (MAE ≈ 4). Seams too bright over the bright band and too even across the frame; bands 10–25% taller; bands 10–25 px higher. | Seam fades over bright areas (luma 135→235, up to 90%) and toward the outer edges (10%). Band-height narrowing tried (see round 2). The phase claim was measured: 0–2 px offset, so not changed. |
| 01-V1-reeded-glow | 2 | Saw the narrowed-crest version: bands now 7–15% *narrower* and the frame 3–6 levels darker. | Crest narrowing reverted (it also raised per-pixel error from 4.5 to 6.7 and pushed lum_p50 out of tolerance). |
| 01-V1-reeded-glow | 3 | "Very close match… nothing missing." Leftovers: bands 5–20 px higher (peak-row estimate on clipped bands), highlights a few levels less creamy, seams a little crisper. | None (three rounds done). |
| 02-V2-reeded-glow | 1 | Change visible: **yes**. Same concept and quality: **yes**. Darks slightly lifted, seams crisper. | Seam fade shared with V1. |
| 02-V2-reeded-glow | 2 | Change visible: **yes**. Same concept and quality: **yes**. Darks ~3–10 levels lighter, seam halo a bit wider. | None needed (both answers yes). |
| 03-V1-glass-orb | 1 | Interior periwinkle patches missing; top caustic tail missing; orange inner band at right missing; left rim too thick and yellow; dust specks missing; right rim dotted (aliasing). | Rim aliasing fixed (ripple fades out at grazing angles + 16× supersampling at the silhouette); seeded dust specks (mulberry32) added; inner glints keep 20% of their measured colour; wisps brightened. |
| 03-V1-glass-orb | 2 | Interior reflections still too faint; rim too thick/soft at lower left; rim too yellow. | Wisps made tighter and brighter and split into shorter arcs nearer the rim, plus a third side wisp; rim gain and bloom lowered; rim tint less yellow. |
| 03-V1-glass-orb | 3 | Reflections now present but too narrow and saturated ("brush strokes"); body too clean and flat (reference is a milky lavender haze, lighter just inside the rim and at the top); top bent hot spot and broad orange band at upper right missing; lower-left rim still hot. | Wisps softened and desaturated; interior veil given a greyer lavender tint and a shape (lighter near the rim and toward the top); rim gain lowered again; rim tint back toward amber. |
| 04-V2-glass-orb | 1 | Change visible: **yes**. Same quality: **no** (orb much smaller at the wide end; interior reflections missing; dotted rim; no specks). | Push-in now starts and ends at the V1 framing (0.41 H → 0.50 H); plus all V1 fixes above. |
| 04-V2-glass-orb | 2 | Change visible: **yes**. Same quality: **no** (same interior-reflection gap as V1). | V1 round-2 fixes. |
| 04-V2-glass-orb | 3 | Change visible: **yes**. Same quality: **no** (wisps too neon, rim pinkish, top hot spot missing). | V1 round-3 fixes. |
| 04-V2-glass-orb | 4 | Change visible: **yes**. Same quality: "close, but not the same" (**no**). Remaining: the bent hot spot at the top, the broad orange band at the upper right, a doubled glass-thickness edge, sharp irregular streaks instead of soft blobs, lower-left rim too thick. | Stopped here; see "Not matched". |

## ZIP test

Each ZIP was unpacked into a fresh folder, followed by `npm ci` and one 4K still per composition
(`npx remotion still <Id> out/<Id>-4k.png --frame=150 --scale=1 --gl=angle`).

| ZIP | Files | Excluded (checked) | `npm ci` | 4K stills (3840×2160) |
|---|---|---|---|---|
| `reeded-glow-project.zip` | 23 | no node_modules, .git, out/, video files or reference frames | PASS, 6 s (339 packages) | `V1-reeded-glow` 4.4 s, `V2-reeded-glow` 4.2 s: PASS |
| `glass-orb-project.zip` | 24 | same | PASS, 7 s (339 packages) | `V1-glass-orb` 9.3 s, `V2-glass-orb` 8.0 s: PASS |

The look-dev compare images (`lookdev/compare-*.png`) are left out of the ZIPs because they contain
reference frames. The look-dev measurements (`lookdev/look-*.json`) are included.

## Render times

Measured in this 4-vCPU cloud container with no GPU (`--gl=angle` falls back to SwiftShader on the
CPU). The 4K figure scales the measured time by the pixel count (×4). On a machine with a GPU it
is much faster.

| Video | 1080p measured (300 frames) | Per frame | 4K estimate |
|---|---|---|---|
| `01-V1-reeded-glow` | 127 s | 0.42 s | ≈ 8.5 min (1.7 s/frame) |
| `02-V2-reeded-glow` | 127 s | 0.42 s | ≈ 8.5 min (1.7 s/frame) |
| `03-V1-glass-orb` | 155 s | 0.52 s | ≈ 10–11 min (2.1 s/frame) |
| `04-V2-glass-orb` | 176 s | 0.59 s | ≈ 12 min (2.3 s/frame) |

## Not matched, and why

**Not met: the V2 glass-orb visual-match criterion.** The rule is to fix until both answers are
yes. After four rounds, "Is the change clearly visible?" is **yes** every time, but "same concept
and quality?" is still **no** ("close, but not the same"). The objections are not about the
camera move. They are the same V1 look gaps listed below (the bent top caustic, the broad orange
upper-right band, a doubled glass edge, sharp streaky reflections). I stopped because closing
them needs a different optical model (see below), not more tuning, and the rim-width and
wisp-sharpness notes had started to reverse between rounds.

**glass-orb (V1, and so V2):**
- **The bent hot spot at the top and its caustic tail, and the broad orange band inside the
  upper-right rim.** In the reference these are folds where the bubble surface is strongly
  deformed (the outline itself dents at mid-loop). My orb is an exact sphere with a mild normal
  ripple: the ring-light choreography is fitted to the reference by azimuth and radius, but the
  model cannot fold a highlight back into the interior. Matching them needs a deformed surface
  or a traced caustic.
- **Doubled glass-thickness edge** (a second faint arc just inside the rim): the shell is
  modelled as infinitely thin.
- **Interior reflections**: present as soft patches in roughly the right places, but softer and
  more regular than the reference's irregular streaks.
- **Measures still outside ±10%**: lum_p95/p99, glow_r10 and the haze rings, both tied to the caustic gaps
  above; detail (−17 to −23%: the reference's compression blocking adds to it); hue_mids at f75
  and f225 (+14° and −20°: the rim colour swings magenta at those moments in the reference).
  pct_below_5 and mean_sat at f299 are just over (+10.5%, +10.2%). Vignette is a reading of where the rim highlight happens to sit, not a lens effect.
- **H.264 blocking in the dark backdrop** (±1 level, visible only ×4): introduced by the required
  CRF 16 encode; the lossless render is clean.
- **Dust specks**: the reference's single bright speck inside the upper left is not copied
  position for position; ours are seeded, similar in number, size and drift.

**reeded-glow:**
- **glow_r50 / glow_r25**: these measure a single glow source's falloff, and this frame has no
  single source (a full-frame field of bands), so they swing ±30–50% with tiny band shifts. The
  band profile itself matches (p50/p95 within 1–6% at the look-dev moments).
- **detail −13 to −24%**: most of the reference's detail is the seams plus compression noise.
  The visual-match agents asked for fainter seams over the bright bands, which lowers this
  number.
- **grain at f150 (−55%), vignette at f150 (+14%), pct_below_5 at f75 (−11%)**: the grain is
  compression noise in the reference (ours is matched in average, 1.4); the other two depend on
  where the dark trough sits at that moment.
- **Band phase**: the round-3 agent estimated the bands 5–20 px higher from peak rows. My own
  measurement of the full band profile gives 0–2 px, so I left it.

**reeded-glow V2 (palette)**: lum_p1 +51–69%, lum_p50 +14–20% and pct_below_5 −28 to −41%. These
are intentional. The glacial ramp matches each stop's luminance, but its darkest ink-blue stop
needs a little light in it to read as blue rather than black, so V2's darkest 5% sit slightly
higher than the amber's near-black maroon.
