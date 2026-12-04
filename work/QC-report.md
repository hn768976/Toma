# QC report — two references → 4 videos (Remotion)

| # | File | Composition | Version 2 change |
|---|---|---|---|
| 1 | `deliverables/01-V1-neon-line-chart.mp4` | `V1-neon-line-chart` | — |
| 2 | `deliverables/02-V2-neon-line-chart.mp4` | `V2-neon-line-chart` | **camera movement** (slow orbit around the chart) |
| 3 | `deliverables/03-V1-fluted-glass.mp4` | `V1-fluted-glass` | — |
| 4 | `deliverables/04-V2-fluted-glass.mp4` | `V2-fluted-glass` | **colour palette** (blue → magenta / orange / amber) |
| 5 | `deliverables/neon-line-chart-project.zip` | both 4K compositions + source, README | |
| 6 | `deliverables/fluted-glass-project.zip` | both 4K compositions + source, README | |

All four are 1920×1080 (rendered from the 3840×2160 compositions with `--scale=0.5`), 30 fps, 300 frames
(10.000 s), H.264 yuv420p CRF 16, no audio, rendered with exactly
`npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
No MCP servers were used. The reference clips are not included anywhere (they are in the git-ignored `refs/`).

---

## 1. Analysis (summary — full text in `analysis/ANALYSIS.md`)

**A — `neon-line-chart`** (900×506, 25 fps, 10.000 s → 300 frames at 30 fps, exact).
3D: a dark perspective grid board, two neon lines (red/orange and green) floating above it that draw on from
the origin (0.8–3.2 s), hold, and retract into their arrowheads (7.0–9.5 s); soft offset glow "ghosts" on the
board, a light pool on the board, a few dust specks, a small camera dolly out-and-back. Loops (empty chart at
both ends). Built with three.js (WebGL 2) + `postprocessing` (half-float composer, bloom, custom finish pass)
driven directly from `useCurrentFrame()` (no React Three Fiber, because its composer needs `useFrame`).
V2 = **camera movement** — the piece is genuinely 3D, so an orbit shows the depth and parallax.

**B — `fluted-glass`** (898×506, 29.97 fps, 10.010 s → 300 frames at 30 fps, 0.010 s difference).
2D: soft blue lights drifting and flaring behind ~28.5 vertical fluted-glass strips (period 3.5 % of width),
each strip showing a mirrored, squeezed slice of the light, a dark seam and a bright rim. Seamless loop.
Built as a hand-written WebGL 2 fragment shader (scene → RGBA16F target → finish pass with a 17-stop colour
ramp, grain and ±1/255 dither). V2 = **colour palette** — the piece is camera-locked and flat; its character is
its single hue.

Determinism (both): every pixel is a function of the frame number; seeded mulberry32 for all layout; no
`Math.random`, `requestAnimationFrame`, `useFrame`, `Date.now` or state-driven visuals; fonts/WebGL setup behind
`delayRender`; all motion is whole cycles over 300 frames; grain uses `frame % 300`; half-float render targets
and ±1/255 triangular dither (black kept black in A).

---

## 2. Look

### 2a. Look development (step 4) — reference vs LookDev composition, 3 moments

Images (reference | attempt | difference ×3):
- A: `neon-line-chart/lookdev/compare-start.png`, `compare-peak.png`, `compare-middle.png` (0.5 / 2.4 / 5.0 s)
- B: `fluted-glass/lookdev/compare-start.png`, `compare-peak.png`, `compare-middle.png` (0.5 / 2.5 / 5.0 s)

Full numbers: `qc/A-lookdev-final.txt`, `qc/B-lookdev-final.txt` (regenerated from the final code).
Look-check rounds by fresh sub-agents: `qc/A-lookcheck-round1..3.md`, `qc/B-lookcheck-round1..3.md` (section 4).

### 2b. Final videos — mean of 5 moments (0.5 / 2.5 / 5 / 7.5 / 9.5 s), reference vs video

Per-moment tables: `qc/look-01.md` … `qc/look-04.md`. Target ±10 % (luminance-type) / ±10° (hue).

| measure | ref A | 01 V1 | Δ | 02 V2 | Δ | ref B | 03 V1 | Δ | 04 V2 | Δ |
|---|---|---|---|---|---|---|---|---|---|---|
| L_p50 | 0.08577 | 0.09033 | +5% | 0.06871 | -20% | 0.07428 | 0.06434 | -13% | 0.06241 | -16% |
| L_p95 | 0.3447 | 0.3856 | +12% | 0.3649 | +6% | 0.3995 | 0.4321 | +8% | 0.5169 | +29% |
| L_p99 | 0.7278 | 0.7773 | +7% | 0.7671 | +5% | 0.6503 | 0.6856 | +5% | 0.7766 | +19% |
| pct_above_90 | 0.7206 | 0.9 | +25% | 0.7564 | +5% | 0.5556 | 0.29 | -48% | 0.3968 | -29% |
| pct_below_5 | 29.49 | 32.17 | +9% | 41.3 | +40% | 39.18 | 42.76 | +9% | 44.82 | +14% |
| mean_sat | 0.3429 | 0.3221 | -6% | 0.326 | -5% | 0.9192 | 0.9385 | +2% | 0.9291 | +1% |
| hue_shadows | n/a* | — | — | — | — | 228.2 | 228.4 | +0° | 315 | +87° |
| hue_mids | n/a* | — | — | — | — | 223.5 | 222.8 | -1° | 339.4 | +116° |
| hue_highs | n/a* | — | — | — | — | 222.9 | 222.7 | -0° | 26.48 | +164° |
| contrast_mid | 0.4175 | 0.4541 | +9% | 0.4762 | +14% | 0.3133 | 0.4263 | +36% | 0.5163 | +65% |
| grain | 0.001388 | 0.001192 | -14% | 0.001127 | -19% | 0.004833 | 0.003646 | -25% | 0.003867 | -20% |
| detail_lapvar | 23.54 | 19.75 | -16% | 19.37 | -18% | 22.9 | 50.52 | +121% | 72.06 | +215% |
| vignette_corner_center | 0.1069 | 0.1015 | -5% | 0.0789 | -26% | 1.672 | 0.4909 | -71% | 0.511 | -69% |

\* A's reference frame at 0.5 s is the empty grey board, which has no defined hue, so no 5-moment mean exists;
the per-moment hues are in `qc/look-01.md` / `look-02.md`. For 01 at 2.5 / 5 / 7.5 s: highlights within 3°, mid-tones
+6 to +11°, shadows +13 to +19° (the board was warmed after visual-match round 2, which asked for a warmer,
brownish plate; the measured shadow hue is now a little more orange than the reference's).

Notes on the differences:
- **01 V1:** brightness, saturation, contrast and vignette are on target. Above target: the share of near-white
  pixels (+25 %; the neon cores are a little hotter) and p95 (+12 %); below: fine detail (−16 %) and grain (−14 %)
  — the reference's detail and "grain" are largely H.264 compression texture, which is not reproduced.
- **02 V2:** the camera orbit shows more of the black area around the board, which moves L_p50 (−20 %),
  near-black (+40 %) and the vignette ratio. Those are the intended change; colour and highlights match V1.
- **03 V1:** brightness (L_p50 −13 %, p95 +8 %, p99 +5 %), near-black share (+9 %), saturation (+2 %) and all three hues (within 1°) are on or near target. Outside: the share of near-white pixels (−48 %; the reference clips small hot spots to white more often), mid contrast (+36 %) and fine detail (+121 %, the attempt's rims are crisp lines where the reference is soft), grain (−25 %, compression texture) and the corner/centre ratio (the reference's light happens to sit near the corners more often — original light layout).
- **04 V2:** hue and luminance measures differ by design (new palette; orange/amber is brighter than blue at the
  same ramp position). Saturation matches.

---

## 3. Pass / fail (step 8) — measured values

Scripts: `scripts/verify.py` (specs, duration, decode, frame scan, contact sheet), `scripts/det_loop_check.sh`
(determinism + loop), `scripts/look_over_time.py` (5-frame look), banding views (×4 contrast).
Contact sheets: `qc/sheets/0N-*.png`. Raw JSON: `qc/verify-0N.json`.

| Check | 01 V1 A | 02 V2 A | 03 V1 B | 04 V2 B |
|---|---|---|---|---|
| ffprobe: 1920×1080, h264, yuv420p, 30/1 fps, 0 audio | PASS | PASS | PASS | PASS |
| frames / duration | 300 / 10.000 s | 300 / 10.000 s | 300 / 10.000 s | 300 / 10.000 s |
| duration vs reference | 0.0 frames | 0.0 frames | 0.3 frames (ref 10.010 s) | 0.3 frames (ref 10.010 s) |
| full decode, errors | PASS, none | PASS, none | PASS, none | PASS, none |
| black frames | 0 | 0 | 0 | 0 |
| low-motion pairs (< 0.0005 mean diff) | 47 (see note) | 6 | 0 | 0 |
| max mean-luma jump between frames | 0.0045 | 0.0040 | 0.0025 | 0.0028 |
| loop seam (last→first) vs median frame diff | 0.0012 vs 0.0017 | 0.0014 vs 0.0070 | 0.0058 vs 0.0040 | 0.0064 vs 0.0043 |
| loop exact: frame 300 (t = 10 s) = frame 0 | PASS, max diff 0 | PASS, max diff 0 | PASS, max diff 0 | PASS, max diff 0 |
| determinism: cold `still` 150 = warm render 150 (sha256) | PASS, identical | PASS, identical | PASS, identical | PASS, identical |
| banding (×4 contrast, `qc/banding/`) | PASS, smooth, 256 levels | PASS, smooth, 256 levels | PASS, smooth | PASS, smooth |
| look over 5 frames (main measures) | PASS (L p50 +5 %, p99 +7 %, sat −6 %) | PASS except camera-driven measures | PASS on brightness/hue (p50 −13 %, p95 +8 %, hues ≤ 1°); see notes | palette-driven differences by design |
| visual match (fresh sub-agent) | **yes** (round 3 of 3) | change visible **yes**, same quality **yes** (round 3) | **no** (round 3 of 3, on an earlier render; fixed afterwards — see §4) | change visible **yes**, same quality **yes** (round 5) |
| V2 distinct at a glance (`qc/distinct/`) | — | PASS | — | PASS |

Note on 01's low-motion pairs: frames 0–19 and 285–298 are the empty chart at rest before the lines start and
after they vanish (as in the reference, which has an empty, almost still chart for its first 0.8 s and last
0.5 s); 104–114 is the moment the dolly settles into its slow creep. None are frozen: grain and dust change on
every frame (no pair is identical), and the per-frame diff never drops to 0.

---

## 4. Sub-agent notes and what was fixed

Every round used a fresh sub-agent that had not seen the work, given only the reference frames and the
attempt's frames. Full notes, verbatim-summarised with the fixes, are in `qc/`:

### Look checks (step 4, LookDev stills)
- **A round 1** (`A-lookcheck-round1.md`): reference more saturated, tight band + dim halo, strong saturated
  ghosts, tighter light pool. → glow profile, ghosts, pool, axis brightness.
- **A round 2** (`A-lookcheck-round2.md`): glow too wide/soft; red too orange, green too lime; no smoke puff at
  the red arrow; origin flare too large. → tighter glow, crimson/emerald, white cores, smoke puff, pool moved.
- **A round 3** (`A-lookcheck-round3.md`): green too yellow, cores too thin, red haze, arrow blob too big, light
  pool too wide. → pure green, cores ~45 % wider, haze halved, puff smaller, pool tightened.
- **B round 1** (`B-lookcheck-round1.md`): big central blobs, too bright, lifted navy floor, soft highlights,
  cyan-white highlights. → lights redistributed, exposure down, floor down, harder white clip, lavender top.
- **B round 2** (`B-lookcheck-round2.md`): one smooth source, too-black floor, dim rims. → per-flute vertical
  offsets, navy wash, glint floor, violet highlights.
- **B round 3** (`B-lookcheck-round3.md`): rims should be crisp on every edge, raised navy wash, wider glows,
  harder clip. → stronger, narrower glints, lighter seams, wider lights.

### Visual match (step 8, final videos)
- **01 V1** — round 1 `A-V1-visualmatch-round1.md` (two-tone red tube, cream arrowheads, tinted ghost puffs,
  too much haze, thin axis bars/labels, erase slightly late → all fixed except depth of field and DIN font);
  round 2 `A-V1-visualmatch-round2.md` ("no": hard pure-red rim instead of a soft orange-red halo, washed-out
  green, missing white puffs, hard tail ends, thin arrowheads → halo re-profiled with a wide exponential term,
  greener glow, lighter and closer green ghost, stronger resting puff, faded tail, chunkier arrows, warmer
  board); round 3 `A-V1-visualmatch-round3.md` — **"yes"**.
- **02 V2** — round 1 (yes / yes, before the shared look fixes), round 2 `A-V2-visualmatch-round2.md` (yes /
  **no**: same glow issues as V1 round 2 → same fixes), round 3 `A-V2-visualmatch-round3.md` — **yes / yes**.
- **03 V1** — round 1 `B-V1-visualmatch-round1.md` (found a real bug: a hard vertical brightness break caused by
  overflowing the fragment-uniform budget → all per-flute/per-light data packed into vec4 arrays; also slat
  count, hot spots); round 2 `B-V1-visualmatch-round2.md` (slat count contradicted round 1 → back to the measured
  3.5 % period; cyan edge highlights → separate glint channel with its own tint; hot-spot beats placed to the
  reference's timing; left-edge column); round 3 `B-V1-visualmatch-round3.md` — **"no"** (slat-by-slat break-up,
  rims should fade in the dark, light layout at 1 s / 9 s). That was the last of the 3 rounds allowed for V1; its
  items were still fixed, because V2 shares the look (see 04). A measured fill correction followed
  (`B-V1-fill-fix.md`).
- **04 V2** — round 1 `B-V2-visualmatch-round1.md` (yes / no: big blobby hot spots, lifted plum blacks,
  tube-shaded slats); round 2 `B-V2-visualmatch-round2.md` (**yes / yes**); after the fill correction, round 3
  `B-V2-visualmatch-round3.md` (yes / **no**: rims always on, too much per-strip stagger, flat strips → glint
  threshold and knee, gamma-shaped tint, stronger bevel shading, less stagger, dimmer hot spots, softer edge
  spots); round 4 `B-V2-visualmatch-round4.md` (yes / **no**: stacked oval "pills" per slat instead of one broad
  band, rims broken into needle segments, flat black voids, many blown cores → fewer, much broader light
  ribbons, less squeeze and stagger per slat, a mid-tone sheen, continuous rims with a soft knee, softer lens
  blur, lower white clip, exposure re-balanced to the measured reference); round 5 on the final render
  `B-V2-visualmatch-round5.md` — **yes / yes** ("same concept with comparable, arguably cleaner, production
  quality"). All these fixes are shared with 03 V1, which ships from the same final code.

---

## 5. ZIP test

Each ZIP was unpacked into a fresh, empty folder, then `npm ci`, then one 4K still per composition
(`npx remotion still <id> out/f.png --frame=150 --scale=1 --gl=angle`):

| ZIP | npm ci | V1 4K still | V2 4K still | Result |
|---|---|---|---|---|
| `neon-line-chart-project.zip` | 350 packages, 8 s | 3840×2160, 7.4 s | 3840×2160, 6.8 s | **PASS** |
| `fluted-glass-project.zip` | 339 packages, 6 s | 3840×2160, 11.5 s | 3840×2160, 10.7 s | **PASS** |

Contents: `src/` (both 4K compositions + LookDev), `package.json`, `package-lock.json`, `remotion.config.ts`,
`tsconfig.json`, `public/` assets (A: Barlow font + OFL licence), `README.md`. Excluded: `node_modules`, `.git`,
`out/`, the reference clips, look-dev comparison images (they contain reference frames), agent-skill folders.

---

## 6. Render times (this machine: CPU-only, software WebGL through ANGLE/SwiftShader)

| Project | 1080p, 300 frames (measured) | 4K per frame (estimated) | 4K, 300 frames (estimated) |
|---|---|---|---|
| neon-line-chart | 3 min 08 s alone, 3 min 23 s with another render running (≈ 0.63–0.68 s/frame) | ≈ 2.85 s (28-frame sample, another render running) | ≈ 14 min |
| fluted-glass | 8 min 46 s (V2), 9 min 18 s (V1) (≈ 1.75–1.86 s/frame) | ≈ 7.9 s (28-frame sample, another render running) | ≈ 40 min |

The 4K estimate is the marginal time per frame from a sequence render at `--scale=1` (start-up excluded).

---

## 7. What could not be matched

**Both**
- The references' H.264 compression texture (blocking, mottling, softness) is not reproduced; the renders are
  clean, so measured "grain" is lower and fine detail differs.
- Stock watermark ignored (as instructed).

**A — neon-line-chart**
- Depth of field: the reference softens the far labels and grid (x 15–20); the attempt is sharp to the edge.
- Font: the reference uses a DIN-style face; Barlow (open licence) is the closest bundled font, slightly lighter.
- Arrowheads are clean filled notched chevrons; the reference's are ragged and motion-blurred.
- The red glow stays a touch more orange than the reference's deep red along the line, and the green ghost is a
  little heavier and smoother than the reference's streaky motion smear.
- A grey smoke streak along the last red segment (5–8.5 s) is suggested only by a puff at the arrowhead.
- The specular glint on the board frame and the warm/cool tint of the frame are not modelled exactly.
- The dot before the "8" x label is in the reference and is kept on purpose.

**B — fluted-glass**
- The exact layout of the drifting background light is original (not traced from the stock clip); hot-spot
  beats are placed at the reference's times and positions, but in-between moments differ, so per-moment
  brightness varies more than the 5-moment mean.
- The reference's slats bend and twist slightly and vary more in width; the attempt's are straight.
- The reference's rim lines have a slightly soft, uneven, doubled quality; the attempt's are cleaner.
- The reference's bloom spills across slat boundaries and has a brushed, streaky micro-texture; in the attempt
  each slat's light stops at its edges (refraction is computed per slat) and the surface is smooth.
- The loop seam step (0.0058 / 0.0064) is a little above the median frame step (0.0040 / 0.0043) because a hot
  spot is still fading at 9.5–10 s; the loop itself is exact (frame 300 = frame 0, pixel for pixel).
- 03 V1's last allowed visual-match round (round 3) answered "no" on an earlier render; its points were then
  addressed together with the V2 rounds (shared code), and the final V2 render was judged "yes / yes" — but
  V1 itself was not re-judged, because the three V1 rounds were used up.
