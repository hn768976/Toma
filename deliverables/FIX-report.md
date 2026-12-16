# Fix report: robot-holotable and microbe-drift

All four videos are re-rendered with the **same file names, specs and frame counts**:
- 1920×1080, H.264, yuv420p, 30/1, no audio.
- robot-holotable: 300 frames (10.000 s).
- microbe-drift: 211 frames (7.033 s).

Every fix is carried into the V2 composition. The V2 changes are unchanged: an orbiting camera for the robots, a magenta stain for the microbes.

The updated ZIPs are `robot-holotable-project.zip` and `microbe-drift-project.zip`.

## What changed

### robot-holotable

1. **Robots, more detail.**
   - Rigid shell parts are rebuilt in **Sculta** (`models/robot-parts.sculta`, `npx -y sculta-3d@0.4.7 eval --strict --scene`): a lofted torso with a recessed chest panel and a dark inlay, a dark belt, a helmet with a recessed dark visor face, and side ear caps.
   - Limbs are revolved shells: thighs and shins with dark inlays, forearms, upper arms and beveled boots with a dark sole.
   - The GLB is embedded (`src/scene/robotPartsData.ts`) and read synchronously by a tiny parser (`src/scene/glb.ts`), so there is no async loading and determinism is kept. Posing stays in three.js.
   - Dark-grey **ball joints with visible gaps** at shoulders, elbows, hips, knees and ankles.
   - **Two small glowing eyes** on the visor.
   - The silhouette is slimmed by 10 %.
2. **Chrome.**
   - The environment is now a **`RoomEnvironment` PMREM** (walls tinted navy, softboxes kept bright) plus **5 bright strip lights**.
   - Every robot gets its own **blue rim spot light from behind**.
   - The shell is more metallic, with roughness tuned to 0.42 so it stays bright without hard pings.
3. **Camera and layout.**
   - The end frame is **closer and lower** (5.25 m against 5.75 m, height 1.18 against 1.30), so the robots are bigger and the floor is cut off slightly at the bottom.
   - The **front-right robot is moved to the right foreground** (z 1.5, back three-quarters to camera).
   - The opening is a lower, closer shot, so the pull-back is visible.
   - Icons sit just above the robots' heads, with the pen tile above the back-left robot.
   - V2 (orbit) gets the same closer distances.
4. **Highlights.** Exposure was lowered; icon, ring and strip emissives were trimmed; bloom was reduced. The share of pixels above 90 % went from **+75–92 % over the reference to +12–28 %**.
5. **Screen.** It is about 5 % larger (1.38 × 0.80 m), turned 7° so the glass reads in perspective, and has a faint **glass edge with an RGB-split refraction bevel**. The invented UI is kept, with a more transparent panel.

### microbe-drift

1. **Background.** It is lifted to `#efeef1` (V2 `#f2eeee`), with a faint blue-grey haze from the far bokeh. Measured through the H.264 encode, the near-white share went from **19–26 % to 32–35 %**, against the reference's 30–37 %, and p99 matches at 0.93.
2. **Spiky microbes.** A few small cells with **fine radial spines** (an ellipsoid body with displaced cilia) are spread through depth: 6 hero cells plus about 3.5 % of the random population.
3. **No see-through cells.**
   - Every cell body is **opaque**: depth test and **depth write on**, no blending inside a layer, alpha = 1.
   - Softness now comes from shading only: a slightly darker core, a **lighter fresnel rim** and a bumpy surface.
   - The depth-of-field compositor no longer fades layers with alpha. Defocused layers are **lightened in colour** toward the medium.
   - In-focus and near-camera layers have their blurred coverage **re-solidified**, so a blurred foreground cell is a solid soft shape that **fully covers** what is behind it.
4. **Foreground blur.**
   - Lighter in colour (tinted toward the medium) and less blurred (blur strength −24 %, maximum blur −33 %).
   - The camera path is kept clear of frame-filling blobs (clearance 1.7 → 2.3 m).
   - The dolly is a little slower, so near objects grow more gently.
5. **Colour.** It shifts toward the reference's teal-blue. The reference's mid-cell colour is #5e8cb5, hue 208°; ours was hue 216° and is now 212°.

## Look numbers: before and after

Measured with `scripts/measure-look.py` on 3 matching moments of each final MP4 and its reference.
- `cell_hue` = mean hue of saturated subject pixels.
- Targets: p1/p50/p99 within ±10 %, share above 90 % within ±30 %, cell hue within ±10°.
- For V2, the measures its change affects are not targets: all composition-driven values for the robot orbit, and hue plus the luminance of the coloured darks (p1) for the magenta stain.

**01-V1-robot-holotable** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.038 | 0.043 (+11.2%) ✗ | 0.039 (+2.5%) ✓ | ±10% |
| 0.1 | lum_p50 | 0.298 | 0.275 (-7.9%) ✓ | 0.285 (-4.5%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.923 | 0.970 (+5.0%) ✓ | 0.930 (+0.8%) ✓ | ±10% |
| 0.1 | pct_above_90 | 1.600 | 2.855 (+78.4%) ✗ | 1.788 (+11.7%) ✓ | ±30% |
| 0.1 | cell_hue | 217.428 | 221.548 (+4.1°) ✓ | 222.384 (+5.0°) ✓ | ±10° |
| 5.0 | lum_p1 | 0.030 | 0.017 (-42.2%) ✗ | 0.028 (-4.4%) ✓ | ±10% |
| 5.0 | lum_p50 | 0.203 | 0.191 (-6.0%) ✓ | 0.197 (-2.8%) ✓ | ±10% |
| 5.0 | lum_p99 | 0.891 | 0.940 (+5.5%) ✓ | 0.904 (+1.5%) ✓ | ±10% |
| 5.0 | pct_above_90 | 0.868 | 1.522 (+75.4%) ✗ | 1.085 (+25.1%) ✓ | ±30% |
| 5.0 | cell_hue | 223.513 | 224.876 (+1.4°) ✓ | 226.143 (+2.6°) ✓ | ±10° |
| 9.9 | lum_p1 | 0.033 | 0.024 (-28.6%) ✗ | 0.032 (-2.3%) ✓ | ±10% |
| 9.9 | lum_p50 | 0.236 | 0.213 (-9.6%) ✓ | 0.202 (-14.4%) ✗ | ±10% |
| 9.9 | lum_p99 | 0.895 | 0.949 (+6.0%) ✓ | 0.909 (+1.6%) ✓ | ±10% |
| 9.9 | pct_above_90 | 0.931 | 1.784 (+91.5%) ✗ | 1.192 (+28.0%) ✓ | ±30% |
| 9.9 | cell_hue | 221.584 | 223.959 (+2.4°) ✓ | 225.704 (+4.1°) ✓ | ±10° |

**02-V2-robot-holotable** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.038 | 0.051 (+31.6%) ✗ | 0.065 (+68.8%) ✗ | ±10% |
| 0.1 | lum_p50 | 0.298 | 0.271 (-9.3%) ✓ | 0.285 (-4.6%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.923 | 0.974 (+5.5%) ✓ | 0.943 (+2.2%) ✓ | ±10% |
| 0.1 | pct_above_90 | 1.600 | 2.684 (+67.7%) ✗ | 2.914 (+82.1%) ✗ | ±30% |
| 0.1 | cell_hue | 217.428 | 220.470 (+3.0°) ✓ | 222.860 (+5.4°) ✓ | ±10° |
| 5.0 | lum_p1 | 0.030 | 0.015 (-49.7%) ✗ | 0.035 (+17.4%) ✗ | ±10% |
| 5.0 | lum_p50 | 0.203 | 0.190 (-6.3%) ✓ | 0.234 (+15.6%) ✗ | ±10% |
| 5.0 | lum_p99 | 0.891 | 0.926 (+3.9%) ✓ | 0.918 (+3.0%) ✓ | ±10% |
| 5.0 | pct_above_90 | 0.868 | 1.299 (+49.7%) ✗ | 1.406 (+62.1%) ✗ | ±30% |
| 5.0 | cell_hue | 223.513 | 225.462 (+1.9°) ✓ | 224.887 (+1.4°) ✓ | ±10° |
| 9.9 | lum_p1 | 0.033 | 0.011 (-67.6%) ✗ | 0.028 (-14.1%) ✗ | ±10% |
| 9.9 | lum_p50 | 0.236 | 0.159 (-32.8%) ✗ | 0.198 (-16.2%) ✗ | ±10% |
| 9.9 | lum_p99 | 0.895 | 0.915 (+2.2%) ✓ | 0.914 (+2.2%) ✓ | ±10% |
| 9.9 | pct_above_90 | 0.931 | 1.161 (+24.7%) ✓ | 1.233 (+32.3%) ✗ | ±30% |
| 9.9 | cell_hue | 221.584 | 226.318 (+4.7°) ✓ | 226.147 (+4.6°) ✓ | ±10° |

**03-V1-microbe-drift** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.461 | 0.458 (-0.8%) ✓ | 0.469 (+1.6%) ✓ | ±10% |
| 0.1 | lum_p50 | 0.867 | 0.875 (+0.8%) ✓ | 0.878 (+1.3%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.919 | 0.911 (-0.8%) ✓ | 0.931 (+1.3%) ✓ | ±10% |
| 0.1 | pct_above_90 | 30.306 | 18.946 (-37.5%) ✗ | 31.552 (+4.1%) ✓ | ±30% |
| 0.1 | cell_hue | 209.062 | 215.877 (+6.8°) ✓ | 211.931 (+2.9°) ✓ | ±10° |
| 3.5 | lum_p1 | 0.453 | 0.480 (+5.9%) ✓ | 0.492 (+8.6%) ✓ | ±10% |
| 3.5 | lum_p50 | 0.872 | 0.870 (-0.2%) ✓ | 0.877 (+0.5%) ✓ | ±10% |
| 3.5 | lum_p99 | 0.920 | 0.911 (-0.9%) ✓ | 0.931 (+1.3%) ✓ | ±10% |
| 3.5 | pct_above_90 | 33.319 | 20.044 (-39.8%) ✗ | 32.837 (-1.4%) ✓ | ±30% |
| 3.5 | cell_hue | 208.648 | 216.163 (+7.5°) ✓ | 212.192 (+3.5°) ✓ | ±10° |
| 6.9 | lum_p1 | 0.449 | 0.462 (+2.8%) ✓ | 0.482 (+7.2%) ✓ | ±10% |
| 6.9 | lum_p50 | 0.882 | 0.879 (-0.3%) ✓ | 0.880 (-0.2%) ✓ | ±10% |
| 6.9 | lum_p99 | 0.920 | 0.915 (-0.5%) ✓ | 0.931 (+1.2%) ✓ | ±10% |
| 6.9 | pct_above_90 | 36.608 | 25.754 (-29.6%) ✓ | 35.121 (-4.1%) ✓ | ±30% |
| 6.9 | cell_hue | 208.880 | 215.975 (+7.1°) ✓ | 212.355 (+3.5°) ✓ | ±10° |

**04-V2-microbe-drift** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.461 | 0.423 (-8.4%) ✓ | 0.363 (-21.4%) ✗ | ±10% |
| 0.1 | lum_p50 | 0.867 | 0.884 (+1.9%) ✓ | 0.879 (+1.3%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.919 | 0.918 (-0.2%) ✓ | 0.929 (+1.1%) ✓ | ±10% |
| 0.1 | pct_above_90 | 30.306 | 32.718 (+8.0%) ✓ | 32.142 (+6.1%) ✓ | ±30% |
| 0.1 | cell_hue | 209.062 | 331.843 (+122.8°) ✗ | 331.093 (+122.0°) ✗ | ±10° |
| 3.5 | lum_p1 | 0.453 | 0.443 (-2.3%) ✓ | 0.393 (-13.3%) ✗ | ±10% |
| 3.5 | lum_p50 | 0.872 | 0.874 (+0.2%) ✓ | 0.876 (+0.4%) ✓ | ±10% |
| 3.5 | lum_p99 | 0.920 | 0.918 (-0.2%) ✓ | 0.930 (+1.1%) ✓ | ±10% |
| 3.5 | pct_above_90 | 33.319 | 30.922 (-7.2%) ✓ | 33.562 (+0.7%) ✓ | ±30% |
| 3.5 | cell_hue | 208.648 | 332.004 (+123.4°) ✗ | 331.477 (+122.8°) ✗ | ±10° |
| 6.9 | lum_p1 | 0.449 | 0.430 (-4.3%) ✓ | 0.374 (-16.8%) ✗ | ±10% |
| 6.9 | lum_p50 | 0.882 | 0.888 (+0.7%) ✓ | 0.880 (-0.2%) ✓ | ±10% |
| 6.9 | lum_p99 | 0.920 | 0.918 (-0.2%) ✓ | 0.929 (+1.1%) ✓ | ±10% |
| 6.9 | pct_above_90 | 36.608 | 37.813 (+3.3%) ✓ | 35.733 (-2.4%) ✓ | ±30% |
| 6.9 | cell_hue | 208.880 | 331.848 (+123.0°) ✗ | 331.452 (+122.6°) ✗ | ±10° |

**Summary**

**robot V1:**
- Before: 9 of 15 values in target.
- After: **14 of 15**.
- The one miss is p50 at 9.9 s, at −14 %. The reference brightens at its end; a push-in that matched p50 pushed the blown-highlight share to +55 %, so I kept the balanced setting.

**microbe V1:**
- Before: 13 of 15 (near-white share −38 % and −40 % at two moments; cell hue was +7°, inside the ±10° target but violet-leaning).
- After: **15 of 15**.

**V2:** every value not driven by the intended change is in target (p50, p99 and near-white share for the microbes).

## Determinism, specs, V2

**Specs:** all 4 files are 1920×1080, h264, yuv420p, 30/1. Frame counts are 300 / 300 / 211 / 211. There is no audio, full decodes show no errors, and there are no black frames or frozen runs. The largest frame-to-frame luma jump is 2.05 out of 255 (during the robot pull-back).

**Determinism:** a cold `remotion still` is pixel-identical to the same frame inside a sequence render.
- Robot frame 150: md5 `7135001a561a…`.
- Microbe frame 105: md5 `a3d97ab30eb3…`.

**Loops:** neither reference loops, so this is not applicable.

**ZIP test:** each ZIP was extracted into a fresh folder, `npm ci` ran, and a 4K (3840×2160) still of V1, V2 and LookDev was rendered. Every one passed.

**4K glow still** (`qc/A-4k-glow-crop.png`): white cores and blue halos on the icons.

**V2 checks by fresh sub-agents:**
- Robot: the change is clearly visible, and V1 and V2 share the same design.
- Microbe: the palette change is clearly visible; V1 and V2 have the same cells, motion and depth of field; all cells are opaque; spiky microbes and a bright background are present in both.

## Sub-agent notes and fixes

Each round used a fresh agent, given only 3 reference frames and 3 of ours at the same times.

### robot-holotable V1

**Round 1 (about 35 %).**
- Notes:
  - the camera move was gone;
  - robots were cropped with no empty space;
  - icons were weak and clipped;
  - the screen was opaque;
  - the table colours were wrong;
  - the image leaned purple;
  - edges sparkled.
- Fixes:
  - balanced the closer framing against the reference's full-body wide shot;
  - restored the pull-back;
  - placed icons above the heads;
  - made the panel translucent;
  - steel table with a saturated cyan ring;
  - bluer floor and background;
  - softer rim lights and rougher shells;
  - slimmer silhouette.

**Round 2 (about 50 %).**
- Notes:
  - neck stalk visible;
  - pure-black joints;
  - dark table;
  - dim floor;
  - screen too low and wide;
  - end push-in;
  - pen icon placement.
- Fixes:
  - short dark neck;
  - dark-grey joints;
  - light steel pedestal;
  - floor reflections raised;
  - screen raised and resized;
  - end held steady;
  - pen tile moved above the back-left robot.

**Round 3 (about 60 %).**
- Notes:
  - the opening wasn't close enough;
  - there were no wall streaks;
  - the floor needed more reflection;
  - the screen was flat to camera;
  - the base ring was pale and the rim thin;
  - the chart icon sat high;
  - the back-right robot touched the screen late.
- Fixes:
  - lower, closer opening;
  - faint vertical wall streaks;
  - floor reflection 0.5;
  - screen turned 7°;
  - neon ring;
  - two-tier rim;
  - wider pedestal;
  - icon lowered;
  - gesture earlier.
- Remaining after round 3: robot character design. Reviewers still see the shells as simpler than the reference's sculpted humanoids. The reference also has one eye where we have two, as you asked.

### microbe-drift V1

**Round 1 (about 65 %).**
- Notes:
  - cells too dark and saturated;
  - crisp grain;
  - spiky cells were dark caterpillars;
  - foreground blobs too heavy;
  - bokeh too contrasty;
  - in-focus cells confirmed opaque.
- Fixes:
  - lighter cells;
  - softer texture;
  - rim glow;
  - lighter far and near layers.

**Round 2 (about 62 %).**
- Notes:
  - colour too pastel, with a whitish rim halo;
  - not dark enough;
  - spiky cells wrong;
  - foreground missing at the start;
  - mid frame too soft;
  - see-through: mostly no.
- Fixes:
  - steel-blue palette;
  - less halo;
  - lumpier relief;
  - spiky cells at reference size;
  - focus pulls 8 → 6.2 m so a sharp layer stays;
  - foreground layers less faded.

**Round 3 (about 60 %), on the final-render frames.**
- Notes:
  - crowded;
  - foreground far too blurred;
  - **see-through: yes** (a blurred rod over the central rod; small spheres through a blurred sphere);
  - background greyer;
  - spiky cells look like ribbed springs.
- Fixes:
  - in-focus and near layers' blurred coverage re-solidified (the real cause of the see-through look);
  - less blur;
  - wider clear path;
  - slower dolly;
  - spiny ellipsoid microbes;
  - background lifted by one level.
- My zoomed overlap checks and the final V2 agent both confirm all cells are now opaque. The final V1 frames were not given a fourth review round.

## Render times

| Video | 1080p measured | 4K estimate |
|---|---|---|
| robot-holotable V1/V2 | 310–363 s per 300 frames, so **≈1.1 s/frame** (the new environment and 4 rim lights cost more) | ≈4–5 s/frame |
| microbe-drift V1/V2 | 1862–1922 s per 211 frames, so **≈9 s/frame** (depth-tested MSAA layers) | ≈35 s/frame |

Measured on 4 vCPU with no GPU (SwiftShader via ANGLE).

## Still not matching

1. **Robot characters.** The Sculta shells, inlays and ball joints are a clear step up, but reviewers still read them as simpler and more "toy-like" than the reference's sculpted humanoid rigs. A closer match needs bespoke modelled characters.
2. **Robot end brightness.** p50 is −14 % at 9.9 s (see above).
3. **Microbe surface look.** Reviewers describe the reference cells as glassier, with darker edges. We follow your spec instead: solid bodies, a darker core and a lighter fresnel rim. The reference's spiky microbes are also longer and hairier than ours.
4. **Exact later layouts.** The microbe start frame is hand-matched. Mid and end frames are similar in kind but not shape for shape, and our mid-ground is a little busier.
