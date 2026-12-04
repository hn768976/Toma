# QC report: two references → four videos

| # | File | What it is |
|---|---|---|
| 1 | `01-V1-aurora-streaks.mp4` | Reference A matched (1080p) |
| 2 | `02-V2-aurora-streaks.mp4` | Reference A, **palette** changed (1080p) |
| 3 | `03-V1-voronoi-glow.mp4` | Reference B matched (1080p) |
| 4 | `04-V2-voronoi-glow.mp4` | Reference B, **camera movement** changed (1080p) |
| 5 | `aurora-streaks-project.zip`, `voronoi-glow-project.zip` | Remotion projects (4K compositions, source, data, config, README) |

Rendered with `npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
Supporting images and data are in `qc/` (contact sheets, banding crops, verify JSONs, the
frames given to the visual-match agents, V1-vs-V2 sheets and look-dev side-by-sides).

**Summary:** every technical check passes for all four videos:
- specs, duration, decode, black/frozen/flicker scan, banding;
- byte-for-byte determinism;
- the ZIP test.

Look measures stay within ±10% for most of the measures throughout each clip (A V1 18/24,
B V1 21/24; see the look table). The fresh visual-match agents found the layout, timing,
colours and particles of **voronoi-glow** close, with a residual difference in border-line
character. For **aurora-streaks** they still see clear differences in ray shape (folds versus
straight rays), in the layout late in the clip, and in highlight size. Those were not fully
fixed within the three rounds; see §7.

## 1. Analysis (step 2)

Both references are 898×506 H.264 previews at 60 fps (303 frames, 5.05 s). The 60 fps is
duplicated: the motion is 30 fps, with every frame shown twice. Each has an AAC track that is
digital silence (−91 dB mean and max), so **no audio** is delivered. Each ends on one black
end-card frame (stock-site outro). That frame is not part of the design and is ignored.

**Duration and frame count:** 5.05 s × 30 fps = 151.5. Rounding gives **152 frames (5.067 s)**,
less than one frame longer than the reference. Both projects: 3840×2160, 30 fps, 152 frames.

**Loop:** neither reference loops. The first and last frames differ clearly (in A the curtain
has changed from upright to a diagonal band; in B the cell layout has changed). So no loop was
built, and the loop check doesn't apply.

**Assumptions:** short names `aurora-streaks` (reference 1) and `voronoi-glow` (reference 2).
Ignored: the stock watermark, the black end frame, and the silent audio track.

### Reference A: `aurora-streaks`

| | |
|---|---|
| 2D or 3D | **2D.** It is a flat, locked-off light field with no parallax, perspective, depth of field or lit surfaces: a soft-focus "aurora curtain" of vertical light rays. |
| Content | A curtain of soft vertical rays rises from a moving lower edge over a dark slate sky. At 0 s the rays are upright, bright at the bottom-left and right. Over 1–2.5 s the edge sweeps up into a diagonal band from lower-left to upper-right, with the rays leaning ~15–20° to the right. Around 3–4 s that band holds and drifts. By 5 s it splits into two lit flanks (left and right) around a dark V. No particles, no camera move. |
| Colours (measured) | Darks/sky slate navy `#1a1f36`–`#151a40` (shadow hue ≈232°). Mids royal blue `#2a499b`–`#326dbe`. Ray bases cyan/turquoise `#40a6d1`–`#63c5d2`. Hottest cores pale mint `#a1d9d6` (highlight hue ≈210°). Faint violet in the upper rays. Mean saturation 0.64. |
| Light | Emissive only. Light rises from the curtain's lower edge and fades upward (an exponential fall-off of ≈0.4 frame heights), with a short soft glow below the edge. Highlights never clip (0% above 90% luma). |
| Atmosphere | Heavy defocus: everything is evenly soft, with no sharp lines. There is a faint haze around the curtain, and the dark sky is a desaturated charcoal-navy, not black (p1 ≈ 30/255). |
| Texture | Fine vertical striations (many thin rays) inside broader ray clusters, plus light film grain (high-pass std ≈ 0.19) and compression softness. There is no vignette in the image itself: the bright edges of the light come from where the curtain is. |
| Technology | One full-frame **WebGL 2 fragment shader** inside Remotion (fp32, single pass, ±1/255 dither). The curtain's lower edge and brightness are **measured from the reference**: a two-layer curtain model fitted per frame. Procedural rays, a luminance→colour ramp sampled from the reference, and grain sit on top. |
| V2 choice | **Palette** ("boreal": violet sky, teal/emerald curtain, magenta-violet upper rays). A camera angle or move has little to work with on a flat, depthless light field: it would only crop or skew the rays. Colour is the defining property of an aurora, so a classic green/violet aurora palette is the clearest single change. The V2 ramp keeps the **exact luminance** of every V1 stop, so light, glow, contrast and texture are unchanged. |

### Reference B: `voronoi-glow`

| | |
|---|---|
| 2D or 3D | **2D.** It is a flat field of large, horizontally stretched cells (a soft Voronoi pattern) with no perspective, parallax or lighting from a direction. |
| Content | About 6–8 large cells fill the frame. Each is a deep indigo pit that rises toward teal at its border, and soft teal light glows along the borders, with a faint thin line on the brightest ones. The cells slowly drift, grow and shrink. New cells appear (≈1.5 s top-left, ≈3 s right) and others are squeezed out. Locked-off camera, no particles. |
| Colours (measured) | Cell centres deep indigo `#11093b`–`#19194a` (shadow hue ≈238°). Mids slate-blue/petrol `#1f3f65`–`#215e79` (hue ≈212°). Borders teal `#239c99`–`#29baa8`, peaking at `#45dcc2` (highlight hue ≈188°). Mean saturation 0.71. |
| Light | Emissive only. The borders glow, and brightness falls off smoothly into each cell (a Gaussian-like rise with distance from the cell centre). There is no direction to the light. |
| Atmosphere | Hazy: the glow bleeds deep into the cells, there is smoky mottling in the dark interiors, and faint wispy secondary ridges. |
| Texture | Visible grain (std ≈ 0.33), compression noise, and occasional dust specks. |
| Technology | One full-frame **WebGL 2 fragment shader** in Remotion: an anisotropic, multiplicatively weighted Voronoi distance field. Its 10 seeds (x, y, weight) are **fitted per frame from the reference**, so cells move, grow and vanish as in the reference. A luminance→colour ramp sampled from the reference, plus smooth-min, haze, mottling, grain and dither. |
| V2 choice | **Camera movement**: an eased push-in from 1.12× to 1.75× with a roll from −7° to +11° and a drift toward the upper right. The design is a spatial field, so moving the camera through it reads at once as "the same world, seen differently". The palette is a single tight indigo→teal ramp that defines the piece (and the palette change is already used for A). Because the cells are stretched horizontally, the roll is clearly visible. The camera only zooms in, so it never shows areas outside the measured field. |

### Tech rules (both projects)

WebGL 2 only (no WebGPU). No libraries with their own clock. No AI or stock assets: everything is
procedural or measured. Remotion 4.0.548 (pinned by `create-video`, exact versions in
`package.json` and `package-lock.json`). Every value comes from `useCurrentFrame()` plus a static
JSON data file. There is no `Math.random()` (the noise is a fixed hash of position and frame),
no requestAnimationFrame, `Date.now()` or `useState`, and no TAA. The canvas draws inside a
`delayRender`/`continueRender` pair. three.js was not used, so its skills did not apply.

## 2. Look table (`scripts/measure-look.py`)

Tolerance: ±10% relative (with a small absolute floor), hue ±10°. Each value is the mean over 5
moments (frames 0, 38, 76, 113, 150) of the final 1080p video against the same moments of the
reference, after both are resampled to 898×506 with the watermark box excluded from the
grain/detail measures. V2 rows marked "—" are measures the intentional change affects
(A V2: hue and saturation; B V2: glow radius, regional contrast, vignette and detail, because
the camera crops and rotates), so they are not compared.

### aurora-streaks: mean of 5 moments (frames 0, 38, 76, 113, 150)

| Measure | Reference | 01-V1 V1 | ok | 02-V2 V2 | ok |
|---|---|---|---|---|---|
| `lum_p1` | 29.6 | 30.0 | ✅ | 35.4 | ❌ |
| `lum_p5` | 32.2 | 31.5 | ✅ | 37.7 | ❌ |
| `lum_p50` | 60.8 | 57.5 | ✅ | 65.2 | ✅ |
| `lum_p95` | 152.1 | 158.7 | ✅ | 168.4 | ❌ |
| `lum_p99` | 183.9 | 189.0 | ✅ | 201.4 | ✅ |
| `pct_above_90` | 0 | 0 | ✅ | 0.278 | ✅ |
| `pct_below_5` | 0 | 0 | ✅ | 0 | ✅ |
| `sat_mean` | 0.643 | 0.635 | ✅ | — | — |
| `hue_shadows` | 232.1 | 230.5 | ✅ | — | — |
| `hue_mids` | 227.3 | 225.9 | ✅ | — | — |
| `hue_highlights` | 209.7 | 207.8 | ✅ | — | — |
| `glow_r50_pct_h` | 20.5 | 26.8 | ❌ | 26.4 | ❌ |
| `glow_r25_pct_h` | 45.9 | 57.2 | ❌ | 54.0 | ❌ |
| `glow_r10_pct_h` | 89.9 | 94.2 | ✅ | 93.9 | ✅ |
| `glow_peak` | 204.5 | 203.2 | ✅ | 219.1 | ✅ |
| `contrast_top` | 99.5 | 70.2 | ❌ | 72.7 | ❌ |
| `contrast_mid` | 117.4 | 130.9 | ❌ | 135.7 | ❌ |
| `contrast_bot` | 115.3 | 125.9 | ✅ | 128.7 | ❌ |
| `contrast_centre` | 85.4 | 98.5 | ❌ | 101.2 | ❌ |
| `contrast_border` | 126.8 | 131.2 | ✅ | 135.2 | ✅ |
| `grain_std` | 0.192 | 0.239 | ✅ | 0.266 | ✅ |
| `detail_lapvar` | 2.34 | 2.5 | ✅ | 2.52 | ✅ |
| `vignette_ratio` | 1.54 | 1.26 | ❌ | 1.17 | ❌ |
| `mean_lum` | 72.7 | 71.2 | ✅ | 78.7 | ✅ |

V1: 18/24 within tolerance. V2: 10/20 (measures the change affects are not compared).

### voronoi-glow: mean of 5 moments (frames 0, 38, 76, 113, 150)

| Measure | Reference | 03-V1 V1 | ok | 04-V2 V2 | ok |
|---|---|---|---|---|---|
| `lum_p1` | 16.8 | 16.0 | ✅ | 17.4 | ✅ |
| `lum_p5` | 21.0 | 19.5 | ✅ | 20.2 | ✅ |
| `lum_p50` | 61.7 | 58.3 | ✅ | 60.5 | ✅ |
| `lum_p95` | 128.3 | 127.9 | ✅ | 124.9 | ✅ |
| `lum_p99` | 143.7 | 145.6 | ✅ | 141.1 | ✅ |
| `pct_above_90` | 0 | 0 | ✅ | 0 | ✅ |
| `pct_below_5` | 0.255 | 0.003 | ✅ | 0 | ✅ |
| `sat_mean` | 0.714 | 0.723 | ✅ | 0.724 | ✅ |
| `hue_shadows` | 238.2 | 239.0 | ✅ | 237.5 | ✅ |
| `hue_mids` | 212.1 | 211.7 | ✅ | 209.9 | ✅ |
| `hue_highlights` | 188.2 | 186.7 | ✅ | 186.5 | ✅ |
| `glow_r50_pct_h` | 31.2 | 28.6 | ✅ | — | — |
| `glow_r25_pct_h` | 93.8 | 59.0 | ❌ | — | — |
| `glow_r10_pct_h` | 100.0 | 100.0 | ✅ | — | — |
| `glow_peak` | 154.5 | 159.5 | ✅ | 153.3 | ✅ |
| `contrast_top` | 106.4 | 107.1 | ✅ | — | — |
| `contrast_mid` | 93.1 | 99.4 | ✅ | — | — |
| `contrast_bot` | 89.1 | 82.4 | ✅ | — | — |
| `contrast_centre` | 92.3 | 96.0 | ✅ | — | — |
| `contrast_border` | 109.3 | 112.4 | ✅ | — | — |
| `grain_std` | 0.325 | 0.352 | ✅ | 0.332 | ✅ |
| `detail_lapvar` | 3.61 | 2.65 | ❌ | — | — |
| `vignette_ratio` | 0.945 | 1.14 | ❌ | — | — |
| `mean_lum` | 66.8 | 63.8 | ✅ | 65.0 | ✅ |

V1: 21/24 within tolerance. V2: 14/14 (measures the change affects are not compared).

### Look-dev (step 4A): 3 stills, reference | ours | difference ×3

The final look settings (after the visual-match fixes) on the look-dev moments (frames 0, 76
and 113). Measured on these stills: **aurora-streaks 20/24**, **voronoi-glow 19/24** within
tolerance (`qc/lookdev/*-lookdev-*.json`).

| aurora-streaks | voronoi-glow |
|---|---|
| ![](qc/lookdev/aurora-streaks-compare-start.png) | ![](qc/lookdev/voronoi-glow-compare-start.png) |
| ![](qc/lookdev/aurora-streaks-compare-middle.png) | ![](qc/lookdev/voronoi-glow-compare-middle.png) |
| ![](qc/lookdev/aurora-streaks-compare-peak.png) | ![](qc/lookdev/voronoi-glow-compare-peak.png) |

Measures that stay outside ±10%, and why:

- **aurora-streaks**
  - `glow_r50/r25` (our glow around the brightest point is ~25% wider): the brightest
    point sits inside a broad ray cluster rather than on one thin ray.
  - `contrast_top/mid/centre` (regional contrast): it depends on where the curtain sits in
    each frame, i.e. layout rather than look.
  - `vignette_ratio`: the reference has no lens vignette. Its corner/centre ratio comes from
    where the light is.
- **voronoi-glow**
  - `glow_r25`: radius to 25% of peak, which depends on cell layout.
  - `detail_lapvar`: the reference has H.264 macro-block and contour detail from its low
    bit rate, and we don't add compression artefacts.
  - `vignette_ratio`: layout-driven. Our 0.15 vignette was added at the look-check
    agent's request (bright corners).

## 3. Checks (step 8)

| Check | 01 | 02 | 03 | 04 |
|---|---|---|---|---|
| Specs (1920×1080, h264, yuv420p, 30/1, 152 fr, no audio) | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio | ✅ pass 1920×1080 h264 yuv420p 30/1 152 fr, 0 audio |
| Duration vs reference (≤ 1 frame) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) | ✅ pass 5.0667 s vs 5.05 s (Δ 0.0167 s) |
| Full decode, no errors | ✅ pass | ✅ pass | ✅ pass | ✅ pass |
| Black frames (mean < 5) | ✅ pass 0 (min mean 59.55) | ✅ pass 0 (min mean 66.93) | ✅ pass 0 (min mean 56.2) | ✅ pass 0 (min mean 56.24) |
| Frozen frames (diff < 0.02) | ✅ pass 0 | ✅ pass 0 | ✅ pass 0 | ✅ pass 0 |
| Flicker (max mean-luma jump < 4) | ✅ pass 2.612 (ref 2.044) | ✅ pass 2.66 (ref 2.044) | ✅ pass 1.541 (ref 1.335) | ✅ pass 1.806 (ref 1.335) |
| Frame-to-frame diff median / max (reference A 2.27 / 6.03, B 1.12 / 1.95 at 30 fps) | 2.22 / 5.851 | 2.304 / 6.155 | 1.109 / 2.665 | 1.099 / 2.635 |
| Look over time (mean of 5 frames) | 18/24 | 10/20 | 21/24 | 14/14 |
| Banding crop: distinct levels / empty gaps | 64 / 0 | 67 / 0 | 82 / 14 | 81 / 0 |

| Check | Result |
|---|---|
| **Determinism** (cold `remotion still` of frame 76 vs frame 76 of a full sequential render `--sequence --frames=0-86`, both PNG at 1080p) | ✅ all 4 byte-identical. `V1-aurora-streaks` sha256 f75ba23282e68c10… = f75ba23282e68c10…, 0 differing pixels; `V2-aurora-streaks` sha256 bf35ffd24790b213… = bf35ffd24790b213…, 0 differing pixels; `V1-voronoi-glow` sha256 aeddf9a0c4a46d8b… = aeddf9a0c4a46d8b…, 0 differing pixels; `V2-voronoi-glow` sha256 6dd3e0b1675427fe… = 6dd3e0b1675427fe…, 0 differing pixels |
| **Loop check** | n/a: neither reference loops (step 2). |
| **Banding** (darkest half-frame region at frame 76, levels stretched ×4: `qc/*-banding.png`) | ✅ no visible steps or contours in any of the four, only smooth gradients and grain. The "empty gaps" count for 03 is histogram gaps in a wide-range crop (sparse extreme levels), not steps; the ×4 view shows none. |
| **Contact sheets** (1 frame/s: `qc/*-contact.png`) | ✅ no black, broken or repeated frames, and steady motion in all four. |
| **Look over time** | See the look table. No measure jumps between the 5 moments beyond what the reference itself does (`qc/*-verify.json` → `look_over_time`). |
| **ZIP test** | ✅ both ZIPs extract into a fresh folder, `npm ci` succeeds, and one 4K frame (3840×2160) of each of the 4 compositions renders with the README command, with no missing files. |
| **V2 distinctness** (`qc/aurora-streaks-V1-vs-V2.png`, `qc/voronoi-glow-V1-vs-V2.png`) | ✅ **A:** blue/cyan vs violet/emerald, clear at a glance with identical shapes and motion. ✅ **B:** the same cells. V2 is close to V1 at frame 0 (1.12×, −7° roll) and clearly pushed in and rolled by mid-clip (cells larger and tilted). The camera move reads at once in motion. All four V2 agents answered "change clearly visible: **yes**". |

![](qc/aurora-streaks-V1-vs-V2.png)
![](qc/voronoi-glow-V1-vs-V2.png)

## 4. ZIP test

Each ZIP was extracted into a new, empty temp folder. The test then ran `npm ci` and the
README's `npx remotion still <Id> out/... --frame=76 --scale=1 --gl=angle` for both
compositions, then timed 4K renders of 1 and 11 frames to estimate the per-frame cost
(`scripts/zip-test.sh`).

```
npm ci: 8 s
V1-aurora-streaks (3840, 2160) still (incl. bundling + browser start): 5.6 s
V2-aurora-streaks (3840, 2160) still (incl. bundling + browser start): 5.3 s
4K per frame (render of 11 frames minus 1 frame, /10): 2.41 s
folder: <fresh temp folder>/aurora-streaks
npm ci: 7 s
V1-voronoi-glow (3840, 2160) still (incl. bundling + browser start): 5.3 s
V2-voronoi-glow (3840, 2160) still (incl. bundling + browser start): 5.3 s
4K per frame (render of 11 frames minus 1 frame, /10): 2.83 s
folder: <fresh temp folder>/voronoi-glow
```

✅ **Pass.** Both projects install from the lockfile and render 3840×2160 frames of V1 and V2
with no missing files. The ZIPs exclude `node_modules`, `.git`, `out/`, the reference clips,
the look-dev images (they contain reference frames) and the Remotion agent-skill folders.

## 5. Sub-agent notes and fixes

Each round used a **new** sub-agent that saw only the images and the exact instruction text from
the brief. (Look check: 3 side-by-side pairs. Visual match: 3 reference frames plus 3 of ours at
0, 76 and 150, i.e. start, middle and end; the V2 agents got the extra sentence naming the
change.)

### 5a. Look check on the look-dev stills (step 4A)

#### A — aurora-streaks
- Round 1 (fresh agent): (1) streaks smooth/silky instead of many thin vertical rays; (2) reference brighter, light spread across many columns, attempt has 1–2 hotspots; (3) highlights lack teal/violet variety; (4) one clipped near-white spot; (5) shadows should be greyer slate, deeper; (6) reference has a grey haze veil; (7) streak ends softer; (8) reference grainier; (9) attempt has dark band along the bottom.
  - Fixed: straight vertical fine-ray comb (fineRays), ray lean sign corrected + shared shear geometry refit, per-column gain from the reference, highlight roll-off (shoulder), stronger violet tint in upper rays, haze veil term, more grain.
- Round 2 (fresh agent): highlights still mid-blue with small near-white hotspots; shadows navy and lifted vs neutral slate; reference brighter in the lower half; reference blurrier; no grain; dark band at the bottom.
  - Fixed: exposure up with a gentler shoulder, gain capped at 1.6 (no clipped hotspot), background re-sampled darker/greyer (#1a1f36/#15192a/#151a40), under-edge glow tail so light reaches the frame bottom, finer comb frequency lowered (softer), grain doubled, veil removed (it lifted blacks).
- Round 3 (fresh agent): highlights duller than the reference's near-white mint cores; few violet accents; shadows saturated navy vs neutral charcoal; too little local contrast between rays (smeared wash); fewer fine vertical striations; light should fade faster upward; no grain; slightly dark bottom edge.
  - Fixed: ray contrast 0.6→0.8 and fine comb 0.5→0.6, shoulder 1.0→1.4 with exposure 1.5 (brighter cores), rays fade faster upward (upScale 0.85), darks desaturated toward charcoal (shadowSat 0.6), violet tint 0.45→0.6, under-edge glow 0.18→0.3, grain re-tuned to the measured target. Final look: 21/24 measures within ±10% on the look-dev stills.
#### B — voronoi-glow
- Round 1 (fresh agent): (1) ridges thin/crisp vs wide soft bands; (2) reference hazier, light bleeds into darks; (3) faint wispy internal texture; (4) highlights spread over large areas; (5) shadows lifted by haze; (7) reference grainier; (9) dark blob artefact in peak frame.
  - Fixed: smooth-min F1 (rounded crest), wider soft border glow, false borders between near-duplicate seeds removed, rings from tiny cells faded, second warp octave, tiny growing cells no longer punch a dark dot, more grain.
- Round 2 (fresh agent): hairlines still crisp with small spurs; reference has wispy ghost ridges and mottled smoky interiors; brightest at frame corners in ours; reference grainier.
  - Fixed: fitted hairline weakened (gain 0.3) and widened ×2.5, smoky mottling in dark interiors, 0.15 vignette to calm bright corners, grain doubled.
- Round 3 (fresh agent): ridge cores still crisp; reference glow spreads wider (hazier, mid navy cells); mid-tones slightly brighter; brightness uneven along each ridge; reference grainier and has specks; shadows a touch more violet in ours; a few corners lifted.
  - Fixed: hairline gain 0.3→0.15 and width ×4, soft border glow wider (0.14) and stronger, smooth-min radius 0.05→0.07 (light bleeds further into cells), exposure 1.04, ±40% wispy variation along borders. Final look: 21/24 measures within ±10%. Not changed: specks (compression/dust in the stock clip), shadow hue (already sampled from the reference ramp, within 2°).

### 5b. Visual match of the final videos (step 8B)

- **01** Round 1 (fresh agent): (1) reference = straight, parallel streaks leaning ~15–20° right; ours has curved curtain folds and crossing arcs (X/V) at the end; (2) reference mixes indigo with turquoise-mint bases, ours mostly azure with white-ish hotspots; (3) reference's light rises from the bottom edge in every frame, ours has dark bottom-right at 76/150 and brightest patches upper-right; (4) ours has thin, fairly sharp fold/arc lines on the blur; (5) dark areas similar navy-slate, but ours a rounded blob vs a clean diagonal wedge; (6) ours busier (30–35% empty vs 40–50%); (7) reference holds one diagonal band from 76 to 150, ours breaks into arcs.
- **02** Round 1 (fresh agent): palette change clearly visible: yes; same concept/quality: no. Same structural issues as 01 (light hanging from the top, crossing arcs, jagged comb edges, dark band at the bottom), plus a muddy grey-teal transition between magenta and green and near-white blown highlights.
  - Fixed after round 1 (A, both versions): curtain refit with a strong spatial-smoothness penalty on each edge curve and edges kept in the lower ~55% of the frame (FIT_EDGE_SMOOTH 0.6, FIT_EDGE_MIN 0.45), extra spatial smoothing of the edge control points (σ 0.8), and the ray lean capped (0.8·tanh) so steep edges no longer fold rays into crossing arcs; gain cap 1.6→1.35 with exposure 1.5→1.6 (fewer white hotspots, more cyan cores). V2: hue path re-routed violet→indigo→teal→emerald (no grey stop between magenta and green).
- **03** Round 1 (fresh agent): (1) thin, crisp 2–4 px ridge lines missing (only broad blurred bands); (2) tiny white specks (particles) missing; (3) frame 150 diverges: blobs shifted, upper-right arc dim, ~55% dark vs ~40%; (4) reference's start is dimmer than later; (5) mid-tones greener steel-teal vs slate-blue; (6) darks slightly deeper/flatter; (7) faint contour striations (compression).
- **04** Round 1 (fresh agent): change clearly visible: yes; same concept/quality: no — crisp glowing threads missing, specks missing, ends on a ~85% empty navy frame (brightness runs the wrong way over time), fewer larger cells late in the clip.
  - Fixed after round 1 (B): the fit lost track over the last ~60 frames (brightness 9–14 levels low from frame 90, two seeds collapsed onto one spot), so frames 90–151 were refitted with a new rule that re-uses a wasted seed for any dark cell centre in the reference without a seed nearby (frame-150 fit error 15→12.7, mean brightness now tracks the reference); thin crisp core line restored (ridge gain 0.15→1.5 at 1.6× fitted width) but shown only between full-size cells and where the glow is already bright (no spurs, no line in the dark); warp 0.04→0.055 so borders curve; 6 deterministic dust specks (24-frame life, hashed positions, fade in after ~1 s). V2: push-in end 1.75→1.55× and end framing moved onto the bright arcs (centre offset (0.12,−0.08)→(0.26,−0.04)).
- **01** Round 2 (fresh agent): (1) curtain only loosely diagonal at 76 and a horizontal band with dark below at 150; streaks should always rise from the bottom; (2) hot spots pale blue-white instead of aqua/mint; (3) ~30% dark vs 40–50% (dark column instead of a diagonal wedge); (4) a sharp zig-zag/chevron edge on the bright band at 76; (5) narrow, evenly spaced full-height striations ("combed"); (6) frame 0 misses the bottom-left cyan flame; (7) blues slightly more electric.
- **02** Round 2 (fresh agent): change clearly visible: yes; same concept/quality: no — streaks almost vertical (reference leans 10–20°), scalloped lower edge with a dark band below, regular comb, a blue ring between violet and green, near-white hotspot.
  - Fixed after round 2 (A): ray-lean cap relaxed (0.8→1.0·tanh) and the fine comb now follows the lean too (removes the sawtooth/zig-zag where vertical ray tops met a diagonal edge; rays lean with the band again); fine comb 0.6→0.45 (less combed); under-edge glow 0.3→0.45 (less dark band under the curtain); top of the V1 ramp shifted toward mint (#81d0d4/#a1d9d6/#d4eeeb → #78d2cc/#92dccf/#bdf0e0). V2: mid-ramp blue stops desaturated (no blue ring).
- **03** Round 2 (fresh agent): (1) borders are straight polygon segments meeting at sharp angles ("cracked glass") vs smooth curved arcs; (2) lines are 1–2 px hard hairlines vs 3–6 px soft glowing ridges; (3) faint concentric fringes echoing borders missing; (4) slightly more navy; (5) bright node where arcs meet at frame 0 faint; (6) darks slightly deeper/more violet; (7) teal slightly greener at peaks; (8) a few too many specks, in dark cells; (9) layout and timing match well (within ~30–50 px).
- **04** Round 2 (fresh agent): change visible: yes; same concept/quality: no — straight, crisp polygon edges replace curved, haloed arcs; lines nearly vanish at 150.
  - Fixed after round 2 (B, both versions): a low-frequency bend (0.07 frame heights at ~1.4 cycles/frame height) curves every border into long arcs; the second (fine) warp octave that put kinks into lines removed; line 1.5→1.2 gain at 3× the fitted width (soft 3–6 px ridge instead of a hairline); specks 6→3 slots, dimmer.
- **01** Round 3 (fresh agent, final): (1) streaks now draw wavy S-curved folds (fabric-like) vs straight near-vertical rays; V-shaped notch at 76; (2) the diagonal sweep at 76–150 is weaker: glow on the right half and mid-height blobs at 150 instead of anchored to the bottom; (3) hotspots are larger, rounder mint-white blooms vs thin aqua streaks; (4) bottom-left cyan flame at frame 0 missing; (5) crisper hair-like strands; (6) more saturated cobalt, brighter overall at 150 (reference dims at the end); (7) 25–35% dark vs 40–50%; (8) particles: none in either (match).
- **02** Round 3 (fresh agent, final): change clearly visible: yes; same concept/quality: no — fewer, wider curved curtain sheets ("draped fabric"), near-white hotspots, hard dark band under the green at 76, mid-frame layout at 150.
  - Not fixed (3-round limit reached): see "Couldn't be matched". The round-2 change that brought the lean back (requested in round 2) is what makes the rays bend into folds in round 3; straight rays and correct lean need a ray model with a single global lean per region rather than per-column shear, which was out of scope for the remaining time.
- **03** Round 3 (fresh agent, final): (1) borders are crisp thin bright lines with a few angled corners (frame 76) vs wide soft bands with only a faint core; (2) a sharp diagonal streak at the left edge in frame 0; (3) the bright pointed curve on the right of frame 0 is a dim band; (4) top-right dark cell at 150 too large; (5) ~5–10% more dark area; (6) teal at 76 slightly greener/brighter (#3cc8ab vs #2fa8a0); (7) darkest navy slightly deeper/more purple, reference has ring-like compression banding; (8) particles: count and size similar, placement differs; (9) layout and timing largely match ("arrangement in frame 76 is very close").
- **04** Round 3 (fresh agent, final): change clearly visible: yes; same concept/quality: no — at mid-clip a few straight polygonal edges with kinks; hairlines missing on most ridges at 0 and 150 (the opposite of 03's note: the line is gated to bright, full-size borders); frame 0 matches closely; darks, particles and empty space match.
  - Not fixed (3-round limit reached): the core line's strength is a trade-off the agents disagreed on across rounds (round 1: missing; round 3: too crisp / missing on most ridges). Remaining straightness at some junctions comes from near-equal seed weights (a weighted Voronoi border between equal weights is a straight bisector); the low-frequency bend curves long borders but not short ones.

## 6. Render times

Machine: 4 CPU cores, software WebGL through ANGLE/SwiftShader, no GPU.

| Video | 1080p measured (whole video, 152 frames) | per frame |
|---|---|---|
| `01-V1-aurora-streaks.mp4` | 223 s (3.7 min) | 1.47 s |
| `02-V2-aurora-streaks.mp4` | 220 s (3.7 min) | 1.45 s |
| `03-V1-voronoi-glow.mp4` | 294 s (4.9 min) | 1.93 s |
| `04-V2-voronoi-glow.mp4` | 294 s (4.9 min) | 1.93 s |

**4K estimate:** measured in the ZIP test as 10 extra 4K frames: **2.41 s/frame for aurora-streaks (~6.1 min per 152-frame video)** and **2.83 s/frame for voronoi-glow (~7.2 min)**. The shader always renders at 3840×2160; `--scale=0.5` only
downsamples the screenshot, so 4K costs mainly the larger PNG screenshot and encode.

## 7. What couldn't be matched, and why

- **aurora-streaks: ray shape and late layout.**
  - **Ray shape:** the reference's rays are straight, slightly slanted streaks. Ours are
    sampled through a per-column shear of a fitted curtain edge. With a strong lean they
    bend into fabric-like folds; with a weak one they turn vertical, which an agent
    rejected in round 2. A correct fix needs a ray model with one lean per region, not per
    column. It wasn't feasible within the three rounds.
  - **Layout from about 4 s:** the fitted curtain puts the light in mid-height blobs where
    the reference has a diagonal band rising from the bottom. The model fit error grows at
    the end because the reference cuts to a black card.
  - **Hotspots:** ours are larger mint-white blooms rather than thin aqua streaks.
- **voronoi-glow: border-line character.**
  - The agents disagreed across rounds: line missing (round 1) vs too crisp (round 3).
  - Where two neighbouring cells have near-equal weights, a weighted Voronoi border is a
    straight segment. The low-frequency bend curves long borders, but some short ones stay
    straight.
  - The reference's faint concentric fringes and ring-like banding come from its
    compression and were not reproduced on purpose.
- **Black end card:** the reference's last frame is a black stock-site end card. It is not part
  of the design, so our last frames continue the motion (fits hold or extrapolate there).
- **Watermark:** ignored, as instructed. Nothing of it is in our videos.
- **Audio:** the reference's AAC track is digital silence (−91 dB) and no audio was provided,
  so the videos have no audio stream.
- **Compression detail:** the references are 898×506 previews at ~0.2–0.4 Mbit/s. Their
  macro-blocking, dust specks and contour banding raise `detail_lapvar` and grain-like texture.
  We matched grain with a film-grain pass but did not imitate compression artefacts. We did
  add a few dust specks to B, at the agents' request.
- **Motion speed:** matched. The median frame-to-frame change at 30 fps is 2.22 (A V1) vs 2.27
  (reference A) and 1.11 (B V1) vs 1.12 (reference B) luma levels, with no flicker (largest
  mean-luma jump 2.6 vs 2.0 in reference A, 1.5 vs 1.3 in reference B).
