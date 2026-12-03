# Step 2: Reference analysis

Both references carry a stock-agency watermark in the centre; it is ignored and is excluded from
every measurement (relative box x 0.37–0.63, y 0.40–0.69). Neither reference has audio, text,
logos or people, so I needed nothing clarified.

Raw measurements: `scripts/measure-look.py` on frames 0, 75, 150, 225 and 299 (30 fps frame
indices). All frames are resampled to the reference's 768×432 before measuring.

---

## Reference A: `reeded-glow` (`istockphoto-2234435877`)

| Item | Finding |
|---|---|
| **Duration** | `ffprobe`: 10.000 s, 30/1 fps, 300 frames. At 30 fps: round(10.000 × 30) = **300 frames**, so the difference is 0. |
| **2D or 3D** | **2D.** There is no perspective, parallax or camera. It is a flat, full-frame light field seen through vertical reeded (fluted) glass. |
| **Loops?** | **Yes, seamlessly.** The last→first frame difference (5.52 mean abs, at 192×108) equals a normal frame step (5.39). The fitted motion is also exactly periodic: each flute's band drifts **−4.000 cycles** per 300 frames, and the arch travels across exactly 13 flutes (one full width) per loop. |

### What it shows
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

### Light, atmosphere and texture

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

### Technology
**One WebGL 2 fragment shader** (full frame). The light field is analytic (template ramp
indexed by a phase field), and the flute optics (sampling at the flute centre, edge sheen and
seam lines) are computed per pixel, all in fp32 with a ±1/255 triangular dither on output. A
shader keeps it resolution-independent at 4K and exactly periodic. Canvas 2D would need
3840×2160 per-pixel gradient work on the CPU, and SVG can't express the per-flute ramps cleanly.

### Version 2: **palette change**
The design is a flat, front-on, camera-less colour field; its identity is the warm light and the
fluted glass. A camera angle or move on a flat full-frame panel would either expose the panel's
edges or just skew the stripes, which would change the design, not vary it. A palette swap keeps
every motion and timing beat identical, and the difference reads instantly. V2 uses a **cool
glacial palette**: an ice-white crest, aqua, then teal, then deep ink-blue trough, with the sheen
and seams retinted to match. It is the complementary hue to the original's amber.

---

## Reference B: `glass-orb` (`istockphoto-2225941034`)

| Item | Finding |
|---|---|
| **Duration** | `ffprobe`: 10.000 s, **60/1 fps**, 600 frames. At 30 fps: round(10.000 × 30) = **300 frames**, giving 10.000 s, so the difference is 0 (well under one frame). |
| **2D or 3D** | **3D.** A transparent glass/soap-bubble sphere whose rim light comes from view-dependent Fresnel reflections of coloured lights, with inward-folding reflections where the surface is perturbed, and faint reflections of the inner back wall. These need a real sphere, normals and a perspective camera. V2 also moves the camera. |
| **Loops?** | **Yes.** The last→first difference (0.88 at 60 fps) is about two 60 fps steps (≈ one 30 fps step) with no cut. The rebuild loops exactly: lights orbit by whole turns and the noise is sampled on a time circle. |

### What it shows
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

### Light, atmosphere and texture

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

### Technology
**WebGL 2 fragment shaders with a true 3D perspective camera**, ray-traced analytically. The
bubble is one exactly solvable ray–sphere intersection per pixel: front and back surfaces with
Schlick Fresnel, thin-film iridescence, noise-perturbed normals for the folds, and a procedural
HDR environment (coloured soft lights on the environment sphere plus the gradient backdrop).
This renders into a **half-float** target, followed by a dual-filter **bloom** (half-float),
**ACES filmic** tone mapping, vignette and a ±1/255 dither. A three.js mesh would only
rasterise the same sphere and still need this custom shader for the thin film and back-face
reflections. The pmndrs bloom runs on its own render loop, which the determinism rules forbid, so
the bloom is a small custom pass.

### Version 2: **camera movement**
The orb is a real 3D object whose look is entirely view-dependent (Fresnel rim and reflections).
A palette change would only recolour it, and a fixed new angle of a sphere looks identical. A
moving camera is the change that shows its 3D nature. V2 does a slow, looping **orbit with a
push-in/pull-out**: the camera arcs about 35° around the orb while dollying from wide (orb
≈0.41 H, the V1 framing) to close (≈0.50 H) and back. Because the environment lights stay fixed in world space,
the reflections slide across the surface as the camera moves, and the backdrop gradient pans.
Everything else is identical, and the move loops seamlessly.
