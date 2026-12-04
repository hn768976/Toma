# QC report: two references, four videos

| # | File | Reference | Version | Composition |
|---|---|---|---|---|
| 01 | `01-V1-led-dot-wave.mp4` | A | V1, matches the reference | `V1-led-dot-wave` |
| 02 | `02-V2-led-dot-wave.mp4` | A | V2, palette changed (blue → amber) | `V2-led-dot-wave` |
| 03 | `03-V1-cube-tile-tunnel.mp4` | B | V1, matches the reference | `V1-cube-tile-tunnel` |
| 04 | `04-V2-cube-tile-tunnel.mp4` | B | V2, camera changed (steady level orbit) | `V2-cube-tile-tunnel` |

Projects: `led-dot-wave-project.zip` and `cube-tile-tunnel-project.zip`. Each contains the source, both 4K compositions, a pinned `package.json` and lockfile, the Remotion config and a README. Supporting images and JSON are in `qc/`.

---

## 1. Reference analysis (step 2)

Both references are stock preview clips: 898 × 506, H.264, yuv420p, 30 fps, no audio. Both carry a watermark, which is ignored here. Both loop seamlessly: the last frame flows into the first.

### A: `led-dot-wave` (300 frames, 10.000 s)

- **What it is.** A flat, front-on LED dot-matrix wall with no camera or perspective. It has about 42 columns, with dots about 12 px apart on a 1080p frame.
- **Motion.** A smooth, low-frequency noise field drifts across the wall. Where it is high, dots light; where it is low, they stay dark. The bright masses run as broad diagonal bands, from lower left to upper right, and dark voids open and close among them. The motion is slow and continuous, with no cuts or beats. It reads as rolling waves.
- **Dots.** Fully lit dots overlap vertically into continuous white bars with scalloped sides. Dim dots at the edges are small, blue and separate. Each column ends at its own height and tapers to a tip, so the edge of a bright mass reads like an equalizer.
- **Colour and tone.**
  - The frame is very bright: mean 0.65, 37 % of pixels above 90 %, and highlights clip to near-white.
  - Hue runs from royal blue in the shadows (about 210°) to a cool white with a hint of cyan in the highlights (about 193°).
  - Voids are deep navy, but almost never pure black: only 0.4–0.7 % of pixels are below 5 %.
- **Atmosphere.** Large soft bloom fills the gaps between bright columns. The more of the frame is lit, the more a veiling glare lifts the voids. There is light grain and no vignette.

### B: `cube-tile-tunnel` (240 frames, 8.000 s)

- **What it is.** The inside of a sphere lined with bevelled cube tiles, seen through a wide lens. Some tiles are pushed out of the wall.
- **Camera.** A restless, tumbling move: yaw sweeps left and right, pitch dips, and roll swings.
- **Light.** The scene is dark: mean 0.08, and 72–79 % of pixels below 5 %. Light comes from pools that bloom and fade on a few beats.
  - Start: electric blue at the top left and the bottom right.
  - Middle: almost dark, a few lone blue tiles plus many thin white edge glints.
  - Peak: a steel-white wash across most of the wall, with hot spots at the top right and bottom left.
- **Glints.** Long, thin, mostly vertical white streaks along tile edges, scattered over the dark wall. They carry the middle of the clip.
- **Colour.** The blues lean electric (about 230–240°), and the whites lean slightly lavender. The void is pure black. Tiles are flat-faced and fairly matte.
- **Atmosphere.** Some softness, small bloom, and slight depth fog.

---

## 2. Approach and determinism

| | A `led-dot-wave` | B `cube-tile-tunnel` |
|---|---|---|
| Technique | 2D: one WebGL2 fragment shader on a `<canvas>` | 3D: three.js 0.178 + `postprocessing` 6.39.6, rendered imperatively |
| Animation source | 4D simplex noise (`@remotion/noise`). Time runs once around a circle per loop, so the loop closes exactly. The field is computed on the CPU per frame and uploaded as a float texture. | A periodic camera spline (yaw gets exactly one turn per loop) and periodic Gaussian light pulses |
| Randomness | Seeded noise; hashes of pixel, column and frame | mulberry32 for tile layout; hashes for glints and grain |
| Precision | Float shader, ±1/255 dither, faded to zero on pure black | Half-float targets (`HalfFloatType`), MSAA 4, ±1/255 dither faded on black |
| Banned | No `Math.random`, `Date.now`, rAF, `useFrame`, `useState` or TAA | Same. No R3F render loop: the composer runs once per `useCurrentFrame()`. |

Every pixel is a pure function of `useCurrentFrame()`. The deviation from the usual Remotion three.js setup is explained under "Not matched".

---

## 3. Look-dev (step 6)

`scripts/measure-look.py`, present in both projects, measures each image:
- tone percentiles;
- the share of pixels above 90 % and below 5 %;
- saturation;
- hue in the shadows, mids and highlights;
- glow radius at 50 %, 25 % and 10 %;
- local contrast by region;
- grain;
- detail (Laplacian variance);
- vignette ratio.

Each project has a `LookDev-*` still composition that renders three moments (start, middle, peak). `scripts/lookdev.sh` renders them and writes `lookdev/compare-<moment>.png`. Each image shows reference | mine | 50 % overlay.

Look-check sub-agents ran 3 rounds per project, using the exact brief text, each round on a fresh agent. Their reports are in `qc/subagent-reports.md`.

### A: look-dev images

`qc/lookdev-A-start.png`, `qc/lookdev-A-middle.png`, `qc/lookdev-A-peak.png`

### B: look-dev images

`qc/lookdev-B-start.png`, `qc/lookdev-B-middle.png`, `qc/lookdev-B-peak.png`

### Look table (mean over the 3 look-dev moments, final settings)

| Metric | A ref | A mine | Δ | B ref | B mine | Δ |
|---|---|---|---|---|---|---|
| 1st percentile | 0.128 | 0.042 | -67 % | 0.000 | 0.000 | -0.000 |
| 5th percentile | 0.190 | 0.051 | -73 % | 0.001 | 0.000 | -0.001 |
| median | 0.729 | 0.650 | -11 % | 0.034 | 0.073 | +116 % |
| 95th percentile | 0.991 | 1.000 | +1 % | 0.480 | 0.359 | -25 % |
| 99th percentile | 0.996 | 1.000 | +0 % | 0.791 | 0.624 | -21 % |
| mean luminance | 0.662 | 0.597 | -10 % | 0.109 | 0.113 | +4 % |
| % of pixels > 90 % | 38.482 | 32.992 | -14 % | 2.651 | 0.214 | -92 % |
| % of pixels < 5 % | 0.745 | 8.664 | +1063 % | 71.901 | 61.353 | -15 % |
| mean saturation | 0.468 | 0.516 | +10 % | 0.579 | 0.453 | -22 % |
| saturation of lit pixels | 0.465 | 0.471 | +1 % | 0.513 | 0.551 | +7 % |
| hue, shadows (°) | 209.800 | 220.505 | +5 % | 240.124 | 229.084 | -5 % |
| hue, mids (°) | 206.841 | 207.514 | +0 % | 234.230 | 230.196 | -2 % |
| hue, highlights (°) | 192.312 | 204.002 | +6 % | 227.954 | 227.279 | -0 % |
| glow radius to 50 % (px) | 27.765 | 24.647 | -11 % | 7.127 | 7.424 | +4 % |
| glow radius to 25 % (px) | 28.174 | 28.062 | -0 % | 12.621 | 12.546 | -1 % |
| glow radius to 10 % (px) | 28.174 | 28.062 | -0 % | 15.553 | 17.075 | +10 % |
| local contrast, top | 0.847 | 0.803 | -5 % | 0.519 | 0.345 | -34 % |
| local contrast, middle | 0.726 | 0.937 | +29 % | 0.255 | 0.272 | +6 % |
| local contrast, bottom | 0.780 | 0.871 | +12 % | 0.536 | 0.442 | -18 % |
| contrast, centre | 0.559 | 0.855 | +53 % | 0.320 | 0.267 | -17 % |
| contrast, near border | 0.811 | 0.944 | +16 % | 0.554 | 0.337 | -39 % |
| grain | 1.578 | 1.540 | -2 % | 5.590 | 10.721 | +92 % |
| detail (Laplacian var.) | 1.557 | 0.882 | -43 % | 4.217 | 3.744 | -11 % |
| vignette ratio (centre/edge) | 0.937 | 1.675 | +79 % | 1.717 | 0.611 | -64 % |

Luminance values are 0–1. Δ is relative, or absolute when the reference value is near zero.

