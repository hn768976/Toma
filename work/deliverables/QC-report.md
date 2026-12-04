# QC report: two references → four videos

| # | File | Reference | Version | Change |
|---|---|---|---|---|
| 01 | `01-V1-diagonal-light.mp4` | A | V1 | none, matches the reference |
| 02 | `02-V2-diagonal-light.mp4` | A | V2 | **palette** (ultramarine → violet/magenta) |
| 03 | `03-V1-data-globe.mp4` | B | V1 | none, matches the reference |
| 04 | `04-V2-data-globe.mp4` | B | V2 | **camera angle** (tilted up to show the horizon) |

Each final is 1920×1080 H.264 (yuv420p, CRF 16, 30 fps), with no audio. They were rendered from the
3840×2160 compositions at `--scale=0.5 --gl=angle`. The project ZIPs, `diagonal-light-project.zip` and
`data-globe-project.zip`, hold the 4K compositions plus the commands to render them (see each README).

**Stack:**
- Remotion 4.0.548, with React 19.
- A: one raw WebGL 2 fragment shader.
- B: three.js 0.178.0, with postprocessing 6.39.6.

All dependency versions are pinned exactly, with `package-lock.json` included.
Remotion skills and threejs-skills were installed in each project for development. They are not shipped in
the ZIPs. Step 5's determinism rules took precedence over them: no `useFrame` and no render loop.
No MCP servers were used, and no AI-generated or stock assets. The only external asset is the IBM Plex Mono
font (SIL OFL) in B.

## 1. Step 2 — Reference analysis

Short names (the prompt's Inputs lines were left as placeholders, so I chose these):
**A = `diagonal-light`**, **B = `data-globe`**.

### Reference A — `diagonal-light`

| | |
|---|---|
| Source | 898×506, H.264, **23.976 fps**, 241 frames |
| Duration (ffprobe) | **10.0517 s** |
| Frames at 30 fps | round(10.0517 × 30) = **302 frames** = 10.0667 s (**+0.015 s**, under half a frame) |
| 2D or 3D | **2D.** The panels are flat, parallel diagonal bands seen square-on. There is no parallax, perspective or occlusion change, so a camera adds nothing. One full-frame shader reproduces it exactly. |
| Loops? | **Yes.** Frame 240 ≈ frame 0 (mean abs diff below the compression noise), so the light motion is periodic over the clip. The composition loops: the frame after the last equals frame 0. |
| What it shows | Irregular, semi-transparent glass panels at **37°** (lower-left to upper-right), with slightly bevelled bright and dark edges. Soft blue light glows behind them: a broad bright mass that drifts and breathes, brightest in the centre and upper centre, with the panels staggering it into steps. |
| Colours | Black level **#00138b** (constant: the darkest pixels never go below it). Mid **#0621a7**. Lit **#0f54e6**. Hottest **#2563eb**. Saturation ≈ 0.96 throughout; hue 225–232°. |
| Timing beats | 0–3 s: the light mass sits low-centre and rises. 3–6 s: it peaks and spreads right (the brightest moment is around frame 48 of the reference). 6–10 s: it sinks back and returns to the start state, ready to loop. The motion is slow and smooth: no cuts, flashes or events. |
| Light and atmosphere | One soft, diffuse light behind the panels, with no hard source. The glow falls off very gradually: r50 ≈ 0.17 and r10 ≈ 0.34 of the frame width. A milky haze spills across the panel edges. Nothing is darker than the navy floor, and there's no vignette (corner/centre ≈ 0.35 because the light is central). |
| Texture | Very clean. The only "grain" is faint H.264 compression noise (high-pass std ≈ 0.0001 at 600 px). Panel edges are crisp but soft-shouldered. Low detail (Laplacian variance ≈ 0.3–1.4). |
| Technology | A **WebGL 2 fragment shader** in a canvas. Every pixel is a function of position and loop phase. The light field was measured from the reference as a 40×23 grid × 12 temporal Fourier harmonics, so it is periodic by construction. Strips, bevels, haze, ramp, grain and dither are computed in the shader. There is no 3D library and no external asset. |
| V2 choice | **Palette** (ultramarine → violet/magenta). There's no camera here: it's a flat abstract light, so a camera angle or move would either do nothing or break the design. The design is its colour and light, so a palette change is the one change visible at a glance that keeps everything else identical. |

### Reference B — `data-globe`

| | |
|---|---|
| Source | 600×316, H.264, **30 fps**, 322 frames |
| Duration (ffprobe) | **10.7333 s** |
| Frames at 30 fps | **322 frames** (exact, 0 s difference) |
| 2D or 3D | **3D.** A low, oblique camera skims over a curved surface. There is strong perspective (glyphs shrink about 2.5× from bottom to top), a visible curvature, and depth of field that depends on distance. This needs a real 3D camera and a depth buffer. |
| Loops? | **No.** The last frame is far from frame 0. |
| What it shows | A huge globe tiled with monospace characters in rows (blue, flickering and changing). Glowing cyan-green **>KEYWORD<** tags are embedded in the rows. The surface rolls away from the camera (text drifts up the frame and recedes), and there is a faint cell grid. A soft light pool sits in the upper right. Two thin, white-hot **orbit lines** (circle arcs just above the surface) sweep in: one at the top right from about frame 108, one at the lower left from about frame 228. |
| Colours | Background or gap **#00001c–#071152** (deep navy, never pure black). Glyphs **#2764d4**-ish (≈ 39,100,212). Keywords **#50c7e9 → #67e4f1** (cyan-aqua). Hot cores and arcs **#e4f6fc**. Hue: shadows 241°, mids 231°, highs 217° (the highlights lean cyan). |
| Timing beats | 0–3.5 s: steady roll, keywords drifting up. About 3.6 s: the top-right orbit line appears and slides down and left. About 5.4 s: the middle of the move, with the densest keywords. About 7.6 s: the lower-left orbit line sweeps in. 7.6–10.7 s: both lines hold while the text keeps rolling. The motion is constant-speed with no ease. |
| Light and atmosphere | A cool blue key pool in the **upper right**, soft and broad, with a hot cyan-white core. The rest is dim fill that falls into navy toward the left and bottom. Depth fades through a **shallow depth of field**: a sharp diagonal band through the middle, with soft far rows and a blurred foreground. Bloom on keywords and lines. Corner/centre brightness ≈ 1.9, because the top-right corner is the brightest. |
| Texture | The glyphs are thin and crisp in the focus band. There's a fine compression and sensor texture: grain ≈ 0.03 at 600 px, which is really glyph micro-texture in "flat" blocks. High detail (Laplacian variance ≈ 95). |
| Technology | **three.js 0.178 (WebGL 2)**: a sphere with a custom GLSL ShaderMaterial (glyph atlas from an OFL font, a cell DataTexture, flicker, a grid, key/fill/haze lighting, fog). The orbit lines are torus tubes with additive halos. pmndrs **postprocessing 6.39.6** provides depth of field, mipmap bloom and ACES Filmic tone mapping, plus a custom grade, grain and dither effect on half-float buffers. I used raw three.js in `useLayoutEffect` rather than React Three Fiber, so each Remotion frame renders synchronously and deterministically, with no `useFrame` and no render loop. |
| V2 choice | **Camera angle.** The reference is defined by its camera: very low and oblique, so the globe reads as an endless plane. Tilting the camera up from the same position (same height and lens), so the **curved horizon** comes into frame, is the clearest single change that is still the same design, and it shows in every still. A palette change would read as a recolour, and a camera move would be hard to see in a 10-second clip that already moves. |

Assumptions:
- The stock watermark is ignored.
- The keyword words are replaced with our own generic ones: Mobile, Stream, Strategy, Insights, Firewall and others.
- The font is IBM Plex Mono (OFL), not the reference's font.
- The reference's two white orbit lines were built and matched first. At your request they were then **removed** from both versions (`RINGS.enabled = false`); the code and fitted paths are kept.
- Output is 16:9 as required, while reference B is 1.90:1, so there is a small framing difference at the sides.

## 2. Checks (step 8)

| check | 01-V1-diagonal-light | 02-V2-diagonal-light | 03-V1-data-globe | 04-V2-data-globe |
|---|---|---|---|---|
| 1 Specs | PASS: 1920×1080, h264, yuv420p, 30/1, 302 fr (exp. 302), audio 0 | PASS: 1920×1080, h264, yuv420p, 30/1, 302 fr (exp. 302), audio 0 | PASS: 1920×1080, h264, yuv420p, 30/1, 322 fr (exp. 322), audio 0 | PASS: 1920×1080, h264, yuv420p, 30/1, 322 fr (exp. 322), audio 0 |
| 2 Duration | PASS: 10.0667 s vs ref 10.0517 s (+0.0150 s) | PASS: 10.0667 s vs ref 10.0517 s (+0.0150 s) | PASS: 10.7333 s vs ref 10.7333 s (+0.0000 s) | PASS: 10.7333 s vs ref 10.7333 s (+0.0000 s) |
| 3 Integrity | PASS: no decode errors | PASS: no decode errors | PASS: no decode errors | PASS: no decode errors |
| 4 Frames | PASS: black 0, identical-consecutive 0, max mean-lum jump 0.0005 (median 0.0001), motion/frame 0.0018–0.0024 | PASS: black 0, identical-consecutive 0, max mean-lum jump 0.0005 (median 0.0001), motion/frame 0.0022–0.0030 | PASS: black 0, identical-consecutive 0, max mean-lum jump 0.0014 (median 0.0004), motion/frame 0.0152–0.0181 | PASS: black 0, identical-consecutive 0, max mean-lum jump 0.0008 (median 0.0002), motion/frame 0.0073–0.0089 |
| 7 Look (5-frame mean) | PARTIAL: out of ±10%: detail_lapvar | PASS | PARTIAL: out of ±10%: glow_r50, glow_r25, glow_r10, contrast_mid, contrast_centre, detail_lapvar | PARTIAL: out of ±10%: lum_p99 |
| 7 Look (per frame) | 2 / 3 / 3 / 5 / 2 measures outside ±10% at t=0, 25, 50, 75, 97% | 2 / 1 / 0 / 2 / 0 measures outside ±10% at t=0, 25, 50, 75, 97% | 6 / 11 / 13 / 11 / 6 measures outside ±10% at t=0, 25, 50, 75, 97% | 0 / 1 / 2 / 2 / 2 measures outside ±10% at t=0, 25, 50, 75, 97% |

Look checks: for 02 and 04, the measures their intentional change affects are marked `skip` in section 3.2.
- **02 (palette):** these are skipped:
  - hue and saturation;
  - luminance percentiles;
  - regional contrast, vignette and detail.
  A hue change remaps luminance across the ramp, so all of these move with it. Glow falloff, % near
  white or black, and grain are still checked.
- **04 (camera angle):** these are skipped:
  - glow, contrast, vignette and detail, which depend on where the light pool sits in the frame;
  - luminance p50 and p95, % near-black, and grain, which the empty sky above the new horizon changes. The
    sky is about a quarter of the frame, and it becomes the flattest area the grain measure samples.
  Hues, saturation, p1, p5, p99 and % near white are still checked. 04 fails only p99 (−13%), because the
  removed orbit lines were the brightest pixels in the frame.

**5 Loop (A only; B does not loop):**

| check | result |
|---|---|
| Frame 302 (one after the last), rendered on its own, vs frame 0 of the full render | **PASS**: max pixel difference 0, same PNG hash `b9474590cf72a788` |
| 01 encoded seam: last → first frame, mean abs change | **PASS**: 0.636, vs a median frame-to-frame step of 0.591 (max 0.677), on a 0–255 scale |
| 02 encoded seam: last → first frame, mean abs change | **PASS**: 0.758, vs a median frame-to-frame step of 0.715 (max 0.815), on a 0–255 scale |

The light field is a Fourier series over the loop, and the grain is seeded by `frame mod 302`. So frame 302
*is* frame 0, and the seam is no bigger than any other step.

**6 Determinism:** each frame was rendered cold, as a separate `remotion still` process, and compared with
the same frame from a full sequence render (decoded RGBA pixels and file hash):

| frame | result |
|---|---|
| A V1 frame 151, cold vs full 302-frame sequence | **PASS**: max pixel difference 0, PNG hashes `56e1eb9bc157096b` = `56e1eb9bc157096b` |
| B V1 frame 161, cold vs full sequence 0–161 | **PASS**: max pixel difference 0, PNG hashes `d4ebbaf0ac37b118` = `d4ebbaf0ac37b118` |

**8 Banding** (levels ×4 views of the darkest, softest gradients; dither ±1/255 in both projects):

![01 levels x4](images/banding-01.png) ![02 levels x4](images/banding-02.png)
![03 levels x4](images/banding-03.png) ![04 levels x4](images/banding-04.png)

No stepped bands are visible. In 01 the ×4 stretch shows only the soft contours of the measured light field,
which have no hard steps. 02, 03 and 04 are clean.

**4 Frame scan contact sheets** (every 30 frames):

- 01-V1-diagonal-light: ![01-V1-diagonal-light](images/contact-01.png)
- 02-V2-diagonal-light: ![02-V2-diagonal-light](images/contact-02.png)
- 03-V1-data-globe: ![03-V1-data-globe](images/contact-03.png)
- 04-V2-data-globe: ![04-V2-data-globe](images/contact-04.png)

**Step 11: V1 / V2 distinctness** (the same moments side by side):

![A V1 vs V2](images/v1-v2-diagonal-light.png)

![B V1 vs V2](images/v1-v2-data-globe.png)

- **A:** ultramarine vs violet/magenta. The light, panels and motion are frame-for-frame the same. They
  read as two colourways of one design, and nobody would mistake one for the other.
- **B:** an immersive, frame-filling wall of code vs a globe with its curved horizon against dark space.
  Glyphs, keywords, timing and finish are the same. The two are distinct at a glance in every
  frame.

## 3. Look

### 3.1 Look-dev (step 4A)

`scripts/measure-look.py` measures 22 values per frame:
- luminance percentiles;
- % of pixels near white and near black;
- mean saturation;
- hue of shadows, mids and highlights;
- glow falloff radius;
- local contrast in five regions;
- grain (high-pass std in flat blocks at 600 px);
- detail (Laplacian variance);
- vignette (corner/centre luminance).

A measure passes within ±10%, or ±10° for hues. Near-zero values use an absolute floor instead: 0.01 for luminance
values, 0.5 points for pixel percentages. The LookDev stills were rendered and round-tripped through the final
H.264 settings, then measured against the same moments of the reference. Three moments were used per
project. The stock watermark region is excluded in A.

**diagonal-light: 21 of 22 pass**

| measure | reference | ours | diff | result |
|---|---|---|---|---|
| lum_p1 | 0.0924 | 0.0863 | -6.6% | PASS |
| lum_p5 | 0.0924 | 0.0868 | -6.1% | PASS |
| lum_p50 | 0.1401 | 0.1278 | -8.7% | PASS |
| lum_p95 | 0.2980 | 0.2825 | -5.2% | PASS |
| lum_p99 | 0.3179 | 0.3195 | +0.5% | PASS |
| pct_above_90 | 0.0000 | 0.0000 | +0.0% | PASS |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | PASS |
| mean_sat | 0.9640 | 0.9677 | +0.4% | PASS |
| hue_shadow | 231.5895 | 232.3283 | +0.7 deg | PASS |
| hue_mid | 229.8089 | 230.4983 | +0.7 deg | PASS |
| hue_high | 224.7213 | 226.1259 | +1.4 deg | PASS |
| glow_r50 | 0.1726 | 0.1630 | -5.6% | PASS |
| glow_r25 | 0.3192 | 0.3048 | -4.5% | PASS |
| glow_r10 | 0.3374 | 0.3374 | +0.0% | PASS |
| contrast_top | 0.1942 | 0.1940 | -0.1% | PASS |
| contrast_mid | 0.2154 | 0.2028 | -5.9% | PASS |
| contrast_bot | 0.1568 | 0.1437 | -8.4% | PASS |
| contrast_centre | 0.1692 | 0.1834 | +8.4% | PASS |
| contrast_border | 0.1732 | 0.1698 | -2.0% | PASS |
| grain | 0.0001 | 0.0004 | +561.1% | PASS |
| detail_lapvar | 0.2305 | 0.1928 | -16.4% | FAIL |
| vignette | 0.3718 | 0.3680 | -1.0% | PASS |

![A start](images/lookdev-A-compare-start.png)
![A middle](images/lookdev-A-compare-middle.png)
![A peak](images/lookdev-A-compare-peak.png)

**data-globe: 17 of 22 passed at look-dev sign-off, with the orbit lines; 14 of 22 after they were removed on request**

Current stills, without the orbit lines (the compare images below are these):

| measure | reference | ours | diff | result |
|---|---|---|---|---|
| lum_p1 | 0.0061 | 0.0024 | -61.6% | PASS |
| lum_p5 | 0.0076 | 0.0042 | -44.4% | PASS |
| lum_p50 | 0.0736 | 0.0673 | -8.6% | PASS |
| lum_p95 | 0.5661 | 0.5016 | -11.4% | FAIL |
| lum_p99 | 0.8413 | 0.7742 | -8.0% | PASS |
| pct_above_90 | 0.5457 | 0.0503 | -90.8% | PASS |
| pct_below_5 | 42.9161 | 43.1647 | +0.6% | PASS |
| mean_sat | 0.8965 | 0.9481 | +5.8% | PASS |
| hue_shadow | 240.7282 | 236.5642 | -4.2 deg | PASS |
| hue_mid | 231.3358 | 227.4078 | -3.9 deg | PASS |
| hue_high | 217.2120 | 216.1066 | -1.1 deg | PASS |
| glow_r50 | 0.0344 | 0.0133 | -61.3% | FAIL |
| glow_r25 | 0.1506 | 0.0689 | -54.2% | FAIL |
| glow_r10 | 0.3150 | 0.1544 | -51.0% | FAIL |
| contrast_top | 0.6706 | 0.5885 | -12.2% | FAIL |
| contrast_mid | 0.4864 | 0.3403 | -30.0% | FAIL |
| contrast_bot | 0.2975 | 0.3209 | +7.9% | PASS |
| contrast_centre | 0.4472 | 0.3342 | -25.3% | FAIL |
| contrast_border | 0.5882 | 0.5502 | -6.5% | PASS |
| grain | 0.0304 | 0.0207 | -31.8% | PASS |
| detail_lapvar | 94.4117 | 160.8988 | +70.4% | FAIL |
| vignette | 1.9301 | 2.0592 | +6.7% | PASS |

<details><summary>Look-dev table at sign-off, with the orbit lines</summary>

| measure | reference | ours | diff | result |
|---|---|---|---|---|
| lum_p1 | 0.0061 | 0.0024 | -60.2% | PASS |
| lum_p5 | 0.0076 | 0.0045 | -40.8% | PASS |
| lum_p50 | 0.0736 | 0.0702 | -4.7% | PASS |
| lum_p95 | 0.5661 | 0.5368 | -5.2% | PASS |
| lum_p99 | 0.8413 | 0.7912 | -6.0% | PASS |
| pct_above_90 | 0.5457 | 0.1560 | -71.4% | PASS |
| pct_below_5 | 42.9161 | 42.1116 | -1.9% | PASS |
| mean_sat | 0.8965 | 0.9408 | +4.9% | PASS |
| hue_shadow | 240.7282 | 235.8083 | -4.9 deg | PASS |
| hue_mid | 231.3358 | 226.9095 | -4.4 deg | PASS |
| hue_high | 217.2120 | 215.5635 | -1.6 deg | PASS |
| glow_r50 | 0.0344 | 0.0294 | -14.5% | PASS |
| glow_r25 | 0.1506 | 0.1372 | -8.9% | PASS |
| glow_r10 | 0.3150 | 0.2500 | -20.6% | FAIL |
| contrast_top | 0.6706 | 0.6154 | -8.2% | PASS |
| contrast_mid | 0.4864 | 0.3404 | -30.0% | FAIL |
| contrast_bot | 0.2975 | 0.3655 | +22.8% | FAIL |
| contrast_centre | 0.4472 | 0.3346 | -25.2% | FAIL |
| contrast_border | 0.5882 | 0.5854 | -0.5% | PASS |
| grain | 0.0304 | 0.0209 | -31.2% | PASS |
| detail_lapvar | 94.4117 | 157.7930 | +67.1% | FAIL |
| vignette | 1.9301 | 2.0858 | +8.1% | PASS |

</details>

The arcs were the brightest, most bloomed pixels in the top right. Removing them lowers the glow radii, p95
and top contrast, so those measures now fail. Nothing else in the look changed.

![B start](images/lookdev-B-compare-start.png)
![B middle](images/lookdev-B-compare-middle.png)
![B peak](images/lookdev-B-compare-peak.png)

Compare images show reference | ours | difference.

### 3.2 Look over time in the final videos (step 8 check 7)

This is the mean of 5 frames, at 0, 25, 50, 75 and 97% of each clip.

**diagonal-light**

| measure | reference | 01-V1 | diff | result | 02-V2 | diff | result |
|---|---|---|---|---|---|---|---|
| lum_p1 | 0.0924 | 0.0868 | -6.1% | PASS | 0.1415 | +53.3% | skip |
| lum_p5 | 0.0924 | 0.0868 | -6.1% | PASS | 0.1415 | +53.3% | skip |
| lum_p50 | 0.1332 | 0.1217 | -8.7% | PASS | 0.1742 | +30.7% | skip |
| lum_p95 | 0.2961 | 0.2833 | -4.3% | PASS | 0.3280 | +10.8% | skip |
| lum_p99 | 0.3242 | 0.3334 | +2.8% | PASS | 0.3833 | +18.2% | skip |
| pct_above_90 | 0.0000 | 0.0000 | +0.0% | PASS | 0.0000 | +0.0% | PASS |
| pct_below_5 | 0.0000 | 0.0000 | +0.0% | PASS | 0.0000 | +0.0% | PASS |
| mean_sat | 0.9630 | 0.9682 | +0.5% | PASS | 0.8991 | -6.6% | skip |
| hue_shadow | 231.6 | 232.4 | +0.8 deg | PASS | 280.8 | +49.1 deg | skip |
| hue_mid | 230.2 | 230.6 | +0.4 deg | PASS | 285.1 | +54.9 deg | skip |
| hue_high | 225.1 | 226.2 | +1.0 deg | PASS | 297.4 | +72.3 deg | skip |
| glow_r50 | 0.1733 | 0.1567 | -9.6% | PASS | 0.1593 | -8.1% | PASS |
| glow_r25 | 0.3173 | 0.3093 | -2.5% | PASS | 0.3017 | -4.9% | PASS |
| glow_r10 | 0.3367 | 0.3367 | +0.0% | PASS | 0.3367 | +0.0% | PASS |
| contrast_top | 0.1804 | 0.1747 | -3.2% | PASS | 0.1723 | -4.5% | skip |
| contrast_mid | 0.2053 | 0.1931 | -5.9% | PASS | 0.1845 | -10.1% | skip |
| contrast_bot | 0.1851 | 0.1851 | +0.0% | PASS | 0.1821 | -1.6% | skip |
| contrast_centre | 0.1666 | 0.1655 | -0.7% | PASS | 0.1530 | -8.2% | skip |
| contrast_border | 0.1837 | 0.1841 | +0.2% | PASS | 0.1796 | -2.2% | skip |
| grain | 0.0001 | 0.0004 | +628.7% | PASS | 0.0007 | +1132.8% | PASS |
| detail_lapvar | 0.3547 | 0.4051 | +14.2% | FAIL | 0.4602 | +29.8% | skip |
| vignette | 0.3469 | 0.3501 | +0.9% | PASS | 0.4654 | +34.2% | skip |

**data-globe**

| measure | reference | 03-V1 | diff | result | 04-V2 | diff | result |
|---|---|---|---|---|---|---|---|
| lum_p1 | 0.0063 | 0.0024 | -62.3% | PASS | 0.0025 | -60.3% | PASS |
| lum_p5 | 0.0077 | 0.0042 | -45.7% | PASS | 0.0035 | -55.1% | PASS |
| lum_p50 | 0.0749 | 0.0693 | -7.4% | PASS | 0.0295 | -60.6% | skip |
| lum_p95 | 0.5521 | 0.5019 | -9.1% | PASS | 0.3737 | -32.3% | skip |
| lum_p99 | 0.8314 | 0.7852 | -5.6% | PASS | 0.7199 | -13.4% | FAIL |
| pct_above_90 | 0.4440 | 0.0890 | -80.0% | PASS | 0.0030 | -99.3% | PASS |
| pct_below_5 | 42.5 | 42.8 | +0.6% | PASS | 58.5 | +37.7% | skip |
| mean_sat | 0.8968 | 0.9466 | +5.6% | PASS | 0.9650 | +7.6% | PASS |
| hue_shadow | 240.6 | 236.3 | -4.3 deg | PASS | 240.3 | -0.4 deg | PASS |
| hue_mid | 231.2 | 227.1 | -4.1 deg | PASS | 233.3 | +2.1 deg | PASS |
| hue_high | 217.6 | 216.0 | -1.5 deg | PASS | 221.1 | +3.6 deg | PASS |
| glow_r50 | 0.0327 | 0.0170 | -48.0% | FAIL | 0.0403 | +23.5% | skip |
| glow_r25 | 0.1670 | 0.0847 | -49.3% | FAIL | 0.0860 | -48.5% | skip |
| glow_r10 | 0.3150 | 0.1500 | -52.4% | FAIL | 0.2283 | -27.5% | skip |
| contrast_top | 0.6426 | 0.5921 | -7.9% | PASS | 0.5224 | -18.7% | skip |
| contrast_mid | 0.4869 | 0.3423 | -29.7% | FAIL | 0.2342 | -51.9% | skip |
| contrast_bot | 0.3275 | 0.3293 | +0.6% | PASS | 0.3721 | +13.6% | skip |
| contrast_centre | 0.4535 | 0.3515 | -22.5% | FAIL | 0.3230 | -28.8% | skip |
| contrast_border | 0.5695 | 0.5416 | -4.9% | PASS | 0.3925 | -31.1% | skip |
| grain | 0.0298 | 0.0215 | -27.8% | PASS | 0.0005 | -98.2% | skip |
| detail_lapvar | 93.2 | 161.2 | +72.9% | FAIL | 84.4 | -9.5% | skip |
| vignette | 1.9674 | 2.1019 | +6.8% | PASS | 0.3856 | -80.4% | skip |

## 4. Sub-agent notes and fixes

Every check used a **fresh** general-purpose sub-agent. It was given only the images and the
instruction text from the brief, plus a note to ignore the stock watermark (and, for data-globe,
the intentionally different words).

### 4.1 Look-dev checks (step 4A), three rounds per reference

**diagonal-light**

| Round | Main notes (most important first) | Fixes |
|---|---|---|
| 1 | A dark bar through the lower middle, which was the masked watermark hole in the measured light field. Highlights dimmer than the reference. Glow placement slightly off. Streak edges crisper than the reference. | Re-measured the light field with the watermark band filled by vertical interpolation; it was first infilled with a wide normalized blur, which still left a dim patch. Raised exposure and gamma. Softened the panel edges (`edgeWidth` 0.006, `edgeSoftness` 0.004). |
| 2 | The reference has faint grain where ours is too clean. Highlights should be hotter and cyan-white. Edges still a bit hard. Needs more haze across the panels. | Added a hot-spot colour (`HOT`, blended above `hotStart` 0.75). Added mostly-blue grain. Added `haze` 0.3, an unstripped light mix. Set `quantize` to 0.25. |
| 3 | Glow slightly blocky or sharp, wants a hazier milky look. Grain. Slightly brighter. Hot spot more cyan. | Tuned exposure, gamma and haze. The final look-dev table passes 21 of 22 measures (see 3.1). |

**data-globe**

| Round | Main notes (most important first) | Fixes |
|---|---|---|
| 1 | Depth of field was effectively uniform: everything sharp, then everything blurred. Shadows lifted and flat, not crushed navy. The light should be a concentrated upper-right hotspot with strong falloff. Glyphs need emissive halos. Keywords more cyan. Rings need a softer bloom. Needs a soft vignette and grain. | **Bug fix:** the depth-of-field effect copied the camera's near/far planes before the rig was placed, so circle-of-confusion depth was wrong. The camera is now placed before the effects are built. Added a display-space grade gamma, a tighter key pool, a wide key spill and foreground dimming. Bloom threshold went from 0.55 to 0.2. Added a vignette and grain. |
| 2 | Shadows crushed to black, with a black corner, where they should be navy. Glyph bloom too small. Grain now too strong. Grid lines not visible. Haze in the top-right corner too milky grey. | Lifted the background to navy. Grid lines from 0.12 to 0.35. Grain reduced. Haze colour made bluer. Bloom raised. |
| 3 | Black empty corner. Wants a cyan haze growing with distance toward the upper right. Larger, softer bloom on glyphs and arcs. Shallower depth of field. Lower contrast. | Fog is now lit by the key, so far rows glow toward the upper right. Bloom radius up, focus range tightened. Some notes (more cyan, much brighter) contradicted the measurements: the reference's measured mid hue is 231°, bluer than ours, and its p50 luminance is 0.074. I followed the numbers there and kept the rest. |

### 4.2 Visual match (step 10)

**Note:** after delivery, the orbit lines were removed from 03 and 04 at your request. The rounds below were run while they were still in, so arc notes refer to that earlier state. The tables in sections 2 and 3.2 are from the re-rendered videos without lines.

**03 — V1 data-globe** (three rounds; rounds 2 and 3 were run on 1080p stills of the same frames, which are identical to the video frames because rendering is deterministic)

| Round | Main notes | Fixes |
|---|---|---|
| 1 | (1) The font is a heavy "techno" face; the reference uses a thin terminal monospace. (2) Ours is evenly mid-blue; the reference is darker with more light and dark variation. (3) The reference surface ripples like cloth with S-curved rows; ours is flat. (4) Depth of field inverted: our far field is over-blurred and our foreground too sharp. (5) Our blue leans violet; the reference keywords are softer teal. (6) The arcs need a wide soft halo, not a crisp neon line. Timing and motion matched. | Switched the font to **IBM Plex Mono** (regular for glyphs, semibold for keywords; OFL). Added a low-frequency **surface ripple** that bends rows and shades the slopes (`LOOK.ripple`). Made the depth of field **asymmetric**: separate near and far blur ramps (`focusNearScale`, `focusFarScale`). Added an additive **halo tube** around each orbit line (`RINGS.haloScale`, `haloIntensity`). Keywords are dimmed in the foreground. |
| 2 | (1) Camera: our rows climb too steeply and perspective is too strong (glyphs 10 px far to 60 px near; the reference is about 2×). (2) An empty black wedge top-left, where the reference has glyphs to every corner. (3) Ripple still too weak. (4) Glyphs too heavy, density too low (about 20 columns vs 40). (5) Far keywords blur into green bars. | **Refit the V1 camera** with an extra constraint that the whole frame lies on the globe (`calibrate-camera.mjs`): height 0.0652, pitch 0.599, yaw 0.208, roll −0.26, FOV 19.27°, with globe rotation and drift refit. The orbit-line keyframes were **refit** to the reference arcs for the new camera (`fit-ring-plane.mjs`). Cells shrunk to 0.0019 × 0.0044 rad, giving about 1.4× the density. Depth settings were made relative to the view distance (`LOOK.referenceDistance`). |
| 3 | (1) Plane angle: the reference's right edge is nearer the camera, with large glyphs in the top-right. (2) Far field turns into bokeh "dots" and far keywords into bars; near blur bloats glyphs. (3) Font still slightly heavier than the reference. (4) Darker, quieter upper-left in the reference. (5) Arc halo still narrow. Timing, keyword count and motion matched closely. | Far blur ramp slowed (`focusFarScale` 2.2) and near brightness lowered (`near[2]` 0.15). Glyph box narrowed (`glyphW` 0.48), with softer glyph sampling (mip bias) and a slightly smaller font. Keyword weight balanced (gain 2.6→3.2 with a less saturated colour). Halo tube doubled in width (`haloScale` 30). The plane-angle difference (1) remains; see section 7. |

**04 — V2 data-globe** (camera angle)

| Round | Answer to "Is the change clearly visible, and is everything else the same concept and quality?" | Fixes |
|---|---|---|
| 0 (my own check of the first 04 render, before any sub-agent) | The first V2 camera was higher and wider (height 0.09, FOV 24°). Its frame centre fell far out near the horizon, so the depth-scaled look settings defocused and dimmed the whole visible surface, and the key-light pool landed in the sky. The result was about 3× darker than V1 (p50 0.026 vs 0.073), the keywords blurred into bars, and the glyphs were tiny. | (1) Depth-based settings and the key-pool position are now measured on the **visible surface** (the middle of the globe's part of the frame), not the raw frame centre. For V1, where the globe fills the frame, this gives identical values, so 03 is unchanged; the determinism check confirms V1 frames still match byte for byte. (2) V2 now keeps V1's camera **position and lens** and changes only the angle: pitch 0.60 → 0.44 rad, roll −0.26 → −0.12 rad. Glyph size and readable keywords now match V1. 04 was re-rendered. |
| 1 | **"Yes, unmistakably"**: the camera change is clearly visible (a curved horizon of a code globe against dark space). **Same concept**: curved sheet of blue monospace glyphs, green `>keyword<` tags, an orbit line absent at the start and present by the middle, scrolling motion, depth of field. **Quality not fully equivalent**: (a) darker overall, with the top quarter empty; (b) glyphs smaller and denser; (c) the bottom foreground defocuses into rounded blobs; (d) far tags turn into dashes; (e) the arcs are thinner, with less bloom; (f) the grid is barely visible; (g) two arc segments at the end. | No change. (a) and part of (b) are the camera change itself: the sky is empty by design, and tilting up shows farther, smaller glyphs. (c) V2's bottom row sits at the same depth ratio from the focus as V1's (0.71 vs 0.75 of the focus distance), but its glyphs are about 25% smaller on screen, so the same blur reads as blobs. (e), (f), (g) and the glyph-to-reference scale are shared with V1. Both orbit lines are in V1's last frame too. These are listed under "not matched" (section 7). |

**01 — V1 diagonal-light**

| Round | Main notes | Fixes |
|---|---|---|
| 1 | Our stripes are flat translucent strips. The reference's panels have a thin bright rim and a soft shadow (bevel) and are fewer and wider (5–6 bands of 120–180 px); ours had 8–10 with thin slivers. Our edges and corners are darker, with a narrower, more spot-lit beam. Some lumpy blobs in the falloff. Timing and loop matched. | Wider, more regular strips (`STRIPS.width` 0.11→0.16, `jitter` 0.85→0.5). Stronger bevel (`edgeAmount` 1.1→1.8). More haze across the panels (`haze` 0.3→0.42) for a broader, softer wash. Look-dev went to 22 of 22. |
| 2 | **"A close match. Layout, colour, motion path and looping are almost the same."** Small remaining notes: the light is slightly dimmer (peak about 76 vs 82 of 255); a slightly lumpy secondary glow at the top right; our stripe edges are a touch crisper. | Exposure 0.97→0.98 and `edgeAmount` 1.8→1.5. No third round was needed: the agent found no difference affecting the overall impression. |

**02 — V2 diagonal-light** (palette)

| Round | Answer to "Is the change clearly visible, and is everything else the same concept and quality?" | Fixes |
|---|---|---|
| 1 | **The change is clearly visible** ("nobody would mistake one palette for the other"). Same concept, but our dark areas were a desaturated near-black purple that left about half the frame empty, while the reference's darks are a saturated mid-dark colour. The glow was narrower, with glossy edge glints. | The V2 ramp was rebuilt by hue-rotating each V1 stop at the **same HSV value** (violet 280° to magenta 312°), so dark areas keep V1's brightness and saturation. The structural fixes from 01 also apply here. |
| 2 | **Change clearly visible; same concept, timing and loop; quality close.** V2 was more saturated and contrasty than V1, with a hot pink core. | Softened the top of the ramp (saturation and value taper) and the hot colour (`#d070d8`). Both answers are now yes. |

## 5. ZIP test (step 8 check 9)

Each ZIP was extracted into a fresh, empty folder. Then `npm ci` ran, followed by one 4K still (`--scale=1`) of every composition the project registers.

| project | step | result |
|---|---|---|
| diagonal-light | `npm ci` | PASS (exit 0, 12 s, 207 top-level packages) |
| diagonal-light | still `LookDev-middle` (still) | PASS: 3840x2160, mean 72.6/255, 4.2 s |
| diagonal-light | still `LookDev-peak` (still) | PASS: 3840x2160, mean 73.3/255, 4.2 s |
| diagonal-light | still `LookDev-start` (still) | PASS: 3840x2160, mean 72.5/255, 4.0 s |
| diagonal-light | still `V1-diagonal-light` (frame 150) | PASS: 3840x2160, mean 72.6/255, 4.1 s |
| diagonal-light | still `V2-diagonal-light` (frame 150) | PASS: 3840x2160, mean 107.6/255, 4.2 s |
| data-globe | `npm ci` | PASS (exit 0, 6 s, 212 top-level packages) |
| data-globe | still `LookDev-end` (still) | PASS: 3840x2160, mean 48.3/255, 13.5 s |
| data-globe | still `LookDev-middle` (still) | PASS: 3840x2160, mean 46.2/255, 13.7 s |
| data-globe | still `LookDev-peak` (still) | PASS: 3840x2160, mean 46.1/255, 14.1 s |
| data-globe | still `LookDev-probe` (still) | PASS: 3840x2160, mean 45.5/255, 13.7 s |
| data-globe | still `LookDev-start` (still) | PASS: 3840x2160, mean 44.9/255, 13.3 s |
| data-globe | still `V1-data-globe` (frame 150) | PASS: 3840x2160, mean 46.3/255, 13.1 s |
| data-globe | still `V2-data-globe` (frame 150) | PASS: 3840x2160, mean 33.4/255, 13.8 s |

Note: npm ci was fast because this machine's npm cache already held the packages; the lockfile was installed exactly. The 4K stills match the 1080p finals in framing and look (resolution-dependent effects scale with output height).

## 6. Render times

The machine was a 4-vCPU cloud container with no GPU: WebGL ran in SwiftShader (software) through ANGLE.
The 4K estimates are ×4 pixels and scale roughly linearly in software rendering.

| video | frames | 1080p measured | per frame | 4K estimate |
|---|---|---|---|---|
| 01-V1-diagonal-light | 302 | 112 s (1.9 min) | 0.37 s | ~7 min (1.5 s/frame) |
| 02-V2-diagonal-light | 302 | 113 s (1.9 min) | 0.37 s | ~8 min (1.5 s/frame) |
| 03-V1-data-globe | 322 | 785 s (13.1 min) | 2.44 s | ~52 min (9.8 s/frame) |
| 04-V2-data-globe | 322 | 810 s (13.5 min) | 2.51 s | ~54 min (10.1 s/frame) |

03 and 04 were re-rendered without the orbit lines; these are the times of those final renders.

## 7. What is not matched, and other notes

**diagonal-light (A)**

| Item | Detail |
|---|---|
| Detail (Laplacian variance) | −16% in look-dev, +14% in 01 over 5 frames. The absolute values are tiny (0.2–0.4 on a 0–255² scale); the reference's "detail" is mostly H.264 noise on very soft gradients. This is the only A V1 measure outside ±10%. |
| Grain | The reference has essentially none (0.0001, compression noise). Ours is 0.0004: a faint blue grain plus ±1/255 dither, kept so the soft gradients do not band at CRF 16. It passes on the absolute floor. |
| Panel layout | The panels are procedural (seeded strips at the measured 37°, width and irregularity tuned to the reference), not a trace of the reference's exact panel edges. The light field behind them *is* measured from the reference as numeric data (a 40×23 grid × 12 Fourier harmonics). The watermark band was filled by vertical interpolation before fitting. |
| Frame rate | The reference is 23.976 fps (241 frames). Ours is 30 fps, 302 frames (+0.015 s, under half a frame). |
| Sub-agent "more cyan, hotter" notes | Partly followed (hot-spot colour). The measured highlight hue (224.7°) and p99 luminance are matched within 1.4° and 0.5%, so I did not push further. |

**data-globe (B)**

| Item | Detail |
|---|---|
| Plane angle / lattice orientation | In the reference the right edge of the surface is nearer the camera, with large glyphs at the top right, and rows bend in S-curves. Our V1 camera was fitted to tracked keyword positions, perspective ratio and measured row and column angles, with the whole frame kept on the globe (`scripts/calibrate-camera.mjs`, rms 0.057 frame heights). No single sphere-plus-camera fit reproduced all of it. The surface ripple (`LOOK.ripple`) approximates the bending rows. |
| Detail +73% | Our glyphs are crisper in the focus band than the reference's softer, compressed glyphs. |
| Glow r50/r25/r10 (−48 to −52%), contrast mid/centre (−30%, −23%) | The reference's light pool is broader and more evenly bright through the middle. Ours is concentrated at the upper right, and without the orbit lines there is less bloomed light near the top. Tuning traded these against the luminance percentiles; the final setting favours the percentiles (p50 −7%, p95 −9%, p99 −6%). |
| Vignette | +6.8%: passes. Our top-right corner is a little brighter relative to the centre. |
| Grain | −28%. The reference's "grain" is mostly glyph micro-texture inside flat blocks at 600 px. Ours is real grain plus micro-texture. It passes on the absolute floor. |
| Hot pixels (pct_above_90) | −80% (0.09% vs 0.44% of pixels). The reference's orbit-line and keyword cores clip more, and our orbit lines are removed. This is within the absolute floor (0.5 points). |
| Words and font | The keywords are our own generic words, and the font is IBM Plex Mono (SIL OFL) instead of the reference's face. The reference's glyphs are slightly lighter in weight. The grid is fainter than the reference's. |
| Orbit lines | **Removed at your request.** The reference's two white arcs (from about 3.6 s and 7.6 s) are not in 03 or 04. They had been fitted to arc pixels measured in the reference (`scripts/fit-ring-plane.mjs`) and matched it in timing and path. They can be switched back on with `RINGS.enabled` in `src/config.ts`. The look measures that the arcs fed (glow, hot pixels, top-right contrast) moved accordingly. |
| Aspect ratio | The reference is 1.90:1 and the output is 16:9, so the sides are framed slightly differently. |
| V2 (04) | (0) p99 −13%: the one look fail, from the removed orbit lines, which were the brightest pixels. (1) About a quarter of the frame is empty sky above the horizon, so luminance p50/p95, % near-black and the grain measure (whose flattest blocks are now sky) differ. These measures are skipped for 04 as affected by the change. (2) Tilting up shows farther, smaller glyphs. The foreground row sits at the same depth ratio from focus as V1's, but its smaller glyphs defocus into rounder blobs. (3) Far keywords become short bars, as in V1. |
| Sub-agent notes that contradicted measurements | B round 3 asked for "more cyan, much brighter". The reference measures p50 0.075 and a mid hue of 231°, bluer than our first passes. I followed the measurements. |

**Both:** the reference clips, and any frames taken from them (look-dev reference stills, compare images), are
not in the ZIPs. The compare images appear only in this report. The stock watermark was ignored and
excluded from A's measurements.

