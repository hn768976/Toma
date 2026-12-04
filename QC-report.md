# QC report: `hud-dashboard` and `led-wall`

Four 1080p deliverables, rendered from two Remotion 4.0.548 projects at 3840 × 2160 with `--scale=0.5`:

| # | file | composition | frames | change |
|---|---|---|---|---|
| 01 | `01-V1-hud-dashboard.mp4` | `V1-hud-dashboard` | 600 (20.000 s) | matches reference A |
| 02 | `02-V2-hud-dashboard.mp4` | `V2-hud-dashboard` | 600 (20.000 s) | **camera movement**: an orbiting push-in instead of a straight truck |
| 03 | `03-V1-led-wall.mp4` | `V1-led-wall` | 301 (10.033 s) | matches reference B |
| 04 | `04-V2-led-wall.mp4` | `V2-led-wall` | 301 (10.033 s) | **palette**: warm tungsten → cold "ice" LED |

Projects: `hud-dashboard-project.zip` and `led-wall-project.zip`. Each has a README with the 4K commands, an explanation of V2, where to change things, and render times.
Every package version is pinned exactly in `package.json`, and `package-lock.json` is included.

---

## 1. Analysis

The full analysis is in [`analysis/ANALYSIS.md`](analysis/ANALYSIS.md). In summary:

### Reference A (`refs/3466722117.mp4`), `hud-dashboard`

- **Source:** 898×506 at 25 fps, 20.000 s. At 30 fps that is **600 frames** (exact).
- **Scene:** 3D. One endless flat wall of navy HUD panels, seen from a steep angle, with a shallow depth-of-field band running diagonally. It does not loop and has no cuts.
- **Camera:** a constant-speed truck. Content drifts ≈30.3 px/s right and ≈7.2 px/s down at the centre (measured at 898 px wide).
- **Light:** emissive cyan, blue and orange widgets. The blacks are lifted to ≈0.03 by a blue veil, with a blue haze at the top right, a darker left edge and a heavy vignette.
- **Build:** three.js perspective camera → a large plane with a procedural Canvas2D dashboard texture → pmndrs `postprocessing` (DOF, bloom, ACES, vignette, grade).
- **V2 = camera movement.** The shot's defining property is that it is a real 3D wall with shallow focus. An orbiting push-in makes the focus band sweep and the perspective change, so the 3D is obvious.

### Reference B (`refs/3811421331.mp4`), `led-wall`

- **Source:** 898×506 at 25 fps, 10.040 s. At 30 fps that is **301 frames** (10.033 s, 0.0067 s short, under 1 frame).
- **Scene:** 2D. A locked-off frontal 24 × 14 bulb wall with a light-show sequence (rows, stripes, wipes, noise blobs, flashes and a full flash at the end). It does not loop.
- **Bulbs:** warm cream lit bulbs with clipped cores, on a near-black violet backing. The bloom fills the gaps when many bulbs are lit.
- **Build:** a custom WebGL2 pipeline. A deterministic per-frame 24 × 14 brightness table → a bulb pass into RGBA16F → 6-level bloom → a composite (tone curve, vignette, grain, ±1/255 dither).
- **V2 = palette.** The camera is locked off and the piece *is* the colour of the light.

### Assumptions (also stated in ANALYSIS.md)

- The stock watermark is ignored.
- All widget labels, numbers and glyph patterns are original procedural content. There are no logos or brand names. The font is Exo 2 (SIL OFL, bundled).
- The 25 fps sources are matched by duration, not frame count: 30 fps × the same length.

### What changed after the analysis

Some of these changes came from sub-agent feedback (section 4):

- **B:** the star glints in ANALYSIS.md were **removed** (`GLINT_RATE = 0`). Every visual-match round flagged them as "not in the reference".
- **B:** the streak angles changed from "40–70°" to mostly 0–35°, plus some −5 to −30°. The agents consistently saw near-horizontal streaks.
- **B:** five quick strobe blackouts were added, and the end flash was retimed. This followed a per-bulb timeline correlation against the reference (section 3).

---

## 2. Look development

`scripts/measure-look.py` measures 23 values per frame: luminance percentiles, clipping, saturation, hue of shadows, mids and highlights, glow radius, contrast by region, grain, detail and vignette.
"Within tolerance" means within ±10 % (or ±10° for hues). LookDev used 3 moments (start, middle, peak). Each comparison image shows the reference | render | difference.

### `led-wall`: LookDev, 15/23 within tolerance

| start | middle | peak |
|---|---|---|
| ![](led-wall/lookdev/compare-start.png) | ![](led-wall/lookdev/compare-middle.png) | ![](led-wall/lookdev/compare-peak.png) |

```
mean_lum         ref    0.4078  out    0.4151      +2% 
lum_p1           ref   0.03989  out   0.05873     +47%   <-- off
lum_p5           ref   0.07284  out   0.09653     +33%   <-- off
lum_p50          ref    0.3892  out    0.4061      +4% 
lum_p95          ref    0.7811  out    0.7869      +1% 
lum_p99          ref    0.9423  out    0.9746      +3% 
pct_above_90     ref     10.23  out     16.31     +59%   <-- off
pct_below_05     ref     27.69  out     25.64      -7% 
mean_sat         ref    0.3767  out    0.3239     -14%   <-- off
hue_shadows      ref     293.2  out     299.2      +6° 
hue_mids         ref     348.3  out     356.3      +8° 
hue_highs        ref      13.2  out     18.55      +5° 
glow_r50_pctW    ref     12.03  out     10.58     -12%   <-- off
glow_r25_pctW    ref     19.56  out     20.56      +5% 
glow_r10_pctW    ref     22.09  out     22.01      -0% 
contrast_top     ref    0.8368  out    0.8844      +6% 
contrast_mid     ref    0.4714  out     0.516      +9% 
contrast_bot     ref    0.4512  out     0.474      +5% 
contrast_near    ref    0.4732  out    0.4917      +4% 
contrast_far     ref    0.8099  out    0.8625      +6% 
grain_std        ref     6.287  out     4.425     -30%   <-- off
detail_lapvar    ref     152.3  out     107.6     -29%   <-- off
vignette_ratio   ref    0.7491  out    0.6036     -19%   <-- off

15/23 measures within tolerance
```

The LookCheck composition (5 frames with reference-like bulb states at 1, 3, 5, 7 and 9 s) scores **14/23**.

### `hud-dashboard`: LookDev, 13/23 within tolerance

| start | middle | peak |
|---|---|---|
| ![](hud-dashboard/lookdev/compare-start.png) | ![](hud-dashboard/lookdev/compare-middle.png) | ![](hud-dashboard/lookdev/compare-peak.png) |

```
mean_lum         ref     0.115  out    0.1341     +17%   <-- off
lum_p1           ref   0.03133  out   0.03728     +19%   <-- off
lum_p5           ref   0.04069  out   0.04279      +5% 
lum_p50          ref   0.08557  out   0.08916      +4% 
lum_p95          ref    0.3112  out    0.3559     +14%   <-- off
lum_p99          ref    0.6192  out    0.5776      -7% 
pct_above_90     ref  0.004181  out         0   -0.004 
pct_below_05     ref      10.5  out     11.17      +6% 
mean_sat         ref    0.7026  out    0.7617      +8% 
hue_shadows      ref       232  out     228.7      -3° 
hue_mids         ref     231.3  out     228.1      -3° 
hue_highs        ref       223  out     221.2      -2° 
glow_r50_pctW    ref     1.707  out     1.188     -30%   <-- off
glow_r25_pctW    ref      2.45  out     2.301      -6% 
glow_r10_pctW    ref     9.651  out     12.25     +27%   <-- off
contrast_top     ref     0.263  out    0.2736      +4% 
contrast_mid     ref    0.3071  out    0.3563     +16%   <-- off
contrast_bot     ref    0.2369  out    0.3124     +32%   <-- off
contrast_near    ref    0.2295  out    0.3377     +47%   <-- off
contrast_far     ref    0.2507  out    0.2628      +5% 
grain_std        ref    0.4959  out    0.5595     +13%   <-- off
detail_lapvar    ref     18.16  out     18.96      +4% 
vignette_ratio   ref    0.6415  out    0.5661     -12%   <-- off

13/23 measures within tolerance
```

### Final look settings (`src/look.ts`)

**led-wall**

| setting | value |
|---|---|
| exposure / litIntensity / litRim / hotspot | 1.5 / 1.05 / 1.05 / 0.8 |
| litStreakContrast / litFill / flashFill / streakSharpness | 2.6 / 0.25 / 0.6 / 4.5 |
| offAmbientGain / edgeSoftness | 0.6 / 0.08 |
| haloNear / haloFalloff | 0.035 / 9.0 |
| bloomThreshold / bloomKnee / bloomStrength | 0.35 / 0.25 / 0.85 |
| bloomWeights (fine → wide) | [0.8, 0.7, 0.5, 0.35, 0.25, 0.15] |
| glintStrength / vignette / grain | 0 / 0.34 / 1.0 (8-bit code values) |
| V1 palette `WARM` | lit `#F5CB7A`, core `#FFEFC0`, halo `#E9C397`, backing `#070410` |
| V2 palette `ICE` | lit `#BFEFFF`, core `#F0FDFF`, halo `#7FD8F0`, backing `#03050E` |

**hud-dashboard**

| setting | value |
|---|---|
| exposure / widgetGain | 0.8 / 1.3 |
| fogColor / fogDensity | `#101C66` / 0.009 |
| hazeColor / hazeStrength / hazeRadius | `#2550D8` / 0.22 / 0.3 |
| leftShade / blackLift / saturation | 0.65 / `#03081F` / 0.65 (shadows only) |
| focusRange / bokehScale | 2.8 / 8.0 |
| bloomIntensity / bloomThreshold / bloomRadius | 1.4 / 0.18 / 0.85 |
| vignetteDarkness / vignetteOffset / grain | 0.72 / 0.32 / 0.06 |

---

## 3. Step-8 verification

The scripts are `scripts/verify.py`, `scripts/measure-look.py` and `scripts/bulb-timeline.py`; the outputs are in `qc/`. Each video's QC folder holds:

- `verify.json`;
- `contact.png`: a 1 fps contact sheet;
- `banding-x4.png`: the darkest region with its contrast stretched ×4.

### Specs and integrity

| check | 01 V1 HUD | 02 V2 HUD | 03 V1 LED | 04 V2 LED | pass rule |
|---|---|---|---|---|---|
| resolution | 1920×1080 PASS | 1920×1080 PASS | 1920×1080 PASS | 1920×1080 PASS | 1920×1080 |
| codec / pixel format | h264 / yuv420p PASS | h264 / yuv420p PASS | h264 / yuv420p PASS | h264 / yuv420p PASS | h264 / yuv420p |
| frame rate | 30/1 PASS | 30/1 PASS | 30/1 PASS | 30/1 PASS | 30/1 |
| frames decoded / expected | 600 / 600 PASS | 600 / 600 PASS | 301 / 301 PASS | 301 / 301 PASS | equal |
| duration vs reference | 20.0000 s (Δ +0.0000) PASS | 20.0000 s (Δ +0.0000) PASS | 10.0333 s (Δ -0.0067) PASS | 10.0333 s (Δ -0.0067) PASS | within 1 frame (0.0333 s) |
| audio streams | 0 PASS | 0 PASS | 0 PASS | 0 PASS | 0 |
| decode errors (full decode) | none PASS | none PASS | none PASS | none PASS | none |
| black / blank frames | 0 / 0 PASS | 0 / 0 PASS | 0 / 0 PASS | 0 / 0 PASS | 0 |
| longest frozen run | 0 PASS | 0 PASS | 0 PASS | 0 PASS | 0 frames |
| flicker events (A-B-A) | 0 PASS | 0 PASS | 2 at [92, 278]: intended strobes, PASS | 2 at [92, 278]: intended strobes, PASS | 0, or explained |
| mean luma range (8-bit) | 30.8–35.2 | 28.8–36.1 | 14.9–189.9 | 19.3–184.9 | information |

**About the flicker events at frames 92 and 278 (LED wall):** these are the deliberate one- to two-frame strobe blackouts. The reference has the same dips at the same times (2.9–3.1 s and 9.2–9.4 s). They are content, not a defect.

### Look on 5 frames (measure-look, reference times 2/6/10/14/18 s for A and 1/3/5/7/9 s for B)

| video | within ±10 % | notes |
|---|---|---|
| 01 V1 HUD | **13/23** | black levels p1/p5/p50 within 3–6 %; hues within 2°; off: near/bottom contrast +22 % (near widgets sharper than the reference's soft foreground), glow r50 −24 %, grain +22 %, saturation +11 % |
| 02 V2 HUD | **14/23** | region-contrast and vignette measures depend on the camera, which V2 deliberately changes |
| 03 V1 LED | **12/23** | brightness percentiles p5/p95/p99, clipping and glow r25/r10 match; off: p50 −22 % (darker mid-pattern frame), streak grain/detail higher at 1080p than the 898-px reference |
| 04 V2 LED | **11/23** | hue measures differ by design (palette change) |

### Motion and timing

| check | value | reference | result |
|---|---|---|---|
| HUD V1 camera drift at frame centre (px/s at 898 px wide) | 29.5 right, 6.8 down | 30.3 right, 7.2 down | PASS (−2 %, −3 %) |
| HUD V2 camera drift (average) | 25.4 right, 7.6 down, plus orbit and push-in | n/a (deliberate change) | information |
| LED V1 brightness over time: correlation with the reference | 0.753 | 1.0 = identical | PASS (same beats) |
| LED V1 row / column / per-bulb correlation | 0.672 / 0.678 / 0.522 | | information (original patterns) |
| LED V1 timing lag (best cross-correlation) | 0 frames | 0 | PASS |
| LED V1 mean brightness over the clip | 0.689 | 0.671 | PASS (+3 %) |

### Banding (darkest region, contrast stretched ×4)

| video | flat-gradient ratio | visual check of `banding-x4.png` |
|---|---|---|
| 01-V1-hud-dashboard | 0.524 | no contour lines; smooth falloff with fine noise |
| 02-V2-hud-dashboard | 0.521 | no contour lines; smooth falloff with fine noise |
| 03-V1-led-wall | 0.479 | no contour lines; smooth falloff with fine noise |
| 04-V2-led-wall | 0.462 | no contour lines; smooth falloff with fine noise |

**About the flat-gradient ratio:** it is the share of 8×8 blocks in the darkest region with no visible step. Steps were checked by eye in the ×4 stretch. All 4 show fine dither noise and no contour lines.

### Determinism

Each check renders one frame cold (`npx remotion still --frame=N`) and the same frame at the end of a sequence render (`--sequence --frames=N-20..N`), then compares the md5 of the two PNGs.

| composition | frame | cold md5 | in-sequence md5 | result |
|---|---|---|---|---|
| V1-led-wall | 150 | `6140a139c5c13178bd70a6864611caae` | `6140a139c5c13178bd70a6864611caae` | PASS (byte-identical) |
| V2-led-wall | 150 | `d24d7b8db05798a58fd2b9e01a821772` | `d24d7b8db05798a58fd2b9e01a821772` | PASS (byte-identical) |
| V1-hud-dashboard | 300 | `dcf2834b4db96c5121510229f743674b` | `dcf2834b4db96c5121510229f743674b` | PASS (byte-identical) |
| V2-hud-dashboard | 300 | `44d5fca8974959dc87e36927c1bf414e` | `44d5fca8974959dc87e36927c1bf414e` | PASS (byte-identical) |

### V1/V2 distinctness

| | |
|---|---|
| `qc/distinct-led-wall.png`: V1 on top, V2 below, at 0.5 / 5.0 / 9.5 s | ![](qc/distinct-led-wall.png) |
| `qc/distinct-hud-dashboard.png`: V1 on top, V2 below, at 1 / 10 / 19 s | ![](qc/distinct-hud-dashboard.png) |

**LED:** the warm cream/peach wall becomes icy cyan/white. The pattern, timing and bloom are identical frame for frame.

**HUD:** V1 keeps one steep, oblique angle while it trucks. V2 starts more oblique (the far side recedes hard to the right) and ends closer and more frontal. All 6 V2 visual-match answers confirmed that the change is clearly visible.

### Contact sheets

| | |
|---|---|
| 01 | ![](qc/01-V1-hud-dashboard/contact.png) |
| 02 | ![](qc/02-V2-hud-dashboard/contact.png) |
| 03 | ![](qc/03-V1-led-wall/contact.png) |
| 04 | ![](qc/04-V2-led-wall/contact.png) |

---

## 4. Sub-agent notes and fixes

Each round used a **fresh** agent. It was shown only 3 reference frames and 3 render frames, and it was not given the earlier rounds' notes. The full answers are in [`qc/subagent-reports.md`](qc/subagent-reports.md).

### Look check (lighting, atmosphere, texture only)

| round | B `led-wall`: main notes | fixes made |
|---|---|---|
| 1 | Constant cool violet haze lifts the shadows; peak gaps too clean and grey (should flood warm peach); highlights not hot; regular, synthetic stripes; too soft, no grain | Off-bulb ambient light now depends on lit neighbours (`offAmbientGain`), so empty areas stay near-black; thresholded bloom (only bright light blooms); warm rim on lit bulbs; grain |
| 2 | Too little bloom in the gaps; cool glitter specks on dim bulbs; lit bulbs flat yellow-cream; blacks lifted | Glitter replaced by continuous streaks; whiter lit cores; deeper backing |
| 3 | Lit bulbs too pale, clip to flat white; peak gaps grey-brown, not peach; haze too broad at the start; texture too clean | Warmer `lit`/`rim`; halo limited to near the bulbs (`haloNear`, `haloFalloff`); `hotspot` and streak contrast added |

| round | A `hud-dashboard`: main notes | fixes made |
|---|---|---|
| 1 | Output flatter, more evenly lit, cleaner and slightly warmer; needs darker blacks, top-right haze, emissive highlights, grid texture, grain, thinner lines | Grade shader: black lift, top-right haze, left-edge shade, grain; bloom threshold lowered |
| 2 | Crush the blacks, stronger vignette plus top-right haze, bloom on bright elements, fine mesh over everything, darker depth fade | Screen-door `MESH` drawn over the widgets; stronger vignette; exponential fog for the depth fade |
| 3 | More bloom, brighter highlights, deeper bottom-left shadows, a top-right haze source, narrower focus band | `bloomIntensity` 1.4; `widgetGain` 1.3; `leftShade` 0.5; `focusRange` 2.8 |

### Visual match (whole video: 3 frames at start, middle and end)

**03 V1 `led-wall`**

| round | main notes | fixes made |
|---|---|---|
| 1 | Timing (start bands and end whiteout); weak bloom; missing fully black lamps; stripes too diagonal and coarse; star glints and glitter not in the reference; too crisp | Glints and sparkle removed; off lamps darker; stripe angles flattened; timing re-cued against a per-bulb timeline (`CUE_LEAD`, end flash) |
| 2 | Grey gaps; lit bulbs under-blown; stripes still tilted; edges too soft; random lit bulbs in dim rows; middle frame too fragmented | **Bloom bug found and fixed**: the coarsest bloom level entered at full weight, which caused the grey/brown haze in the gaps. `litRim` 1.28 → 1.05 (light spilled past the disc). Bulbs 0.405 → 0.39 of the pitch |
| 3 | Lit bulbs flat white; weak peach bloom in the gaps; no fully off state; scattered lit bulbs in dim rows; middle frame 60 % lit vs 45 %; stripe angle; no edge vignette | Bloom weights re-tuned; vignette 0.34; strobe blackouts for the fully off state; mean brightness re-checked (0.689 vs 0.671 over the whole clip) |

**04 V2 `led-wall`.** The extra question was answered as follows in all 3 rounds:

- "Is the palette change clearly visible?" **Yes**: warm amber/cream became icy cyan/white.
- "Same concept and quality?" **No**. The reasons given were the bloom, the black band, the glyph shapes and LED sharpness: the same items as V1, all addressed together with V1. The palette change was never questioned.

**01 V1 `hud-dashboard`**

| round | main notes | fixes made |
|---|---|---|
| 1 | Too dark and dull; widgets too sparse and small; coral-orange outlines and white line charts not in the reference; grey haze | Palette re-sampled (`#FF8A2A` orange, cyan lines); more panels; denser widget mix |
| 2 | Widgets too small; gaps; darks too black; haze too big; zig-zag lines and venn bubbles not in the reference; missing big gauges | Closer camera tried; venn bubbles reduced (`bubbles 0.7`); smooth line series; donut/arc weights raised |
| 3 | Widgets now **1.5–2× too large**; strokes too bright; DOF too weak at the sides; mirrored histograms missing; mesh too coarse; darks lifted | Camera back to the original distance (this also fixes speed: closer gave 34.3 px/s vs the reference's 30.3); tighter panel padding; mirrored up/down bars (`wave`, orange downward); finer `MESH` (step 0.1, alpha 0.2); thinner strokes |

The agents contradicted each other about widget scale: rounds 1–2 said too small, round 3 said too large. The final scale was set by measuring the camera speed and widget size against the reference frames, not by either note.

**Final grade pass (after the 3 V1 rounds, measured rather than reviewed).** The first final V1 render scored only 8/23 on the 5-frame measure. Its shadows were far darker than the reference's lifted navy: 32 % of pixels below 5 % brightness, against 12 %. It was also too saturated and too heavily vignetted. The grade was re-tuned on the 5 check frames, rendered as stills:

| setting | before → after |
|---|---|
| exposure | 1.0 → 0.8 |
| blackLift | `#03071D` → `#03081F` |
| fogDensity | 0.015 → 0.009 |
| hazeStrength | 0.3 → 0.22 |
| leftShade | 0.5 → 0.65 |
| saturation | 0.85 → 0.65 |
| bloomRadius | 0.7 → 0.85 |
| vignetteDarkness | 1.1 → 0.72 |
| grain | 0.1 → 0.06 |

Result: 8/23 → 14/23 on the stills, and black levels within 3–8 % (13/23 on the final MP4 after the stroke change, with p1/p5/p50 within 3–6 %). This settles the agents' disagreement about the darks with the reference's measured values. The same pass found the camera drifting too fast (34.0 / 10.2 px/s against 30.3 / 7.2); its velocity was recalibrated from the projection geometry.

**02 V2 `hud-dashboard`**

| round | main notes | change visible? | same concept and quality? | fixes made |
|---|---|---|---|---|
| 1 | Widgets 2–3× too big and sparse by the end of the push-in; thick, tube-like strokes; repeated templates; weak panel borders; big bokeh blobs | **Yes** | Concept yes, quality no | Push-in ends further away: end offset `[2.5, −6.5, 12.5]` → `[3.0, −8.0, 15.3]` (0.71× → 0.87× of V1's distance) |
| 2 | Thick rounded strokes; repeated templates; muted colour; flat navy darks; weak panel edges | **Yes** | Concept yes, quality no | Line strokes thinned to 0.65× (`STROKE`), applied to V1 too. The darks and saturation were not changed back: the measured values are within 3–8 % of the reference, and the agents disagree on them from round to round |
| 3 | Widgets larger and chunkier than the reference; repeated modules; paler cyan; weaker vignette and top-right haze; orange bokeh in the far blur; big legible text | **Yes** | Concept yes, quality no | None. This was the 3rd and last round; the remaining items are listed in section 7 |

The 3-round limit meant some changes had no further review: the round-3 fixes for 03 and 04, and the round-3 fixes for 01 together with the later grade and stroke changes. V1 and V2 share their look settings, so V2 rounds 2 and 3 did see the new grade and the thinner strokes.

---

## 5. ZIP test

Each ZIP was unpacked into an empty folder outside the repo. `npm ci` was run from the included lockfile, then one 3840 × 2160 still (`--scale=1`, frame 0) was rendered for every composition. The result is in `qc/ziptest.txt`.

| project | ZIP size | files | `npm ci` | 4K stills |
|---|---|---|---|---|
| `led-wall-project.zip` | 7.5 MB | 25 | OK | V1, V2, LookDev, LookCheck: all 3840×2160, 3–4 s each, all non-blank |
| `hud-dashboard-project.zip` | 5.9 MB | 31 | OK | V1, V2, LookDev: all 3840×2160, 6–7 s each, all non-blank |

**Excluded from both ZIPs:** node_modules, .git, out/, the reference clips and any .mp4 or .mov files.

**Included:** src/, public/ (the HUD font and its licence), lookdev/, README.md, package.json and package-lock.json. All versions are pinned exactly: remotion 4.0.548; three 0.178.0 and postprocessing 6.39.6 for the HUD.

**Test environment:** this run used a local headless Chromium, passed with `--browser-executable`, because this container's proxy blocks Remotion's browser download. On a normal machine Remotion downloads its own browser, so the flag is not needed (see the README).

---

## 6. Render times

All renders ran on a 4-core cloud container with software WebGL (ANGLE/SwiftShader) and no GPU.

| render | frames | time | per frame |
|---|---|---|---|
| 01 V1 HUD, 1080p | 600 | 481 s | 0.80 s |
| 02 V2 HUD, 1080p | 600 | 482 s | 0.80 s |
| 03 V1 LED, 1080p | 301 | 155 s | 0.51 s |
| 04 V2 LED, 1080p | 301 | 152 s | 0.50 s |
| HUD, 4K estimate (each) | 600 | ≈ 1685 s (28 min) | ≈ 2.8 s |
| LED, 4K estimate (each) | 301 | ≈ 675 s (11 min) | ≈ 2.2 s |

4K was not rendered, as instructed. The estimate scales with pixel count: LED ≈ 4.4× (bulb, bloom and composite passes are all per-pixel), HUD ≈ 3.5× (the per-frame Canvas2D widget drawing does not scale fully).

---

## 7. What is not matched, and why

**led-wall**

- **Bulb texture.** The reference's lit bulbs have a mottled glitter or specular sparkle, partly from its glass and partly from heavy compression. The render uses clean procedural streaks. Glints were tried and removed, because every visual agent read them as foreign elements.
- **Softness and edge shape.** The reference's soft, slightly octagonal discs come from 898-px H.264 compression. A 4K-native render that copied this would look damaged at full resolution.
- **Glow r50, grain and detail measures.** These stay off (`grain_std` +540 %, `detail_lapvar` +80 % on the 5-frame check). The 1080p render resolves the streak texture that the 898-px reference blurs away. Blurring it to match would lose 4K detail.
- **Glyph shapes.** The reference's middle section shows letter-like block shapes. The render uses original procedural blocks, wipes and noise, with the same beats and similar coverage. Recreating the exact shapes would copy the reference.
- **Faint vertical column streaks** in the reference's dark band. These look like LED-panel leakage or compression. Not added.

**hud-dashboard**

- **Exact widget set and scale.** The widget set is original (rings, donuts, arcs, bars, mirrored bars, mountain and area charts, lines, gauges, pies, bubble clusters). Scale was the single most disputed point (see section 4).
- **p99 highlights and `pct_below_05`.** ACES tone mapping compresses the brightest pixels about 13 % below the reference. 15 % of pixels fall below 5 % brightness, against 12 %, in the far, out-of-focus corners.
- **Grain** measures +22 %. The reference's own grain is mostly hidden by its compression.
- **Widget scale, repetition and text size.** All three V2 rounds and V1 round 3 raised these. The reference's widgets are a little finer and less repetitive. Mine come from a fixed set of about 12 original procedural types, with large type for readable 4K labels. The V1 scale is locked by the camera speed and widget size measured against the reference frames: a closer camera would break the speed match. A larger widget library would close the gap further, but it would not change the look measures.
- **Saturation and darks.** The visual agents disagreed: some called the render too saturated and too dark, others too muted and too flat. The final grade follows the reference's **measured** values: black levels p1/p5/p50 within 3–6 % and mean saturation +11 %.
- **Bokeh character.** On the far side, the depth of field turns small bright widgets into round bokeh discs. The reference's preview compression smears them instead.

**Both**

- The V1 match is to the look, motion and timing of each reference, not to its exact content. All widgets, numbers, labels and bulb patterns are original and procedural. No logos, brand names or watermark are reproduced.
