# QC report: two references → 4 videos

All four videos are 1920×1080 H.264, 30 fps, with no audio, and are rendered from 3840×2160 compositions with `--scale=0.5`.
Everything here was measured on the final files; the scripts are in `scripts/`, and the raw JSON and contact sheets are in `qc/`.

| # | File | Composition | Reference |
|---|---|---|---|
| 1 | `01-V1-cyber-alert-windows.mp4` + `.png` (4K still, frame 180) | V1-cyber-alert-windows | `1000117056.mp4` (12 s) |
| 2 | `02-V2-cyber-alert-windows.mp4` + `.png` (4K still, frame 24, mid-arc) | V2-cyber-alert-windows | same |
| 3 | `03-V1-coin-growth-arrows.mp4` + `.png` (4K still, frame 150) | V1-coin-growth-arrows | `1000117055.mp4` (10 s) |
| 4 | `04-V2-coin-growth-arrows.mp4` + `.png` (4K still, frame 150) | V2-coin-growth-arrows | same |

## 1. Step 2 analysis (summary; full text in `analysis/ANALYSIS.md`)

| | cyber-alert-windows | coin-growth-arrows |
|---|---|---|
| Duration / frames | 12.000 s → 360 frames (Δ 0) | 10.000 s → 300 frames (Δ 0) |
| 2D or 3D | **3D:** a camera flying through panels at many depths, with parallax and depth of field | **3D:** metal stacks and reflections seen from an orbiting long-lens camera |
| Loops? | No | No |
| Mode | Background clip (deep navy, never pure black) | Background clip (deep blue gradient) |
| Technology | three.js (WebGL 2) inside Remotion; pmndrs postprocessing (half-float, depth of field, mipmap bloom, hue-preserving tone curve, grain/dither, SMAA); canvas-drawn panel faces with a bundled mono font; sub-frame motion blur | three.js (WebGL 2) inside Remotion; coin modelled with **Sculta** (watertight, bevelled and reeded edge) and instanced; planar slab reflection; PMREM studio environment; SDF arrows; pmndrs postprocessing (mipmap bloom, Khronos Neutral tone mapping, grain/dither, SMAA) |
| Version 2 | **Camera movement:** a lateral arc from the right side instead of the forward push, settling on the same framing. It shows the three depth layers' parallax, which is what the design is about. | **Palette:** violet and magenta (silver coins kept) instead of blue. The layout is a fixed product shot whose identity is its single-hue grade. The palette was chosen from three tested options, after the user rejected the first V2 (gold on green). |

## 2. Look table (measure-look.py on 5 moments of each final video against the same moments of its reference)

Targets: ±10% (hue ±10°). For Version 2, the measures its change affects are skipped: hue and saturation for the palette change, and the opening for the camera change.
`glow_r*` (distance at which the brightest element's glow falls to 50% or 10%) and `pct_above_90` are noisy here. The reference's brightest pixels cover under 0.1% of the frame, so a one-pixel difference in which element is brightest swings them by ±50%. Judge the glow on the 4K stills.

### 01-V1-cyber-alert-windows
| measure | 0.5s ref / mine / diff | 1.5s ref / mine / diff | 3.0s ref / mine / diff | 7.0s ref / mine / diff | 11.9s ref / mine / diff |
|---|---|---|---|---|---|
| lum_p5 | 0.0961 / 0.208 / +116% | 0.119 / 0.183 / +53% | 0.152 / 0.189 / +24% | 0.179 / 0.189 / +5% | 0.179 / 0.189 / +5% |
| lum_p50 | 0.51 / 0.532 / +4% | 0.477 / 0.426 / -11% | 0.461 / 0.471 / +2% | 0.479 / 0.476 / -0% | 0.481 / 0.486 / +1% |
| lum_p95 | 0.798 / 0.726 / -9% | 0.676 / 0.618 / -9% | 0.706 / 0.638 / -10% | 0.743 / 0.669 / -10% | 0.756 / 0.672 / -11% |
| pct_above_90 | 1.5 / 0.004 / -100% | 0.083 / 0.175 / +111% | 0.245 / 0.542 / +121% | 0.421 / 0.746 / +77% | 0.487 / 0.804 / +65% |
| mean_sat | 0.551 / 0.502 / -9% | 0.665 / 0.672 / +1% | 0.646 / 0.651 / +1% | 0.634 / 0.641 / +1% | 0.625 / 0.628 / +1% |
| hue_shadows | 221 / 216 / -5° | 213 / 214 / +0° | 211 / 214 / +2° | 211 / 213 / +2° | 212 / 213 / +1° |
| hue_mids | 201 / 207 / +6° | 203 / 207 / +3° | 206 / 204 / -3° | 205 / 204 / -1° | 205 / 204 / -1° |
| hue_highs | 213 / 222 / +9° | 198 / 203 / +5° | 199 / 204 / +5° | 199 / 204 / +4° | 199 / 205 / +6° |
| haze_contrast_near | 0.455 / 0.447 / -2% | 0.467 / 0.398 / -15% | 0.328 / 0.346 / +5% | 0.304 / 0.332 / +9% | 0.325 / 0.316 / -3% |
| haze_contrast_far | 0.616 / 0.484 / -21% | 0.552 / 0.417 / -24% | 0.609 / 0.503 / -17% | 0.639 / 0.51 / -20% | 0.645 / 0.514 / -20% |
| grain_std | 0.00094 / 0.00184 / +96% | 0.00088 / 0.00198 / +125% | 0.00095 / 0.00199 / +110% | 0.001 / 0.00199 / +99% | 0.00092 / 0.00201 / +118% |
| vignette_corner_centre | 0.941 / 0.984 / +4% | 1.02 / 0.527 / -49% | 1.3 / 0.825 / -37% | 1.4 / 0.852 / -39% | 1.42 / 0.815 / -42% |
| glow_r50_pct_w | 10.2 / 0.668 / -94% | 0.891 / 2.45 / +175% | 1.23 / 3.01 / +146% | 1.34 / 3.23 / +142% | 1.34 / 3.79 / +183% |
| glow_r10_pct_w | 18.2 / 1 / -94% | 5.23 / 6.46 / +23% | 7.79 / 6.57 / -16% | 9.69 / 8.69 / -10% | 9.13 / 8.24 / -10% |

### 02-V2-cyber-alert-windows (the 0.5 s and 1.5 s columns are the intended camera change)
| measure | 0.5s ref / mine / diff | 1.5s ref / mine / diff | 3.0s ref / mine / diff | 7.0s ref / mine / diff | 11.9s ref / mine / diff |
|---|---|---|---|---|---|
| lum_p5 | 0.0961 / 0.185 / +92% | 0.119 / 0.185 / +55% | 0.152 / 0.189 / +24% | 0.179 / 0.189 / +5% | 0.179 / 0.189 / +5% |
| lum_p50 | 0.51 / 0.306 / -40% | 0.477 / 0.438 / -8% | 0.461 / 0.472 / +2% | 0.479 / 0.476 / -0% | 0.481 / 0.486 / +1% |
| lum_p95 | 0.798 / 0.613 / -23% | 0.676 / 0.649 / -4% | 0.706 / 0.641 / -9% | 0.743 / 0.669 / -10% | 0.756 / 0.673 / -11% |
| pct_above_90 | 1.5 / 0 / -100% | 0.083 / 0.322 / +288% | 0.245 / 0.581 / +137% | 0.421 / 0.759 / +80% | 0.487 / 0.806 / +66% |
| mean_sat | 0.551 / 0.685 / +24% | 0.665 / 0.67 / +1% | 0.646 / 0.65 / +1% | 0.634 / 0.641 / +1% | 0.625 / 0.628 / +1% |
| hue_shadows | 221 / 213 / -7° | 213 / 213 / +0° | 211 / 214 / +2° | 211 / 213 / +2° | 212 / 213 / +1° |
| hue_mids | 201 / 208 / +7° | 203 / 206 / +2° | 206 / 204 / -3° | 205 / 203 / -1° | 205 / 204 / -1° |
| hue_highs | 213 / 203 / -9° | 198 / 204 / +5° | 199 / 204 / +5° | 199 / 204 / +4° | 199 / 205 / +6° |
| haze_contrast_near | 0.455 / 0.323 / -29% | 0.467 / 0.417 / -11% | 0.328 / 0.343 / +4% | 0.304 / 0.332 / +9% | 0.325 / 0.316 / -3% |
| haze_contrast_far | 0.616 / 0.417 / -32% | 0.552 / 0.424 / -23% | 0.609 / 0.503 / -17% | 0.639 / 0.509 / -20% | 0.645 / 0.514 / -20% |
| grain_std | 0.00094 / 0.00164 / +74% | 0.00088 / 0.00195 / +122% | 0.00095 / 0.00196 / +106% | 0.001 / 0.00197 / +97% | 0.00092 / 0.00195 / +112% |
| vignette_corner_centre | 0.941 / 0.708 / -25% | 1.02 / 0.529 / -48% | 1.3 / 0.824 / -37% | 1.4 / 0.852 / -39% | 1.42 / 0.815 / -42% |
| glow_r50_pct_w | 10.2 / 2.67 / -74% | 0.891 / 2.9 / +225% | 1.23 / 3.12 / +154% | 1.34 / 3.01 / +125% | 1.34 / 3.56 / +167% |
| glow_r10_pct_w | 18.2 / 9.02 / -50% | 5.23 / 7.13 / +36% | 7.79 / 7.68 / -1% | 9.69 / 8.46 / -13% | 9.13 / 7.24 / -21% |

### 03-V1-coin-growth-arrows
| measure | 0.5s ref / mine / diff | 2.0s ref / mine / diff | 4.0s ref / mine / diff | 7.0s ref / mine / diff | 9.9s ref / mine / diff |
|---|---|---|---|---|---|
| lum_p5 | 0 / 0.0051 / - | 0 / 0.0051 / - | 0.0051 / 0.0051 / +0% | 0.0301 / 0.0129 / -57% | 0.0447 / 0.0276 / -38% |
| lum_p50 | 0.0972 / 0.113 / +16% | 0.144 / 0.134 / -7% | 0.17 / 0.16 / -6% | 0.2 / 0.19 / -5% | 0.21 / 0.19 / -9% |
| lum_p95 | 0.401 / 0.356 / -11% | 0.574 / 0.549 / -4% | 0.594 / 0.559 / -6% | 0.57 / 0.553 / -3% | 0.552 / 0.538 / -2% |
| pct_above_90 | 0.01 / 0.001 / -90% | 0.031 / 0.004 / -87% | 0.077 / 0.004 / -95% | 0.039 / 0.002 / -95% | 0.034 / 0 / -100% |
| mean_sat | 0.779 / 0.975 / +25% | 0.812 / 0.914 / +12% | 0.875 / 0.908 / +4% | 0.903 / 0.91 / +1% | 0.911 / 0.917 / +1% |
| hue_shadows | 229 / 233 / +4° | 226 / 232 / +6° | 225 / 230 / +6° | 221 / 222 / +2° | 219 / 221 / +1° |
| hue_mids | 218 / 217 / -1° | 217 / 216 / -1° | 217 / 215 / -2° | 216 / 213 / -3° | 216 / 213 / -3° |
| hue_highs | 216 / 211 / -4° | 213 / 211 / -2° | 213 / 211 / -2° | 212 / 211 / -2° | 212 / 211 / -1° |
| haze_contrast_near | 0.419 / 0.515 / +23% | 0.452 / 0.486 / +8% | 0.455 / 0.477 / +5% | 0.463 / 0.474 / +2% | 0.463 / 0.458 / -1% |
| haze_contrast_far | 0.0169 / 0.0115 / -32% | 0.041 / 0.0115 / -72% | 0.0587 / 0.0219 / -63% | 0.0711 / 0.107 / +51% | 0.075 / 0.114 / +51% |
| grain_std | 0 / 2e-05 / - | 0 / 2e-05 / - | 0.00067 / 6e-05 / -91% | 0.00099 / 0.00133 / +34% | 0.00095 / 0.00158 / +66% |
| vignette_corner_centre | 1.52 / 0.975 / -36% | 0.493 / 0.4 / -19% | 0.329 / 0.316 / -4% | 0.301 / 0.275 / -9% | 0.287 / 0.259 / -10% |
| glow_r50_pct_w | 1 / 1.11 / +11% | 1.89 / 3.01 / +59% | 2 / 1.45 / -28% | 1.78 / 2.45 / +38% | 1.67 / 2.23 / +33% |
| glow_r10_pct_w | 14.6 / 3.12 / -79% | 2.9 / 21.7 / +650% | 4.01 / 15.8 / +294% | 9.13 / 13.5 / +48% | 2.45 / 11.4 / +364% |

### 04-V2-coin-growth-arrows (palette change: hue and saturation not compared)
| measure | 0.5s ref / mine / diff | 2.0s ref / mine / diff | 4.0s ref / mine / diff | 7.0s ref / mine / diff | 9.9s ref / mine / diff |
|---|---|---|---|---|---|
| lum_p5 | 0 / 0.0092 / - | 0 / 0.0092 / - | 0.0051 / 0.0092 / +80% | 0.0301 / 0.0134 / -56% | 0.0447 / 0.0174 / -61% |
| lum_p50 | 0.0972 / 0.0588 / -40% | 0.144 / 0.0652 / -55% | 0.17 / 0.0714 / -58% | 0.2 / 0.0831 / -58% | 0.21 / 0.0809 / -61% |
| lum_p95 | 0.401 / 0.174 / -57% | 0.574 / 0.457 / -20% | 0.594 / 0.464 / -22% | 0.57 / 0.459 / -20% | 0.552 / 0.447 / -19% |
| pct_above_90 | 0.01 / 0.002 / -80% | 0.031 / 0.004 / -87% | 0.077 / 0.004 / -95% | 0.039 / 0.002 / -95% | 0.034 / 0 / -100% |
| mean_sat | 0.779 / 0.972 / n/a | 0.812 / 0.904 / n/a | 0.875 / 0.898 / n/a | 0.903 / 0.899 / n/a | 0.911 / 0.907 / n/a |
| hue_shadows | 229 / 266 / n/a | 226 / 266 / n/a | 225 / 268 / n/a | 221 / 269 / n/a | 219 / 269 / n/a |
| hue_mids | 218 / 274 / n/a | 217 / 278 / n/a | 217 / 278 / n/a | 216 / 276 / n/a | 216 / 276 / n/a |
| hue_highs | 216 / 278 / n/a | 213 / 285 / n/a | 213 / 285 / n/a | 212 / 283 / n/a | 212 / 283 / n/a |
| haze_contrast_near | 0.419 / 0.491 / +17% | 0.452 / 0.523 / +16% | 0.455 / 0.521 / +14% | 0.463 / 0.527 / +14% | 0.463 / 0.514 / +11% |
| haze_contrast_far | 0.0169 / 0.0098 / -42% | 0.041 / 0.0104 / -75% | 0.0587 / 0.0173 / -70% | 0.0711 / 0.0445 / -37% | 0.075 / 0.0473 / -37% |
| grain_std | 0 / 8e-05 / - | 0 / 7e-05 / - | 0.00067 / 0.00012 / -82% | 0.00099 / 0.00037 / -63% | 0.00095 / 0.00043 / -55% |
| vignette_corner_centre | 1.52 / 0.755 / -50% | 0.493 / 0.231 / -53% | 0.329 / 0.163 / -51% | 0.301 / 0.141 / -53% | 0.287 / 0.134 / -53% |
| glow_r50_pct_w | 1 / 0.891 / -11% | 1.89 / 2.67 / +41% | 2 / 1.34 / -33% | 1.78 / 2.45 / +38% | 1.67 / 2.56 / +53% |
| glow_r10_pct_w | 14.6 / 2.56 / -82% | 2.9 / 19.4 / +569% | 4.01 / 10.9 / +172% | 9.13 / 10.6 / +16% | 2.45 / 10.2 / +318% |

**Look-dev side-by-side images** (reference | ours | difference ×3) at the three key moments:
- `cyber-alert-windows/lookdev/compare-start.png`, `compare-mid.png`, `compare-end.png`
- `coin-growth-arrows/lookdev/compare-start.png`, `compare-mid.png`, `compare-end.png`

The per-round numbers are in each project's `lookdev/round*-metrics.txt`.

## 3. Step 8 checks

### A. Technical checks (measured)
| Check | 01-V1-cyber-alert-windows | 02-V2-cyber-alert-windows | 03-V1-coin-growth-arrows | 04-V2-coin-growth-arrows |
|---|---|---|---|---|
| Resolution | pass 1920×1080 | pass 1920×1080 | pass 1920×1080 | pass 1920×1080 |
| Codec / pixel format | pass h264 yuv420p | pass h264 yuv420p | pass h264 yuv420p | pass h264 yuv420p |
| Frame rate | pass 30/1 | pass 30/1 | pass 30/1 | pass 30/1 |
| Frame count | pass 360 (expected 360) | pass 360 (expected 360) | pass 300 (expected 300) | pass 300 (expected 300) |
| Duration vs reference | pass 12.000 s vs 12.000 s (Δ +0.000 s) | pass 12.000 s vs 12.000 s (Δ +0.000 s) | pass 10.000 s vs 10.000 s (Δ +0.000 s) | pass 10.000 s vs 10.000 s (Δ +0.000 s) |
| Audio streams | pass 0 | pass 0 | pass 0 | pass 0 |
| Full decode (ffmpeg -v error) | pass no errors | pass no errors | pass no errors | pass no errors |
| Black / blank frames | pass 0 (min mean lum 0.3829) | pass 0 (min mean lum 0.3463) | pass 0 (min mean lum 0.1309) | pass 0 (min mean lum 0.0724) |
| Frozen runs (≥3 identical frames) | pass 0 | pass 0 | pass 0 | pass 0 |
| Flicker (frame-to-frame mean-lum jump > 0.03) | pass max 0.0127 at f32 | pass max 0.0061 at f43 | pass max 0.0025 at f37 | pass max 0.0029 at f37 |
| Determinism (cold frame vs warm sequence) | pass frame 180: max diff 0 | pass frame 180: max diff 0 | pass frame 150: max diff 0 | pass frame 150: max diff 0 |

- **Loop:** not applicable; neither reference loops.
- **Look over time:** see section 2. There is no light, haze or grain flicker: the largest frame-to-frame change in mean luminance is listed in the table above, and the reference's own maximum is 0.024.
- **Glow on 4K stills:** all four PNGs are 3840×2160. Each shows a hot core, a coloured falloff and a wide soft halo: the red alert strokes, the cyan or magenta arrow heads, and the cyan glass rims.
- **Banding and artefacts:** dark gradients stretched ×4 (`qc/banding-coin-x4.png`, `qc/banding-cyber-x4.png`) show no visible steps. Earlier rectangular steps came from halo quads that didn't reach zero at their edge; they were fixed in both projects.
  - SMAA removes stair-stepping on the coin rims and panel edges.
  - A cold-start frame used to render before SMAA's lookup textures had loaded, so it came out without anti-aliasing. This was fixed by waiting for them, and it's why the determinism check now passes.
- **Contact sheets** (one frame per second): `qc/sheet-0*.png`.

### B. Visual match by separate agents
- V1 against V2 distinctness: coin, yes (`qc/v1-v2-coin-growth-arrows.png`); alerts, yes (`qc/v1-v2-cyber-alert-windows.png`).

## Sub-agent notes and what was fixed

Every reviewer was a fresh sub-agent that saw only image pairs, with the exact instructions from the brief.
Full reports from the four specialist agents are in `review/` (`mistakes-report.md`, `lighting-report.md`, `composition-report.md`, `v2-palette-report.md`).

### Look development (step 4A.5): light, atmosphere and texture only

| Round | Project | Main notes from the reviewer | What I changed |
|---|---|---|---|
| 1 | coin | The coins looked like matte blue plastic, not chrome. No contact shadows. Hard cyan lines on every edge. Pale arrows with a small halo. A bright horizon band. Aliased edges and sparkles. | Contrasty light strips in the reflection environment, contact shadows, softer and dimmer edges, more saturated arrows with a bigger halo, an off-centre back light instead of the band, and SMAA. |
| 2 | coin | The edges were still wire-frame-like. The coins were neutral grey and flat. No depth fade at the slab's far edge. Sharp reflections. Rim sparkles. No vignette. | One soft front-edge highlight, bluer chrome with a neutral surround, depth fog, mip-blurred reflections, the direct key turned off, and a vignette. |
| 1 | alerts | Background too bright and hazy. Glass greyish and milky. Pink alerts with wide halos. No big bloom in the opening. Dim code text. | A near-black navy background, more saturated glass, an opaque red stroke with an additive halo (premultiplied), hotter fly-by alerts, and emissive code. |
| 2 | alerts | The glass should be lighter and more cyan. The navy background should be lifted from black. Thinner rims. Bluer code text. | More transparent light-cyan glass, a navy background, thin cyan rims, blue code, and two fly-by alert windows. |
| 3 | both | Resolved by measurement (`lookdev/round3-metrics.txt`). The checker and the metrics pulled the glass in opposite directions, so it was settled between the two. | |

### Visual match (step 8B)

| Video | Round | Verdict | Main notes | What I changed |
|---|---|---|---|---|
| 03-V1 coin | 1 | not given | Coins twice as thick, like poker chips. Arrows too high and pale. Slab too small and its left end visible. Neon edge line. | Remodelled the coin with Sculta (bevelled, rounded edge so each coin separates), changed counts and layout, extended the slab, and softened the edge. |
| 03-V1 coin | 2 | not given | Chrome too shiny. Stack profile too even. Coins 20% too big. Arrows 25–40 px too high. Background too violet. Corner overshooting at the end. | Rougher chrome, an uneven front row, smaller coins, lower arrows, a steel-blue backdrop, and an eased orbit. |
| 03-V1 coin | 3 | moderately close | Camera slightly high. Background over-saturated. Blue-tinted coins. Pale arrows. | Lower camera, muted sky, neutral coins, and more saturated arrows. |
| (user) | — | "looks awful" | — | Four parallel specialist agents (below). |
| 03-V1 coin | final | moderately close | Neon edge line and corner line. Blue-tinted coins. Solid arrow shafts (the reference's shafts fade). Weak contact shadows. | Soft edge highlight with no corner line, a neutral silver environment, fading shafts, and stronger contact shadows (not re-reviewed: the review budget was used). |
| 04-V2 coin | 1 | concept yes, quality no | A stray far plane. Pastel arrows. Matte mint slab. Hot coin stripes. | Fog, edge rims, and V2 palette values. |
| 04-V2 coin | 2 | concept yes, quality no | Heavy edge glow. Pastel arrows. Hot gold highlights. | V2 palette retuned. The user then rejected gold on green, so the palette agent tested three directions and violet/magenta with silver coins was picked. |
| 04-V2 coin | final | **palette change visible: yes; same concept and quality: yes; V1/V2 distinct at a glance: yes** | Remaining notes: the coins are slightly duller and the arrows more opaque than V1. | — |
| 01-V1 alerts | 1 | moderately close | Code text lost to blur. Too many windows. Grey glass. Pink red. No opening bloom. Hero 8% small. No underline bars. Weak icons. | Code moved to the focus plane, the clutter removed, the glass recoloured, the opening bloom added, the camera moved closer, underline bars added, and the icons redrawn. |
| (user) | — | "looks awful" | — | Four parallel specialist agents (below). |
| 01-V1 alerts | 2 (final) | moderately close | Red-dot clusters. The near layer sparse. No big bloom. Sparse code. Opaque glass. Depth of field too weak. Tiles too bright. Pink halo. | Removed the small triangles from field windows, enlarged the near windows, made the fly-by hotter, added more code columns, used more translucent glass and stronger depth of field, dimmed the tiles, darkened the background, and tightened the halo. |
| 02-V2 alerts | 1 | **camera change visible: yes; concept: yes; quality: no**; V1/V2 distinct at a glance: yes | Opening darker and emptier than the reference; small alerts read as blobs at the oblique angle; background gaps too dark (measured (8,28,54) against (24,57,97)); code too sharp at the top. | Background lifted to the reference navy (both versions; p5 went from −46% to +5%), vignette softened, side field denser for the arc. Not re-reviewed: the review budget was used. |
| 01-V1 alerts | 3 | moderately close | Depth of field still weak. Code turned to blobs. Sticker-like triangles in the opening. Code on top of the main triangle. DATA tile garbled. Glowing rims. | The code sheets now write depth (they had been read as infinitely far). The halo no longer fills the triangle interior. Code was moved off the hero. DATA and the top code were brought nearer focus. Rims dimmed and the address bar given more contrast (not re-reviewed: the review budget was used). |

### Specialist agents (after the user's "looks awful")

- **Mistakes:** 15 concrete bugs, all fixed.
  - Coins: floating coin columns from a 1.4-unit drop, arrows rising through the stacks, the slab's bottom edge visible.
  - Alerts: code text blurred into blocks because the sheets wrote no depth and the depth of field used spherical distance; pink-not-red triangles; a stepped bar under the main triangle; small triangles stuck as dead grey outlines; a stray pink blob from a far alert panel; 17 panel pairs cutting through each other; the V2 camera flying through a window; the DATA tile overlapping the hero.
- **Glow and lighting:** the root cause was ACES tone mapping.
  - It washed cyan and red to pastel and crushed the darks, and the alerts had been dimmed below the bloom threshold to compensate.
  - Coins now use Khronos Neutral tone mapping. The alerts use a new hue-preserving tone curve, so a 5× red stays red and blooms.
  - Also: arrows rebuilt (solid body, gradient head, neon rim), cool silver reflections, azure glass with blooming rims, a steel-navy background and azure code.
- **Composition:**
  - The coin reference is a long-lens shot (fov 24 at about 27 units) with one continuous, slightly slowing orbit, not a crane, and all stacks grow together. The camera, stacks, arrows and slab were refitted to 7 reference frames (3.8 px error).
  - The alerts reference is a straight dolly. The camera was rebuilt as a monotone-cubic dolly with 11 keys, the hero triangles raised by 0.2, the tiles re-measured, and the field rebuilt in near, wall, ring, far and side layers.
  - Final framing matches to within about 5–10 px.
- **V2 palette:** three tested directions (black + gold, violet + magenta, teal + copper; `coin-growth-arrows/lookdev/v2-palette-options.png`). Violet + magenta with silver coins was chosen because coins, arrows and background are three separate hues.
- **Merge note:** a three-way merge briefly restored the old green V2 palette (the composition sandbox predated it). This was caught in review and fixed before the final renders.

## 4. ZIP test

Each ZIP was extracted into a fresh folder, followed by `npm ci`, then one 4K frame of each composition with the README's commands:

| ZIP | Files | npm ci | V1 4K frame | V2 4K frame |
|---|---|---|---|---|
| `cyber-alert-windows-project.zip` | 54 | pass | pass, 3840×2160 | pass, 3840×2160 |
| `coin-growth-arrows-project.zip` | 52 | pass | pass, 3840×2160 | pass, 3840×2160 |

The ZIPs contain the source, both 4K compositions, `package.json` and `package-lock.json` (exact versions), `remotion.config.ts`, all assets (coin GLB and its Sculta source, the bundled font with its licence), the look-dev images, the measuring scripts, and a README. They leave out `node_modules`, `.git`, `out/`, the reference clips and the installed agent-skill folders (`skills-lock.json` is included, so `npx remotion skills add` restores them).

## 5. Render times

Measured on this machine: 4 CPU cores and software WebGL (ANGLE/SwiftShader), no GPU, with two renders sharing the CPU.

| Video | 1080p measured | 4K estimated |
|---|---|---|
| 01-V1-cyber-alert-windows | 435 s / 360 frames = **1.21 s per frame** | ≈ 4× (≈ 5 s per frame, ≈ 30 min) |
| 02-V2-cyber-alert-windows | 427 s / 360 frames = **1.19 s per frame** | ≈ 4× |
| 03-V1-coin-growth-arrows | 368 s / 300 frames = **1.23 s per frame** | ≈ 4× (≈ 5 s per frame, ≈ 25 min) |
| 04-V2-coin-growth-arrows | 356 s / 300 frames = **1.19 s per frame** | ≈ 4× |

A single 4K still takes about 10–15 s, including browser start-up. A GPU machine is much faster.

## 6. What couldn't be matched, and why

- **Coin, the reference's slight camera softness and compression grain:** ours is clean CG with fine grain. The clip is softer and compressed, and I didn't add blur on purpose (it would hurt the 4K version).
- **Coin, arrow-head colour:** the reference heads read a little more saturated. Under any tone curve, a bright HDR cyan core moves toward white, which is what makes the bloom read as glow. Neutral tone mapping is the best compromise found.
- **Coin, the reference's centre arrow sinks about 20 px between 3 s and 10 s:** ours matches from about 5 s on.
- **Coin, the first 0.5 s is brighter in the mid-tones than the reference** (p50 +16%): that comes from the framing, a little more lit slab in view.
- **Coin, timing:** V1 follows the reference's measured timing (all stacks grow at once from about 0.55 s to 2.5 s; arrows from about 1.1 s). The add-on's slower timing would be a change to `TIMING` in `src/config.ts`.
- **Alerts, highlights and dark end:** highlights sit about 9–11% below the reference (p95), and the dark end is a little lighter (p5 +5% when settled, more in the fly-in, where the reference has true black gaps between near panels). Raising exposure further washes out the red alerts. The reference's brightest areas are big, blown-out near panels in the corners, which also explains the corner/centre "vignette" difference: it comes from the composition, not a lens vignette.
- **Alerts, opening:** the reference's opening windows are larger, more blurred and overlap more, with one big streaked pink-white bloom. Ours has the same structure and density, with a fly-by bloom, but the field is procedural and seeded, so it doesn't match window for window.
- **Alerts, emissive strength:** the brief asks for 5–8× emissive red. The final settings use `alertHDR` 5× with a hue-preserving tone curve, so it stays red and blooms, and the fly-by alerts run hotter still. Under the original ACES curve, anything above about 2× turned pink.
- **Alerts, icons and text:** these are original designs (folder, document, the letters AI, DATA). The reference's AI tile uses a chip outline; ours uses a simpler rounded square, which is closer to the brief's "AI tile".
- **Alerts V2, opening:** the arc starts in a sparser part of the field, so its first second is darker than the V1 opening. This is a side effect of the camera change; from about 2.3 s it is identical to V1.
- **Review budget:** the brief allows up to three visual-match rounds per item. A few final fixes were made after the last round on coin V1 and alerts V1 and checked by measurement and by eye, not by a new reviewer. They are marked in the notes above.
