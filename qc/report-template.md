# QC report: two references → four videos

Deliverables (in `deliverables/`):

| File | Composition | Project |
|---|---|---|
| `01-V1-ribbed-curtain.mp4` | `V1-ribbed-curtain`: match the reference | `ribbed-curtain-project.zip` |
| `02-V2-ribbed-curtain.mp4` | `V2-ribbed-curtain`: **palette** change (ember/coral) | `ribbed-curtain-project.zip` |
| `03-V1-neon-tubes.mp4` | `V1-neon-tubes`: match the reference | `neon-tubes-project.zip` |
| `04-V2-neon-tubes.mp4` | `V2-neon-tubes`: **camera movement** change (orbit, rise, push-in) | `neon-tubes-project.zip` |

All four files are 1920×1080 H.264 yuv420p, 30 fps, 301 frames (10.03 s), with no audio. They are rendered
from 3840×2160 compositions with
`npx remotion render <Id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`,
plus `--browser-executable` pointing at the pre-installed Chromium headless shell. This container cannot
download Remotion's own browser.

Short names chosen: Reference A → **ribbed-curtain**, Reference B → **neon-tubes**. The brief's input lines were
placeholders, so the names describe what each clip shows.

---

## 1. Step-2 analyses

### Reference A: ribbed-curtain

| Item | Finding |
|---|---|
| Source | 898×506, 29.97 fps (30000/1001), 301 frames, 10.043 s. H.264 with a stock-agency watermark (ignored and masked out of every measurement). |
| Output | 301 frames at 30 fps = 10.033 s, which is within one frame of the reference. |
| 2D / 3D | **2D.** A flat pane of fluted or ribbed glass seen face-on. No parallax and no camera move. |
| Loop | **Yes.** The brightness and light-pool drift repeat about every 150 frames: two cycles per 301 frames. Frame 300 is very close to frame 0. Our clip is built as an exact loop: frame 301 is identical to frame 0. |
| Contents | About 35–40 evenly spaced vertical rounded ribs across the full frame. Each rib has a thin bright catch-line next to a darker cobalt trough. Ribs are crisp and thin on the left, wider and softer on the right (a depth-of-field-like ramp). There is a faint lavender/magenta fringe on the highlights. Nothing else is in frame: no particles and no empty space. |
| Colours (luminance-ranked ramp) | #394EEB → #5B65E7 → #7769EC → #9B93FE → #C1B4FF. Troughs are about #3A50F0, and highlights are pale lavender with a pink tint near the bottom. |
| Beats | A soft light pool drifts slowly on a closed path while the overall brightness breathes (mean luminance 136–147). It has two cycles per loop. Ribs sway sideways by a few px. There are no cuts or events. |
| Light / atmosphere / texture | Exposure is mid-bright with no clipping (no pixels above 90 % or below 5 %). Saturation is about 0.62. Hue is 236–245° from shadows to highlights. There is no haze and no vignette (corner/centre ratio about 0.95). The fine texture is mostly H.264 compression noise. |
| Tech choice | Remotion with one **WebGL 2 full-screen fragment shader** (no 3D needed). Seeded PCG hash noise is sampled on a circle in time for exact loops. Linear-light palette ramp, ±1/255 triangular dither. |
| V2 choice | **Palette** → ember/coral. Why: the clip's identity is the material and the slow light, which a palette swap keeps intact. A camera change reads poorly on a flat face-on pane, and changing the motion would break the breathing rhythm. Each V2 stop is chosen to have the same Rec.709 luma as the matching V1 stop, so contrast is preserved. |

### Reference B: neon-tubes

| Item | Finding |
|---|---|
| Source | 596×336, 29.97 fps, 301 frames, 10.043 s, watermark (masked). |
| 2D / 3D | **3D.** A studio room (back wall plus glossy floor, floor line at 0.74 H) with six vertical neon tubes and a locked-off camera. |
| Loop | **Yes.** The clip starts dark and ends dark, so frame 301 ≡ frame 0. |
| Contents | Two mirrored groups at x = 0.104 / 0.181 / 0.272 and 0.716 / 0.805 / 0.898 of the width: blue, magenta, cyan (mirrored). Tops are at 0.14 H, bottoms at the floor. Each tube has a thin near-white core, a coloured halo, a wash of light on the wall and a glossy floor reflection. |
| Colours | Wall centre #1E0359, edges #0A0020. Blue core #3EC4D4 with halo #1352FF. Magenta core #FFA4FF with halo #C918FF. Cyan core #68FFFF with halo #04BAEC. |
| Beats | Tubes grow top-down with an ease-out, fitted to the lit length measured at f5/10/15/20/25: blue f0–20, magenta f9–29, cyan f18–36. Then a steady ±1.5 % hum. Flicker bursts at f61–69, f174–182 and f287–300, where the tubes drop out in a fixed pattern. The clip ends with all tubes off. Measured frame by frame from the reference: 26 brightness jumps above 3 levels, all inside the bursts. |
| Light / atmosphere / texture | Dark: median luminance about 16. Very saturated (about 0.94). Hue 245–260°. Clean CG with grain std about 0.02. Bloom halo; the vignette comes from the soft-box falloff. |
| Tech choice | **Imperative three.js 0.178** (WebGL 2) with custom GLSL: analytic line-light spill, a wall wash, glossy floor reflection from the reflected ray's closest approach to the tube axis, and an emissive tube shader. Post-processing uses **pmndrs postprocessing 6.39.6**: half-float composer, 4× MSAA, mip-map bloom, neutral tone mapping, vignette and ±1/255 dither. |
| V2 choice | **Camera movement.** A slow orbit (±1.1 m), a rise (+0.25 m) and a push-in (0.8 m) over the loop, returning to the V1 pose at the loop point. Why: the scene is real 3D, and parallax between tubes, wall and reflections shows that. It also keeps the palette and flicker choreography that define the clip. |

**Assumptions and deviations, stated up front:**
- Remotion's own Chrome download is blocked here, so every render uses the pre-installed headless shell through `--browser-executable`.
- **Imperative three.js, not React Three Fiber.** R3F's `useFrame` loop is clock-driven. Each frame is instead rendered explicitly from `useCurrentFrame()` inside `useLayoutEffect` behind `delayRender`.
- **Neutral tone mapping, not ACES or AgX.** ACES bleached the saturated neon hues towards white (look-check round 1). Khronos PBR Neutral keeps them.
- The watermark box is excluded from every measurement: A `0.30,0.58,0.70,0.73`, B `0.21,0.55,0.79,0.75`.

---

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow) measures:
- luminance p1/p5/p50/p95/p99, and % above 90 / below 5
- mean saturation, and shadow/mid/highlight hue
- glow falloff radii (50/25/10 % of peak)
- p95–p5 contrast per third and centre/edges (haze)
- grain (high-pass std in the flattest block) and Laplacian variance (detail)
- vignette (corner/centre)

`scripts/lookdev.py` renders the LookDev still composition at three moments and writes
`lookdev/compare-<moment>.png` (reference | ours | ×4 difference).

Look settings live in `src/look.ts`. Colours, counts and timings live in `src/config.ts`.

### ribbed-curtain: final look-dev table (moments: start f0, mid f50, dark f104)

Images: `ribbed-curtain/lookdev/compare-start.png`, `compare-mid.png`, `compare-dark.png`

```
{{LOOKDEV_RIBBED}}
```

### neon-tubes: final look-dev table (moments: empty f0, lit f150, flicker f66)

Images: `neon-tubes/lookdev/compare-empty.png`, `compare-lit.png`, `compare-flicker.png`

```
{{LOOKDEV_NEON}}
```

### Look checks by fresh sub-agents (3 rounds each, a new agent every round)

Full notes are in `qc/<short>-lookcheck-round{1,2,3}.md`. Summary:

| Round | ribbed-curtain | neon-tubes |
|---|---|---|
| 1 | Ribs read as flat barcode stripes; too grainy; shadows lifted; missing violet tint in valleys. → Rounded flute shading, grain moved to a 2-px grid, deeper gaps. | Vignette too weak; tube cores white/pastel; glow narrow and even; reflections smooth cones. ACES was bleaching hues. → Neutral tone mapping, saturated cores, lopsided wall spill, streaky reflections. |
| 2 | Rib contrast low; gaps too violet; right side falls off; oversized glow column. → Crisper catch-lines, cooler gaps, no right fall-off, smaller pool. | Wall glow should be a wide saturated wash; cores lavender; reflections too mirror-like; contact-shadow band. → Wider wash, thinner cores, broader reflections, crisp seam. |
| 3 | Colour and exposure close. Catch-lines a little too hairline; slight shadow lift; dark frame slightly flat. → Softness ramp, shadow trim. | Background within ~15 %. Cores slightly thick/white; reflections need a hot contact spot; directional wall wedges. → Brighter base contact, offset wash. |

Look-dev was then reopened after the visual-match reviews (§4). The final tables above are from the final source.

---

## 3. Step-8 checks

{{CHECKS}}

- A1–A4 come from `scripts/qc-video.py` (ffprobe, full decode, frame scan, contact sheets `qc/sheet-0N.png`).
- A5 and A6 come from `scripts/det-loop-check.py`:
  - A5 renders `LoopCheck-<short>` (timeline frames 0 and 301) as PNG stills. V1 and V2 share one timeline. The ribbed loop comp uses the V1 palette; the palette does not affect timing. The neon loop comp uses the V2 camera move, the superset, since V1's camera is static.
  - A6 compares a cold single-frame render of frame 150 with frame 150 inside a continuous 11-frame sequence render, byte for byte on the RGB data.
- A7 comes from `scripts/look-over-time.py` (frames 15/75/150/225/285 of the final vs the reference). The tables are in §3.1.
- A8 comes from `scripts/banding-check.py`. It takes the smoothest 320×180 region at frames 75/150/225 and stretches levels ×4; the images are `qc/banding-0N.png`.
- B11 is the V1|V2 side-by-side at frames 30/150/270: `qc/v1v2-ribbed-curtain.png`, `qc/v1v2-neon-tubes.png`.

**B11 distinctness**

{{B11}}

### 3.1 Look over time (A7)

{{LOOK_TABLES}}

**Reading the A7 tables:**
- *ribbed-curtain V1*: luminance (all percentiles), saturation, all three hues, and top and middle contrast are within tolerance.
  - **Out of tolerance:**
    - Glow radii: noise on this content. There is no glow source, so the 50/25/10 % radii jump between one rib and the next (per-frame values swing from −90 % to +2000 %).
    - Edge contrast +42 %: our right edge has the brighter lavender ribs.
    - Bottom contrast −13 %.
    - Grain −20 % and Laplacian −23 %: the reference's fine texture is mostly H.264 compression noise. Raising our grain further made the reviewers call it "grainy" (look-check round 1).
- *ribbed-curtain V2*: hue and saturation are skipped because the palette is the intended change. Luminance stays within tolerance because each V2 stop has the same luma as its V1 stop. The contrast and glow differences are the same as V1's.
- *neon-tubes V1*: median and highlight luminance, saturation, all three hues, top and middle contrast, and the empty-room levels are within tolerance.
  - **Out of tolerance:**
    - Deepest shadows (p1/p5): +14 to +15 %, which is about 0.7 code values.
    - Corner/centre vignette (−45 %) and centre contrast (−43 %): the reference's corner patches catch more floor-reflection light, and its centre box carries compression texture. Darkening our corners further made reviewers call the wall "too dark/plum".
    - Bottom contrast −21 %: our reflections are softer, a deliberate post-round-3 trade against the "mirror-like" note.
    - Laplacian −66 %: compression detail in the 596-px reference.
- *neon-tubes V2*: glow radii, all contrast-by-region measures and vignette are skipped because the camera move changes framing. The remaining misses are the same shadow-level and texture items as V1.

---

## 4. Visual-match reviews (B10) and fixes

Each round used a **new** sub-agent with the brief's instruction. It saw three reference and three output frames at start/middle/end:
- ribbed-curtain: frames 0 / 150 / 300.
- neon-tubes: frames 20 / 150 / 280. Frames 0 and 300 are fully dark in both clips, so the start frame is taken during the tube growth and the end frame just before the last flicker burst.

Full notes are in `qc/vmatch-0N-roundR.md`.

| Video | Round | Verdict | Main findings → fixes |
|---|---|---|---|
| 01 V1 ribbed | 1 | (major) | Ribs looked like random streaks; seam at x≈0.45; no sharp-left/soft-right ramp. → Rib model rebuilt: 38 regular ribs, fixed key light (no seam), x-dependent edge width and softness, magenta edge fringe. |
| 01 V1 ribbed | 2 | moderate | Flat, no dark troughs; too many fine stripes; troughs greyer than cobalt. → Exposure down (troughs onto palette stop 0), steeper flutes, crisper catch-lines, fewer fine lines. |
| 01 V1 ribbed | 3 | moderate | A few standout bright ribs; right third too magenta; slight bend at the top. → Rib-brightness jitter 0.45→0.2, fringe 0.28→0.16, sway 0.16→0.1, and coincident catch-lines no longer add up (see 02 round 3). |
| 02 V2 ribbed | 1 | change visible **yes** / same quality **no** | Same rib issues as 01. → Same rebuild. |
| 02 V2 ribbed | 2 | yes / no | Much harsher contrast than the reference; seam-like line at x≈655. → V2 palette stops re-derived to match V1 stop luma. |
| 02 V2 ribbed | 3 | yes / **no ("close")** | Seam at x≈655; left lines low contrast; bottom brightening. → The seam was a fine-flute edge lining up with a main-rib edge and the two catch-lines adding. They now combine screen-style. Bottom brightening reduced. |
| 03 V1 neon | 1 | (moderate) | Growth too fast at f20; glow narrow; cores thick; reflections blobby. → Growth re-fitted to the reference's measured lit length (f5/10/15/20/25), tubes thinner, wall wash added, reflection lobes reworked. |
| 03 V1 neon | 2 | moderate | Timing now matches. Capsule glows; wall too dark; reflections weak; hard floor seam. → Per-group wash strength and offset, brighter ambient, stronger reflections, weaker contact shadow. |
| 03 V1 neon | 3 | moderate | Capsule domes; magenta/cyan hue; contact line. → Glow hues adjusted, contact shadow 0.18→0.08 (then the 04 round-3 fix below). |
| 04 V2 neon | 1 | yes / no | Same as 03 round 1. → Same fixes. |
| 04 V2 neon | 2 | yes / no | Pill-shaped halos, purple cast, mirror floor. → Same as 03 round 3. |
| 04 V2 neon | 3 | yes / **no** (concept yes) | Hard-edged pill halos; mirror-sharp reflections with a boxy wide lobe. → Wall wash rebuilt as an edge-free exponential core plus a wide faint haze. Reflections blurrier. The wide lobe, which was saturating into a flat box, was dimmed and widened. |

The three-round limit was reached for all four videos. The post-round-3 fixes are in the final renders and were
verified with the look-dev metrics and by eye, but **not** by a further sub-agent round. Neither V2 reached
"yes / yes" within the limit. See §6.

---

## 5. ZIP test (A9) and render times

{{ZIPTEST}}

{{RENDER_TIMES}}

---

## 6. What could not be matched, and why

- **ribbed-curtain fine texture:** the reference's grain and Laplacian detail are mostly compression noise in an 898-px stock preview. Matching them numerically made the shader look grainy to the reviewers, so ours is slightly cleaner (grain −20 %, Laplacian −23 %).
- **ribbed-curtain rib irregularity:** the reference's ribs are real glass with slightly irregular spacing (reviewers disagree on whether it gets denser to the left or the right). Ours are procedural and slightly more regular.
- **V2 ribbed "same quality" not reached within 3 rounds:**
  - The last reviewer still saw the x≈655 line. After the fix it is one crisp catch-line at column peak 152 against a median rib peak of 119, no longer a seam.
  - The warm palette also looks more corrugated than the blue one at the same luma (red troughs read darker to the eye).
- **neon-tubes glow realism:** the reference is an offline photoreal render. Ours is a real-time analytic approximation:
  - line-light spill
  - an analytic wall wash
  - a two-lobe glossy reflection
  - bloom

  Three reviewers in a row asked for softer, more "photographic" halos. The final version removes the hard pill edges, but the bloom is still more uniform than path-traced light.
- **neon-tubes vignette and centre contrast metrics** (−43 to −45 %): partly how the metric is defined (the corner patches include reflection light in the reference). Darkening our corners further made the wall read "too dark/plum" to reviewers.
- **Wall texture:** the reference wall shows faint tile or blocking. Most of it is compression, and it was not reproduced.
- **No AI or stock footage** was used. Everything is procedural, there are no image assets (`public/` is empty), and there is no audio.
