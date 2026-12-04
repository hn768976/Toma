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
- **Colour.** The blues lean electric (about 230–240°), and the whites lean slightly lavender. The deepest void is pure black, but a faint grey-navy grid shows over much of the unlit wall. Tiles are flat-faced and fairly matte.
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

Look-check sub-agents ran 3 rounds per project, using the exact brief text, each round on a fresh agent. Their reports are in `qc/subagent-reports.md`; section 5 summarises them and the fixes.

The look table below compares the look-dev stills (V1 settings). Section 4 adds the same measurement over 5 frames of each final video.

### A: look-dev images

`qc/lookdev-A-start.png`, `qc/lookdev-A-middle.png`, `qc/lookdev-A-peak.png`

### B: look-dev images

`qc/lookdev-B-start.png`, `qc/lookdev-B-middle.png`, `qc/lookdev-B-peak.png`

### Look table (mean over the 3 look-dev moments, final settings)

| Metric | A ref | A mine | Δ | B ref | B mine | Δ |
|---|---|---|---|---|---|---|
| 1st percentile | 0.128 | 0.101 | -21 % | 0.000 | 0.000 | -0.000 |
| 5th percentile | 0.190 | 0.128 | -33 % | 0.001 | 0.000 | -0.001 |
| median | 0.729 | 0.771 | +6 % | 0.034 | 0.048 | +43 % |
| 95th percentile | 0.991 | 1.000 | +1 % | 0.480 | 0.503 | +5 % |
| 99th percentile | 0.996 | 1.000 | +0 % | 0.791 | 0.704 | -11 % |
| mean luminance | 0.662 | 0.671 | +1 % | 0.109 | 0.124 | +13 % |
| % of pixels > 90 % | 38.482 | 44.089 | +15 % | 2.651 | 1.019 | -62 % |
| % of pixels < 5 % | 0.745 | 6.259 | +740 % | 71.901 | 66.128 | -8 % |
| mean saturation | 0.468 | 0.430 | -8 % | 0.579 | 0.493 | -15 % |
| saturation of lit pixels | 0.465 | 0.396 | -15 % | 0.513 | 0.588 | +14 % |
| hue, shadows (°) | 209.800 | 217.079 | +3 % | 240.124 | 228.177 | -5 % |
| hue, mids (°) | 206.841 | 205.386 | -1 % | 234.230 | 225.084 | -4 % |
| hue, highlights (°) | 192.312 | 198.747 | +3 % | 227.954 | 219.811 | -4 % |
| glow radius to 50 % (px) | 27.765 | 25.241 | -9 % | 7.127 | 9.800 | +37 % |
| glow radius to 25 % (px) | 28.174 | 28.062 | -0 % | 12.621 | 14.625 | +16 % |
| glow radius to 10 % (px) | 28.174 | 28.062 | -0 % | 15.553 | 17.001 | +9 % |
| local contrast, top | 0.847 | 0.678 | -20 % | 0.519 | 0.461 | -11 % |
| local contrast, middle | 0.726 | 0.849 | +17 % | 0.255 | 0.360 | +41 % |
| local contrast, bottom | 0.780 | 0.817 | +5 % | 0.536 | 0.509 | -5 % |
| contrast, centre | 0.559 | 0.771 | +38 % | 0.320 | 0.323 | +1 % |
| contrast, near border | 0.811 | 0.881 | +9 % | 0.554 | 0.497 | -10 % |
| grain | 1.578 | 1.545 | -2 % | 5.590 | 3.636 | -35 % |
| detail (Laplacian var.) | 1.557 | 0.592 | -62 % | 4.217 | 2.056 | -51 % |
| vignette ratio (centre/edge) | 0.937 | 1.651 | +76 % | 1.717 | 0.891 | -48 % |

Luminance values are 0–1. Δ is relative, or absolute when the reference value is near zero.

The biggest remaining gaps are explained in section 8. In short: A's voids get darker than the reference's (more pixels below 5 %). The sub-agents also see A's dots as crisper, although the Laplacian detail measure comes out lower than the reference's; that measure also counts grain and compression noise. B has fewer near-white pixels and less vignetting than the reference, which is softer and brighter at its peak.

---

## 4. Checks on the final videos (step 8)

All four files were checked with `qc/verify.py`, `qc/loop-determinism.sh` and `qc/side-by-side.py`. Outputs are in `qc/out/` in the repository; the key images are copied into `qc/`.

| Check | 01 V1 A | 02 V2 A | 03 V1 B | 04 V2 B |
|---|---|---|---|---|
| Specs: 1920×1080, H.264, yuv420p, 30 fps, no audio | pass | pass | pass | pass |
| Duration = reference (frames / s) | 300 / 10.000 ✔ | 300 / 10.000 ✔ | 240 / 8.000 ✔ | 240 / 8.000 ✔ |
| Full decode (`ffmpeg -v error`, no errors) | pass | pass | pass | pass |
| Frame scan: black frames / frozen pairs | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Frame scan: flicker max, p99 (reference) | 7.6, 4.3 (4.5, 4.0) ¹ | 7.3, 4.6 (4.5, 4.0) ¹ | 1.0, 0.8 (15.6, 7.7) ² | 0.7, 0.5 (15.6, 7.7) ² |
| Loop: frame N rendered = frame 0, pixel for pixel | pass (max diff 0) | pass (max diff 0) | pass (max diff 0) | pass (max diff 0) |
| Determinism: cold frame N/2 = same frame in a sequence render | pass (max diff 0) | pass (max diff 0) | pass (max diff 0) | pass (max diff 0) |
| Banding ×4 stretch, share of smooth gradient pixels | 0.64, no bands seen | 0.62, no bands seen | 0.97, no bands seen | 0.98, no bands seen |
| 1-fps contact sheet | `qc/contact-01.png` | `qc/contact-02.png` | `qc/contact-03.png` | `qc/contact-04.png` |

¹ A's flicker peak is at frame ~180, where a bright mass fades out quickly. It is a smooth fade over several frames, not a pop. The p99 is close to the reference's (4.3–4.6 against 4.0).

² The reference changes brightness abruptly on its light beats (flicker max 15.6). Mine fades its beats smoothly, so it flickers less. No frame pops.

The loop check renders the LookDev still at frame N (one past the end), which must equal frame 0 exactly. The determinism check renders frame N/2 alone in a fresh browser ("cold") and compares it byte for byte with the same frame from a multi-frame render, after decoding.

Banding: each video's middle frame is stretched ×4 in contrast (`qc/banding-0X.png`). With the ±1/255 dither, gradients break into fine noise, not steps. B's dither is faded out on pure black, so the void stays exactly 0.

### measure-look over 5 frames of each final (frames 0, 74, 149, 224, 299 for A; 0, 59, 119, 179, 239 for B)

| | mean (ref) | > 90 % (ref) | < 5 % (ref) | hue mids ° (ref) | saturation (ref) |
|---|---|---|---|---|---|
| 01 V1 A | 0.656 (0.628) | 40.9 (36.0) | 5.5 (0.9) | 205 (207) | 0.45 (0.51) |
| 02 V2 A | 0.663 (0.628) | 41.3 (36.0) | 4.9 (0.9) | 33, amber (207) | 0.45 (0.51) |
| 03 V1 B | 0.101 (0.091) | 0.7 (2.0) | 69.4 (74.9) | 228 (234) | 0.44 (0.60) |
| 04 V2 B | 0.052 (0.091) | 0.4 (2.0) | 82.3 (74.9) | 232 (234) | 0.37 (0.60) |

V2 B is darker than V1 B on these five frames because its oblique camera sees more of the unlit wall at the same moments.

### V2 distinctness

- `qc/distinct-A-V1-vs-V2.png`: V1 and V2 side by side at five moments. The layout, motion and brightness are the same; only the palette changes (blue → amber, matched in luminance).
- `qc/distinct-B-V1-vs-V2.png`: V1 and V2 side by side at five moments. The lights, tiles and beats are the same; V2's camera glides on a steady level orbit and sees the wall obliquely, so each moment is framed differently.

---

## 5. Sub-agent notes and fixes

Every round used a fresh sub-agent and the exact brief text. Full reports: `qc/subagent-reports.md`. The fixes column names the change made before the next round; the commit is given where one holds it.

### Look-dev (stills, 3 rounds each)

| Round | A: main findings | B: main findings |
|---|---|---|
| 1 | The reference's glow stretches vertically so dots merge into bars; the reference is brighter and hazier; mine is crisper, darker and more cyan | Mine lights too evenly with big round pools; the reference has tight hot pools and deep black |
| 2 | Bloom too small; dots stay separate round points | Pools still too round and smooth; peak too flat |
| 3 | The reference has far more and wider bloom, saturating to white where columns overlap; vertical streaking | Light should come from tiles and edges, not projected circles; less haze and wide bloom; sparser streaks; crisper blacks |

Fixes from the look-dev rounds:
- **A:** vertical core elongation of each dot (`coreSigmaX`), column stagger, wider bloom and a veiling glare that grows with the lit share, and a higher exposure.
- **B:** blacks crushed, narrower hot cores, rougher and flatter tiles, single tiles glowing from within (`TILE_GLOW`), sparser glints, and a softening pass before bloom.

### Visual match V1 (6 frames through the clip, 3 rounds each)

| Round | A V1 findings | Fix | B V1 findings | Fix |
|---|---|---|---|---|
| 1 | Blocky stair-step mask; no tapered column tips | Dot size scales with brightness so lit LEDs merge into bars with tapered tips; background glow capped, so there is no blocky haze (`fd1ba1a`) | Round spotlight discs; glossy button-like cubes | Larger, flatter tiles with uneven reflectance; wider lens; vertical glints (`fd1ba1a`) |
| 2 | Voids too blue and bright; less bright area | Field and dots reworked; darker background (`a07e9ef`) | Pools sit in different places; no small blue glints | Pools and glints reworked (`a07e9ef`) |
| 3 | Brightness over time runs the wrong way (the reference brightens towards a whiteout) | `FIELD.brightnessCurve` fitted to the reference's brightness curve, correlation 0.92 (`50d4851`) | End colour lavender, not steel; peak not bright enough | Azure/steel palette, glowing single tiles, softening pass, softer pools (`dd2bc19`); seam light, fewer glints (`bdad6e9`) |

### Visual match V2 (with the change question)

| Version | Round | Change visible? | Same concept and quality? | Fix before the next round |
|---|---|---|---|---|
| A V2 | 1 | yes | no | Same fixes as V1 |
| A V2 | 2 | yes | no | Same fixes as V1 |
| A V2 | 3 | yes | no | Brightness curve (`50d4851`) |
| A V2 | 4 | yes | no | Amber ramp rebuilt to match blue's luminance, because the voids were too black; veil and column stagger (`e49eb6c`) |
| A V2 | 5 | **yes** | **yes** ("Yes, mostly") | none needed |
| B V2 | 1 | yes | no | V1 fixes |
| B V2 | 2 | no | no | V1 fixes |
| B V2 | 3 | yes, moderately | no | V1 fixes (glowing tiles, seams, softer look) |
| B V2 | 4 | no | no | Orbit filmed from across the sphere (`d0b43b7`) |
| B V2 | 5 | yes | no (distant whole spheres instead of walls) | Oblique orbit close to the wall (`15435c7`) |
| B V2 | 6 | yes | no (too dark, rain-like streaks, no seam lattice, weaker bloom) | Faint navy ambient, fewer glints, more bloom (`075f080`) |
| B V2 | 7 | yes | no (rain-like streaks, seam lattice missing, crushed blacks) | Glints bunched into clusters; seam glows larger; more ambient |
| B V2 | 8 | no ("six stills don't show the camera movement clearly") | mostly yes (same concept, quality equal or higher, not a faithful match) | stopped here; see section 8 |

---

## 6. ZIP test

Each project ZIP was extracted into a new, empty folder outside the repository. Then `npm ci` ran there, and one 4K frame (`--scale=1`) of each composition was rendered with `npx remotion still`.

| Project | `npm ci` | V1 4K still | V2 4K still | Preview |
|---|---|---|---|---|
| led-dot-wave | 341 packages, 5 s, no errors | frame 150, 3840×2160, 7 s | frame 150, 3840×2160, 5 s | `qc/ziptest-A-4k-f150.png` |
| cube-tile-tunnel | 349 packages, 6 s, no errors | frame 180, 3840×2160, 9 s | frame 180, 3840×2160, 8 s | `qc/ziptest-B-4k-f180.png` |

The ZIPs contain the source, both 4K compositions, `package.json` with pinned versions, `package-lock.json`, `remotion.config.ts`, the scripts and the README. They leave out `node_modules`, `.git`, `out/`, the reference clips and look-dev images made from them.

---

## 7. Render times

The finals were rendered with exactly the brief's command (`--scale=0.5`, 1080p) on a 4-core cloud container with software GL (ANGLE/SwiftShader). Wall time includes the bundle and browser start.

| Composition | Frames | Final render (wall) | Per frame, steady state |
|---|---|---|---|
| V1-led-dot-wave | 300 | 273.8 s | 0.92 s |
| V2-led-dot-wave | 300 | 277.2 s | 0.96 s |
| V1-cube-tile-tunnel | 240 | 359.5 s | 1.49 s |
| V2-cube-tile-tunnel | 240 | 397.2 s | 1.70 s |

Steady state was measured with `qc/time-frames.sh` (time for 40 frames minus time for 10, divided by 30), so startup is excluded. Some final renders ran alongside other jobs, so their wall times are longer than frames × steady-state time.

4K (`--scale=1`) estimates, from short 4K renders (9 frames minus 3 frames): about **4.3 s per frame** for led-dot-wave (about 22 min for 300 frames) and about **4.6 s per frame** for cube-tile-tunnel (about 18–20 min for 240 frames). No 4K video was rendered, as the brief asks.

---

## 8. Not matched

### A `led-dot-wave`

- **Dark voids are round blobs.** In the reference they are gaps between columns of different heights, like an equalizer. The noise field gives soft cloud-shaped voids with tapered column tips at their edges, but the equalizer outline is weaker. The last V1 round still flagged this.
- **Voids get darker.** 5–6 % of pixels fall below 5 %, against under 1 % in the reference.
- **Dots are crisper.** The reference is softer, with dots merging into blurred bars. The final has wide bloom but keeps each dot round. (The Laplacian detail measure is still lower than the reference’s, −62 %; it likely also picks up the reference’s compression noise, so it does not track crispness here.)
- **Frame 0 is a little less dark, and the end frame's top is a little washed out**, though the brightness over time follows the reference (correlation 0.92).
- V1 used all 3 visual-match rounds; A V2 passed (yes / yes) in round 5.

### B `cube-tile-tunnel`

- **V2 never got two "yes" answers in one round.** After 8 rounds, the camera change was judged visible in rounds 5–7, and the concept "mostly yes" in round 8, but in that round the agent could not see the camera change from six stills. The answers to the camera question swing because the judge sees only stills, not motion. The concept answer is held back by the same gaps V1 has (below), so further V2 rounds would not close it without a closer V1. The side-by-side `qc/distinct-B-V1-vs-V2.png` shows the different framing at the same moments.
- **The void is blacker.** The reference shows a faint grey-navy grid almost everywhere; mine shows it near the light pools but falls to black further away. More pixels sit near black in V2 (82 % below 5 %, against 75 %).
- **Tiles are smaller, bevelled and more 3D.** The reference's tiles read as larger flat panels behind thick dark grid bars.
- **Light falls in round pools.** In the reference, light follows the tiles, with single tiles brighter than their neighbours. Mine has glowing single tiles too, but fewer.
- **Glints are sharper and spread more evenly.** The reference's streaks are soft and follow the seams in rows. Mine are now bunched into clusters but still read partly as rain over the dark areas.
- **Seam light is weaker.** The reference has a white lattice of glowing seams at about 2.7 s and blue plus shapes near the end. Mine has the seam glows at those beats, but smaller and seen at an angle.
- **The image is crisper.** The reference is softer, with compression smear and motion-blurred streaks. Mine has a softening pass but stays a clean CG render, and it has fewer near-white pixels (0.7 % against 2.0 %).
- V1 used all 3 visual-match rounds; its last report noted an end colour that leaned lavender and a weak peak. Both were addressed afterwards (neutral steel whites, stronger peak cores), but V1 had no further round to confirm it.

### Technology

- The brief's skills suggest React Three Fiber / `@remotion/three`. B uses three.js directly instead: one renderer and composer created once, rendered once per `useCurrentFrame()`. R3F's render loop (`useFrame`) and its scheduling are not frame-pure. The step-5 rules override the skills, so this was kept.
- Rendering uses `--gl=angle` on a headless Chromium (software GL). The local browser path is read from `REMOTION_BROWSER_EXECUTABLE` in `remotion.config.ts`. Without it, Remotion downloads its own headless shell.
