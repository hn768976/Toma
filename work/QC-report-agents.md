## 4. Sub-agent notes and fixes

Every check used a **fresh** general-purpose sub-agent. It was given only the images and the
instruction text from the brief, plus a note to ignore the stock watermark (and, for data-globe,
the intentionally different words).

### 4.1 Look-dev checks (step 4A), three rounds per reference

**diagonal-light**

| Round | Main notes (most important first) | Fixes |
|---|---|---|
| 1 | A dark bar through the lower middle, which was the masked watermark hole in the measured light field. Highlights dimmer than the reference. Glow placement slightly off. Streak edges crisper than the reference. | Re-measured the light field with the watermark band filled by vertical interpolation; it was first infilled with a wide normalized blur, which still left a dim patch. Raised exposure and gamma. Softened the panel edges (`edgeWidth` 0.006, `edgeSoftness` 0.004). |
| 2 | The reference has faint grain where ours is too clean. Highlights should be hotter and cyan-white. Edges still a bit hard. Needs more haze across the panels. | Added a hot-spot colour (`HOT`, blended above `hotStart` 0.75). Added mostly-blue grain. Added `haze` 0.3, an unstripped light mix. Set `quantize` to 0.25. |
| 3 | Glow slightly blocky or sharp, wants a hazier milky look. Grain. Slightly brighter. Hot spot more cyan. | Tuned exposure, gamma and haze. The final look-dev table passes 21 of 22 measures (see 3.1). |

**data-globe**

| Round | Main notes (most important first) | Fixes |
|---|---|---|
| 1 | Depth of field was effectively uniform: everything sharp, then everything blurred. Shadows lifted and flat, not crushed navy. The light should be a concentrated upper-right hotspot with strong falloff. Glyphs need emissive halos. Keywords more cyan. Rings need a softer bloom. Needs a soft vignette and grain. | **Bug fix:** the depth-of-field effect copied the camera's near/far planes before the rig was placed, so circle-of-confusion depth was wrong. The camera is now placed before the effects are built. Added a display-space grade gamma, a tighter key pool, a wide key spill and foreground dimming. Bloom threshold went from 0.55 to 0.2. Added a vignette and grain. |
| 2 | Shadows crushed to black, with a black corner, where they should be navy. Glyph bloom too small. Grain now too strong. Grid lines not visible. Haze in the top-right corner too milky grey. | Lifted the background to navy. Grid lines from 0.12 to 0.35. Grain reduced. Haze colour made bluer. Bloom raised. |
| 3 | Black empty corner. Wants a cyan haze growing with distance toward the upper right. Larger, softer bloom on glyphs and arcs. Shallower depth of field. Lower contrast. | Fog is now lit by the key, so far rows glow toward the upper right. Bloom radius up, focus range tightened. Some notes (more cyan, much brighter) contradicted the measurements: the reference's measured mid hue is 231°, bluer than ours, and its p50 luminance is 0.074. I followed the numbers there and kept the rest. |

### 4.2 Visual match (step 10)

**Note:** after delivery, the orbit lines were removed from 03 and 04 at your request. The rounds below were run while they were still in, so arc notes refer to that earlier state. The tables in sections 2 and 3.2 are from the re-rendered videos without lines.

**03 — V1 data-globe** (three rounds; rounds 2 and 3 were run on 1080p stills of the same frames, which are identical to the video frames because rendering is deterministic)

| Round | Main notes | Fixes |
|---|---|---|
| 1 | (1) The font is a heavy "techno" face; the reference uses a thin terminal monospace. (2) Ours is evenly mid-blue; the reference is darker with more light and dark variation. (3) The reference surface ripples like cloth with S-curved rows; ours is flat. (4) Depth of field inverted: our far field is over-blurred and our foreground too sharp. (5) Our blue leans violet; the reference keywords are softer teal. (6) The arcs need a wide soft halo, not a crisp neon line. Timing and motion matched. | Switched the font to **IBM Plex Mono** (regular for glyphs, semibold for keywords; OFL). Added a low-frequency **surface ripple** that bends rows and shades the slopes (`LOOK.ripple`). Made the depth of field **asymmetric**: separate near and far blur ramps (`focusNearScale`, `focusFarScale`). Added an additive **halo tube** around each orbit line (`RINGS.haloScale`, `haloIntensity`). Keywords are dimmed in the foreground. |
| 2 | (1) Camera: our rows climb too steeply and perspective is too strong (glyphs 10 px far to 60 px near; the reference is about 2×). (2) An empty black wedge top-left, where the reference has glyphs to every corner. (3) Ripple still too weak. (4) Glyphs too heavy, density too low (about 20 columns vs 40). (5) Far keywords blur into green bars. | **Refit the V1 camera** with an extra constraint that the whole frame lies on the globe (`calibrate-camera.mjs`): height 0.0652, pitch 0.599, yaw 0.208, roll −0.26, FOV 19.27°, with globe rotation and drift refit. The orbit-line keyframes were **refit** to the reference arcs for the new camera (`fit-ring-plane.mjs`). Cells shrunk to 0.0019 × 0.0044 rad, giving about 1.4× the density. Depth settings were made relative to the view distance (`LOOK.referenceDistance`). |
| 3 | (1) Plane angle: the reference's right edge is nearer the camera, with large glyphs in the top-right. (2) Far field turns into bokeh "dots" and far keywords into bars; near blur bloats glyphs. (3) Font still slightly heavier than the reference. (4) Darker, quieter upper-left in the reference. (5) Arc halo still narrow. Timing, keyword count and motion matched closely. | Far blur ramp slowed (`focusFarScale` 2.2) and near brightness lowered (`near[2]` 0.15). Glyph box narrowed (`glyphW` 0.48), with softer glyph sampling (mip bias) and a slightly smaller font. Keyword weight balanced (gain 2.6→3.2 with a less saturated colour). Halo tube doubled in width (`haloScale` 30). The plane-angle difference (1) remains; see section 7. |

**04 — V2 data-globe** (camera angle)

| Round | Answer to "Is the change clearly visible, and is everything else the same concept and quality?" | Fixes |
|---|---|---|
| 0 (my own check of the first 04 render, before any sub-agent) | The first V2 camera was higher and wider (height 0.09, FOV 24°). Its frame centre fell far out near the horizon, so the depth-scaled look settings defocused and dimmed the whole visible surface, and the key-light pool landed in the sky. The result was about 3× darker than V1 (p50 0.026 vs 0.073), the keywords blurred into bars, and the glyphs were tiny. | (1) Depth-based settings and the key-pool position are now measured on the **visible surface** (the middle of the globe's part of the frame), not the raw frame centre. For V1, where the globe fills the frame, this gives identical values, so 03 is unchanged; the determinism check confirms V1 frames still match byte for byte. (2) V2 now keeps V1's camera **position and lens** and changes only the angle: pitch 0.60 → 0.44 rad, roll −0.26 → −0.12 rad. Glyph size and readable keywords now match V1. 04 was re-rendered. |
| 1 | **"Yes, unmistakably"**: the camera change is clearly visible (a curved horizon of a code globe against dark space). **Same concept**: curved sheet of blue monospace glyphs, green `>keyword<` tags, an orbit line absent at the start and present by the middle, scrolling motion, depth of field. **Quality not fully equivalent**: (a) darker overall, with the top quarter empty; (b) glyphs smaller and denser; (c) the bottom foreground defocuses into rounded blobs; (d) far tags turn into dashes; (e) the arcs are thinner, with less bloom; (f) the grid is barely visible; (g) two arc segments at the end. | No change. (a) and part of (b) are the camera change itself: the sky is empty by design, and tilting up shows farther, smaller glyphs. (c) V2's bottom row sits at the same depth ratio from the focus as V1's (0.71 vs 0.75 of the focus distance), but its glyphs are about 25% smaller on screen, so the same blur reads as blobs. (e), (f), (g) and the glyph-to-reference scale are shared with V1. Both orbit lines are in V1's last frame too. These are listed under "not matched" (section 7). |

**01 — V1 diagonal-light**

| Round | Main notes | Fixes |
|---|---|---|
| 1 | Our stripes are flat translucent strips. The reference's panels have a thin bright rim and a soft shadow (bevel) and are fewer and wider (5–6 bands of 120–180 px); ours had 8–10 with thin slivers. Our edges and corners are darker, with a narrower, more spot-lit beam. Some lumpy blobs in the falloff. Timing and loop matched. | Wider, more regular strips (`STRIPS.width` 0.11→0.16, `jitter` 0.85→0.5). Stronger bevel (`edgeAmount` 1.1→1.8). More haze across the panels (`haze` 0.3→0.42) for a broader, softer wash. Look-dev went to 22 of 22. |
| 2 | **"A close match. Layout, colour, motion path and looping are almost the same."** Small remaining notes: the light is slightly dimmer (peak about 76 vs 82 of 255); a slightly lumpy secondary glow at the top right; our stripe edges are a touch crisper. | Exposure 0.97→0.98 and `edgeAmount` 1.8→1.5. No third round was needed: the agent found no difference affecting the overall impression. |

**02 — V2 diagonal-light** (palette)

| Round | Answer to "Is the change clearly visible, and is everything else the same concept and quality?" | Fixes |
|---|---|---|
| 1 | **The change is clearly visible** ("nobody would mistake one palette for the other"). Same concept, but our dark areas were a desaturated near-black purple that left about half the frame empty, while the reference's darks are a saturated mid-dark colour. The glow was narrower, with glossy edge glints. | The V2 ramp was rebuilt by hue-rotating each V1 stop at the **same HSV value** (violet 280° to magenta 312°), so dark areas keep V1's brightness and saturation. The structural fixes from 01 also apply here. |
| 2 | **Change clearly visible; same concept, timing and loop; quality close.** V2 was more saturated and contrasty than V1, with a hot pink core. | Softened the top of the ramp (saturation and value taper) and the hot colour (`#d070d8`). Both answers are now yes. |
