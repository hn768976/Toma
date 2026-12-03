## Step 2 — Reference analysis

### Reference A → `magenta-stage-glow`  (istockphoto-1390834674, 768×432)

| Item | Finding |
|---|---|
| Duration | ffprobe: **12.012 s**, 360 frames at 29.97 fps → **round(12.012 × 30) = 360 frames** = 12.000 s at 30 fps. Difference **0.012 s** (< 1 frame / 0.033 s). |
| 2D or 3D | **2D.** Flat full-frame light field: soft coloured light pools over an indigo backdrop, two fixed horizontal light strips. No parallax, no perspective, no occlusion, so a 3D camera adds nothing. |
| Loops? | **Yes.** Last→first frame mean abs diff 0.80/255 vs a typical frame-to-frame diff of 0.69 (range 0.25–1.87). The composition loops: frame 360 = frame 0. |
| What it shows | Dark indigo "stage" (`#13003F` mid, `#0C011A`/`#08001A` at the left/right edges). A **lavender light strip on the top edge** (`#8949BA` core → `#65228B` 10 px down) and a **violet strip on the bottom edge** (`#5A359D` → `#2F146F`). Large soft **magenta/hot-pink light pools** (`#8E016C`, `#98086E`; peak `#B0106E`-ish) sweep across the stage, with violet/indigo pools between them. The sides are strongly darkened (corner/centre luma ≈ 0.27–0.35). |
| Timing beats | 0–1 s: magenta floods in from the bottom centre (frame 27 = brightest moment). 1–2.5 s: it drains away to the right; stage goes dark indigo. 2.5–5 s: a pink pool slides up from the lower right, then across the upper right. 5.5–7.5 s: a broad diagonal magenta band crosses the centre (second peak). 8–9.5 s: dims to violet. 9.5–12 s: magenta returns softly on the left and centre, then dims into the loop point. |
| Light | Two light sources: the strips (hard-ish cores, ~8 % of frame height to 50 %, long soft halos) and the moving pools (very soft, Gaussian-like, no core). Colours are fully saturated (mean sat 0.96–0.97). No haze, dust or rays; depth fade is only the side darkening. |
| Texture | Clean digital gradient: grain ≈ 0.0–0.1 (1/255), Laplacian detail 0.4–0.9. The only texture in the clip is H.264 banding/blocking (vertical stripes), which is not reproduced. |
| Technology | **WebGL 2 fragment shader** (single full-frame pass, float maths, sRGB encode + dither). Light-pool motion is fitted to the reference's timing and replayed with a periodic Catmull-Rom spline, so it's deterministic and loops. |
| Version 2 | **Colour palette** (teal / ice-blue / deep ocean). The piece is nothing but coloured light on a flat stage, so its palette *is* the design. A camera move or angle on a flat 2D gradient is barely readable. The palette swap is applied as a linear-light 3×3 matrix on the light, so motion and glow shapes stay identical. The new keys are scaled so V2 *looks* as bright as V1 (perceived-lightness fit, see section 6). |

### Reference B → `violet-nebula-smoke`  (istockphoto-2287012925, 768×432)

| Item | Finding |
|---|---|
| Duration | ffprobe: **18.018 s**, 540 frames at 29.97 fps → **round(18.018 × 30) = 541 frames** = 18.033 s at 30 fps. Difference **0.015 s** (< 1 frame). |
| 2D or 3D | **2D** (2.5D for V2). Smoke/nebula on a locked camera with no perspective change; a layered 2D shader with depth-scaled layers gives the same result far cheaper than ray-marched volumes. |
| Loops? | **Near-loop → made seamless.** Last→first diff 1.98/255 vs a typical 0.73 (max 2.27). The clip returns to its opening state (frame-0 similarity rises steadily over the last 3 s), so it was cut as a loop with a small seam. The composition loops exactly. |
| What it shows | Violet-blue nebula smoke (`#3E1E99`, `#370E8D` mids) with **magenta-pink light** at the top-right (`#D74CF7`) and bottom-left (`#8221D8` → `#D457FA` at peak), a **dark band on the right edge** (`#0D0130`/`#07001F`), and ~100–220 tiny lavender dust points (`#C889FE`–`#F49EFF` at the brightest). |
| Timing beats | 0–8 s: the top-right light pool slides left and dims, overall exposure falls slightly (frame 205 darkest). 9–10.5 s: the smoke lights up strongly through the upper middle (exposure +60 %), magenta fills the bottom-left (frame 387 = peak). 13–18 s: it eases back down to the opening state. Throughout, the smoke billows slowly and evolves without a strong directional drift. |
| Light | Soft, coloured light from inside/behind the smoke (no hard source), magenta where it is brightest, blue-violet in the mids, indigo in the shadows (hue: shadows 255°, mids 256–260°, highlights 259–271°). The smoke itself is the atmosphere: dense billows, darker gaps, the right side falls into darkness. |
| Texture | Soft fluffy billows at several scales plus fine fibrous wisps; grain-like measure 0.24–0.44 (from wisps/compression, not film grain); detail 8.8–18. |
| Technology | **WebGL 2 fragment shader**: domain-warped fBm of 4D simplex noise (time on a circle → seamless loop), lit by a fitted, keyframed light envelope; procedural dust motes on a hash grid. |
| Version 2 | **Camera movement**: a slow push-in through the nebula and back out (1.0 → 1.45× → 1.0) with a sideways drift, and parallax between the smoke body, the nearer wisps and the dust. Smoke is a volume, so a camera move through it is the change that best shows off its depth. A palette swap was already used for A. |
