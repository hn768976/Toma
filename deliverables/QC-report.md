# QC report: two references, four videos

| # | File | Reference | Version |
| --- | --- | --- | --- |
| 1 | `01-V1-glow-line-chart.mp4` | A `refs/4b119c56-3963381417.mp4` | V1, matches the reference |
| 2 | `02-V2-glow-line-chart.mp4` | A | V2, **camera movement** |
| 3 | `03-V1-ticker-grid.mp4` | B `refs/76d3380f-3950281737.mp4` | V1, matches the reference |
| 4 | `04-V2-ticker-grid.mp4` | B | V2, **palette** |

ZIPs: `glow-line-chart-project.zip` and `ticker-grid-project.zip`. Each holds the full source (V1 and V2
at 3840×2160, LookDev), `package.json` with `package-lock.json`, config, assets, the lookdev images
and a README. Excluded: `node_modules`, `.git`, `out/` and the reference clips.

Stack (exact pins): Remotion 4.0.548 and three.js 0.181.2 (A only). WebGL2 only, rendered with
`--gl=angle`; there is no WebGPU, no audio, no stock media, no AI-generated assets and no
self-clocked libraries. Every value comes from `useCurrentFrame()`, and the only random
generator is a seeded mulberry32 (`Math.random` is not used). The single asset, the Arimo font
in B, loads behind `delayRender`. Rendering is done to half-float targets with ±1/255 dither,
and pure black stays exactly 0.

Render command used (1080p):
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`


> **Revision (after delivery): smaller hexagons, dots and rings in videos 1 and 2.**
> On request, the hexagon bokeh, the round sparkle dots and the ring nodes on the lines in
> `01-V1` and `02-V2` were made much smaller. The changes are all in `glow-line-chart/src/look.ts`:
>
> | Setting | Before | After |
> | --- | --- | --- |
> | `maxBokeh` (largest hexagon, px at 4K) | 140 | 30 |
> | `bokehScale` (new: hexagon size relative to its blur) | 1 | 0.3 |
> | `particleRadius` (round dots) | 0.045 | 0.02 |
> | `ringRadius` (ring nodes) | 0.12 | 0.055 |
>
> Both videos were re-rendered (V1 60.3 s, V2 58.0 s at 1080p) and checked again. Specs,
> decode, frame scan, banding, the byte-identical loop and frame-150 determinism all pass
> ([sheet V1](qc/sheet-01-V1-glow-line-chart.jpg), [sheet V2](qc/sheet-02-V2-glow-line-chart.jpg),
> [V1/V2](qc/distinct-A.jpg)). The ZIP was rebuilt and re-tested.
>
> Side effect: the large hexagons carried much of the soft background light, so A is now darker
> than the reference:
> - mean luma is −11% to −21% at the LookDev moments and −15% to −30% over time;
> - midtone hue is +9° to +22° bluer.
>
> This is a deliberate departure from the reference. The A rows of sections 2, 3 and 7, and the
> visual-match notes, describe the version before this revision. The refreshed
> `glow-line-chart/lookdev/compare-*.png` / `.txt` files show the current numbers.

---

## 1. Step 2: reference analysis

### Reference A: `glow-line-chart` (3D)
- **Duration:** 10.000 s at 25 fps (250 frames), so 300 frames at 30 fps, with zero difference.
- **3D:** yes. It needs a true perspective camera: the grid recedes to a vanishing point, node
  spacing grows toward the camera, and the depth of field is real (sharp at about 45% of the
  width, blurred both nearer and farther). I fitted the camera from 42 node centres and 4 grid
  lines (1.3 px RMS): about 47° side-on, 7° pitch, 8° roll, 21.4° vertical field of view.
- **Loop:** it is built as one (flat → rise → hold → flatten → flat). The output loops seamlessly.
- **Content:** on pure black, a blue line (`#10a7ef`, rings `#45dffd`) and a pink line
  (`#e0156e`→`#fe13ae`), each with ring nodes. There is a grey-lavender grid, partly dotted,
  plus cyan sparkle points and dark navy hexagonal bokeh.
- **Timing:**
  - 0–1.4 s: flat.
  - 1.4–4.3 s: the wave rises node by node from far-left to near-right.
  - 4.3–7.4 s: hold.
  - 7.4–9.6 s: flattens in the same direction.
  - 9.6–10 s: flat.
- **Light and texture:** there are no scene lights; everything is self-lit and additive.
  Out-of-focus elements become wide, dimmer bands, and particles become hexagonal bokeh. The glow
  is tight. Black is a true 0, there is little grain, and the edges fall off strongly.
- **Tech:** three.js WebGL2 with a custom depth-of-field splat renderer. Each line segment, ring,
  grid bar and particle is an instanced shape, blurred by its own circle of confusion. This gives
  real hexagonal bokeh with no edge artefacts. After that, a 3-level bloom in half-float, then
  exposure, vignette, navy haze, a highlight shoulder, grain and dither.
- **V2 choice:** camera movement. The reference camera is locked off, and its depth of field,
  grid and bokeh are its strongest 3D features. A moving camera shows them as parallax.

### Reference B: `ticker-grid` (2D)
- **Duration:** 10.000 s at 25 fps, so 300 frames at 30 fps.
- **2D:** a flat, front-on table with no perspective.
- **Loop:** no. Frame 1 and frame 250 differ as much as any two tables do, so the output does not
  loop either.
- **Content:** 7 columns × 10 rows of amber cells on black. The digits are a light sans
  (pale `#ffbd89`, mid `#c17c5a`). The two change columns (3 and 6) are identical and show
  glowing red negative values.
  - Columns share value pools: column 2 is a shuffle of column 1, and columns 5 and 7 are
    shuffles of column 4.
  - Columns 1–3 and 6 are right-aligned; 4, 5 and 7 are centred.
- **Timing:** values tick every 0.08 s. Every 0.96 s (first at 0.92 s) all values are replaced.
  - Correction to the first analysis: I first read the cell shading as swapping with the table.
    The visual-match check (round 1) showed it is **fixed for the whole clip**, which per-cell
    measurement confirmed. The shading is now a fixed `litMap`.
- **Light and texture:** a soft centre-weighted light with darker edges and bottom rows, a warm
  red haze, a glyph glow and a faint LED dot texture. The image is slightly soft overall.
- **Tech:** Canvas 2D draws the cells and digits (Arimo, an Arial-metric font under the OFL,
  loaded behind `delayRender`). A raw WebGL2 finish pass follows:
  - softening and sharpening;
  - a 4-level thresholded bloom in RGBA16F, with haze from the widest level;
  - centre light, vignette and bottom falloff;
  - the LED dot mask, shoulder, grain and dither.
- **V2 choice:** palette. On a flat, front-facing table the colour is its identity, and any
  camera change would turn it into a different, 3D piece.

The stock watermark in both references was ignored. All content (data, numbers, layout values) is
original and seeded.

---

## 2. LookDev

Tool: `scripts/measure-look.py` (in both projects). Each project has a `LookDev` composition
with 3 key moments, and the `src/look.ts` values were tuned against the reference frames at those
moments. The tolerance is ±10% (hue ±10°). Fresh sub-agents ran look checks, 3 rounds per
project (section 5).

Comparison images (reference left, mine right):

| A moment | Image | B moment | Image |
| --- | --- | --- | --- |
| start (0 s) | [`compare-start.png`](../glow-line-chart/lookdev/compare-start.png) | start (0 s) | [`compare-start.png`](../ticker-grid/lookdev/compare-start.png) |
| mid-rise (3.2 s) | [`compare-mid-rise.png`](../glow-line-chart/lookdev/compare-mid-rise.png) | middle (5.0 s) | [`compare-middle.png`](../ticker-grid/lookdev/compare-middle.png) |
| full wave (5.0 s) | [`compare-full-wave.png`](../glow-line-chart/lookdev/compare-full-wave.png) | end (9.6 s) | [`compare-end.png`](../ticker-grid/lookdev/compare-end.png) |

The full measurement tables (30 measures each) are next to the images as `compare-*.txt`.

### Look table: main measures (difference from the reference; ✓ = within ±10% / ±10°)

**A: glow-line-chart**

| measure | start | mid-rise | full wave |
| --- | --- | --- | --- |
| mean luma | +0.9% ✓ | +2.5% ✓ | +4.9% ✓ |
| luma p95 | −3.3% ✓ | +3.8% ✓ | −3.7% ✓ |
| luma p99 | −11.5% ✗ | −9.1% ✓ | −6.6% ✓ |
| saturation of lit pixels | −6.4% ✓ | −6.0% ✓ | −4.6% ✓ |
| saturation, whole frame | −16.2% ✗ | −16.3% ✗ | −18.7% ✗ |
| hue: shadows | +1.8° ✓ | +2.8° ✓ | −2.2° ✓ |
| hue: midtones | +8.2° ✓ | +7.9° ✓ | +5.6° ✓ |
| hue: highlights | −3.2° ✓ | −3.1° ✓ | −0.8° ✓ |
| share of near-black pixels (<5%) | +3.2% ✓ | +5.6% ✓ | +2.2% ✓ |
| contrast, middle band | −5.5% ✓ | +2.4% ✓ | +4.2% ✓ |
| vignette ratio | +22% ✗ | +47% ✗ | +57% ✗ |
| grain in the dark areas | −59% ✗ | −62% ✗ | −60% ✗ |

**B: ticker-grid**

| measure | start | middle | end |
| --- | --- | --- | --- |
| mean luma | +3.3% ✓ | +4.0% ✓ | +3.1% ✓ |
| luma p50 / p95 / p99 | +5.0 / −3.6 / +1.1% ✓ | +6.0 / −3.9 / +0.9% ✓ | +5.7 / −4.9 / +0.2% ✓ |
| saturation, whole frame / lit | +1.4 / +0.3% ✓ | +1.8 / +0.4% ✓ | +1.6 / +0.5% ✓ |
| hue: shadows / mid / highlights | +2.1 / 0.0 / +3.1° ✓ | +2.0 / 0.0 / +3.5° ✓ | +2.2 / 0.0 / +3.0° ✓ |
| contrast: top / middle / bottom | −6.2 / +2.1 / −5.4% ✓ | +0.6 / −5.0 / −6.3% ✓ | −5.3 / −2.0 / −8.2% ✓ |
| contrast: left / centre / right | −6.0 / +3.9 / −6.3% ✓ | −3.6 / +3.4 / −5.8% ✓ | −7.2 / +2.9 / −6.9% ✓ |
| vignette ratio | −4.2% ✓ | +6.5% ✓ | −2.6% ✓ |
| peak glow | −6.8% ✓ | −6.2% ✓ | −6.3% ✓ |
| sharpness (Laplacian variance) | −32% ✗ | −31% ✗ | −36% ✗ |
| grain in the dark areas | −54% ✗ | −51% ✗ | −55% ✗ |

The measures still outside tolerance are covered in section 8.

---

## 3. Step 8 checks (final renders)

Each item had up to 3 attempts; all values below are from the final renders.

| Check | 01 A V1 | 02 A V2 | 03 B V1 | 04 B V2 |
| --- | --- | --- | --- | --- |
| ffprobe: h264, 1920×1080, yuv420p, 30/1 fps | ✓ | ✓ | ✓ | ✓ |
| frame count / duration | 300 / 10.000 s ✓ | 300 / 10.000 s ✓ | 300 / 10.000 s ✓ | 300 / 10.000 s ✓ |
| audio streams | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| full decode (`ffmpeg -f null`), error lines | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| frame scan: black / frozen / luma jumps | 0 / 0 / 0 ✓ | 0 / 0 / 0 ✓ | 0 / 0 / 0 ✓ | 0 / 0 / 0 ✓ |
| mean luma range over the clip | 0.042–0.058 | 0.038–0.059 | 0.196–0.204 | 0.202–0.211 |
| contact sheet | [sheet](qc/sheet-01-V1-glow-line-chart.jpg) | [sheet](qc/sheet-02-V2-glow-line-chart.jpg) | [sheet](qc/sheet-03-V1-ticker-grid.jpg) | [sheet](qc/sheet-04-V2-ticker-grid.jpg) |
| loop: frame 300 vs frame 0 | byte-identical ✓ | byte-identical ✓ | n/a (reference does not loop) | n/a |
| determinism: cold `still` of frame 150 vs the same frame from a full sequence render | byte-identical ✓ | byte-identical ✓ | byte-identical ✓ | byte-identical ✓ |
| look over time (5 frames, 1/3/5/7/9 s) | see below | see below | ✓ all within | ✓ (palette is meant to differ) |
| banding at ×4 levels | no bands ([view](qc/band-A1.jpg)) ✓ | no bands ✓ | no bands ([view](qc/band-B1.jpg)) ✓ | no bands ✓ |
| ZIP test (section 6) | ✓ | ✓ | ✓ | ✓ |
| visual match (section 5) | 3 rounds done | change visible: yes; same concept and quality: yes ✓ | 3 rounds done | change visible: yes; same concept and quality: yes ✓ |

**Banding.** At ×4 the dark gradients show dithered steps with no contour lines:
- A: mean |dx| 1.25 in smooth dark areas, with 45% zero steps.
- B: mean |dx| 1.45, with 41% zero steps.

**V1/V2 distinctness.** Mean |V1 − V2| per pixel on a 0–255 scale, at frames 0 / 90 / 150 / 210 / 299:
- A: 17.3 / 21.0 / 26.0 / 23.0 / 16.9. The camera is never at the V1 pose
  ([frames side by side](qc/distinct-A.jpg)).
- B: 43.2 / 42.7 / 43.1 / 43.1 / 43.1. The palette differs throughout
  ([frames side by side](qc/distinct-B.jpg)).

### Look over time (reference / mine at 1, 3, 5, 7, 9 s)

| A V1 | 1 s | 3 s | 5 s | 7 s | 9 s |
| --- | --- | --- | --- | --- | --- |
| mean luma | 0.047 / 0.042 (−10.6%) | 0.052 / 0.049 ✓ | 0.058 / 0.057 ✓ | 0.057 / 0.057 ✓ | 0.050 / 0.044 (−12%) |
| saturation of lit pixels | 0.701 / 0.680 ✓ | 0.741 / 0.723 ✓ | 0.757 / 0.747 ✓ | 0.749 / 0.748 ✓ | 0.704 / 0.698 ✓ |
| saturation, whole frame | 0.71 / 0.58 ✗ | 0.76 / 0.60 ✗ | 0.78 / 0.62 ✗ | 0.79 / 0.62 ✗ | 0.76 / 0.59 ✗ |
| hue: shadows | 229 / 234 ✓ | 230 / 236 ✓ | 232 / 232 ✓ | 232 / 233 ✓ | 230 / 232 ✓ |
| hue: midtones | 229 / 241 (+11.8°) | 229 / 237 ✓ | 226 / 232 ✓ | 225 / 231 ✓ | 225 / 237 (+12.7°) |
| hue: highlights | 194 / 190 ✓ | 195 / 190 ✓ | 196 / 196 ✓ | 198 / 196 ✓ | 196 / 193 ✓ |

A V2 follows A V1 within a few percent at every time. Its whole-frame saturation reads 0.52–0.61
because the moving camera frames more empty space.

| B V1 | 1 s | 3 s | 5 s | 7 s | 9 s |
| --- | --- | --- | --- | --- | --- |
| mean luma | 0.199 / 0.201 ✓ | 0.198 / 0.197 ✓ | 0.198 / 0.201 ✓ | 0.196 / 0.200 ✓ | 0.198 / 0.201 ✓ |
| saturation, whole frame | 0.807 / 0.829 ✓ | 0.806 / 0.831 ✓ | 0.805 / 0.829 ✓ | 0.808 / 0.830 ✓ | 0.805 / 0.828 ✓ |
| hue: shadows / mid / highlights | 10.4 / 17.8 / 24.5 vs 11.9 / 17.7 / 27.6 ✓ | ✓ | ✓ | ✓ | ✓ |

B V2 has the same luma (+2–5%). Its hues are cyan/magenta (shadows 241°, mid 202°, highlights
192°), which is the intended palette change.

Over time, A V1's brightness sits 11–12% low at 1 s and 9 s (the flat-line states), and its
midtone hue is 12–13° too blue at those two moments. All other A measures stay within tolerance
over the clip, apart from the whole-frame saturation (section 8). B is within tolerance at every
time.

---

## 4. V2 changes and why

- **A: camera movement.** V1 is locked off, as in the reference. V2 is one continuous orbit per
  10 s:
  - it trucks ±9 units along the chart with a ±0.16 rad yaw swing;
  - a quarter cycle later it rises and sinks ±1.6 units and dollies in by up to 4 units;
  - the focus follows the blue line.

  The camera is never at the V1 pose, so the change shows at every moment, and the clip still
  loops byte-for-byte. Why: the depth of field, the grid and the bokeh are what make the
  reference special. Parallax shows them off without touching the design.
- **B: palette.** The amber/red board becomes cyan/steel cells with magenta negatives
  (`PALETTES.v2`). Layout, data, timing and look settings are identical to V1. Why: a flat
  front-on table is meant to be read, so a camera change would distort it. Colour is what
  carries its mood.

---

## 5. Sub-agent notes and fixes

Every check used a fresh sub-agent that saw only the images: lookdev pairs for the look checks;
reference frames 1/126/250 and render frames 0/150/299 for the visual match. For visual match
they got the exact instruction text, and V2 also got the extra sentence. Notes are condensed;
fixes are what was changed afterwards.

### Look checks (LookDev, 3 rounds each)

| Round | A: main notes | A: fixes |
| --- | --- | --- |
| 1 | vignette 4× too strong; out-of-focus lines fade too much (the reference keeps them solid); highlights too white and cyan; vertical bands in the background; blacks too neutral; grid and bokeh too dim | shaped, gentler vignette; per-element `blurKeep` so blurred lines stay bright; deeper azure and magenta; navy haze in the blacks; brighter grid and bokeh; grain |
| 2 | blacks crushed (the reference lifts them navy); highlights too hot; grid too bright with hotspots at crossings; depth of field too weak; bokeh too crisp | lower exposure and highlight shoulder; navy haze lift; lower grid gain, no crossing hotspots; stronger aperture and near bias; softer bokeh edges |
| 3 | reference slightly brighter and bluer at the start; defocused dots smear; no white-hot sparkle cores; hexagons too small and uniform; no wide soft background bars | sparkle particles with their own gain; bokeh size range; a sparse, fully defocused far grid plane (bars); line gain |

| Round | B: main notes | B: fixes |
| --- | --- | --- |
| 1 | no centre light or vignette (the biggest gap); no digit glow; no LED texture; too sharp; lit cells too saturated; red text too pale | centre light, vignette and bottom falloff in the finish pass; glyph glow; LED dot mask; softening; desaturated lit cells; redder negatives |
| 2 | digits not emissive enough; no screen texture in the strokes; flat cells (the reference has a backlit gradient); outer columns too warm; no bloom spill | stronger digit glow; LED mask scaled by luminance (dots show in bright strokes); vertical cell gradient; per-column saturation (`colSat`); bloom haze |
| 3 | red haze missing around the grid and in the gaps; reference redder; vignette slightly weaker than the reference; glow a little wide; texture too regular | haze taken from the widest bloom level (red spill into the gaps); exposure 0.9; light centre and vignette retuned; tighter glow; finer LED pitch and less of it; light sharpening (unsharp) for the reference's slight edge outline |

### Visual match: A V1 (3 rounds)

- **Round 1:**
  - Notes: far/left side too sharp; hexagons too bright and royal blue with crisp edges; bright
    pinpoints missing; the blurred second grid layer missing; chart too tall in the middle frame;
    near lines too thin; rings too large and round.
  - Fixes:
    - stronger far-side depth of field;
    - dim teal bokeh with soft edges and a range of sizes;
    - a sharp sparkle subset;
    - data amplitude and bias retuned so the peaks stay in frame;
    - smaller rings that stop the line at their edge.
- **Round 2:**
  - Notes: grid twice as dense, all hairlines with no defocused bars; hexagons now too dim and
    sparse; red line too prominent; left ends of the lines should be dimmer than the right.
  - Fixes:
    - per-plane `cocScale`, `colStep` and `rowStep`: a sharp near grid plus a sparse, fully
      defocused far grid (the old setting made the far plane sharp, which doubled the density);
    - brighter, larger bokeh;
    - `blurKeepFar` so the far side is dimmer;
    - red amplitude reduced.
- **Round 3:**
  - Notes: soft grid bars still weaker than the reference; sharp strokes slightly thick; rings
    are circles (the reference shows ellipses); lines fade at the edges; too few sparkles, some
    white; hexagons smaller and bunched; middle-frame data shape differs.
  - Fixes:
    - thinner line half-width;
    - more near-blur brightness so the lines stay bright to the edges;
    - 80 sharp sparkles in aqua-cyan (`#9eefff`) instead of white;
    - the far grid plane given more weight;
    - flat lead-in nodes so the lines run off the left edge.
  - Data shape and ellipse rings: see section 8.

### Visual match: A V2 (4 rounds, until both answers were yes)

| Round | Change visible? | Same concept and quality? | Main notes → fixes |
| --- | --- | --- | --- |
| 1 | yes | no | same look notes as V1 round 1; end frame offset (old move did not loop) → V1 fixes, and the move rebuilt from whole sine cycles |
| 2 | yes | no | grid flat, sparse bokeh, chart clips the top → V1 round-2 fixes |
| 3 | **no** (the move returned to the V1 pose at the frames shown) | no | → V2 rebuilt as a continuous orbit that never passes the V1 pose |
| 4 | **yes** | **yes** | remaining notes: heavier off-centre blur (from the new angle), white sparkles → cyan, lines stopping inside the left edge → lead-in nodes |

### Visual match: B V1 (3 rounds)

- **Round 1:**
  - Notes: the lit-cell pattern reshuffles, but the reference keeps it fixed; lit cells too
    bright and saturated; vector type with no LED texture; weak glow; pale text too peach;
    last column should be centred.
  - Fixes:
    - fixed `litMap` measured from the reference;
    - cell colours resampled;
    - LED mask and glow;
    - `textDim` retuned;
    - column 7 centred;
    - minus-sign gap reduced.
- **Round 2:**
  - Notes: very close; the main gap is the text rendering and glow; dim-cell text too pink; no
    soft central light over the middle columns; slight flicker in some cells.
  - Fixes:
    - stronger glyph glow;
    - text colours resampled;
    - per-column light and saturation (`colLight`, `colSat`);
    - centre light;
    - cell brightness made independent of the table changes (removes the flicker).
- **Round 3:**
  - Notes: digit strokes thinner than the reference; outer-column text too dim; red too deep;
    left column clipping 5-character values; texture too regular; slight cell flicker.
  - Fixes:
    - stroke thinning removed (`textThin 0`);
    - text gain made almost independent of column light;
    - `textNeg` lightened;
    - letter spacing −1 and padding so values fit;
    - lighter LED mask;
    - exposure 0.9.

### Visual match: B V2 (2 rounds)

| Round | Change visible? | Same concept and quality? | Main notes → fixes |
| --- | --- | --- | --- |
| 1 | yes | yes (with notes) | highlights jump (fixed by V1's `litMap`); too bright and contrasty; minus gap → shared V1 fixes, V2 cell colours lowered |
| 2 | **yes** | **yes** | remaining: slightly less haze, deeper blacks and crisper edges than the reference |

---

## 6. ZIP test

Each ZIP was extracted into a fresh folder, followed by `npm ci` and one 4K still (frame 150,
`--scale=1 --gl=angle`) per composition. The final ZIPs (with the final READMEs) were tested
again the same way.

| Project | ZIP size / files | `npm ci` | V1 4K still | V2 4K still |
| --- | --- | --- | --- | --- |
| glow-line-chart | 4.4 MB / 29 files | exit 0 (5.9 s, warm npm cache) | exit 0, 3840×2160 | exit 0, 3840×2160 |
| ticker-grid | 6.2 MB / 33 files | exit 0 (5.4 s, warm npm cache) | exit 0, 3840×2160 | exit 0, 3840×2160 |

Contents: `src/`, `public/` (B: the Arimo font and its OFL licence), `scripts/measure-look.py`,
`lookdev/`, `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`,
`README.md`. There is no `node_modules`, `.git`, `out/` or reference clip.

---

## 7. Render times

The container has 4 vCPUs and software WebGL (SwiftShader through ANGLE); there is no GPU.

| | A V1 | A V2 | B V1 | B V2 |
| --- | --- | --- | --- | --- |
| 1080p, 300 frames (measured) | 59.5 s | 55.7 s | 74.1 s | 74.1 s |
| 1080p per frame (measured) | 0.20 s | 0.19 s | 0.25 s | 0.25 s |
| 4K per frame (estimated) | ≈ 0.86 s | ≈ 0.8 s | ≈ 1.0 s | ≈ 1.0 s |
| 4K, 300 frames (estimated) | ≈ 4.3 min | ≈ 4 min | ≈ 5.1 min | ≈ 5.1 min |

**How the 4K estimate was made.** From the fresh ZIP install, I rendered 30 and 60 frames at
both sizes. The difference between the two runs is the cost of 30 extra frames, without start-up:

| | 1080p per extra frame | 4K per extra frame | ratio |
| --- | --- | --- | --- |
| A | 0.178 s | 0.772 s | ×4.3 |
| B | 0.182 s | 0.751 s | ×4.1 |

The measured 1080p times were scaled by that ratio.

---

## 8. Unmatched items

- **A: frame-wide saturation 16–23% low.**
  - Saturation of lit pixels is within tolerance (−5 to −6%); hues are within ±10° at the
    LookDev moments.
  - The gap comes from the near-black pixels. The reference carries coloured compression noise
    there (its dark-area grain is about 2.5× mine). The output uses clean, gentle grain instead
    of imitating codec noise.
- **A: dark-area grain, glow radius and vignette ratio.**
  - Grain is about 60% lower than the reference.
  - Glow-radius readings are off because of large blurred elements near the measurement point.
  - The vignette ratio is 22–57% higher (corners relatively brighter).
  - The look-check agents found no visible vignette difference in round 3.
- **A V1 over time:** at 1 s and 9 s (flat lines) mean luma is 11–12% low, and midtone hue is
  12–13° bluer than the reference. In the middle of the clip it is within tolerance.
- **A: rings and data shape.**
  - The reference's in-focus rings read as vertical ellipses. Mine are camera-facing circles,
    because the rings are screen-space splats.
  - The middle-frame zigzag is original seeded data, so its peaks fall in different places than
    the reference's.
- **A: soft background grid bars.** These are present (the defocused far plane), but still
  weaker than the reference's.
- **B: glyph texture.**
  - The reference's digits are filmed LED pixels with jagged edges and a semi-bold look. Mine are
    Arimo with a glow and a luminance-scaled LED dot mask.
  - Overall sharpness (Laplacian) is about 32% below the reference. That figure is dominated by
    the reference's compression and watermark edges, which were not reproduced.
- **B: dark-area grain** is about 50% lower than the reference, for the same reason as A.
- **B V2:** slightly less haze, deeper blacks and crisper edges than the reference (the last
  checker's notes). The checker answered yes on both questions.
