# QC report: two references → four videos

**Deliverables** (all in `deliverables/`):

| # | File | Spec |
|---|---|---|
| 1 | `01-V1-robot-holotable.mp4` | 1920×1080 H.264 yuv420p, 30 fps, 300 frames (10.000 s) |
| 2 | `02-V2-robot-holotable.mp4` | same; V2 = camera movement changed (orbit) |
| 3 | `03-V1-microbe-drift.mp4` | 1920×1080 H.264 yuv420p, 30 fps, 211 frames (7.033 s) |
| 4 | `04-V2-microbe-drift.mp4` | same; V2 = palette changed (magenta stain) |
| 5 | `robot-holotable-project.zip`, `microbe-drift-project.zip` | Remotion projects with the 4K (3840×2160) compositions, lockfiles, config, README, look-dev images, `scripts/measure-look.py` |
| 6 | `qc/` | contact sheets, look-dev comparisons, V1-vs-V2 grids, banding and 4K glow crops |

Short names: Reference A = `robot-holotable` (`30bebb57-4063081775-preview.mp4`); Reference B = `microbe-drift` (`837a7dbd-1078469900-preview.mp4`).
No MCP servers were used. Remotion skills were installed with `npx remotion skills add`, and three.js skills with `npx skills add CloudAI-X/threejs-skills`, in both projects.

## 1. Reference analysis (step 2)

### Reference A: `robot-holotable` (source clip `30bebb57-4063081775-preview.mp4`)

| Item | Finding |
|---|---|
| Duration | `ffprobe`: 10.000 s video stream (format 10.004 s because of the AAC track), 30/1 fps, **300 frames**; round(10.000 × 30) = 300, difference 0.000 s |
| 2D or 3D | **3D.** The camera dollies through a set with real parallax (robots occlude the table and each other), reflections and perspective floor tiles. |
| Loops? | **No.** It opens on a close pull-back and ends on a near-static wide shot, and frame 299 does not flow into frame 0. |
| Audio | The preview has a music track. It was not provided as an asset, so the renders are silent. |
| Background mode | **Background clip** (not an overlay): deep navy-black room with a soft blue back light. Not pure black. |

**What it shows.** Four white/silver humanoid service robots stand around a round holo-table. The table has a steel pedestal, a cyan base ring and a cyan HUD on its top. A floating translucent blue "project dashboard" hangs above it, and four neon icon tiles float overhead (lock+shield, pen, gears, rising chart). The room is a dark navy space with a glossy violet-blue tiled floor.

**Sampled colours (frame 5 s).** Background top #070715 to #060a27; wall #08070c; floor #293b68 / #36497c; base ring #2ed7f5 (core) / #a9bfd7 (reflection); icons #398fc7 core with #2c78ae glow; dashboard #0f5181 base with #4c79a4 cards; chrome highlights #9fbcdc, chrome mid #314b7b.

**Timing beats.**
- 0–1.7 s: fast ease-out pull-back/zoom-out from a close shot (left robot, wide table, the right robot large in the foreground).
- 1.7–10 s: near-static wide shot with a very slow settle.
- Robots gesture throughout: the front-left robot reaches toward the table at about 1 s and again late. The back-right robot keeps a hand on the hologram. The front-right robot reaches between 5 and 10 s.

**Light, atmosphere, texture.**
- Light is cool and blue. A soft broad key comes from front/upper-left, strong blue rim/back light sits behind the set, and cyan spill comes from the table and hologram.
- Chrome has small hot highlights and near-black navy shadows.
- Glows have a white-hot core and a blue halo: tight on the icons and ring (glow r50 ≈ 0.02 of frame width, r10 ≈ 0.07–0.09).
- Light blue haze sits behind the table. The top of the frame falls to near-black (17 % of pixels below 5 % luminance), and depth fades to navy.
- Texture is clean CG softened by video compression (grain σ 0.16–0.43/255, Laplacian detail ≈ 13).

**Technology.**
- three.js (WebGL 2) inside `@remotion/three`'s `ThreeCanvas`, rendered imperatively per frame.
- Robots and set are procedural primitives (original design). Dashboard, icons and HUD are procedural canvas textures.
- `Reflector` planar floor reflection with a custom glossy-tile shader.
- pmndrs `postprocessing`: half-float HDR, mipmap multi-scale bloom, then ACES tone mapping, chromatic aberration, vignette, and a custom frame-seeded grain/dither.

**Version 2 choice: camera movement.** V2 orbits the table on an arc instead of pulling straight back. The scene is a full 3D set, so an orbit shows its depth best: parallax between robots, table and hologram is obvious at a glance, while palette, robots, gestures and timing stay identical.

### Reference B: `microbe-drift` (source clip `837a7dbd-1078469900-preview.mp4`)

| Item | Finding |
|---|---|
| Duration | `ffprobe`: 7.0333 s, 30/1 fps, 211 frames. round(7.0333 × 30) = **211 frames**, difference 0.000 s |
| 2D or 3D | **3D.** A forward dolly through a volume of cells, with depth-dependent scale, parallax and a strong depth of field (near and far blur). |
| Loops? | **No.** The cells stream outward continuously, and the last frame does not match the first. |
| Audio | None. |
| Background mode | **Background clip**: off-white medium #eae9ec (not pure white, so no keying requirement). |

**What it shows.** Translucent blue bacteria drift in a milky medium: round cocci with lumpy surfaces, rods (some bent), chains of small cocci and small ciliated "caterpillar" cells. There is a dense bokeh of pale blue blobs behind them.

**Sampled colours (3.5 s).** Background #eae9ec; dense cores #3f79a9 / #457fac; pale edges #6992b9 / #83a5c9; far blurred blobs #dbdfe3.

**Timing beats.**
- 0–1 s: large out-of-focus foreground cells leave the bottom-left and right edges.
- 1–5 s: the top-left rod cluster grows and drifts left and down.
- 3–7 s: the centre-right rod group grows large toward the bottom right.
- The motion is a steady dolly with the flow heading down and outward, and individual cells tumble slowly.

**Light, atmosphere, texture.**
- High-key, soft and frontal, with a translucent backlit look. Cells have denser cores and paler edges. There are no speculars.
- Depth fades into the milky white: far cells are pale, low-contrast bokeh.
- Strong lens depth of field with Gaussian-like blur at both near and far depths.
- Surfaces show soft lumps and mottling. Grain is low (σ ≈ 0.37/255), detail ≈ 0.3, and there is no vignette (ratio 0.88–1.07).

**Technology.**
- three.js (WebGL 2) in `ThreeCanvas` with custom GLSL cell shaders: vertex lumps/fins, volumetric fresnel translucency, mottling and depth fog.
- A custom **layered depth-of-field compositor**: 15 blur layers, each cell crossfaded between its two nearest layers. Each layer is rendered to a half-float target, Gaussian-blurred at a matched downsample level, and composited back to front.
- Final pass: sRGB encode, grain and dither.

**Version 2 choice: colour palette** (magenta/violet "safranin" stain on a faintly warm white). The shot is a flat frontal dolly with no strong geometry to re-angle, so a stain change is the clearest single change. It is a natural variant for microscopy imagery, and composition, motion and depth of field stay identical.

## 2. Look development (step 4A)

`scripts/measure-look.py` (numpy + Pillow; in both projects) measures every frame at a common 640×360 size:
- luminance percentiles;
- the share of pixels above 90 % and below 5 %;
- saturation and the hue of shadows, mids and highlights;
- glow falloff radii;
- haze contrast by third and near/far;
- grain (high-pass σ in flat areas, in /255);
- detail (Laplacian energy);
- vignette (corner/centre ratio).

The `LookDev-<name>` compositions render the 3 key moments: robot frames 0/150/255, microbe frames 0/105/180. Side-by-side images (reference | ours | ×2 difference) are in `deliverables/qc/lookdev-*-compare-{start,mid,peak}.png` and in each project's `lookdev/`.

**Look-dev tables (final look settings):**

Reference A, `robot-holotable` (tuned over 22+ rounds):

| measure | start ref | start ours | mid ref | mid ours | peak ref | peak ours |
|---|---|---|---|---|---|---|
| lum_p1 | 0.036 | 0.058 | 0.030 | 0.023 | 0.031 | 0.028 |
| lum_p5 | 0.089 | 0.078 | 0.033 | 0.028 | 0.038 | 0.038 |
| lum_p50 | 0.298 | 0.303 | 0.203 | 0.195 | 0.231 | 0.218 |
| lum_p95 | 0.796 | 0.844 | 0.657 | 0.724 | 0.663 | 0.756 |
| lum_p99 | 0.923 | 0.975 | 0.891 | 0.945 | 0.892 | 0.952 |
| pct_above_90 | 1.605 | 3.077 | 0.868 | 1.574 | 0.899 | 1.852 |
| pct_below_5 | 1.697 | 0.656 | 17.272 | 15.949 | 11.931 | 11.180 |
| mean_sat | 0.635 | 0.590 | 0.649 | 0.673 | 0.652 | 0.653 |
| hue_shadows | 221.242 | 222.930 | 231.072 | 227.533 | 228.116 | 226.132 |
| hue_mids | 216.163 | 221.112 | 221.784 | 223.399 | 221.286 | 223.191 |
| hue_highs | 210.489 | 213.241 | 213.962 | 218.067 | 213.199 | 216.642 |
| glow_r50 | 0.016 | 0.034 | 0.022 | 0.028 | 0.025 | 0.028 |
| glow_r25 | 0.025 | 0.041 | 0.044 | 0.041 | 0.062 | 0.044 |
| glow_r10 | 0.044 | 0.047 | 0.066 | 0.044 | 0.091 | 0.050 |
| contrast_top | 0.764 | 0.805 | 0.692 | 0.705 | 0.686 | 0.753 |
| contrast_mid | 0.674 | 0.790 | 0.616 | 0.732 | 0.596 | 0.735 |
| contrast_bottom | 0.718 | 0.641 | 0.452 | 0.517 | 0.472 | 0.566 |
| haze_ratio_far_near | 0.767 | 0.758 | 0.084 | 0.080 | 0.098 | 0.097 |
| grain_std | 0.432 | 0.530 | 0.162 | 0.335 | 0.226 | 0.332 |
| detail_lapvar | 12.981 | 19.162 | 12.515 | 14.000 | 13.317 | 16.068 |
| vignette_corner_center | 1.382 | 0.624 | 0.584 | 0.383 | 0.621 | 0.361 |

Reference B, `microbe-drift` (tuned over 14+ rounds):

| measure | start ref | start ours | mid ref | mid ours | peak ref | peak ours |
|---|---|---|---|---|---|---|
| lum_p1 | 0.462 | 0.468 | 0.453 | 0.484 | 0.452 | 0.485 |
| lum_p5 | 0.526 | 0.512 | 0.500 | 0.515 | 0.503 | 0.527 |
| lum_p50 | 0.864 | 0.881 | 0.872 | 0.874 | 0.878 | 0.882 |
| lum_p95 | 0.917 | 0.911 | 0.917 | 0.911 | 0.917 | 0.912 |
| lum_p99 | 0.919 | 0.915 | 0.920 | 0.915 | 0.920 | 0.915 |
| pct_above_90 | 29.435 | 25.549 | 33.319 | 25.932 | 34.808 | 30.421 |
| pct_below_5 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 |
| mean_sat | 0.134 | 0.109 | 0.135 | 0.128 | 0.127 | 0.112 |
| hue_shadows | 209.742 | 215.650 | 209.324 | 215.582 | 209.546 | 215.706 |
| hue_mids | 211.504 | 220.998 | 211.107 | 219.601 | 210.206 | 221.708 |
| hue_highs | 236.226 | 234.963 | 254.244 | 236.288 | 258.026 | 240.610 |
| glow_r50 | 0.072 | 0.053 | 0.025 | 0.044 | 0.028 | 0.041 |
| glow_r25 | 0.075 | 0.075 | 0.031 | 0.047 | 0.091 | 0.044 |
| glow_r10 | 0.078 | 0.075 | 0.031 | 0.047 | 0.094 | 0.044 |
| contrast_top | 0.389 | 0.412 | 0.396 | 0.399 | 0.298 | 0.382 |
| contrast_mid | 0.407 | 0.410 | 0.435 | 0.383 | 0.424 | 0.388 |
| contrast_bottom | 0.379 | 0.363 | 0.416 | 0.401 | 0.442 | 0.387 |
| haze_ratio_far_near | 0.475 | 0.327 | 0.445 | 0.453 | 0.351 | 0.550 |
| grain_std | 0.375 | 0.330 | 0.390 | 0.328 | 0.385 | 0.322 |
| detail_lapvar | 0.404 | 0.299 | 0.350 | 0.071 | 0.251 | 0.163 |
| vignette_corner_center | 0.877 | 0.990 | 1.065 | 1.008 | 0.978 | 1.038 |

Notes on these tables:
- For B, the glow measures have no meaning: there is no emissive source, and the brightest "element" is the white background.
- The reference's detail and grain values are inflated by its burned-in stock watermark and video compression. Ours are clean renders.

### Look-check sub-agents (3 fresh agents per reference, given only the side-by-side pairs)

**A, round 1:**
- Notes: ref is hazier, with no clear horizon. Ref has cyan spill from the hologram onto the robots. Ref glows are larger and softer. Ref chrome is bluer. Ref is grainier, with faint light streaks.
- Fixed: hologram fill light, horizon fade into the fog, a soft volumetric wash, higher grain, and the floor faded into the background.

**A, round 2:**
- Notes: our robots clipped to cyan-white, with too many cyan point lights. Ref is darker and more violet. Our base ring glow was too wide. Ref screen is dimmer. Our floor was mirror-like.
- Fixed: fill lights and environment strips lowered, rougher shells, narrower and dimmer ring and halo, dimmer screen, rougher and less reflective floor.

**A, round 3:**
- Notes: we had drifted violet, the floor was too bright and glossy, chrome shadows were lifted, a light shaft at top centre should go, and the HUD should be more saturated.
- Fixed: hue back to cyan-blue, floor reflections lowered, stronger rim light, centre shaft removed, HUD emissive raised.

**B, round 1:**
- Notes: ref is backlit and translucent (pale rims, darker cores), lighter cyan blue. Ours had a speckled texture and no edge halo, and its bokeh was too sparse.
- Fixed: rim backlight, a lighter and more cyan palette, lower bump, a slight diffusion halo.

**B, round 2:**
- Notes: ref has darker cores and a defined outline, and its far cells fade to white. Our edges looked hairy.
- Fixed: membrane outline, defocused layers dissolve toward the medium, bump faded out at the silhouette, denser random cells.

**B, round 3:**
- Notes: ref is a more muted steel blue with coarser lumps, a more neutral background and a harder foreground blur.
- Fixed: coarser lumps, rim glow lowered, wider blur. Muting the colour was then partly reverted because it pushed the saturation measure 25 % low; the numbers take priority.

Full notes are in `work/qc/{A,B}-lookcheck-{1,2,3}.md`.

**Glow recipe (robots):**
- Half-float HDR buffers.
- Emissives over white: icons 11×, ring 4×, HUD 6.2×, nodes 9×, eyes 3×.
- Mipmap multi-scale bloom (8 levels, threshold 1.45, so the chrome doesn't bloom), then ACES tone mapping.
- ACES was chosen over AgX because AgX lifted the deep navy blacks: the measured p5 rose from 0.03 to 0.11.
- Then chromatic aberration, and frame-seeded grain plus ±1/255 dither.
- **4K still check:** frame 150 rendered at `--scale=1` (`qc/A-4k-glow-crop.png`). It shows white-hot icon cores, a cyan-blue edge and a soft wide halo, so it passes.

## 3. Look over time (step 8A.7)

Each table averages 5 frames spread across the clip (A: 0.5/2.5/5/7.5/9.5 s; B: 0.3/2/3.5/5/6.8 s), against the same moments of the reference. Per-frame values are in `work/qc/look-0N.json`. V2 differs from V1 only in camera (A) or palette (B), so for V2 the affected measures are not targets: hue for B V2, and composition-driven values such as vignette, glow and haze for A V2.
#### Look table, reference A (average of 5 frames across the clip)

| measure | reference | 01-V1-robot-holotable (diff) | 02-V2-robot-holotable (diff) |
|---|---|---|---|
| lum_p1 | 0.033 | 0.021 (-36.5%) | 0.017 (-47.9%) |
| lum_p5 | 0.047 | 0.030 (-35.2%) | 0.025 (-46.3%) |
| lum_p50 | 0.227 | 0.203 (-10.7%) | 0.182 (-19.6%) |
| lum_p95 | 0.679 | 0.739 (+8.9%) | 0.681 (+0.4%) |
| lum_p99 | 0.899 | 0.944 (+5.1%) | 0.927 (+3.2%) |
| pct_above_90 | 1.027 | 1.687 (+64.3%) | 1.406 (+36.9%) |
| pct_below_5 | 11.909 | 15.119 (+27.0%) | 17.172 (+44.2%) |
| mean_sat | 0.645 | 0.671 (+4.0%) | 0.688 (+6.6%) |
| hue_shadows | 228.140 | 227.491 (-0.6°) | 228.443 (+0.3°) |
| hue_mids | 220.772 | 223.785 (+3.0°) | 224.252 (+3.5°) |
| hue_highs | 213.040 | 217.704 (+4.7°) | 219.621 (+6.6°) |
| glow_r50 | 0.021 | 0.028 (+32.4%) | 0.026 (+20.6%) |
| glow_r25 | 0.081 | 0.043 (-47.3%) | 0.054 (-32.6%) |
| glow_r10 | 0.094 | 0.047 (-50.3%) | 0.084 (-11.3%) |
| contrast_top | 0.700 | 0.735 (+5.0%) | 0.671 (-4.1%) |
| contrast_mid | 0.621 | 0.739 (+19.1%) | 0.699 (+12.7%) |
| contrast_bottom | 0.480 | 0.551 (+14.9%) | 0.464 (-3.3%) |
| haze_ratio_far_near | 0.181 | 0.084 (-53.3%) | 0.062 (-65.6%) |
| grain_std | 0.277 | 0.282 (+1.7%) | 0.315 (+13.7%) |
| detail_lapvar | 12.872 | 15.197 (+18.1%) | 12.276 (-4.6%) |
| vignette_corner_center | 0.748 | 0.365 (-51.2%) | 0.342 (-54.2%) |

#### Look table, reference B (average of 5 frames across the clip)

| measure | reference | 03-V1-microbe-drift (diff) | 04-V2-microbe-drift (diff) |
|---|---|---|---|
| lum_p1 | 0.455 | 0.472 (+3.7%) | 0.435 (-4.3%) |
| lum_p5 | 0.508 | 0.511 (+0.5%) | 0.480 (-5.6%) |
| lum_p50 | 0.875 | 0.874 (-0.0%) | 0.882 (+0.9%) |
| lum_p95 | 0.917 | 0.908 (-1.0%) | 0.915 (-0.3%) |
| lum_p99 | 0.920 | 0.914 (-0.6%) | 0.918 (-0.2%) |
| pct_above_90 | 33.886 | 22.017 (-35.0%) | 34.189 (+0.9%) |
| pct_below_5 | 0.000 | 0.000 (+0.0%) | 0.000 (+0.0%) |
| mean_sat | 0.127 | 0.120 (-5.1%) | 0.122 (-4.1%) |
| hue_shadows | 209.529 | 216.270 (+6.7°) | 331.680 (+122.2°) |
| hue_mids | 210.719 | 223.708 (+13.0°) | 335.192 (+124.5°) |
| hue_highs | 253.983 | 243.406 (-10.6°) | 345.910 (+91.9°) |
| glow_r50 | 0.027 | 0.047 (+74.4%) | 0.050 (+86.0%) |
| glow_r25 | 0.036 | 0.053 (+44.8%) | 0.057 (+58.6%) |
| glow_r10 | 0.038 | 0.054 (+43.3%) | 0.059 (+58.3%) |
| contrast_top | 0.361 | 0.401 (+11.1%) | 0.438 (+21.3%) |
| contrast_mid | 0.420 | 0.401 (-4.4%) | 0.439 (+4.5%) |
| contrast_bottom | 0.408 | 0.389 (-4.6%) | 0.426 (+4.6%) |
| haze_ratio_far_near | 0.385 | 0.343 (-10.9%) | 0.331 (-14.0%) |
| grain_std | 0.379 | 0.347 (-8.6%) | 0.334 (-11.8%) |
| detail_lapvar | 0.323 | 0.176 (-45.5%) | 0.208 (-35.6%) |
| vignette_corner_center | 1.005 | 0.993 (-1.1%) | 0.993 (-1.1%) |


**Stability:** no flicker or jumps in light, haze or grain. The largest frame-to-frame jump in mean luma (0–255) is 1.83 (A V1, during the fast pull-back), 1.07 (A V2), 0.28 (B V1) and 0.27 (B V2). Grain is a hash of pixel and frame, so its strength is constant.

**Robot measures within ±10 % / ±10° throughout:** p95, p99, mean saturation, all three hues, contrast in the top third, and grain. p50 is borderline at −10.7 %.
**Robot measures outside the target:**
- Deep blacks are darker: p1/p5 are about 0.015 lower in absolute terms, and 15 % of pixels are below 5 % luminance against 12 % in the reference.
- Halo radii are about half the reference's.
- The haze ratio is lower.
- The vignette ratio is lower, because our frame centre (table, HUD) is brighter.

Three look-over-time attempts were made: exposure 1.12 → 1.22 → 1.34 with bloom/vignette changes. Widening the bloom enough to match the halo radii lifted the black level well above the reference: p5 went to 0.11 and the share below 5 % fell to about 1 %. The darker top/black level was kept and the narrower halo accepted.

**Microbe measures within target:** p1, p5, p50, p95, p99, saturation, hue of shadows, contrast in the mid and bottom thirds, haze, grain and vignette.
**Microbe measures outside the target:**
- Share of pure background (> 90 % luminance) is 22 % against 34 %: our bokeh covers more of the frame, as the visual reviewers kept asking for.
- Mid-tone hue is +13°: the cyan-blue cells are faded toward a background that sits on the lavender side, as the reference's does.
- Detail is about −45 %. The reference's watermark text and compression edges dominate its high-frequency energy.

## 4. Technical checks (step 8)


| video | res | codec | pix_fmt | fps | frames (ref) | duration s (ref) | audio | decode errors | black frames | frozen pairs | max luma jump (0-255) | min inter-frame diff |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01-V1-robot-holotable | 1920×1080 | h264 | yuv420p | 30/1 | 300 (300) | 10.0000 (10.0040) | 0 | none | 0 | 0 | 1.81 | 0.26 |
| 02-V2-robot-holotable | 1920×1080 | h264 | yuv420p | 30/1 | 300 (300) | 10.0000 (10.0040) | 0 | none | 0 | 0 | 1.07 | 0.26 |
| 03-V1-microbe-drift | 1920×1080 | h264 | yuv420p | 30/1 | 211 (211) | 7.0333 (7.0333) | 0 | none | 0 | 0 | 0.28 | 0.89 |
| 04-V2-microbe-drift | 1920×1080 | h264 | yuv420p | 30/1 | 211 (211) | 7.0333 (7.0333) | 0 | none | 0 | 0 | 0.27 | 0.89 |

| Check | Result | Measured |
|---|---|---|
| 1. Specs | **PASS** (all 4) | 1920×1080, h264, yuv420p, 30/1, no audio. The A reference has a music track, but no audio asset was provided, so the renders are silent as instructed. |
| 2. Duration | **PASS** | A: 300 frames, 10.000 s (ref 10.000 s video / 10.004 s container). B: 211 frames, 7.0333 s (ref 7.0333 s). Difference 0 frames. |
| 3. Integrity (`ffmpeg -v error … -f null -`) | **PASS** | no errors on any file |
| 4. Frame scan | **PASS** | No black frames, no frozen pairs (minimum inter-frame difference 0.26–0.89), no flicker. Contact sheets at 1 fps are in `qc/contact-*.png`; the black tiles on the microbe sheets are just unused grid slots for a 7 s clip. |
| 5. Loop | **N/A** | Neither reference loops. |
| 6. Determinism | **PASS** | Robot frame 150 rendered cold (`remotion still`) against the same frame inside a 140–150 sequence render: pixel-identical (md5 86fa3d77…). Microbe frame 105, cold against a 100–105 sequence: pixel-identical (md5 53f3c16c…). |
| 7. Look over time | **PARTIAL** | Core exposure, saturation and hue are in range (see §3). Black level and halo radius (A), and white-background share and mid hue (B), are outside ±10 %. A 4K glow still was judged and passes. |
| 8. Banding/artefacts | **PASS** | ×4 levels stretch of the robot background gradient (`qc/A-banding-x4.png`) and the microbe bokeh falloff (`qc/B-banding-x4.png`): smooth and dithered, with no steps. MSAA on the scene passes; no texture seams. |
| 9. ZIP test | **PASS** | Each ZIP was extracted into a fresh folder, then `npm ci` (no errors) and one 4K (3840×2160) still of **every** composition (V1, V2, LookDev) were rendered with the README command. Robot: 7 s per still including bundling. Microbe: 16–18 s per still (while another render was using the CPU). |
| 11. V2 distinctness | **PASS** | `qc/A-V1-vs-V2.png` (the orbit is obvious at the start and end; the frames converge near 5 s by design) and `qc/B-V1-vs-V2.png` (blue against magenta stain, identical layout). |

## 5. Visual match sub-agents (step 8B.10)

Each round used a fresh agent that saw only 3 reference and 3 render frames (start/middle/end).

**A V1:**
- **Round 1.** Notes:
  - robots read as "balloon" toys;
  - top background too light;
  - icons too high, with pale fills;
  - pedestal dimmer than the ref;
  - floor too glossy;
  - dashboard lacked colour;
  - robot bloom;
  - the opening should be close, with a huge right-hand foreground robot;
  - gesture timing reversed.

  Fixed: segmented limbs (dark bands), a visor eye, dark-filled icon plates placed lower with the pen on the board corner, brighter HUD, bloom threshold 1.1 → 1.45, closer opening, re-timed gestures.
- **Round 2.** Notes:
  - heads too big and level;
  - haze column and shafts;
  - camera holds at the end where the ref pushes in;
  - dashboard white;
  - broad base glow;
  - right pair should overlap.

  Fixed: smaller heads tilted down, shafts removed, end push-in, coloured card headers, thinner ring, right pair overlapping.
- **Round 3** (final, scored **6/10**). Remaining: robot design (procedural capsules against detailed plated humanoids), near-white highlights, dim HUD, opening crop, floor gloss. Applied: brighter HUD, less of the table-centre hotspot, softer highlights, glossier floor, wider opening, plus the exposure fix from §3.

**A V2:**
- Change clearly visible? **Yes** (both checks).
- Same concept and quality? The reviewers answered **No**, but against the *reference*, for the same reasons as V1 (robot detail, dashboard density). V2 shares every asset, light and look setting with V1, and the only difference is the camera path. So V2 matches V1 in concept and quality, and the remaining gap is the V1 gap described above.

**B V1:**
- **Round 1.** Notes:
  - cells too saturated and glassy;
  - foreground blur too faint;
  - spiky cells missing;
  - empty centre at the end;
  - washed-out bokeh;
  - motion read as a drift.

  Fixed: only far layers fade (foreground blur stays dense), spiky cells kept side-on, late-arriving hero cells, stronger forward dolly, fins redesigned.
- **Round 2.** Notes:
  - spiky cells fat and furry;
  - centre cluster too dense;
  - sparse bokeh;
  - near cells too sharp (the focus was locked to the hero plane);
  - too static.

  Fixed: focus distance now constant, so approaching cells defocus as in the reference; more travel; a clear path so no frame-filling blobs; thin, spined spiky cells; more bokeh.
- **Round 3** (final, scored **6/10**). Remaining: spiky cells now too small and grey; cells paler than the ref; rods thinner. Applied: blue, larger, bristlier spiky cells; deeper cores with a lighter rim; fatter late rods; edge foreground cells; no vignette.

**B V2:**
- Palette change clearly visible? **Yes.**
- Same concept? **Yes**, and the reviewer said the opening "copies the reference almost shape for shape".
- Same quality? **No**, for the same issues as V1: the mid-shot is softer, the spiky cells read as ribbed capsules, the mid-distance is busier.

All notes are in `work/qc/*-match-*.md` and `*-check-*.md`.

## 6. Render times

Machine: 4 vCPU, no GPU. WebGL 2 ran on SwiftShader via ANGLE in a Chrome headless shell.

| Video | 1080p measured | 4K estimate |
|---|---|---|
| robot-holotable V1/V2 | 211–224 s per 300 frames, so **0.74 s/frame** | ≈3 s/frame (4× pixels). One 4K still took 7 s wall time including bundling. |
| microbe-drift V1/V2 | 1293–1423 s per 211 frames, so **6.1–6.7 s/frame** | ≈25 s/frame. One 4K still took 16–18 s wall time on a loaded CPU. |

A machine with a real GPU will be many times faster. The microbe cost is the 15-layer depth-of-field compositor (render plus 2-pass Gaussian per occupied layer).

## 7. What could not be matched, and why

1. **Robot character detail.** The reference robots are detailed, sculpted, plated characters, presumably a purchased or bespoke rig. Ours are built procedurally from primitives (an original design, as required). Reviewers consistently scored this as the largest gap. Closer matching needs hand-modelled hard-surface robot parts, for example built with Sculta or in a DCC tool, plus a rig. That is beyond what was possible in this session.
2. **Robot camera opening.** The reference's first frame has a very close right-hand foreground robot. Our opening is a compromise between that and keeping the left robot and lock icon in frame.
3. **Dashboard text.** The reference UI has real text. Ours uses rounded bars on purpose: no fonts to load, no brand text, and deterministic output.
4. **Robot glow halo radius and black level.** Both cannot match at the same time with one bloom (see §3). The black level was prioritised.
5. **Microbe spiky cells and exact layout over time.** The opening layout was hand-matched. Later frames come from a seeded random population plus hand-placed "late arrival" cells, so mid and end compositions are similar in kind but not shape for shape. The spiky ("ciliated") cells are a vertex-displacement approximation.
6. **Microbe white share and hue of mids.** These trade off against the bokeh density the visual reviewers asked for (see §3).
7. **Reference artefacts not reproduced, on purpose:** the stock watermark, the compression blockiness/softness, and the stock music track.
8. **Remotion browser.** Remotion's own Chrome Headless Shell download is blocked in this sandbox (`remotion.media`), so `remotion.config.ts` falls back to a local headless shell when one exists, or to `REMOTION_BROWSER`. On a normal machine Remotion uses its own browser.
