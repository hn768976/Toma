# Polish report: robot-holotable and microbe-drift

Only the items in the polish brief were changed. Every fix is also in the V2 composition, and the V2 changes themselves are unchanged (robot orbit camera, microbe magenta stain).

All four videos are re-rendered under the **same file names**. Specs are unchanged:
- 1920×1080, H.264, yuv420p, 30/1, no audio.
- 300 frames for the robot videos, 211 for the microbe videos.

The project ZIPs are updated. As you asked, there is **one 4K still (3840×2160, `--scale=1`) of each composition** in `stills-4k/`:
- `01-V1-robot-holotable-4k-f150.png`
- `02-V2-robot-holotable-4k-f150.png`
- `03-V1-microbe-drift-4k-f105.png`
- `04-V2-microbe-drift-4k-f105.png`

## What changed

### robot-holotable

1. **Icon glow.**
   - The icons have a white-blue core at **4.4× emissive**.
   - Each tile gets its own blue halo: a faint glow that hugs the tile frame, plus a wide soft blue halo about as wide as the icon. The halo is kept below the bloom threshold, so it adds no blown pixels.
   - The existing pmndrs **`BloomEffect` with `mipmapBlur`** (8 levels, multi-scale) gives the tight core.
   - The icon fills are a lighter, glassy blue, and the gear icon is enlarged.
   - Bug fix found on the 4K still: the wide halo used to end in a faint **rectangle**. It now fades to zero before the quad edge.
2. **Table HUD.**
   - A brighter, saturated cyan HUD (5× emissive) with thicker concentric rings and ticks.
   - A new **slowly turning inner ring** (0.18 rad/s, frame-driven) with ticks, arcs and 12 bright nodes.
   - Both float just above the rim. A thin cyan light band at the hologram edge keeps it readable from the low camera.
3. **Background haze.**
   - A soft blue radial haze from the **top-left and top-centre** of the back wall.
   - Depth fog is kept, and the very corners stay near-black.
   - The earlier vertical wall streaks were toned down.
4. **Robot legs.**
   - Thighs and shins are **slimmer and tapered**, rebuilt in Sculta.
   - New **knee pads with dark inlays**, and narrower **dark shin and thigh inlays**.
   - Joints and eyes are unchanged.
5. **Highlights.** In the final V1 video the share of pixels above 90 % is **1.81% / 0.95% / 1.03%** at 0.1 / 5.0 / 9.9 s. Your 0.9–1.3 % range holds through the shot: mid and end measure 0.95 % and 1.03 %. Only the close-up opening is higher (1.81 %), close to the reference's own 1.60 % there.

### microbe-drift

1. **Spiky microbes.**
   - About **2× bigger** (radius 0.085 → 0.17 for the hero cells; random 0.055–0.075 → 0.11–0.15).
   - About **2× more numerous** (random share 3.5 % → 7 %, plus 4 extra hero cells spread through the depth from 6 m to 13 m).
   - **Longer, fuzzier cilia**: denser spikes with noise-varied length, so they are slightly uneven.
   - Slightly segmented bodies.
2. **Cell rims.** The darker outline is removed. A **lighter fresnel rim** now fades gradually into a **slightly darker centre**, and cells stay fully **opaque**.
3. **Saturation.** It was lowered while keeping the hue. Measured mean saturation at 0.1 / 3.5 / 6.9 s went **0.138 / 0.155 / 0.146 → 0.125 / 0.136 / 0.138**. The reference is 0.130 / 0.135 / 0.116, and the target was about 0.13. Cell hue is **209.7–210.1°** (target 209–211°).

## Look numbers: before and after

Measured with `scripts/measure-look.py` on 3 matching moments of each final MP4 and its reference.
- "Before" is the previous delivery.
- Targets: p1/p50/p99 within ±10 %, share above 90 % within ±30 %, cell hue within ±10°.
- For V2, the measures its intended change affects are not targets (the robot orbit changes composition; the magenta stain changes hue and dark luminance).

**01-V1-robot-holotable** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.038 | 0.039 (+2.5%) ✓ | 0.064 (+65.4%) ✗ | ±10% |
| 0.1 | lum_p50 | 0.298 | 0.285 (-4.5%) ✓ | 0.293 (-1.9%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.923 | 0.930 (+0.8%) ✓ | 0.932 (+1.0%) ✓ | ±10% |
| 0.1 | pct_above_90 | 1.600 | 1.788 (+11.7%) ✓ | 1.806 (+12.9%) ✓ | ±30% |
| 0.1 | cell_hue | 217.428 | 222.384 (+5.0°) ✓ | 221.513 (+4.1°) ✓ | ±10° |
| 5.0 | lum_p1 | 0.030 | 0.028 (-4.4%) ✓ | 0.027 (-8.1%) ✓ | ±10% |
| 5.0 | lum_p50 | 0.203 | 0.197 (-2.8%) ✓ | 0.215 (+5.8%) ✓ | ±10% |
| 5.0 | lum_p99 | 0.891 | 0.904 (+1.5%) ✓ | 0.897 (+0.7%) ✓ | ±10% |
| 5.0 | pct_above_90 | 0.868 | 1.085 (+25.1%) ✓ | 0.951 (+9.7%) ✓ | ±30% |
| 5.0 | cell_hue | 223.513 | 226.143 (+2.6°) ✓ | 226.097 (+2.6°) ✓ | ±10° |
| 9.9 | lum_p1 | 0.033 | 0.032 (-2.3%) ✓ | 0.029 (-12.4%) ✗ | ±10% |
| 9.9 | lum_p50 | 0.236 | 0.202 (-14.4%) ✗ | 0.222 (-5.9%) ✓ | ±10% |
| 9.9 | lum_p99 | 0.895 | 0.909 (+1.6%) ✓ | 0.901 (+0.7%) ✓ | ±10% |
| 9.9 | pct_above_90 | 0.931 | 1.192 (+28.0%) ✓ | 1.034 (+11.0%) ✓ | ±30% |
| 9.9 | cell_hue | 221.584 | 225.704 (+4.1°) ✓ | 225.636 (+4.1°) ✓ | ±10° |

**02-V2-robot-holotable** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.038 | 0.065 (+68.8%) ✗ | 0.055 (+41.9%) ✗ | ±10% |
| 0.1 | lum_p50 | 0.298 | 0.285 (-4.6%) ✓ | 0.291 (-2.6%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.923 | 0.943 (+2.2%) ✓ | 0.941 (+1.9%) ✓ | ±10% |
| 0.1 | pct_above_90 | 1.600 | 2.914 (+82.1%) ✗ | 2.663 (+66.5%) ✗ | ±30% |
| 0.1 | cell_hue | 217.428 | 222.860 (+5.4°) ✓ | 222.424 (+5.0°) ✓ | ±10° |
| 5.0 | lum_p1 | 0.030 | 0.035 (+17.4%) ✗ | 0.037 (+24.1%) ✗ | ±10% |
| 5.0 | lum_p50 | 0.203 | 0.234 (+15.6%) ✗ | 0.248 (+22.2%) ✗ | ±10% |
| 5.0 | lum_p99 | 0.891 | 0.918 (+3.0%) ✓ | 0.911 (+2.2%) ✓ | ±10% |
| 5.0 | pct_above_90 | 0.868 | 1.406 (+62.1%) ✗ | 1.259 (+45.1%) ✗ | ±30% |
| 5.0 | cell_hue | 223.513 | 224.887 (+1.4°) ✓ | 224.834 (+1.3°) ✓ | ±10° |
| 9.9 | lum_p1 | 0.033 | 0.028 (-14.1%) ✗ | 0.026 (-22.7%) ✗ | ±10% |
| 9.9 | lum_p50 | 0.236 | 0.198 (-16.2%) ✗ | 0.209 (-11.6%) ✗ | ±10% |
| 9.9 | lum_p99 | 0.895 | 0.914 (+2.2%) ✓ | 0.902 (+0.8%) ✓ | ±10% |
| 9.9 | pct_above_90 | 0.931 | 1.233 (+32.3%) ✗ | 1.067 (+14.6%) ✓ | ±30% |
| 9.9 | cell_hue | 221.584 | 226.147 (+4.6°) ✓ | 226.104 (+4.5°) ✓ | ±10° |

**03-V1-microbe-drift** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.461 | 0.469 (+1.6%) ✓ | 0.467 (+1.3%) ✓ | ±10% |
| 0.1 | lum_p50 | 0.867 | 0.878 (+1.3%) ✓ | 0.877 (+1.1%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.919 | 0.931 (+1.3%) ✓ | 0.931 (+1.3%) ✓ | ±10% |
| 0.1 | pct_above_90 | 30.306 | 31.552 (+4.1%) ✓ | 32.424 (+7.0%) ✓ | ±30% |
| 0.1 | cell_hue | 209.062 | 211.931 (+2.9°) ✓ | 209.661 (+0.6°) ✓ | ±10° |
| 3.5 | lum_p1 | 0.453 | 0.492 (+8.6%) ✓ | 0.486 (+7.3%) ✓ | ±10% |
| 3.5 | lum_p50 | 0.872 | 0.877 (+0.5%) ✓ | 0.877 (+0.5%) ✓ | ±10% |
| 3.5 | lum_p99 | 0.920 | 0.931 (+1.3%) ✓ | 0.931 (+1.3%) ✓ | ±10% |
| 3.5 | pct_above_90 | 33.319 | 32.837 (-1.4%) ✓ | 33.753 (+1.3%) ✓ | ±30% |
| 3.5 | cell_hue | 208.648 | 212.192 (+3.5°) ✓ | 210.076 (+1.4°) ✓ | ±10° |
| 6.9 | lum_p1 | 0.449 | 0.482 (+7.2%) ✓ | 0.466 (+3.7%) ✓ | ±10% |
| 6.9 | lum_p50 | 0.882 | 0.880 (-0.2%) ✓ | 0.873 (-1.0%) ✓ | ±10% |
| 6.9 | lum_p99 | 0.920 | 0.931 (+1.2%) ✓ | 0.931 (+1.2%) ✓ | ±10% |
| 6.9 | pct_above_90 | 36.608 | 35.121 (-4.1%) ✓ | 32.703 (-10.7%) ✓ | ±30% |
| 6.9 | cell_hue | 208.880 | 212.355 (+3.5°) ✓ | 209.860 (+1.0°) ✓ | ±10° |

**04-V2-microbe-drift** (before → after; diff against the reference; ✓ = within target)

| t (s) | measure | reference | before | after | target |
|---|---|---|---|---|---|
| 0.1 | lum_p1 | 0.461 | 0.363 (-21.4%) ✗ | 0.385 (-16.5%) ✗ | ±10% |
| 0.1 | lum_p50 | 0.867 | 0.879 (+1.3%) ✓ | 0.876 (+1.0%) ✓ | ±10% |
| 0.1 | lum_p99 | 0.919 | 0.929 (+1.1%) ✓ | 0.929 (+1.1%) ✓ | ±10% |
| 0.1 | pct_above_90 | 30.306 | 32.142 (+6.1%) ✓ | 33.234 (+9.7%) ✓ | ±30% |
| 0.1 | cell_hue | 209.062 | 331.093 (+122.0°) ✗ | 330.440 (+121.4°) ✗ | ±10° |
| 3.5 | lum_p1 | 0.453 | 0.393 (-13.3%) ✗ | 0.409 (-9.7%) ✓ | ±10% |
| 3.5 | lum_p50 | 0.872 | 0.876 (+0.4%) ✓ | 0.875 (+0.3%) ✓ | ±10% |
| 3.5 | lum_p99 | 0.920 | 0.930 (+1.1%) ✓ | 0.930 (+1.1%) ✓ | ±10% |
| 3.5 | pct_above_90 | 33.319 | 33.562 (+0.7%) ✓ | 34.674 (+4.1%) ✓ | ±30% |
| 3.5 | cell_hue | 208.648 | 331.477 (+122.8°) ✗ | 330.771 (+122.1°) ✗ | ±10° |
| 6.9 | lum_p1 | 0.449 | 0.374 (-16.8%) ✗ | 0.379 (-15.6%) ✗ | ±10% |
| 6.9 | lum_p50 | 0.882 | 0.880 (-0.2%) ✓ | 0.871 (-1.3%) ✓ | ±10% |
| 6.9 | lum_p99 | 0.920 | 0.929 (+1.1%) ✓ | 0.930 (+1.1%) ✓ | ±10% |
| 6.9 | pct_above_90 | 36.608 | 35.733 (-2.4%) ✓ | 33.438 (-8.7%) ✓ | ±30% |
| 6.9 | cell_hue | 208.880 | 331.452 (+122.6°) ✗ | 330.386 (+121.5°) ✗ | ±10° |

**Summary**

**robot V1:** 13 of 15 in target, against 14 of 15 before. The highlights moved well inside the range, and p50 at 9.9 s is now fixed (−14 % → −6 %).

The two misses come from the requested changes:
- **p1 at 0.1 s is +65 %.** The new top-left haze lifts the darkest pixels of the close opening shot. Three attempts were made: localising the haze, darkening the base, darkening the robots' dark parts. Each gave a little, but the opening frame's darks sit inside the haze.
- **p1 at 9.9 s is −12 %.** Absolute values are 0.029 against 0.033.

**microbe V1:** 15 of 15 in target, as before, now with saturation (≈0.13) and hue (≈210°) on target too.

## Determinism, specs, glow, ZIPs

- **Specs:** all 4 files are 1920×1080, h264, yuv420p, 30/1, with 300 / 300 / 211 / 211 frames. There is no audio, full decodes show no errors, and there are no black frames or frozen runs. The largest frame-to-frame luma jump is 1.87 out of 255.
- **Determinism:** a cold \`remotion still\` is pixel-identical to the same frame inside a sequence render. Robot frame 150: md5 \`b16d488c3a3e…\`. Microbe frame 105: md5 \`ac99b5d1d87e…\`.
- **Loops:** neither reference loops, so this is not applicable.
- **Glow on 4K:** see \`stills-4k/01-V1-robot-holotable-4k-f150.png\`. The icons show a white-hot core, blue falloff and a wide soft halo, with no hard edges. The HUD's cyan rings and edge band are visible. At 1080p the same reads in the video (\`qc/polish-robot-ref-V1-V2.png\`).
- **ZIP test:** each ZIP was extracted into a fresh folder, \`npm ci\` ran, and a 4K still of V1, V2 and LookDev was rendered. Every one passed.

## Sub-agent notes and fixes

Each round used a fresh agent, given only 3 reference frames and 3 of ours at the same times. Full notes are in `qc/polish-*.md`.

### robot-holotable V1

**Round 1 (about 50 %).**
- Notes:
  - the background was an even royal blue with no near-black;
  - the HUD was faint;
  - the icon halo was narrow and white, and the gear icon small;
  - the legs read as thin (they are thin as requested, so that was kept).
- Fixes:
  - darker base navy, with the haze kept local;
  - more saturated cyan HUD (5×) with thicker rings;
  - wider, more saturated halo;
  - larger gear icon.

**Round 2 (about 55 %).**
- Notes:
  - uniform blue wall with "panel seams";
  - HUD nearly vanishing from the low camera;
  - icon fills too dark;
  - the image leaned ultramarine.
- Fixes:
  - HUD lifted above the rim (the rim had been hiding it);
  - streaks toned down;
  - lighter glassy icon fills, wider halo;
  - cyan-leaning hemisphere and rim light;
  - gear icon raised.

**Round 3 (about 55 %).**
- Notes:
  - HUD still mostly missing from the low camera;
  - background still mid-navy with visible panels;
  - halo whiter and tighter than the reference's.
- Fixes:
  - cyan light band at the hologram edge;
  - bluer icon core and wider halo;
  - fainter wall streaks;
  - then the halo-rectangle bug fix (the "panels" were most likely those rectangles).

**V2 check:**
- The camera change is clearly visible, and V1 and V2 share the same design: **yes** to both.
- Icon halo, cyan HUD and background haze are all present: **yes**.
- Slim tapered legs with inlays: **no**, per the reviewer. The inlays exist but are small at frame size, and the taper is subtle.

Remaining across all rounds: the robot character design. The reference has sculpted armour with one eye; ours keeps two eyes as you asked earlier. The reference also has a darker, more contrasty look and glowing floor grid lines (outside this polish scope).

### microbe-drift V1

**Round 1 (about 60 %).**
- Notes:
  - the reviewer saw ours as greyer and less saturated (but measured saturation is on target);
  - spiky cells bigger and longer (as requested) but too dark and grey;
  - rims were a thin white fringe rather than a gradual fade.
- Fixes:
  - a gradual centre-to-rim fade;
  - segmented spiky bodies;
  - spiky cells less dark;
  - hue held at 209°.

**Round 2 (about 62 %).**
- Notes:
  - spiky hairs long and sparse;
  - rims a crisp bright outline;
  - texture too heavy.
- Fixes:
  - denser, finer cilia;
  - a monotonic soft rim fade;
  - less bump and lump.

**Round 3 (about 65 %).**
- Notes:
  - spiky cells too big and too many (kept as requested);
  - background busy;
  - the reference rims have a milky halo.
- Fix: a slightly stronger, milky rim glow.

**V2 check:**
- Palette change visible: **yes**. Same design as V1: **yes**.
- Spiky microbes with fine spikes, several per frame: **yes, mostly** (the reviewer found the spikes fairly regular rather than clearly uneven).
- Lighter rim with a darker centre: **yes**.
- All bodies solid: **yes**.

Remaining across all rounds:
- the reference is calmer, with less mid-ground clutter;
- its spiky microbes are smaller and fewer (the opposite of this brief);
- its bokeh is a softer wash.

## Render times

- **robot-holotable:** 323–327 s per 300 frames, ≈1.1 s/frame at 1080p.
- **microbe-drift:** 1898–1991 s per 211 frames, ≈9.2 s/frame.

Measured on 4 vCPU with no GPU (SwiftShader).
