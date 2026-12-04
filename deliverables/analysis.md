# Step 2 — Reference analysis

Measured with `ffprobe`, frame dumps, `scripts/measure-look.py` (numbers below at the reference's own
resolution) and small numpy probes (positions, timings, colour samples).

| | **Reference A → `hud-globe`** | **Reference B → `growth-bars`** |
|---|---|---|
| File | `ee7fe981-1047168229-preview.mp4` | `ae4a971f-4012547539-preview.mp4` |
| Source | 596×336, 25 fps, 426 frames, H.264, no audio | 898×506, 25 fps, 500 frames, H.264, no audio |
| Duration | **17.040 s** | **20.000 s** |
| Frames @30 fps | round(17.04×30)=**511** → 17.0333 s (−0.0067 s, < 1 frame) | **600** → 20.000 s (exact) |
| Loops? | **No** – the HUD builds in from an empty frame (0–3 s), so first ≠ last | **No** – bars and arrow build in during 0–2.3 s |
| 2D / 3D | **3D** for the globe (a lit, textured sphere rotating about its axis with rim light / atmosphere), 2D for the HUD that sits on a screen plane in front of it | **2D** – flat bars, flat dotted map, flat arrow; no perspective change at all (phase-correlation shift between f75 and f499 = 0 px) |

## A — `hud-globe` (green holographic Earth + financial HUD)

**What it shows**
- A realistic Earth, ~61 % of frame height in diameter, centred at (0.505 W, 0.475 H), spinning so
  the view moves **westward**: North Atlantic (Greenland at the top) at 1 s, the Americas ≈ 4–5 s,
  India / Middle East by 16.5 s → **≈ 16.5°/s** (refined during look-dev and the first visual check;
  the first estimate of 7.5°/s in the opposite direction was wrong). Land is bright yellow-green (#1d6431 …
  #4fe08a), oceans dark green-teal (#134133), a cool blue fill light on the lower-right limb
  (#164749), and a strong mint **Fresnel rim + outer halo** (#2eba90) that is brightest on the top
  edge. The globe reads as glassy: HUD lines are visible through it.
- A financial HUD in mint green (#3cbc81 average of bright px, peaks ~#7dffc8): a central price
  chart panel with candlesticks/line + time axis (9:30 … 13:00), price ladder column on the right
  (8400.00000 … 7500.00000, one row highlighted), currency-pair tabs, bar-chart strip top-left,
  progress bar "0 … 70 % … 100" with chevron steps, two donut gauges (left/right), elbow connector
  lines with arrowheads, bottom bar strips, small arrows.
- **Background**: almost-black teal space (corners #031516 → #01090e), faint grey-green nebula clouds
  (#102227 top-right, #0c1c25 left), sparse tiny stars.
- **Timing beats**: 0–0.8 s globe alone; 0.8–3.0 s panels wipe/expand in (central chart first,
  then ladder, left table, top bars, donuts, connector lines); 3–17 s the HUD is complete and
  "live": chart scrolls left, numbers tick, donuts rotate, highlight row steps, small blinking
  bits. The HUD layer drifts slowly right and pushes in slightly (≈ 0.16 % of width per second, ≈ 0.12 %/s scale) while the globe stays put; the globe turns glassy/semi-transparent once the HUD is built (corrected after the first visual check: an earlier estimate had a leftward truck of the whole frame).

**Light, atmosphere, texture** (measure-look, 5 frames 0.5/4/8/12/16.5 s)
- Black level p1 ≈ 0.032, p5 ≈ 0.040, median 0.066–0.089, p95 0.29–0.40, p99 0.60–0.68,
  0 % above 90 % brightness, 14–21 % below 5 %. Saturation very high (0.80).
- Split tone: shadows hue ≈ 198° (teal-blue), mids ≈ 190°, highlights ≈ 157° (mint green).
- Key light from the **upper left / top** (rim brightest on top edge), colour mint-green; soft blue
  fill from lower right; no hard speculars. Glow falloff around the brightest point: 50 % at
  ≈ 0.03 W, 25 % at ≈ 0.09 W, 10 % at ≈ 0.19 W → a tight core with a wide, soft halo.
- Atmosphere: a soft green haze/halo around the globe, nebula haze in the background; contrast
  drops strongly toward the edges (near 0.43–0.51 vs far 0.07–0.11) and heavy vignette
  (corner/centre ≈ 0.18–0.25).
- Texture: fine compression-like grain (high-pass σ ≈ 0.007), stars, the HUD is crisp but thin
  and slightly soft; globe surface has satellite-like multi-scale detail.

**Technology** (as built): **imperative three.js 0.178** inside a Remotion component (no
`@remotion/three`/R3F — one synchronous `render(t)` per frame in `useLayoutEffect` is simpler to keep
deterministic than R3F's frame loop). Globe = custom `ShaderMaterial` on a 256×128 sphere
(procedural equirectangular land mask rasterised from Natural-Earth `world-atlas` land-50m with
d3-geo + simplex fBm terrain detail, wrapped key light, cool fill, key-biased Fresnel rim, glassy
inner glow). Background = full-frame GLSL shader (gradient, fBm nebula, sparse stars, dust,
key-biased atmosphere halo). HUD = **Canvas 2D** (lines, text, wipes) uploaded as a texture on a
full-screen quad in front of the globe. Post = **pmndrs `postprocessing` 6.39.6** on half-float
buffers: mipmap bloom → ACES filmic → custom finish effect (lens softness, vignette, black lift,
value-noise grain, ±1/255 dither). Seeded `mulberry32` / `@remotion/noise` for all randomness.

**Version 2 choice — colour palette** (mint-green terminal → amber/gold terminal). The reference is a
monochrome colour-graded design; the HUD is a screen-space overlay, so a camera angle/move change
would tear the HUD off the globe and change the concept. A palette swap is visible at a glance and
keeps every element, motion and timing identical.

## B — `growth-bars` (glowing growth bar chart over a dotted world map)

**What it shows**
- 8 bars standing on a floor line (bottom at 0.862 H). x-ranges at 898 px: 137–195, 213–272,
  294–354, 375–435, 452–513, 533–595, 614–676, 696–757; final tops 405, 380, 361, 330, 279, 242, 176,
  125. Each bar: bright cyan outline (white core #f9ffff top edge, #8ae7ff sides), interior gradient
  from cyan #55eaf4 at the top through #166991 to navy #11224c at the bottom, filled with tiny
  twinkling particles; a bright star-dot with glare ~0.028 W below each bar top, joined by a thin
  dashed zig-zag line.
- A thick curved arrow (white core #dcfdfc, cyan glow), tail fading from the left at (0.07 W,
  0.65 H) up to the head at (0.757 W, 0.14 H).
- Background: dotted (halftone) world map with outlined coasts, light blue at ~30 % opacity,
  slowly shimmering; faint grid hairlines; tiny numeric labels that blink.
- Background gradient: lighter blue at top centre (#0f4e80) → navy edges (#03213a corners,
  #021c34 sides); dark floor band (#062c4d centre → #011a30 edges) under a bright cyan floor
  streak (#3fbbfc at 0.875 H, spanning ~0.2–0.8 W).
- **Timing beats (30 fps)**: 0–0.35 s map only; bars start one after another every ≈ 0.13 s from
  0.38 s (bar 1) to 1.36 s (bar 8), each rises in ≈ 0.7 s with a small overshoot (3–5 % of height)
  then settles — a rising wave; arrow draws from 1.68 s to 2.25 s, head pops in with a flash;
  2.3–20 s hold with particle twinkle, map shimmer, label blinks. No camera movement.

**Light, atmosphere, texture** (measure-look, 0.5/3/8/14/19.5 s)
- Black level p1 0.083, p5 0.087 (no true black), median 0.18, p95 0.62, p99 0.93; 1.4 % of
  pixels above 90 % (outlines, dots, arrow); 0 % below 5 %. Saturation 0.86.
- Hue: shadows 209°, mids 208°, highlights 195° (highlights shift to cyan).
- Light is **emissive** – the bars/arrow are the light sources; a top-centre radial wash and a floor
  bounce streak. Glows: tight core (50 % at 0.020 W, 25 % at 0.031 W) and a long soft halo
  (10 % beyond 0.25 W).
- Atmosphere: soft blue haze, edges darker (vignette corner/centre ≈ 0.25), far contrast 0.164 vs
  near 0.64.
- Texture: clean digital (grain ≈ 0 in flat areas), fine particle speckle in the bars, halftone dots
  in the map. Sharp outlines.

**Technology**: Canvas 2D for the vector scene (map dots from `world-atlas` + `d3-geo`, bars,
particles, dashes, arrow), composited in **WebGL 2**: analytic background gradient, half-float
(RGBA16F) multi-level bloom of the scene, ±1/255 dither in the final pass. Deterministic
`mulberry32` particles; `@remotion/noise` for shimmer.

**Version 2 choice — camera movement**: a slow 2.5D dolly-in with lateral drift and layer parallax
(map/grid far, bars/arrow near) that ends framed on the arrow head. The reference is completely
static after 2.3 s, so a camera move is the change that most improves it, is obvious at a glance,
and keeps the palette and design identical.

**Assumptions**: the stock-agency watermark is ignored; currency tickers / numbers in A are generic
and are replaced by invented values; no logos or people appear in either clip; no audio in either
reference, so none is added.
