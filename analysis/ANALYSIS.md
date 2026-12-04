# Step 2 — Reference analysis

Measured with `ffprobe`, optical flow (OpenCV Farnebäck, analysis only), FFT grid-pitch analysis,
pixel sampling and `scripts/measure-look.py` on 5 frames per reference
(`analysis/refA/look.json`, `analysis/refB/look.json`).

---

## Reference A — `refs/3466722117.mp4` → short name **`hud-dashboard`**

| | |
|---|---|
| Source | 898×506, 25 fps, 500 frames, H.264 |
| **Duration** | **20.000 s → 600 frames @ 30 fps** (exact, difference 0.000 s) |
| **2D / 3D** | **3D.** A single huge flat wall of dashboard panels seen obliquely: the far end is top-right, the near end bottom-left. Grid lines converge, optical flow is 5 px/s top-right vs 30 px/s centre (parallax), and focus falls off with depth (shallow DOF band running top-left → bottom-right). This needs a real perspective camera + depth-based blur. |
| **Loops?** | **No.** The camera trucks one way for the whole clip (frame 0 and frame 499 show different parts of the wall). No cuts (scene-change score never above 0.08). |

**What it shows.** An endless wall of dark navy panels covered in HUD/analytics widgets: donut and arc
gauges with numbers, bar charts (rounded caps), "mountain" area charts (cyan / blue / orange
triangles), smooth line charts, horizontal progress bars, a bell curve, pie/segment rings, small
bubble clusters with percentages, tiny tick labels. A fine square grid with dots at intersections
covers everything. Widgets animate in place: they pop/fade on and off (~1–3 s lifetimes), bars and
arcs grow, lines ripple.

**Motion / timing.** Constant-speed camera truck for the whole 20 s: image content drifts right
≈30 px/s and down ≈7 px/s at the centre (preview scale; ≈128 px/s, 30 px/s at 4K) with no
acceleration (flow per second constant ±10 %). Widgets turn over continuously; there are no
discrete beats.

**Colours (sampled).**
background median `#0A0E26`, darkest 10 % `#06091A`; cyan/teal `#65C9D5` (brightest `#7FE2EA`);
cyan-blue `#4D88AE` (bright `#75B7D9`); blue `#5675A7` (bright `#8DA5D0`); orange accent `#C8805A`
(bright `#D59A78`, ≈5 % of bright pixels); faint blue-violet `#696993`. Mean frame `#151E40`.

**Light, atmosphere, texture (measured, mean of 5 frames).** luminance p1 0.032 · p5 0.040 ·
p50 0.085 · p95 0.32 · p99 0.64; >90 % brightness ≈0.004 % of pixels (almost nothing clips);
<5 % brightness ≈12 %; mean saturation 0.70; hue shadows 232°, mids 231°, highlights 222°
(everything is in the blue family — highlights slightly more cyan); vignette ratio ≈0.56; grain
σ ≈0.5/255 (after preview compression — essentially no visible grain); Laplacian detail 13–25.

*In words:* the light is emissive — the widgets themselves glow; there is no key light. Glows are
soft and moderate: a bright core and a wide faint blue halo (50 % fall-off ≈1.6 % of frame width,
10 % ≈10 %). Strong haze: a cold blue veil lifts the blacks to ≈0.03 (never pure black), a brighter
blue haze patch sits top-right and a darker zone along the left edge. Depth fades by defocus
rather than fog: the near bottom-left and far top-right are heavily blurred, the diagonal centre
band is sharp. Heavy corner vignette. Texture: the fine dot grid + panel borders give a mid-
frequency pattern; edges of in-focus widgets are crisp but slightly soft (preview compression).

**Technology.** three.js (WebGL 2) perspective camera looking obliquely at a large plane whose
texture is a procedurally drawn Canvas-2D dashboard atlas (redrawn every frame from the frame
number, so widgets animate); pmndrs `postprocessing` for depth of field, bloom, vignette, tone
mapping; a custom frame-seeded grain + dither pass. Rendered manually once per frame (no render
loop).

**Version 2 choice — camera movement.** The defining property of this shot is that it is a real
3D wall with shallow depth of field. A different *camera movement* — a slow orbiting dolly that
arcs across the wall and pushes in, so the focus band sweeps over different widgets and the
parallax/perspective visibly changes — shows that best. A palette swap would be legible too, but
it would turn the piece into a generic recolour; an angle change alone would look like a static
crop of the same truck.

---

## Reference B — `refs/3811421331.mp4` → short name **`led-wall`**

| | |
|---|---|
| Source | 898×506, 25 fps, 251 frames, H.264 |
| **Duration** | **10.040 s → 301 frames @ 30 fps** (301/30 = 10.0333 s; difference 0.0067 s < 1 frame) |
| **2D / 3D** | **2D.** Locked-off frontal camera on a flat wall of bulbs: grid pitch is identical in every frame (FFT: 37.42 px × 36.14 px, 24 columns × 14 rows), optical flow of the grid is zero; only the bulb brightness changes. |
| **Loops?** | **No.** Starts nearly dark with one lit row, ends on vertical bars. |

**What it shows.** A 24 × 14 matrix of round bulbs on a near-black purple backing. Every bulb has a
set of parallel bright streaks across its face (a filament/reflector texture) at its own angle
(mostly 40–70°). Off bulbs read as dark discs with lavender-grey streaks; lit bulbs are cream discs
with brighter streaks and a soft halo; some lit bulbs throw small star glints. Patterns run as a
light show:

| time | pattern |
|---|---|
| 0.0–0.8 s | dark wall, single bright row, then several rows chase in, then a sparkle field |
| 1.0–1.8 s | upper block fills with a ragged lower edge; horizontal stripes; wall mostly lit with dim bands |
| 2.0–3.0 s | mostly lit, dim mid band; strong flash (over-exposed top) at ~2.6 s; alternating stripes |
| 3.0–4.0 s | lit with dimmer rows scrolling; stripes with dark top |
| 4.0–4.8 s | partial row bars from the left, scattered bits, dark middle band, dim blobs |
| 5.0–6.6 s | organic dark blobs morphing through a lit field (noise shapes), then speckle |
| 6.6–8.6 s | diagonal sweeps: chevrons, diagonal stripes, a dark triangle wipe, diagonal bands |
| 8.6–10.0 s | horizontal bands, dark frame with bottom row, diagonal, full flash at ~9.6 s, vertical bars |

Brightness changes are fast (2–6 frames) with short fades, plus a constant shimmer.

**Colours (sampled).** lit core `#F0EADB`, half-lit `#A9968A`, dim/off streak `#3D3540`, backing
`#0B0812`. Highlights hue ≈35–44° (warm cream), shadows ≈250–280° (violet).

**Light, atmosphere, texture (measured).** Frame-to-frame values swing with the pattern
(mean luminance 0.25–0.63). Black level p1 ≈0.003–0.044 (the backing is *not* pure black: it is lifted
by bulb halos), highlights p99 ≈0.97–0.99 (lit cores clip to near white). Saturation 0.19–0.40.
Halos: each lit bulb has a tight bright core and a soft halo that fills the gaps between bulbs;
when many bulbs are lit the whole wall blooms and the backing turns grey-violet. No fog, no grain
to speak of (compression only); high detail (Laplacian 50–240) from the streak texture.
Light slightly brighter in the centre on full flashes (vignette ratio ≈0.5 on bright frames).

**Technology.** WebGL 2 fragment shaders (custom pipeline on a single canvas): a per-frame 24 × 14
brightness texture computed in JS from a deterministic pattern sequencer (`src/patterns.ts`,
seeded `mulberry32` + `@remotion/noise`), a bulb pass (disc, streak texture, star glints) into a
half-float target, a multi-level bloom, and a composite pass with tone curve, grain and dither.

**Version 2 choice — colour palette.** The camera is locked off and the piece *is* the colour of
light, so a palette change is the clearest single change: warm tungsten cream → cold "ice" LED
(cyan-white cores, teal halos, deep blue-violet backing). A camera move or angle would make a flat
wall a 3D shot and change the concept; a palette swap keeps every pattern, beat and texture
identical.

---

## Assumptions
* The stock-agency watermark is ignored (not reproduced).
* Reference A's widget labels ("DATA", "DOC", "NOV", numbers) are generic UI text; I use my own
  generic labels and random numbers in a bundled open-licence font. No logos or brand names.
* Reference B's light-show is reproduced as an original procedural pattern sequence that follows
  the same beats and pattern types (not copied pixel data).
