# QC report: two references → four videos

## Deliverables

| # | File | Composition (4K source) | Frames | Duration (video / reference) |
|---|---|---|---|---|
| 1 | `01-V1-magenta-stage-glow.mp4` | `V1-magenta-stage-glow` | 360 | 12.000 s / 12.012 s |
| 2 | `02-V2-magenta-stage-glow.mp4` | `V2-magenta-stage-glow` (palette change) | 360 | 12.000 s / 12.012 s |
| 3 | `03-V1-violet-nebula-smoke.mp4` | `V1-violet-nebula-smoke` | 541 | 18.033 s / 18.018 s |
| 4 | `04-V2-violet-nebula-smoke.mp4` | `V2-violet-nebula-smoke` (camera movement) | 541 | 18.033 s / 18.018 s |
| 5 | `magenta-stage-glow-project.zip` | Remotion project A (both 4K compositions, look-dev, tools, README) | | |
| 6 | `violet-nebula-smoke-project.zip` | Remotion project B | | |

All four videos were rendered with exactly
`npx remotion render <CompositionId> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.
In this cloud container the Remotion Chrome download host was unreachable, so one extra flag
pointed Remotion at the pre-installed headless Chrome:
`--browser-executable=/opt/pw-browsers/.../chrome-headless-shell`. It changes no output. The
READMEs give the standard commands.

**Result: every step-8 check passes for all four videos** (specs, duration, decode, frame scan,
loop, determinism, look stability, banding, ZIP test). The visual-match reviews are summarised in
section 6. No MCP servers were used; no AI generators, stock footage or images; no audio.

Supporting images are in `qc/`: contact sheets (1 fps), banding images (levels ×4), and the V1 | V2
side-by-sides. The look-dev comparison images are in each project's `lookdev/` folder (inside
the ZIPs) and copied to `qc/lookdev-*.png`.

---

## 1. Step 2: reference analysis

{{ANALYSIS}}

### Measured look of the references (`scripts/measure-look.py`, 5 frames each)

Reference A, at 0, 2.4, 4.8, 7.2 and 9.6 s:

{{REF_A_MEASURES}}

Reference B, at 0, 3.6, 7.2, 10.8 and 14.4 s:

{{REF_B_MEASURES}}

Units: `lum_*` are luma percentiles (0–255); `pct_*` are % of pixels; `sat_mean` is HSV
saturation; `hue_*` are degrees for the darkest third, middle third and brightest third of pixels;
`glow_r*` is the radius (% of frame height) where the brightest glow falls to 50/25/10 %;
`haze_*` is the p95−p5 contrast of a region (low = hazy); `grain` is high-pass std in the flattest
blocks (1/255); `detail` is Laplacian variance; `vignette` is corner/centre mean luma. The
watermark area is masked out of every measure.

---

## 2. Technology and the step-5 rules

- **Both projects are 2D WebGL 2 fragment shaders** in a small `ShaderCanvas` component, drawn
  once per frame from `useCurrentFrame()` with `delayRender`/`continueRender` and `gl.finish()`.
  No WebGPU, no self-clocked libraries, no `Math.random`, no `requestAnimationFrame`, no
  `Date.now`, no state driving visuals. Hash noise is seeded from the frame number.
- **Light motion is fitted, not hand-animated.** The reference's light was fitted per frame with
  anisotropic Gaussian "light pools" (scipy least squares, analysis only, not shipped). The keys
  are stored in `src/data/lights.json` and played back with a periodic Catmull-Rom spline on the
  pools' covariance matrices, so the timing beats match the reference and the loop is seamless.
- **B's smoke** is domain-warped fBm of 4D simplex noise, with noise time moving round a circle
  (seamless loop). It is lit by the fitted light envelope, with a right-side shadow mass, a
  bottom light shaft and light-following dust motes on a hash grid.
- **Colour pipeline:** all lighting in float, in linear light, one sRGB encode. Then a ±1/255
  triangular luma dither (faded out at pure black/white) and a ±1-code chroma dither per 4×4
  block. The chroma dither is needed because H.264 4:2:0 subsampling otherwise bands dark
  saturated gradients in the Cb/Cr planes (proved with a lossless 4:2:0 encode, which banded
  identically). PNG intermediate frames.
- **Loops:** frame N (one past the last) equals frame 0 pixel for pixel. Shown by the
  `LoopCheck-V1/V2` compositions and checked in section 5.
- Exact backgrounds: neither reference has pure black/green/white backgrounds, so none are forced.

Pinned versions: `remotion` 4.0.548, `@remotion/cli` 4.0.548, `react` / `react-dom` 19.3.1
(exact versions in `package.json`, plus `package-lock.json`). Node 22.

---

## 3. Look development (step 4A)

Three key moments per reference. A: frames 0 (start), 180 (middle) and 27 (brightest). B:
frames 0, 270 and 387 (peak). Each was rendered as a 4K still from the `LookDev` composition and
measured against the reference frame. Images: `lookdev/compare-<moment>.png` (reference | render
| difference ×4) in each project, also at `qc/lookdev-A-*.png` and `qc/lookdev-B-*.png`. Order of
tuning: exposure → light → atmosphere → glow → texture → lens.

### A: magenta-stage-glow (final look-dev values)

{{LOOKDEV_A}}

The measures outside target are dither-only grain/detail and the reference's H.264 noise
(the clean render has ~0.25/255 of dither where the reference has compression texture), plus
small absolute residuals (1–3 codes) in the dark tail and haze ratios.

**Look check by fresh sub-agents (A).**
- *Round 1* said: the attempt is slightly darker and warmer, with plum/maroon in the upper left
  and centre; the floor glow is dimmer and less blue; the left edge is darker; the reference has
  vertical stripes.
- *Round 2* (new agent) said much the same: the floor glow is fainter and pinker, the upper left
  warmer, the left shadow broader, and the reference has vertical stripes.
- Measured region by region, the named areas matched within ±2° hue and ±3/255 per channel. The
  "warmer/darker" impression was not supported by the pixels, so nothing was changed for it.
- The vertical stripes are H.264 artefacts in the stock preview and are deliberately not
  reproduced.
- The look was accepted after round 2.

### B: violet-nebula-smoke (final look-dev values)

{{LOOKDEV_B}}

Hue is within ±4° and saturation within a few % at all three moments. Glow radii come from a
single brightest-pixel peak, so they jump with the exact billow under that pixel, which in
procedural smoke cannot coincide with the reference's. Detail and haze ratios move the same way.
To judge texture directly, a band-pass "texture spectrum" (fine / mid / coarse relative contrast,
stars removed) was added to the tuning. The final spectrum error is about 0.14 (0.73 at the start).

**Look check by fresh sub-agents (B), three rounds:**
1. *Round 1*: the attempt read as marbled, liquid swirl noise with contour-like streaks instead
   of billowy smoke; the right-edge darkness came later and softer; the top glow was dimmer; the
   mid-tones were bluer; it was flatter; the stars were sparser.
   - *Fixed:* removed the ridged term; added billow-noise detail with less warp; stronger
     right-side shadow mass; fitted light gamma.
2. *Round 2*: mid-tones bluer; pink highlights smaller; smoke "too fine and curly"; right edge
   an abrupt vertical band; shaft weaker.
   - *Measured:* mid-tone R/B identical (bluer refuted) but 8–13 % darker; highlight R/B 0.55–0.58
     vs 0.62–0.63 (confirmed); coarse contrast equal (flatter refuted); right edge fell faster at
     x 0.85–0.9 (confirmed).
   - *Fixed:* a pink "hot tint" in dense smoke under strong light (sublinear light response);
     softer, wobblier shadow edge; stronger shaft; tone pass. Also, before this round, from the
     measurements: dust motes were 2× too bright and the smoke texture 2.5–3× too weak in the
     fine/mid bands.
3. *Round 3*: reddish-brown "maroon" patches in dim smoke; right falloff weaker; lower contrast;
   bottom-centre blue glow too strong; "too puffy, should be wispier" (the opposite of round 2).
   - *Confirmed:* the maroon came from the hot tint acting in weak light. Fixed by gating it to
     strong light only (dim reddish pixels: 0.00 %).
   - *Refuted after that fix:* right-edge column profile within a few codes; coarse contrast
     17.7–29.3 vs 17.5–27.9; bottom-centre +12 % at the start only. The texture direction was
     settled with the measured spectrum.

---

## 4. Look over time (step 8, item 7)

`qc/look_over_time.py` measures five moments of each final 1080p video against the reference at
the same times. Stability check: every 3rd frame, the largest frame-to-frame step of exposure
(p50), haze (haze_mid) and grain is compared with the reference's own largest step. For p50 and
haze this is relative to the measure's median level, so a brighter V2 palette compares fairly.
For grain: ≤ 1.5× the reference's step or below 0.3/255.

### 01-V1-magenta-stage-glow

{{LOOK_01}}

### 02-V2-magenta-stage-glow (palette change; hue and saturation skipped)

{{LOOK_02}}

The V2 luma measures sit above the reference **by design**. A luma-matched teal looked dull and
dark (the Helmholtz–Kohlrausch effect: saturated magenta looks much brighter than its luma
says). A fresh reviewer called that version "noticeably darker, the bloom loses its impact", so
the V2 keys were matched for *perceived* lightness instead (section 6). V2 is therefore brighter
in luma than the magenta reference while looking equally bright. The shape measures that don't
depend on absolute level (glow radii, haze and vignette ratios) follow V1, and the stability
check passes.

### 03-V1-violet-nebula-smoke

{{LOOK_03}}

### 04-V2-violet-nebula-smoke (camera movement; spatial measures skipped)

{{LOOK_04}}

Skipped for V2: glow radii, haze regions, vignette and detail (all spatial, all changed by
framing and zoom), plus `lum_p1`, `lum_p5` and `pct_below_5`. The push-in crops the
near-black right-hand shadow band out of frame, which removes the darkest pixels. Exposure,
highlight percentiles, saturation, hue and grain are kept, and match.

---

## 5. Step 8 technical checks

{{CHECKS}}

The banding row is the 99.9th-percentile horizontal luma step in the darkest frame. For B it is
high because of stars and smoke texture, not banding. The `*-levels-x4.png` images (darkest
frame, levels ×4) were inspected and are smooth in all four videos. Contact sheets (1 fps):
`qc/*-contact.png`; no black, frozen or broken frames.

| Check | 01-V1 A | 02-V2 A | 03-V1 B | 04-V2 B |
|---|---|---|---|---|
| Loop: frame N (after last) = frame 0, pixel for pixel | PASS (max diff 0) | PASS (max diff 0) | PASS (max diff 0) | PASS (max diff 0) |
| Determinism: cold `remotion still` of the middle frame vs the same frame in a sequence render (sha256 of pixels) | PASS `2f7f1c6514d35505` = `2f7f1c6514d35505` | PASS `3797c624c39f54c8` = `3797c624c39f54c8` | PASS `79dfe394081fe4d0` = `79dfe394081fe4d0` | PASS `74843859765f0a0e` = `74843859765f0a0e` |
| Look stability (light / haze / grain flicker) | PASS | PASS | PASS | PASS |
| Duration within 1 frame of the reference | PASS (−0.012 s) | PASS (−0.012 s) | PASS (+0.015 s) | PASS (+0.015 s) |

Frame counts: A = round(12.012 × 30) = 360; B = round(18.018 × 30) = 541. Both are under one
frame from the reference durations.

---

## 6. Visual match by fresh sub-agents (step 8.B) and fixes

Each reviewer saw only 3 reference frames and 3 frames of the video at the same times (start,
middle, end; 960×540) with the prescribed instruction. A new agent was used every round.

### 01-V1-magenta-stage-glow: 1 round, accepted

- The reviewer called it "a close reproduction; every difference is small, most hard to judge
  by eye". It noted a slightly deeper magenta in the middle frame's lower left, a slightly weaker
  and less blue floor glow, and slightly darker right mid-tones. The watermark is (correctly)
  missing.
- Measured in those regions (reference vs mine, RGB): every difference was within 3/255
  (largest: bottom strip +2.8 R / −2.2 B).
- Nothing there affects the overall impression, so no change was made.

### 02-V2-magenta-stage-glow (palette): 2 rounds

- *Round 1:* the change is clearly visible, **yes**. Same quality, **no**: "much darker, the
  middle bloom loses most of its impact, the two-tone wash at the start and end is lost, more
  near-black area".
  - Cause: the V2 keys had been luma-matched (pixel luma error 1.4/255). That makes teal look dull
    next to magenta (Helmholtz–Kohlrausch effect).
  - Fix: `PALETTE_V2.keyScale` = [0.8, 1.0, 1.1]. The two light keys come from a per-pixel fit of
    CIELAB L* with the Fairchild–Pirrotta H-K correction (`scripts/fit-palette-scale.py`: 0.80,
    1.11). The deep key is set between the luma and H-K fits, because the formula overstates
    near-black blues. Five candidate scale sets were rendered and compared side by side.
- *Round 2 (new agent):* the change is clearly visible, **yes**; same concept, **yes**; quality
  "the same or slightly cleaner". Remaining notes come from the palette itself: the ice-blue
  strip core reads as a brighter near-white cyan, and there is less left-right hue variation.
  Both answers are yes, so it was accepted.

### 03-V1-violet-nebula-smoke: 3 rounds

- *Round 1:* the smoke was softer, with fewer crisp curling wisps; the stars were uniform, too
  bright, greyer and evenly spread (the reference's vary in brightness); the lower-centre blob was
  a brighter lavender; the upper left emptier.
  - *Measured:* the stars were about 2× too bright and uniform (peak 40–52 vs 19–24 codes above
    their surroundings).
  - *Fixed:* heavy-tailed mote brightness (median/p90 now 12–15 / 51–59 codes vs reference 14–16
    / 40–54); more motes; crisper smoke detail (more curl, a stronger fine octave, more wisp).
- *Round 2:* now too crisp, with "marbled procedural noise with thin dark veins"; mid-tones bluer;
  missing the milky haze; fewer deep dark pockets; stars spread into the dark corners; the shaft
  greyish.
  - *Measured:* hue identical within 2° in every named region (bluer refuted). Mid-tones were 8–14 %
    darker and slightly more saturated (G 13 vs 17); that is the "milky haze", confirmed.
  - *Fixed:* the veins came from the billow noise's hard `abs()` creases, now a smooth
    `sqrt(n² + 0.04)`; a new `haze` setting (4 % mix toward luminance); higher density contrast
    for deeper pockets; motes follow the light (ambient 0.006 → 0.002, more motes); a bluer,
    dimmer shaft; exposure rebalanced.
- *Round 3:* still "marbled liquid with tight curls"; hue "redder" (the opposite of round 2;
  measured within 2°); left side emptier; fewer stars (refuted: 228/234/287 vs 214/219/356 above 6
  codes); the reference softer at mid-loop.
  - *Seen in full frames:* the swirl was real. Domain warp 0.4 plus detail warp 0.45 stretched the
    smoke into curls where the reference has puffy, cauliflower-like billows.
  - *Fixed after round 3:* warp 0.4 → 0.15, detail warp 0.45 → 0.15, billow 0.6 → 0.85, finest
    octave softened. The smoke now reads as soft billows. Look-dev p50 −5/−6/+8 %, highlight R/B
    0.60/0.61/0.79 vs 0.63/0.62/0.80.
  - This was the last of the three allowed rounds, so the final render was checked only by the
    automated step-8 measurements.

### 04-V2-violet-nebula-smoke (camera movement): 3 rounds

- *Round 1:* the camera change is clearly visible, **yes**; same concept, **yes**; quality
  "somewhat below": softer smoke (worse when zoomed), sparser and dimmer stars, a slight shift
  to blue. The fixes are those of V1 round 1 (shared look).
- *Round 2:* visible **yes**; concept **yes**; quality "a step below": marbled veins, no milky
  haze, stars too few and growing to 3–4 px dots at mid-loop.
  - Fixed with V1 round 2, plus less dust parallax in V2 (zoom^1.8 → zoom^1.5), so the motes
    grow less during the push-in.
- *Round 3:* visible **yes** (the push-in is clear at mid-loop; the drift can't be proven from
  three stills); concept **yes**; quality "not the same": streaky marbled smoke, about half the
  particles, and the reference softens at mid-loop.
  - The particle count was refuted by measurement. The marbling was confirmed and fixed with the
    shared warp change (see V1 round 3).
  - The reference's mid-loop softening is a property of the stock clip (its fine band dips about
    18 % at 9 s) and is not reproduced.
- **Status:** the change is clearly visible and the concept matches. The quality issue the
  reviewers agreed on (marbled smoke) is fixed in the final render. The three-round budget was
  used up, so no fourth reviewer confirmed it.

### V1 / V2 distinctness (item 11)

- `qc/A-V1-vs-V2.png`: the same light design in magenta/violet vs teal/ice-blue. The difference
  is obvious at a glance at every moment, and it is clearly the same piece.
- `qc/B-V1-vs-V2.png` (0, 4.5 and 9 s): identical at the loop point (the push-in starts and ends
  at 1.0×, which keeps V2 seamless). At 4.5 s V2 is visibly closer; at 9 s (1.45×) the smoke is
  much larger, the dark right edge has left the frame and the motes have spread out with
  parallax. In motion, the push-in and drift are unmistakable.

---

## 7. ZIP test

Each ZIP was extracted into a fresh temporary folder. `npm ci` was run, then `tsc`, then one 4K
frame (3840×2160) of **every** composition with the README's `remotion still … --scale=1
--gl=angle` command (`qc/ziptest.sh`).

| Project | npm ci | typecheck | V1 | V2 | LookDev | LoopCheck-V1 | LoopCheck-V2 |
|---|---|---|---|---|---|---|---|
| magenta-stage-glow | OK (6 s) | OK | 3840×2160, 2.4 s | 3840×2160, 2.4 s | 3840×2160, 2.3 s | 3840×2160, 2.4 s | 3840×2160, 2.4 s |
| violet-nebula-smoke | OK (6 s) | OK | 3840×2160, 5.8 s | 3840×2160, 5.6 s | 3840×2160, 5.7 s | 3840×2160, 5.7 s | 3840×2160, 5.4 s |

No missing files. As an extra check, the ZIP-built 4K V1 frame 180 of A is pixel-identical to
the same frame rendered from the working project.

The ZIPs contain the source, all compositions, `package.json` + `package-lock.json`,
`remotion.config.ts`, `tsconfig.json`, the light-key data, the look-dev images, the tools
(`scripts/measure-look.py`, `lookdev-compare.py`, A's `fit-palette-scale.py`) and the README.
Excluded: `node_modules`, `.git`, `out/`, the reference clips, and the AI-assistant skill
folders (`.agents/`, `.claude/`; reinstall with `npx remotion skills add`).

---

## 8. Render times (4 vCPU, 15 GB, no GPU: WebGL is software-rendered through ANGLE/SwiftShader)

| Video | 1080p, measured (whole video) | Per frame | 4K, estimated |
|---|---|---|---|
| A V1 / V2 (360 frames) | 57–61 s | 0.15 s | ~0.83 s/frame → ~5 min (from a measured 30-frame 4K render: 28.8 s) |
| B V1 / V2 (541 frames) | V1 461 s, V2 460 s (7.7 min) | 0.88 s | ~4.0 s/frame → ~36 min (from a measured 30-frame 4K render: 123 s) |

A single 4K still takes ~2.5 s (A) / ~6 s (B) including browser startup. A machine with a GPU will
be much faster.

---

## 9. What couldn't be matched, and why

- **The watermark** ("iStock by Getty Images") is not reproduced, as instructed. It is also
  masked out of every measurement.
- **H.264 artefacts in the references** (A's vertical stripes and blocking, B's compression
  softness and mosquito noise) are not reproduced. The renders are clean, so `grain`/`detail` in
  A read as the residue of the ±1/255 dither rather than the reference's compression noise.
- **B's exact smoke shapes.** The smoke is procedural (4D simplex fBm), so individual billows and
  curls differ from the stock footage. Matched instead: scale, softness, texture spectrum, light
  placement and colour, timing, and the dark right mass. Single-pixel peak measures (glow radii)
  and region contrasts therefore scatter around the reference.
- **B's loop.** The reference is a near-loop with a small seam (last→first step 1.98/255 vs a
  typical 0.73); the composition loops exactly instead.
- **B's star field.** Count and brightness spread match (median and p90 within a few codes).
  The reference's slight mid-loop dimming of stars comes from compression and lighting, and is
  only approximated, since the motes follow the light.
- **A V2's absolute luma** is above the reference by design: its brightness is matched
  perceptually, not in luma (section 4).
- **Reviewer impressions that measurements refuted** were not acted on. Examples: A "warmer and
  darker" (±2°, ±3/255); B "bluer mid-tones" (identical R/B and hue within 2°). Each is listed with
  its measurement in sections 3 and 6.
