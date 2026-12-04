# QC report: two references → four Remotion videos

| # | File | Project / composition | Size / fps / frames | Version |
|---|---|---|---|---|
| 01 | `01-V1-hud-globe.mp4` | `hud-globe` / `V1-hud-globe` | 1920×1080 H.264 yuv420p, 30/1, 511 frames (17.033 s; ref 17.04 s) | V1: match the reference |
| 02 | `02-V2-hud-globe.mp4` | `hud-globe` / `V2-hud-globe` | same | V2: **palette** (mint → amber) |
| 03 | `03-V1-growth-bars.mp4` | `growth-bars` / `V1-growth-bars` | 1920×1080 H.264 yuv420p, 30/1, 600 frames (20.000 s; ref 20.00 s) | V1: match the reference |
| 04 | `04-V2-growth-bars.mp4` | `growth-bars` / `V2-growth-bars` | same | V2: **camera move** (2.5D dolly-in with parallax) |
| — | `hud-globe-project.zip`, `growth-bars-project.zip` | Source, with both 4K (3840×2160) compositions each | | |

In the git branch, the two hud-globe MP4s (113 MB and 110 MB) are stored as two parts each in `split/`, because GitHub refuses files over 100 MB and Git LFS was blocked from the build machine. Join them with `cat` as described in `split/README.md` (SHA-256 checksums are given there).

Every composition is 3840×2160 at 30 fps. The finals were rendered with:

```
npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p --browser-executable=/opt/pw-browsers/chromium_headless_shell
```

`--browser-executable` was added because this machine cannot download Remotion's own headless browser. It changes nothing in the output.

Reference A is `hud-globe`, a green holographic Earth with a financial HUD. Reference B is `growth-bars`, glowing bars with an arrow over a dotted world map.

---

## 1. Analysis (step 2)

The full analysis is in [`analysis.md`](analysis.md). In summary:

| | A: `hud-globe` | B: `growth-bars` |
|---|---|---|
| Duration → frames | 17.04 s → **511** (17.033 s, −0.2 frames) | 20.00 s → **600** |
| 2D / 3D | 3D globe + 2D screen-space HUD | 2D (zero camera motion; the map layer slowly recedes and returns) |
| Loops? | No: it builds in, then holds and runs | No: it builds in, then holds |
| What it shows | A glassy green Earth spinning west at ≈ 16.5–18°/s. A mint financial HUD (chart, price ladder, tabs, tables, donuts, progress, step chevrons, connectors) builds in over 0.5–3.6 s, then drifts right and pushes in slightly. | Eight cyan bars rise in sequence (0.40–1.46 s), light up, and get star nodes and a zig-zag dashed connector. An arrow sweeps up from 1.6 to 2.2 s over a dotted world map, then everything holds and twinkles. |
| Key colours | HUD #3cbc81 (peaks #7dffc8); background corners #031516 → #01090e; land #1d6431–#4fe08a; ocean #134133 | Bars #40e2f3 → #0a1a3e; outlines #f4ffff / #bdf2ff; background #031d36 / #0e4e88; arrow #f2ffff / #47c9ff |
| Light | Key light from the upper left, mint Fresnel rim, cool lower-right fill, heavy vignette | Top-centre blue wash, a floor light streak, soft cyan bloom |
| Texture | Compression-like grain, soft image, lifted black floor | Nearly clean and soft; glitter particles in the bars |
| Technology | Imperative three.js 0.178 + custom GLSL; Canvas 2D HUD texture; pmndrs postprocessing 6.39.6 (half-float) | Canvas 2D scene + custom WebGL 2 compositor (RGBA16F bloom pyramid, dither) |
| V2 | **Palette**: the HUD is locked to the screen, so moving the camera would tear the design apart | **Camera move**: the reference is locked off and flat, so a slow parallax push adds depth without changing the design |

Assumptions:
- The stock-footage watermark in both references is not part of the design and was ignored.
- The HUD text is generic currency codes and invented numbers. The map uses public-domain Natural Earth data.
- There is no audio.

---

## 2. Look development (step 4A)

`scripts/measure-look.py` measures each frame:
- luminance percentiles;
- the percentage of pixels above 90 % and below 5 %;
- saturation;
- circular hue of the shadows, mids and highlights;
- glow fall-off radii around the brightest point;
- contrast by thirds and near/far ("haze");
- grain (high-pass σ in the flattest block);
- Laplacian detail;
- vignette (corner/centre ratio).

`scripts/look-table.py` compares those measures with the reference and checks each one against ±10 % (hue ±10°). A small absolute floor stops near-zero values from failing on percentages alone.

The settings were tuned in this order: exposure → light → atmosphere → bloom → texture → lens. Every setting lives in `src/look.ts`.

### Look tables at the end of look-dev (`LookDev-*` stills vs reference)

| Project | Moments | Measures within target |
|---|---|---|
| growth-bars | 1.2 s, 2.3 s, 10 s | **58 / 66** |
| hud-globe | 0.5 s, 4 s, 12 s | **44 / 66** |

Full tables: [`lookdev/look-table-growth-bars.md`](lookdev/look-table-growth-bars.md), [`lookdev/look-table-hud-globe.md`](lookdev/look-table-hud-globe.md).

Each comparison image shows reference | this build | difference ×2:
- growth-bars: [`compare-growth-bars-1.2s.png`](lookdev/compare-growth-bars-1.2s.png), [`compare-growth-bars-2.3s.png`](lookdev/compare-growth-bars-2.3s.png), [`compare-growth-bars-10.0s.png`](lookdev/compare-growth-bars-10.0s.png)
- hud-globe: [`compare-hud-globe-0.5s.png`](lookdev/compare-hud-globe-0.5s.png), [`compare-hud-globe-4s.png`](lookdev/compare-hud-globe-4s.png), [`compare-hud-globe-12s.png`](lookdev/compare-hud-globe-12s.png)

### Look check by fresh sub-agents (3 rounds per project, with the given instruction)

**growth-bars**
- **Round 1.** Notes: the map needs haze; starbursts on the nodes; whiter outlines; a softer, bluer arrow; grain; a visible grid.
  Fixed: map opacity and depth fade, node star-glows, outline colours, a blurred arrow halo, grain, grid opacity.
- **Round 2.** Notes: bigger cyan node blooms; a dimmer, softer map; a bluer arrow; denser sparkle; a wider floor pool; a stronger vignette; more royal blue.
  All applied.
- **Round 3.** Notes: soft blooms rather than white points; the arrow's "banded ribbon" should go; coarser glitter with teal-navy bar bottoms; bloom on the outlines; softness; a broad floor pool; a stronger vignette.
  All applied. The arrow halo became `ctx.filter`-blurred ribbons, and a lens-softness pass was added.

**hud-globe**
- **Round 1.** Notes:
  - split tone: navy shadows against yellow-lime highlights;
  - the nebula and stars were missing, and the background was flat;
  - the key light from the upper left was too weak, and the halo was uniform;
  - no glow on the HUD;
  - too sharp, with a "screen-door" lattice of dots;
  - the globe looked opaque, not glassy.

  Fixed:
  - sparse stars, so there is no lattice;
  - blue-violet nebula banks at the upper right, plus dust;
  - a steeper terminator and a cool inner glow on the dark side;
  - lime highlights on the land;
  - lower bloom threshold, and lens softness raised to 0.45;
  - an integer-hash value-noise grain, which removed the lattice that the old `fract` hash produced.
- **Round 2.** Notes: background still too lifted and green; rim and halo should hug the lit upper-left limb; land too cream; HUD flat; too grainy and sharp.
  Fixed:
  - the rim and halo are now biased toward the key light;
  - mint/lime land highlights;
  - grain lowered;
  - softness 0.6 (later back to 0.45);
  - bloom threshold 0.26.
- **Round 3.** Notes: blacks still lifted and greenish; stronger directional falloff wanted; frosted haze over the globe; too much grain; vignette weak.
  Fixed: inner haze 0.3 → 0.1, grain 0.024 → 0.016, key light 1.25, and a bluer background.

  The sub-agents and the measurements disagreed about the darks:
  - The sub-agents asked for deeper, bluer navy blacks.
  - `measure-look` shows the reference's blacks are actually lifted: p1 ≈ 0.032, and fewer than 15–21 % of pixels fall below 5 %. Its shadow hue is ≈ 198° (teal-blue).

  I kept the measured black level, which the ±10 % rule targets, and moved the shadow hue only as far as the ±10° band allowed. Following the sub-agents' advice fully pushed `pct_below_5` to +100 % and `hue_shadows` to +12°.

---

## 3. Animation and visual checks (steps 4B and 8)

Each final was checked by a new sub-agent each round. It saw only 3 reference frames and 3 frames of the render at the same times, plus the given instruction; the V2 checks also got the clause asking it to ignore the change. Frames used: growth-bars at 1.0 / 10.0 / 19.5 s, hud-globe at 1.0 / 8.5 / 16.5 s.

Each round's notes are condensed below, with what was changed in response. The full instruction text is in the task brief; each sub-agent was new and saw only the six frames.

**03-V1-growth-bars**

| Round | Main notes (most important first) | Fixed |
|---|---|---|
| 1 | The map does not recede and return. The bars light up too early. The dashed line should zig-zag and have a faint copy above it. The arrow sits too low and has no soft tail. | All four: the map scales between 1.0 and 0.72 about an anchor; each bar lights up after it starts rising; the zig-zag path and a ghost copy were added; the arrow was raised and given a blurred tail band. |
| 2 | Brightness should build from left to right. Outlines should be thicker and glow more. Glow points should be compact. The dash should be whiter and thicker and reach only lit bars. Grid and labels too faint. Map too coarse and big. | All applied: fill opacity grows with bar height; a 2-layer outline glow; compact glow points; dash style; grid 0.2 and labels 0.5; finer, smaller map. |
| 3 | The map is still too bright, sharp and flat (the reference's is soft, hazy and tilted). Large soft flares are missing. Particles are too white and even. Short bars get an "activated" border at 1 s. The arrowhead is too flat. The floor glow is too narrow. | Map opacity 1.15 → 0.85, depth blur 0.7 → 1.4 px, a smaller box with a stronger perspective squeeze, and the breath to 0.72×. Flares R 74–98 px, 19 px under the bar top. Particles bluer and thinning toward the top. Outline brightness now scales with bar height, not an on/off state. Steeper arrowhead. Floor streak 40 % wider. Bars light 0.1 s after they start. Checked against the reference on side-by-side stills at 1 s and 10 s (`lookdev/` and the contact sheet). |

**04-V2-growth-bars** (camera-move clause)

| Round | Is the change clearly visible? | Same concept and quality otherwise? | Notes |
|---|---|---|---|
| 1 | Yes | Yes: "same concept, similar or slightly higher production quality" | Brighter and sharper than the reference; missing depth-of-field blur, zig-zag dash and flare points. These were V1 issues and were fixed in V1, which V2 shares. |
| 2 | Yes: "framing matches at 1 s, ≈1.15× at 10 s, ≈1.6× at 19.5 s on the right" | Yes: "same concept at comparable quality" | Same V1-level differences. |
| 3 | Yes | Yes: "same concept… polish comparable" | Every remaining difference listed (map treatment, particles, flares) is shared with V1 and was fixed in V1's round 3. |

Round 3 was the last allowed round, so the round-3 fixes were checked with `measure-look` and side-by-side stills, not by a fourth sub-agent. The same applies to hud-globe V1.

**01-V1-hud-globe**

| Round | Main notes (most important first) | Fixed |
|---|---|---|
| 1–2 | (Notes from both rounds, combined.) Progress and step timings are wrong (the reference reaches 69 % and its steps stay lit). The donut style differs. The globe should be glassy, with HUD lines visible through it. The HUD has no glow. Build-in wireframes are missing. Spin and tilt are off. Stars are missing. | Progress eases to 69 % and then creeps; the steps light in sequence and stay lit; the ladder highlight is fixed on 8200; the globe turns glassy from 3 s to 7 s; a mipmap glow was added on the HUD; wireframe panel outlines, a guide line and a marker arrive at 0.45 s and fade by 3.2 s; the view latitude and spin were changed; sparse stars were added. |
| 3 | The background is too dark and flat: the blue-violet nebula is missing. Continents are yellow-olive and the ocean is near black. The globe is too opaque. The rim and halo are even all round. The spin is off by 30–40° at 16.5 s. The HUD lines are too thick. The donuts are pale rings. The stars look like sensor noise. | Bluer background and nebula (strength 1.4, colours #22485e/#2e3f62). Emerald land #3daa52 and mid teal ocean #0d3a3e. Globe opacity 0.45 → 0.32 once built. Fully key-biased rim, halo 0.22 → 0.14. Spin −18 → −16.2°/s, so Asia/India faces the camera at 16.5 s as in the reference. Line width 1.5 → 1.15. Segmented, saturated donuts. Star density kept low. The final black level, vignette and softness were then re-balanced with `measure-look` (see below). |

**02-V2-hud-globe** (palette clause)

| Round | Is the change clearly visible? | Same concept and quality otherwise? | Notes | Fixed |
|---|---|---|---|---|
| 1 | Yes: "very clear: green/teal → amber/gold" | **No.** Same concept, layout and timing, but "the quality is not the same" | V2 is darker overall, close to black with crushed corners. The shadow side of the globe goes black-red. The stars are lost in the grain. The glow is weaker. Several notes (photographic continents, glassiness, chart panels) repeat V1's differences from the reference. | **V2-specific cause found by measuring V1 against V2:** V2's mean luminance was 12–15 % lower, and 30 % of its pixels were below 5 % against 21 % for V1. The HSL hue swap keeps HSL lightness, not luminance. The mapping now matches each colour's linear-light luminance to V1's, and the shadow hue moved from 14° to 22°, so it is less red. After the fix, V1 and V2 stills measure a mean of 0.126 and 0.130, with 16.8 % and 16.9 % of pixels below 5 %. |
| 2 | Yes | **No.** Same concept and timing; quality differs | The background is "close to black brown, almost empty". The rest (opaque globe, procedural land, weaker glow, single chart panel) are V1-level differences. | Warm browns look darker than navies of the same luminance, so the V2 background, nebula and oceans get a ×1.35 luminance lift (`AMBER_DARK_LIFT`). |
| 3 | Yes | **"Close but not equal in quality."** "Darkness is similar, near black, in both." | What is left: globe glassiness and rim glow, the missing distinct starfield, the procedural land texture, and the chart-panel layout. Every one of these is also in V1's round-3 notes against the reference, so they are V1 limits, not effects of the palette. | No 4th round was allowed. Where this falls short is listed in section 7. |

**Result:** the palette change is clearly visible in all three rounds. The second answer moved from "not the same quality" to "close but not equal". **It never became a clear yes, so the V2 requirement is only partly met.** What remains is the same set of gaps V1 has against the reference: globe glassiness, a starfield and photographic continents. Closing those would mean changing V1 as well.


---

## 4. Technical checks (step 8)

| File | Specs (ffprobe) | Duration | Full decode | Frame scan | Contact sheet | Determinism | Banding plateau fraction (proxy) | Look over time (5 frames) |
|---|---|---|---|---|---|---|---|---|
| `01-V1-hud-globe.mp4` | pass: 1920×1080 h264 yuv420p 30/1, 511 frames, 0 audio | pass: 17.033 s (expected 17.033) | pass | pass: 0 black, 0 blank, 0 freezes, 0 flicker (max mean-luma step 0.0024) | [sheet](qc/01-V1-hud-globe-sheet.png) | pass: frame 255 cold = warm, maxdiff 0 | 1.7s 0.00, 8.5s 0.00, 15.3s 0.00 ([levels×4](qc/01-V1-hud-globe-levels4-8.5s.png)) | 60/110 |
| `02-V2-hud-globe.mp4` | pass: 1920×1080 h264 yuv420p 30/1, 511 frames, 0 audio | pass: 17.033 s (expected 17.033) | pass | pass: 0 black, 0 blank, 0 freezes, 0 flicker (max mean-luma step 0.0026) | [sheet](qc/02-V2-hud-globe-sheet.png) | pass: frame 255 cold = warm, maxdiff 0 | 1.7s 0.00, 8.5s 0.00, 15.3s 0.00 ([levels×4](qc/02-V2-hud-globe-levels4-8.5s.png)) | 37/110 |
| `03-V1-growth-bars.mp4` | pass: 1920×1080 h264 yuv420p 30/1, 600 frames, 0 audio | pass: 20.000 s (expected 20.000) | pass | pass: 0 black, 0 blank, 0 freezes, 0 flicker (max mean-luma step 0.0037) | [sheet](qc/03-V1-growth-bars-sheet.png) | pass: frame 300 cold = warm, maxdiff 0 | 2.0s 0.14, 10.0s 0.11, 18.0s 0.12 ([levels×4](qc/03-V1-growth-bars-levels4-10.0s.png)) | 81/110 |
| `04-V2-growth-bars.mp4` | pass: 1920×1080 h264 yuv420p 30/1, 600 frames, 0 audio | pass: 20.000 s (expected 20.000) | pass | pass: 0 black, 0 blank, 0 freezes, 0 flicker (max mean-luma step 0.0037) | [sheet](qc/04-V2-growth-bars-sheet.png) | pass: frame 300 cold = warm, maxdiff 0 | 2.0s 0.14, 10.0s 0.10, 18.0s 0.11 ([levels×4](qc/04-V2-growth-bars-levels4-10.0s.png)) | 80/110 |

Loop check: not applicable (neither reference loops).

All four finals pass. One check failed along the way and was fixed:
- **growth-bars determinism**, first attempt on the round-3 code: the cold and warm frames differed (maxdiff 102) along the dashed lines and at the feet of the bar outlines.
- Cause: the arrow pass sets `lineCap = "round"` and never reset it. In a continuous render it leaked into the next frame's dashes and outlines; a cold still did not have it.
- Fix: `drawScene` now resets every 2D context setting at the start of each frame. After that, the second attempt gave identical frames (maxdiff 0) for V1 and V2. The growth-bars finals were then re-rendered.

Notes:
- **Frame scan.** Every one of the 511 or 600 frames was decoded as a 480×270 luma proxy. Checks:
  - black frames: mean below 1 %;
  - blank frames: σ below 0.4 %;
  - freezes: 3 or more identical frames;
  - flicker: an opposite-signed jump of more than 2 % mean luma in consecutive frames.

  The contact sheets (1 fps) are `qc/<file>-sheet.png`.
- **Loop check.** Not applicable: neither reference loops. Both build in and then hold.
- **Determinism.** `scripts/determinism.sh` renders the middle frame twice:
  - **cold:** a fresh `remotion still` process;
  - **warm:** the last frame of a 30-frame sequence rendered in one tab with concurrency 1, so caches, the WebGL context and pooled state are all warm.

  It then compares the decoded RGBA bytes. The warm PNG sequence stands in for "the same frame in the full render": the delivered MP4 is lossy H.264, so it cannot be compared byte for byte, but it is produced by exactly the same continuous, warm render path.

  Both projects draw only from `useCurrentFrame()`:
  - randomness comes from seeded `mulberry32` and `@remotion/noise`;
  - there is no `Math.random`, `Date.now`, requestAnimationFrame or R3F `useFrame`;
  - the postprocessing effects get a fixed delta (`composer.render(0)`);
  - fonts and map data are held behind `delayRender`.
- **Banding.** The plateau fraction is 0 for hud-globe and 0.10–0.14 for growth-bars. The growth-bars figure is not visible banding: H.264 at CRF 16 smooths the ±1/255 dither out of the large, slow navy gradient, so smooth regions end in single-code steps. The levels ×4 images show no contour lines.

  Each project renders to half-float targets (growth-bars uses RGBA16F, hud-globe uses `HalfFloatType`) and adds a triangular ±1/255 dither in the last pass. Frames boosted to levels ×4 are in `qc/*-levels4-*.png`; they show no visible contour steps. The plateau fraction in the table is an automated proxy: the share of smooth runs of 24 px or more that end in a 1-code step.
- **Pure backgrounds.** Neither design has a pure black, green or white background: both are graded gradients. The "stay exact" rule therefore does not apply. The only flat colour is the hud-globe lifted black floor (#040708), which is intentional, as measured on the reference.

### Look over time: each final vs the reference, 5 frames

Measured with `measure-look` on 5 frames of each final (H.264, scaled to the reference width), against the reference at the same times. Full tables are in `qc/look-final-*.md`.

| File | Times (s) | Within ±10 % (hue ±10°) | Main misses |
|---|---|---|---|
| `03-V1-growth-bars` | 1.0, 2.3, 6.0, 12.0, 19.0 | **81 / 110** | Fine detail (Laplacian) is −35 to −60 %: the reference has more compression noise and halftone dots. `lum_p95` is −10 to −14 % after 6 s (the brightest bar tops are a bit dimmer). `pct_below_5` reads −100 %, but the reference has only 0.004 % of pixels below 5 %, so this is a near-zero artefact. |
| `04-V2-growth-bars` | same | **80 / 110** | Same as V1, plus framing measures (vignette, contrast by thirds), which change on purpose with the camera move. |
| `01-V1-hud-globe` | 0.5, 4.0, 8.0, 12.0, 16.5 | **60 / 110** | The dark tail is heavier (`pct_below_5` +37 to +50 %; the median is within ±10 % at 3 of 5 times). Detail is −48 to −62 % (the reference's photographic continents and compression noise). Contrast by thirds and the glow radii, which are unstable on this reference, as noted in section 7. |
| `02-V2-hud-globe` | same | 37 / 110 | Not a target: the palette is changed on purpose, so the hue and saturation measures differ by design. The luminance structure matches V1, because the palette swap keeps each colour's luminance. |

The look-dev stills (section 2) were tuned against single frames. Over time and after H.264 encoding, the hud-globe dark tail and detail drift furthest. One more re-balance (background, vignette, softness) was done with stills between the last two renders (`pct_below_5` within ±7 % on stills). The encoded video still lands darker than the stills.

### V1 / V2 distinctness

`scripts/distinct.py` grabs V1 and V2 at the same times. It reports the mean absolute difference, the share of changed pixels (> 8/255) and the circular mean hue of the saturated pixels.

| Project | Time | Mean abs diff | Changed pixels | Hue V1 → V2 |
|---|---|---|---|---|
| growth-bars (camera move) | 1.0 s | 0.000 | 0 % | 208° → 208° (the move starts at 2.4 s, so the build-in is identical) |
| | 10.0 s | 0.077 | 48 % | 207° → 207° |
| | 19.5 s | 0.095 | 55 % | 207° → 207° (≈ 1.35× push, parallax) |
| hud-globe (palette) | 1.0 s | 0.082 | 99 % | 181° → 30° |
| | 8.5 s | 0.088 | 99 % | 174° → 32° |
| | 16.5 s | 0.090 | 98 % | 172° → 32° |

Side-by-side images: [`qc/distinct-growth-bars.png`](qc/distinct-growth-bars.png), [`qc/distinct-hud-globe.png`](qc/distinct-hud-globe.png). In growth-bars only the framing changes and the hue stays the same; in hud-globe only the hue changes and every position matches.

---

## 5. ZIP test (step 8)

`scripts/package-and-test.sh <short> <frame>` does the following:
1. It zips the project folder: source, `package.json`, `package-lock.json`, `remotion.config.ts`, `tsconfig.json`, `public/` (fonts), the look-dev `scripts/`, the README, and the installed Remotion and three.js skills. It excludes `node_modules`, `.git`, `out/`, caches and any video files. The references are not in the project folders.
2. It unzips into a new temporary folder and runs `npm ci`.
3. It renders one frame of each composition at full 4K (`--scale=1`) and checks the PNG size.

| ZIP | Size / files | `npm ci` | V1 4K frame | V2 4K frame |
|---|---|---|---|---|
| `growth-bars-project.zip` | 564 KB, 451 entries | ok | frame 300, 3840×2160 ✔ | frame 300, 3840×2160 ✔ |
| `hud-globe-project.zip` | 700 KB, 492 entries | ok | frame 255, 3840×2160 ✔ | frame 255, 3840×2160 ✔ |

Previews of the 4K frames, downscaled: `qc/ziptest-*-4k-*-preview.jpg`. A `unzip -l` check found no `node_modules`, `out/` or video files in either ZIP. The ZIP tests ran on the final source.

---

## 6. Render times

Wall-clock time of the final renders: 4-core cloud container, software WebGL (SwiftShader through ANGLE), `--scale=0.5`, including bundling and encoding.

| File | Frames | Total | Per frame (1080p, measured) | 4K (`--scale=1`), estimated |
|---|---|---|---|---|
| `01-V1-hud-globe.mp4` | 511 | 582 s | 1.14 s (0.9 s on an idle machine) | ≈ 3.5–4.5 s per frame, ≈ 30–38 min |
| `02-V2-hud-globe.mp4` | pass: 1920×1080 h264 yuv420p 30/1, 511 frames, 0 audio | pass: 17.033 s (expected 17.033) | pass | pass: 0 black, 0 blank, 0 freezes, 0 flicker (max mean-luma step 0.0026) | [sheet](qc/02-V2-hud-globe-sheet.png) | pass: frame 255 cold = warm, maxdiff 0 | 1.7s 0.00, 8.5s 0.00, 15.3s 0.00 ([levels×4](qc/02-V2-hud-globe-levels4-8.5s.png)) | 37/110 |
| `03-V1-growth-bars.mp4` | 600 | 175 s | 0.29 s | ≈ 1.0–1.2 s per frame, ≈ 10–12 min |
| `04-V2-growth-bars.mp4` | 600 | 169 s | 0.28 s | same |

The 4K figures are estimates: about 4× the pixels, and the work per frame scales with area. They are not measured renders. A single 4K still took 4.2–4.4 s for growth-bars and 8.0–8.4 s for hud-globe, including bundling and browser start, in the ZIP test. A machine with a real GPU is much faster. Some of the hud-globe renders shared the CPU with QC jobs, which explains 582 s here against 463 s on an idle machine.

---

## 7. What could not be matched (and why)

Things that are still different from the references, and why:

**growth-bars**
- **3D map flyover.** In the reference the map is a tilted 3D plane that the camera flies over: it warps at the start, recedes to a small patch around 10 s and spreads out again. The build approximates this in 2D with a perspective squeeze, a tilt and bend, and a slow scale "breath" about an anchor. The warp is gentler than the reference's.
- **Map dots.** The reference's dots are an irregular halftone that was probably made from a photo. Here they are a regular grid of dots on Natural Earth land, blurred for depth of field. That reads as "dotted world map", but the dots are more regular.
- **Softness.** The reference is a small (898 px wide), heavily compressed preview, so it is softer everywhere. The build is a bit crisper even after the lens-softness pass, because blurring more made the bars and the text look smeared.
- **Watermark.** The stock watermark across the middle of the reference was ignored on purpose.

**hud-globe**
- **Continent texture.** The reference globe uses a photographic Earth texture. The build uses a procedural land mask with fBm terrain (no imagery allowed), so the land is smoother and more graphic.
- **Layer order.** In the reference some HUD panels pass behind the globe. Here the HUD is one screen-space layer over the globe, with the globe showing through where it is glassy.
- **Mid-clip HUD rebuild.** Around 9–10 s the reference re-lays some panels. The build keeps one layout and drifts and pushes in, as described in the analysis.
- **Dark levels.** The look-check sub-agents asked for deeper navy blacks. The measurements show the reference's blacks are lifted and teal (p1 ≈ 0.032). The build follows the measurements (see section 2).
- **hud-globe V2, second check answer.** After three rounds the V2 check still answered "close but not equal" rather than yes. The V2-specific problem (V2 darker than V1) was fixed. The rest is listed above under V1.
- **Glow radii.** `measure-look`'s glow fall-off radius is unstable on this reference: the brightest point jumps between the HUD and the globe rim from frame to frame. So the glow measures are reported, but they cannot be trusted.

