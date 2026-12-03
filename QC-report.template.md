# QC report: two references → four videos

| # | File | Composition (4K source) | Frames | What it is |
|---|---|---|---|---|
| 1 | `deliverables/01-V1-plexus-wave.mp4` | `V1-plexus-wave` | 390 | Match of reference A (istockphoto-2285888346) |
| 2 | `deliverables/02-V2-plexus-wave.mp4` | `V2-plexus-wave` | 390 | A with one change: **camera movement** (forward fly-over) |
| 3 | `deliverables/03-V1-graph-paper.mp4` | `V1-graph-paper` | 342 | Match of reference B (istockphoto-2277798710) |
| 4 | `deliverables/04-V2-graph-paper.mp4` | `V2-graph-paper` | 342 | B with one change: **palette** (blueprint stock) |
| 5 | `deliverables/plexus-wave-project.zip`, `deliverables/graph-paper-project.zip` | both 4K compositions, source, lockfile, config, README | | |

All four videos are 1920×1080, H.264, yuv420p, exactly 30/1 fps, with no audio. They were rendered from 3840×2160 compositions at `--scale=0.5`; the renderer draws natively at the output size.
The short names were chosen here because the brief left the name placeholders empty.

---

## 1. Reference analysis (step 2)

### A: `plexus-wave` (istockphoto-2285888346)

| Item | Finding |
|---|---|
| Source | 768×432 H.264 preview, 29.97 fps, 390 frames, **13.013 s**, no audio |
| Target | round(13.013 × 30) = **390 frames** = 13.000 s (difference 0.013 s, under 0.033 s ✓) |
| 2D or 3D | **3D**: a dotted terrain sheet seen at a grazing angle, with a floating plexus network and a strong lens depth of field |
| Loop | **Yes.** The first and last frames match. The surface breathes in place and the camera is static. |
| Elements | A fine dot lattice forming a rolling sheet (violet to lavender, pink glints). Plexus nodes in cyan (`#22b4ff`) and magenta (`#ff2fc0`), joined by thin lavender-white lines (`#d6ccff`). Out-of-focus nodes as bokeh discs. A background gradient from plum top-left (`#3a0050`) to royal blue bottom-right (`#0c1e88`). |
| Colour | Mean `#452a97`. p50 luminance about 0.17, saturation 0.78. Hues: shadows 264°, mids 248°, highlights 254°. |
| Motion beats | No cuts or events. A slow, continuous undulation of the sheet, with the network drifting with it. The loop is one full cycle. |
| Light, atmosphere, texture | Emissive only, with a filmic highlight roll-off, soft bloom and violet haze. Shallow depth of field: a sharp diagonal band, with the near and far parts heavily blurred. Vignette (corner/centre 0.28–0.43). No visible film grain (the reference's Laplacian detail includes the watermark). |
| Technology | three.js 0.178 used **directly** (WebGL 2, `--gl=angle`), with custom GLSL. React Three Fiber was not used because its multi-pass render loop needs `useFrame`, which the brief rules out. Each frame renders synchronously in `useLayoutEffect` keyed on `useCurrentFrame()`, behind `useDelayRender`. Depth of field is done by scatter: every dot, node and line is drawn with its own circle of confusion. Rendering uses half-float targets, bloom, ACES, and ±1/255 dither. |
| V2 change | **Camera movement:** a forward fly-over. The terrain repeats exactly in depth, so the camera advances one period per loop and V2 still loops seamlessly. A slow, static, breathing shot gives the clearest single change through motion, while palette, light and design stay identical. A palette change would be weaker here, because the piece is defined by its violet glow. |

### B: `graph-paper` (istockphoto-2277798710)

| Item | Finding |
|---|---|
| Source | 768×432 H.264 preview, 25 fps, 285 frames, **11.413 s**. Its audio track is silent (about −91 dB), so no audio was added. |
| Target | round(11.413 × 30) = **342 frames** = 11.400 s (difference 0.013 s ✓) |
| 2D or 3D | **2D**: a flat, full-frame sheet of square-grid paper |
| Loop | **Yes.** It is a stop-motion "boil": 12 photographed drawings of the sheet held for about 0.19 s each (60 holds per loop, so 5 full cycles). The last hold flows into the first. |
| Elements | Warm off-white paper (`#dedcdb`) with a faint grey grid: pitch 15.55 px at 768 (77.75 px at 4K), vertical lines stronger than horizontal. A soft uneven light wash, cloudy mottling, fibres, a little grain, rare dust specks, and a thin dark strip along the bottom edge. |
| Colour | Mean `#dcdada`. p50 luminance 0.86, saturation 0.013. Hue drifts from cool lavender in darker patches to warm cream in the brightest areas. |
| Motion beats | Each drawing shifts the sheet by a few px, changes exposure by up to ±4 levels and re-rolls the grain. There are no other events. |
| Light, atmosphere, texture | Flat front light with a measured 9×12 light wash. No glow, haze or vignette (corner/centre 0.99). Grain std 1.3–2.0 levels. |
| Technology | A single WebGL 2 fragment shader on a raw `webgl2` canvas (no three.js needed). The drawing index is a pure function of the frame (hold boundaries at `round(i·342/60)`), with per-drawing jitter and exposure from a seeded `mulberry32`. |
| V2 change | **Palette:** blueprint paper (deep blue `#1f4f8e` with light lines). The shot is a static flat sheet, so a camera angle or move would turn it into a different shot and fight the boil. Changing the paper stock keeps every timing and texture decision while being unmistakable at a glance. |

---

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow) measures:
- luminance percentiles, and % of pixels above 90% and below 5%;
- saturation, and the hue of shadows, mids and highlights;
- glow falloff radii, and haze contrast by thirds;
- grain (the flattest patch), Laplacian detail and high-frequency energy;
- vignette, and mean colour.

Every image is compared at the reference's 768×432. ✗ marks a measure outside ±10% or ±10°.
Look settings live in each project's `src/look.ts`; colours, counts and timings live in `src/config.ts`.

### A: final look-dev table (start 0.5 s, middle 6.5 s, peak 9.0 s)

![A look-dev](plexus-wave/lookdev/lookdev-stack.png)

Compare images (ref | ours | diff ×3): `plexus-wave/lookdev/compare-start.png`, `compare-middle.png`, `compare-peak.png`.

{{LOOKDEV_A}}

### B: final look-dev table (start 0.5 s, middle 5.7 s, darkest drawing 1.8 s)

![B look-dev](graph-paper/lookdev/lookdev-stack.png)

Compare images: `graph-paper/lookdev/compare-start.png`, `compare-middle.png`, `compare-peak.png`.

{{LOOKDEV_B}}

### Look checks by fresh sub-agents (3 rounds each, a new agent every round)

**A**
1. **Round 1.** Reference cooler and more saturated; nodes vivid cyan and pink; stronger depth of field; thinner lines; finer dots; fewer background bokeh; coloured veils.
   → Fixes: hue rebalanced, nodes saturated, aperture up, lines thinned, dot size down, distant nodes thinned.
2. **Round 2.** Mesh should be saturated magenta-violet with pink sparkle; glowing purple veils; deeper shadows; smaller, fewer bokeh; slight grain; violet glow at lower left.
   → Fixes: bloom tint, sparkle colour, shade floor, bokeh size cap, grain, background glow, hue re-centred.
3. **Round 3.** Ours brighter, hazier and pinker; weaker crest highlight; bokeh too large with white cores; lines too thick; vignette too weak.
   → Fixes: bloom down, palette bluer, crest sparkle, node core and bokeh cap reduced, thinner lines, vignette, grain, exposure re-balanced against the metrics.

**B**
1. **Round 1.** Ours too grainy; lines too dark and broken; too little cloudy mottling; no split-tone (lavender darks, cream lights).
   → Fixes: grain down, lines lighter with fewer breaks, large mottling up, split tone added.
2. **Round 2.** Lines too dark and soft; still too grainy; too few cloudy blotches, which should change per drawing; cool centre to warm right missing; lines should be slightly bluish.
   → Fixes: paler, crisper lines; wash wobble per drawing; temperature gradient; bluish-grey ink.
3. **Round 3.** **Hard-edged panels** in the light, a real bug: smoothstep interpolation of the wash table left plateaus. Also: mottling should be 50–150 px; too grainy; lines slightly too faint; split tone weak.
   → Fixes: **cubic B-spline wash**, mid-scale mottle, dust specks, grain down, lines up, split tone. A contrast-stretched ×8 check confirmed no panels.

---

## 3. Verification (step 8)

### Technical checks per video

`scripts/verify.py` checks specs, duration, a full decode, a frame scan (blank, frozen and flicker), the loop seam inside the video, banding and V1/V2 distinctness.
`scripts/loopcheck.sh` checks that frame N equals frame 0. `scripts/determinism.sh` checks that a cold still matches the warm frame inside a sequence render.

#### 01-V1-plexus-wave
{{CHECKS_01-V1-plexus-wave}}

#### 02-V2-plexus-wave
{{CHECKS_02-V2-plexus-wave}}

#### 03-V1-graph-paper (holds of 5–6 identical frames are the boil, matching the reference)
{{CHECKS_03-V1-graph-paper}}

#### 04-V2-graph-paper
{{CHECKS_04-V2-graph-paper}}

#### Loop (frame N vs frame 0) and determinism (cold middle frame vs the same frame rendered warm)

| Composition | Loop: frame N = frame 0 | Determinism: cold = warm (byte for byte) |
|---|---|---|
{{LOOPDET}}

The loop test renders frame N through `frameOverride`. The component wraps the frame by the loop length, so that frame is exact by construction.
The content was built to be periodic as well: whole wave cycles, the terrain repeating in depth for the V2 fly-over, and 60 holds of 12 drawings. The **seam check inside the encoded video** confirms this independently: the step from the last frame to the first is no larger than an ordinary frame-to-frame step (see each table).

Contact sheets at 1 frame per second: `qc/<video>-contact.png`. Banding views (levels ×4): `qc/<video>-banding-x4.png`.

### Look over time: 5 frames of each final vs the same moments of its reference

Format: reference → ours (diff); * marks a measure outside ±10% or ±10°. For V2, hue and saturation are left out on B because the palette is the intended change. For A V2 the camera move changes the framing, so its numbers are given for reference only.

#### 01-V1-plexus-wave
{{OVERTIME_01-V1-plexus-wave}}

#### 02-V2-plexus-wave (moving camera: framing differs by design)
{{OVERTIME_02-V2-plexus-wave}}

#### 03-V1-graph-paper
{{OVERTIME_03-V1-graph-paper}}

#### 04-V2-graph-paper (palette changed by design: luminance differs; texture and grain columns apply)
{{OVERTIME_04-V2-graph-paper}}

Light, haze and grain do not flicker. The largest frame-to-frame jumps in mean brightness are within 1.5× the reference's own: 0.2–0.5 levels for A, against 0.54 in the reference. B's jumps happen only on drawing changes, by design, at 4.5 levels against the reference's 3.9.

### Visual match by fresh sub-agents (the brief's instruction verbatim; 3 frames each: start, middle, end)

{{VISUAL}}

### V1 vs V2 distinctness

![A V1 vs V2](qc/plexus-wave-V1-vs-V2.png)
![B V1 vs V2](qc/graph-paper-V1-vs-V2.png)

- **A:** the left column is static and the right flies forward. The framing differs at every moment except the loop point, and the mean frame difference is 19 levels.
- **B:** light paper against blueprint blue, with a mean difference of 129 levels.

Both pairs are obviously the same design.

### ZIP test (fresh folder, `npm ci`, one 4K frame of each composition with the README commands)

{{ZIPTEST}}

### Render times (this container: 4 vCPU, software WebGL via SwiftShader/ANGLE, no GPU, `--concurrency=1`)

{{TIMES}}

---

## 4. What could not be matched, and why

{{UNMATCHED}}
