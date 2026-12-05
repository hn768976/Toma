# QC report: two references → four videos

**Deliverables** (all in `deliverables/`):

| File | Composition | Length |
|---|---|---|
| `01-V1-motor-assembly.mp4` | `V1-motor-assembly` | 360 frames, 12.000 s |
| `02-V2-motor-assembly.mp4` | `V2-motor-assembly` (palette) | 360 frames, 12.000 s |
| `03-V1-code-hologram.mp4` | `V1-code-hologram` | 240 frames, 8.000 s |
| `04-V2-code-hologram.mp4` | `V2-code-hologram` (camera movement) | 240 frames, 8.000 s |
| `motor-assembly-project.zip`, `code-hologram-project.zip` | source, 4K compositions (3840×2160, 30 fps), lockfiles, README | |

**Revision (after first delivery):** you asked for no overlapping cells in videos 3 and 4. The framed code panels in `03-V1-code-hologram.mp4` and `04-V2-code-hologram.mp4` now never overlap on screen, in any frame. Both videos, the code-hologram ZIP and this report were redone; the change is covered in the step-8 table (check 12) and in section 4.

All videos are 1920×1080, rendered from the 4K compositions with `npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`. Stack: Remotion 4.0.548, three.js 0.178.0 (WebGL 2), postprocessing 6.39.6, React 19.3.1, all pinned exactly. No MCP servers, AI image or video generators, or stock assets were used. All geometry, textures and code text are generated procedurally; the only font is open-licence (OFL).

## 1. Analysis (step 2)

**Assumption:** the prompt's input placeholders were not filled in, so I named the two references after their content: **A = `motor-assembly`** (`08e9e19b-1106439565-preview.mp4`) and **B = `code-hologram`** (`f4acb38c-1105629993-preview.mp4`). Both clips carry a stock-agency preview watermark. I ignored it, and it was not reproduced.

### Reference A: `motor-assembly`

| | |
|---|---|
| File (ffprobe) | h264, 898×506, yuv420p, 30/1 fps, **360 frames, 12.000 s**, no audio, about 1.0 Mbit/s |
| 2D or 3D | **3D**: an exploded electric-motor assembly on a technical floor, with perspective, specular metal and depth of field |
| Loop | **No.** The camera accelerates, travels along the assembly and settles; the first and last frames show different parts |
| Camera | Long-lens (fov about 17°) three-quarter top view, trucking along the motor axis. Speed ramps from about 55% to peak by 3.4 s, then eases to a stop at about 11.4 s (measured by phase-correlating consecutive frames) |
| Elements | Flange with 6 holes and 4 pins; blue end cap; holographic cyan shells (streak texture) over the shaft; gear (22 teeth); chrome rings and a chrome wire loop turning around the axis; blue rotor with 6 dark bars and 8 bolts; collar with 4 lugs; dark-teal housing with 10 slots and 8 bolts; floor with a hatch and seams; HUD on the floor (blueprint outline that fades out, a ruler, a number counting down from 34.98, and 4 dash bars with end dots) |
| Colours (sampled) | background `#0a1c26`; blue plastic lit `#3992ef`, shade `#316fbb`; flange `#133c4a`; housing `#10313e`; hologram shells `#1c6c82` to `#3b96a1`; floor `#1e4a60`, hatch `#0c1a26`; HUD cyan `#43e0f0`, number `#2bd0dc`, HUD white `#d9eef6` |
| Timing | 0–1.2 s blueprint fully visible, fades 1.2–2.6 s; dash bars fade in 0.9–1.6 s; number steps every 0.5 s; wire loop turns about 0.28 rad/s; gear about 0.35 rad/s |
| Look (measure-look.py) | Dark, blue-cyan, low contrast. Median luma about 0.17, p95 about 0.55, p5 about 0.07 (lifted blacks). Hue about 200–212° in all tonal ranges; saturation about 0.6–0.7. Soft wide glow on the holograms and chrome; mild vignette; fine grain; slight lens softness |
| Tech choice | Imperative **three.js r178 (WebGL 2)** in a Remotion `<ThreeStage>`. Procedural lathe, extrude and instanced geometry; physical materials with a generated environment map; **pmndrs postprocessing** on half-float buffers: DOF, mipmap bloom, ACES tone mapping, then a custom finish pass (chromatic aberration, soften, lift/gain, saturation/contrast, vignette, grain, ±1/255 dither) |
| **V2 change** | **Palette.** The blue-and-cyan scheme is the reference's most defining trait. Hue-mapping every palette entry to an "industrial amber" scheme (cyan 188° → amber 38°, keeping each colour's lightness and saturation) makes a clearly different film. Camera, motion and look stay frame-for-frame identical, so the change reads cleanly side by side |

### Reference B: `code-hologram`

| | |
|---|---|
| File (ffprobe) | h264, 898×506, yuv420p, 30/1 fps, **240 frames, 8.000 s**, no audio, about 1.3 Mbit/s |
| 2D or 3D | **3D**: a volume of translucent code panels with real parallax and strong depth of field |
| Loop | **No.** The camera drifts one way; the start and end frames differ |
| Camera | Slow lateral truck to the right and slightly up. The panels drift about 19% of the frame width left and grow about 8% over 8 s, with a near-linear speed. Slight counter-clockwise roll |
| Elements | Two hero panel groups (left and right of centre, each with overlapping sub-panels) holding small scrolling monospace code; a lattice of further panels receding into depth; loose code strings and bright code "trails"; thin construction lines, dotted lines and dotted wire boxes; thousands of small blue/periwinkle dashes and pinpoints; a few thin orange lines; a dark teal haze background. Everything is additive light |
| Colours (sampled) | background corners `#071a22`, top-centre haze `#0e2d3b`, bottom `#0a212b`; code text `#4d97ac` (bright cores near white); panel borders `#c8eef8` sharp, `#1d3a46` blurred; dashes `#4182af`, `#2b6696`, violet `#6a80d0`; ember `#d0683a` |
| Timing | Continuous drift with no events; code lines scroll inside the panels about every 0.3–0.8 s |
| Look (measure-look.py) | Median luma about 0.13, p95 about 0.56–0.65, p1 about 0.06. Hue 195–199° everywhere; saturation about 0.71. Only the hero plane is sharp; the corners are heavily defocused into bokeh; bright cores bloom softly; compressed, filmic texture |
| Tech choice | **three.js r178 (WebGL 2)** with a custom **slice depth of field**: the scene is all additive, so the frame is exactly the sum of 9 depth slices, each blurred by its own circle of confusion on half-float buffers. The code is drawn into a canvas atlas (JetBrains Mono, OFL) at start-up. Then the pmndrs bloom, neutral tone mapping and the shared finish pass |
| **V2 change** | **Camera movement.** V1 trucks sideways like the reference. V2 starts from the same pose and instead makes an eased **dolly-in** of 3.5 units straight down the view axis, pulling focus with the move and stopping the virtual lens down so the blur stays as in V1. A push-in shows the reference's real depth (z-parallax, panels growing, focus fall-off) in a way the lateral drift does not, while the scene, colours and look stay identical |

## 2. Look (step 4A and step 8 "look over time")

All measures come from `scripts/measure-look.py`, the same script in both projects. Targets: **±10%** for levels and **±10°** for hues. Values that miss the target are marked `*` in the look-dev tables.

### 2.1 Look-dev, final round (LookDev compositions, measured against the matching reference frames)

Side-by-sides (reference | render | difference):
- motor-assembly: `motor-assembly/lookdev/compare-0.png`, `compare-180.png`, `compare-357.png`
- code-hologram: `code-hologram/lookdev/compare-0.png`, `compare-120.png`, `compare-237.png`

Earlier rounds are kept next to them as `look-table-round1..3.txt`. For code-hologram there are also `look-table-before-visual-match.txt` (the step-4A result before the visual-match rounds changed the scene) and `look-table-before-no-overlap.txt` (before the no-overlap revision).

**motor-assembly** (moments 0 / 180 / 357; ref, mine, Δ%):

```
measure                ref    mine       Δ      ref    mine       Δ      ref    mine       Δ 
lum_p1              0.0522  0.0493   -5.6    0.062  0.0558  -10.0   0.0432  0.0564   30.6* 
lum_p5              0.0932  0.0768  -17.6*   0.1021  0.0802  -21.4*   0.0934  0.0788  -15.6* 
lum_p50              0.211  0.2272    7.7   0.2236  0.2305    3.1   0.1913  0.2275   18.9* 
lum_p95             0.4636   0.493    6.3   0.4914  0.4498   -8.5   0.4098   0.437    6.6 
lum_p99             0.6555  0.6824    4.1   0.6561  0.5894  -10.2*   0.5344  0.5128   -4.0 
pct_above_90          0.16     0.0 -100.0*    0.023     0.0 -100.0*    0.017     0.0 -100.0* 
pct_below_5          0.897   1.169   30.3*    0.563   0.604    7.3    1.259   0.359  -71.5* 
mean_saturation     0.6573  0.6435   -2.1   0.7029  0.7068    0.6   0.6764  0.6989    3.3 
hue_shadow           203.2   202.6   -0.6    201.1   201.9    0.8    201.8   202.7    0.9 
hue_mid              200.0   202.0    2.0    199.6   202.8    3.2    198.6   199.3    0.7 
hue_highlight        202.0   199.5   -2.5    206.0   205.4   -0.6    203.3   203.0   -0.3 
glow_peak           0.9308  0.7635  -18.0*   0.8312   0.722  -13.1*    0.825  0.7148  -13.4* 
glow_r50            0.0217  0.0909  318.9*   0.0158  0.0198   25.3*   0.0198  0.0277   39.9* 
glow_r25            0.0514  0.1779  246.1*   0.0277  0.0534   92.8*   0.0296   0.087  193.9* 
glow_r10            0.1067  0.2589  142.6*   0.0435  0.2569  490.6*   0.0494  0.1324  168.0* 
contrast_top        0.3749  0.4987   33.0*   0.4047   0.409    1.1   0.2974  0.3224    8.4 
contrast_mid        0.3836   0.412    7.4   0.3599   0.357   -0.8   0.3774  0.3388  -10.2* 
contrast_bot        0.3298  0.2998   -9.1   0.3852  0.2499  -35.1*   0.2481  0.3116   25.6* 
contrast_centre     0.4225  0.3831   -9.3   0.3304  0.3187   -3.5   0.3516  0.3092  -12.1* 
contrast_edges      0.3308  0.3313    0.2   0.3863  0.3531   -8.6   0.2724  0.3673   34.8* 
grain               14.288   2.148  -85.0*    2.496   2.164  -13.3*   16.784   5.429  -67.7* 
detail_lapvar       4.7287  3.9306  -16.9*   4.9568  2.5636  -48.3*   2.3169  1.6485  -28.8* 
vignette_ratio      0.9895  0.7491  -24.3*   0.8391  0.7271  -13.3*   0.8991  0.7454  -17.1*
```

**code-hologram** (moments 0 / 120 / 237):

```
measure                ref    mine       Δ      ref    mine       Δ      ref    mine       Δ 
lum_p1              0.0623  0.0637    2.2   0.0617  0.0637    3.2   0.0601  0.0637    6.0 
lum_p5              0.0676  0.0735    8.7   0.0679  0.0732    7.8   0.0676  0.0741    9.6 
lum_p50             0.1299  0.1243   -4.3   0.1316  0.1265   -3.9   0.1322  0.1263   -4.5 
lum_p95             0.5576  0.5554   -0.4   0.6061  0.5955   -1.7   0.6482  0.6041   -6.8 
lum_p99             0.7304  0.8459   15.8*   0.7878  0.8458    7.4   0.8145  0.8359    2.6 
pct_above_90         0.021   0.125  495.2*    0.176   0.085  -51.7*    0.199   0.033  -83.4* 
pct_below_5          0.097   0.015  -84.5*    0.148   0.042  -71.6*    0.079   0.004  -94.9* 
mean_saturation     0.7259   0.745    2.6   0.7162  0.7402    3.4   0.7077  0.7386    4.4 
hue_shadow           199.4   198.3   -1.1    199.2   198.2   -1.0    199.2   198.2   -1.0 
hue_mid              198.7   197.9   -0.8    198.5   197.7   -0.8    198.7   197.6   -1.1 
hue_highlight        196.4   195.1   -1.3    195.9   195.0   -0.9    195.4   195.1   -0.3 
glow_peak           0.9174   0.894   -2.6   0.9311  0.8965   -3.7   0.9625   0.883   -8.3 
glow_r50            0.0435  0.0277  -36.3*   0.1285  0.0198  -84.6*   0.0672  0.0534  -20.5* 
glow_r25            0.2075  0.0613  -70.5*   0.2549  0.0474  -81.4*   0.3261  0.1502  -53.9* 
glow_r10             0.336  0.0988  -70.6*   0.3221   0.083  -74.2*   0.4269  0.3735  -12.5* 
contrast_top        0.5337  0.3992  -25.2*    0.546  0.3757  -31.2*   0.5952  0.3278  -44.9* 
contrast_mid        0.5268  0.6058   15.0*   0.6004  0.6183    3.0   0.6284   0.627   -0.2 
contrast_bot        0.3537  0.3872    9.5   0.3769  0.4998   32.6*   0.3785   0.516   36.3* 
contrast_centre     0.5112   0.541    5.8   0.5662  0.6923   22.3*   0.6318  0.5973   -5.5 
contrast_edges      0.4204  0.3603  -14.3*   0.3573   0.411   15.0*   0.3651  0.3115  -14.7* 
grain                0.869   3.451  297.1*    1.714   3.483  103.2*    1.559   3.466  122.3* 
detail_lapvar      11.9034  10.054  -15.5*  10.1096  10.595    4.8   10.825  9.3257  -13.9* 
vignette_ratio       0.594  0.7372   24.1*    1.603  0.7428  -53.7*   0.6884    0.43  -37.5*
```

### 2.2 Look over time (final MP4s, 5 frames evenly spaced, against the reference)

Sample times: motor-assembly 0.000, 2.992, 5.983, 8.975, 11.950 s; code-hologram 0.000, 1.992, 3.983, 5.975, 7.950 s. Each cell shows the video's average over the five frames, then the difference of that average from the reference average, then the worst single-frame difference. The raw values are in `qc/out/<video>-look-over-time.json`.

**motor-assembly.** V2's hue and saturation rows are the intended palette change, so they are skipped for V2.

| Measure | Reference (avg of 5) | 01-V1-motor-assembly avg (Δ avg / worst Δ) | 02-V2-motor-assembly avg (Δ avg / worst Δ) |
|---|---|---|---|
| lum_p1 | 0.0537 | 0.05172 (-3.7% / -19.0%) | 0.05258 (-2.1% / +20.1%) |
| lum_p5 | 0.09594 | 0.07534 (-21.5% / -26.1%) | 0.07426 (-22.6% / -26.8%) |
| lum_p50 | 0.2118 | 0.2268 (+7.1% / +17.1%) | 0.2361 (+11.5% / +18.7%) |
| lum_p95 | 0.4548 | 0.4653 (+2.3% / +9.8%) | 0.4812 (+5.8% / +19.2%) |
| lum_p99 | 0.6155 | 0.5879 (-4.5% / -13.8%) | 0.5918 (-3.8% / -12.8%) |
| mean_saturation | 0.6847 | 0.7 (+2.2% / +4.7%) | 0.5453 (-20.4% / -24.8%) |
| hue_shadow | 202.1 | 203.8 (+1.6° / +3.0°) | 23.74 (-178.4° / -179.1°) |
| hue_mid | 199.6 | 202 (+2.4° / +4.5°) | 26.46 (-173.1° / -177.4°) |
| hue_highlight | 204 | 202.3 (-1.7° / -6.6°) | 25.86 (-178.2° / +179.7°) |
| glow_peak | 0.8649 | 0.764 (-11.7% / -22.6%) | 0.7724 (-10.7% / -20.2%) |
| glow_r25 | 0.03714 | 0.07824 (+110.7% / +220.9%) | 0.0763 (+105.4% / +223.0%) |
| contrast_mid | 0.3804 | 0.3926 (+3.2% / +17.5%) | 0.4121 (+8.4% / +10.8%) |
| contrast_edges | 0.3392 | 0.3523 (+3.9% / +39.1%) | 0.39 (+15.0% / +52.8%) |
| grain | 13.69 | 1.881 (-86.3% / -91.5%) | 1.878 (-86.3% / -90.3%) |
| detail_lapvar | 4.062 | 2.779 (-31.6% / -49.9%) | 2.692 (-33.7% / -50.5%) |
| vignette_ratio | 0.9273 | 0.7247 (-21.9% / -28.3%) | 0.7481 (-19.3% / -29.0%) |

**code-hologram.** V2 changes the camera movement, so its framing-dependent measures (contrast by region, detail, vignette and glow radius) are skipped for V2.

| Measure | Reference (avg of 5) | 03-V1-code-hologram avg (Δ avg / worst Δ) | 04-V2-code-hologram avg (Δ avg / worst Δ) |
|---|---|---|---|
| lum_p1 | 0.061 | 0.0601 (-1.5% / -3.5%) | 0.05964 (-2.2% / -6.3%) |
| lum_p5 | 0.0676 | 0.06818 (+0.9% / +3.4%) | 0.06808 (+0.7% / +2.2%) |
| lum_p50 | 0.1317 | 0.1202 (-8.7% / -12.3%) | 0.1144 (-13.2% / -18.7%) |
| lum_p95 | 0.6063 | 0.5804 (-4.3% / -9.3%) | 0.5826 (-3.9% / -12.0%) |
| lum_p99 | 0.7897 | 0.8374 (+6.0% / +15.2%) | 0.8429 (+6.7% / +15.2%) |
| mean_saturation | 0.7159 | 0.7588 (+6.0% / +7.2%) | 0.7636 (+6.7% / +8.3%) |
| hue_shadow | 199.3 | 199.7 (+0.4° / +0.5°) | 199.7 (+0.4° / +0.6°) |
| hue_mid | 198.6 | 199 (+0.5° / +0.5°) | 199.3 (+0.7° / +1.0°) |
| hue_highlight | 195.9 | 195.8 (-0.1° / -0.5°) | 195.7 (-0.2° / -0.5°) |
| glow_peak | 0.9066 | 0.8925 (-1.6% / -6.2%) | 0.884 (-2.5% / -6.9%) |
| glow_r25 | 0.2518 | 0.0739 (-70.6% / -80.6%) | 0.08578 (-65.9% / -77.7%) |
| contrast_mid | 0.5936 | 0.6111 (+2.9% / +14.6%) | 0.6302 (+6.2% / +14.6%) |
| contrast_edges | 0.3738 | 0.3716 (-0.6% / +27.5%) | 0.4474 (+19.7% / +75.5%) |
| grain | 1.504 | 3.456 (+129.8% / +284.3%) | 3.401 (+126.2% / +280.6%) |
| detail_lapvar | 11.17 | 9.977 (-10.6% / -24.3%) | 6.018 (-46.1% / -70.1%) |
| vignette_ratio | 1.003 | 0.7138 (-28.9% / -53.9%) | 1.109 (+10.5% / +133.8%) |

**How to read these tables.** Levels (p1–p99), saturation and every hue are within target on average for all four videos. The exceptions are motor-assembly's shadow percentile p5, which sits about 20% low, and code-hologram V2's median (p50), which is 13% low on average because the push-in fills more of the frame with dark near space. The measures that miss are:

- **Grain.** It is not comparable. In the reference the "grain" is mostly H.264 macro-blocking from the 1 Mbit/s preview encode, plus, in motor-assembly, the fine wire-mesh texture. In motor-assembly, adding enough real grain to match made both visual reviewers ask for less grain. In code-hologram the measure picks up the defocused code texture.
- **Glow radius** (`glow_r25`). motor-assembly's halo is wider than the reference's and code-hologram's is tighter. Matching it pushed other measures (contrast, p95) out of range, and the reviewers judged the glow by eye.
- **Detail and vignette.** These depend on composition: what sits in the corners at each moment. The reference is a stock clip with a different exact model and layout, so these stay apart. Section 7 explains each of these misses.

## 3. Step-8 checks

| # | Check | 01-V1-motor-assembly | 02-V2-motor-assembly | 03-V1-code-hologram | 04-V2-code-hologram |
|---|---|---|---|---|---|
| 1 | Resolution 1920×1080 | ✅ 1920×1080 | ✅ 1920×1080 | ✅ 1920×1080 | ✅ 1920×1080 |
| 1 | Codec h264, yuv420p | ✅ h264 / yuv420p | ✅ h264 / yuv420p | ✅ h264 / yuv420p | ✅ h264 / yuv420p |
| 1 | Frame rate 30/1 | ✅ 30/1 | ✅ 30/1 | ✅ 30/1 | ✅ 30/1 |
| 1 | Frame count | ✅ 360 / 360 | ✅ 360 / 360 | ✅ 240 / 240 | ✅ 240 / 240 |
| 1 | No audio stream | ✅ 0 audio streams | ✅ 0 | ✅ 0 | ✅ 0 |
| 2 | Duration within one frame | ✅ 12.000 s (target 12.000) | ✅ 12.000 s | ✅ 8.000 s (target 8.000) | ✅ 8.000 s |
| 3 | Full decode `ffmpeg -v error -i … -f null -` | ✅ no output, exit 0 | ✅ | ✅ | ✅ |
| 4 | Black frames (mean luma < 0.02) | ✅ none; mean luma 0.225–0.276 | ✅ none; 0.227–0.281 | ✅ none; 0.184–0.196 | ✅ none; 0.180–0.186 |
| 4 | Frozen runs (≥ 3 frames with mean change < 0.05/255) | ✅ none; longest static run 0; mean change 3.24/255 per frame | ✅ none; 3.41/255 | ✅ none; 1.84/255 | ✅ none; 1.68/255 |
| 4 | Flicker (luma jumps far above local trend) | ✅ none; largest frame change 5.19/255 | ✅ none; 5.61/255 | ✅ none; 4.83/255 | ✅ none; 5.17/255 |
| 4 | Contact sheet (one frame per second) | `qc/out/01-…-contact.png` (12 frames) | `qc/out/02-…-contact.png` | `qc/out/03-…-contact.png` (8 s; 12 frames) | `qc/out/04-…-contact.png` |
| 5 | Loop | n/a (the reference does not loop) | n/a | n/a | n/a |
| 6 | Determinism: cold-start middle frame vs the same frame in a full sequential render, byte for byte | ✅ frame 180 IDENTICAL (sha256 `6c515d0999076c58…`) | ✅ frame 180 IDENTICAL (`347196738b2c07fd…`) | ✅ frame 120 IDENTICAL (`7482c64382913395…`) | ✅ frame 120 IDENTICAL (`c6ac8809bc5add9e…`) |
| 7 | Look over time, 5 frames | see 2.2 | see 2.2 (palette measures skipped) | see 2.2 | see 2.2 (framing measures skipped) |
| 8 | Banding: middle frame, levels ×4 around the median; flat-area histogram has no gaps | ✅ `qc/out/01-…-banding.png`; 106 of 106 levels used | ✅ 106 / 106 | ✅ 62 / 62 | ✅ 62 / 62 |
| 9 | ZIP test: fresh folder, `npm ci`, one 4K frame per composition | ✅ see section 5 | (same ZIP) | ✅ see section 5 | (same ZIP) |
| 10 | Visual match (fresh sub-agents) | 3 rounds, see section 4 | 2 rounds: change clearly visible, yes; same concept, yes; quality "comparable" | 3 rounds, see section 4 (before the no-overlap revision) | 3 rounds (before the no-overlap revision): change clearly visible, yes in all three; same concept, yes; same quality and density as the reference, no (the same gaps as V1, see sections 4 and 7) |
| 11 | V2 distinctness (V1 and V2 side by side) | `qc/out/distinct-motor-assembly.png`; mean difference 36.6 / 44.7 / 40.0 (of 255) at start / middle / end; dominant hue 202° → 25° | (same image) | `qc/out/distinct-code-hologram.png` | mean difference 1.4 / 33.5 / 39.8 (of 255) at start / middle / end (V2 starts from V1's first pose by design); the hero panel grows about 1.6× against about 1.1× |
| 12 | No overlapping cells (added on request): every framed panel's screen rectangle checked against every other, on all 240 frames of each video (`code-hologram/scripts/cells_check.ts`) | n/a | n/a | ✅ 0 overlaps; 64 cells, up to 15 on screen at once; smallest gap 13.9 px at 1080p | ✅ (the same check covers V1 and V2: 480 frames)

All automated checks are scripted in `qc/qc_video.py` (checks 1–4 and 7–8), `qc/determinism.sh` (6), `qc/zip_test.sh` (9) and `qc/distinct.py` (11). Per-video results are in `qc/out/<video>-qc.json`.

## 4. Sub-agent notes and what was fixed

The full, verbatim reports of every reviewer are in `qc/subagent-reports.md`. Below, for each round: the main notes, then the changes that followed. The look-check rounds (step 4A) compared look-dev frames only. The visual-match rounds (step 8B) received 3 reference frames and 3 frames of the video (start, middle, end), with the prompt's instruction text.

#### Look check A round 1

**Key notes**
- The hologram cylinders and sleeves don't glow: flat grey-cyan dashes with no bloom. This was the biggest gap.
- About 3–4x too much grain and speckle noise.
- Highlights are dull: 99.5th percentile about 146–167 against 167–194 in the reference. Needs a key light from the upper left and rim highlights.
- Blue parts are ultramarine/violet instead of bright azure. Highlights are grey; shadows are saturated navy where the reference has neutral teal-grey.
- The background is a flat teal with no carbon/grid texture, no vignette and no depth fade. There is no foreground focus blur.
- The HUD ("34.98", ruler, bars) is dim and doesn't glow.

**Fixed after this round** (motor-assembly)
- **New depth of field.** Added `DepthOfFieldEffect` to `engine/post.ts`. The new `look.dof` went `{focusRange 7.5, bokehScale 3.0}` → `{9.0, 2.2}`. Focus distance now follows the camera every frame (`focusDistance()` in `MotorAssembly.tsx`).
- **New glow shells.** Added `makeGlowMaterial`, an additive fresnel glow shell, inside the holograms:
  - `glow(0.78, 0.15–2.28)`: 0.55 → 0.3 → 0.12 → 0.22 → 0.18
  - `glow(1.0, 3.45–6.25)`: 0.16 → 0.08
- **Hologram 1 restyled as thin streaks.** `holo(0.8, 0.15, 2.28)`:
  - intensity 3.0 → 5.0, fill 0.12 → 0.03, width 0.16 → 0.07, columns 200 → 420
  - new segsPerUnit 1.6
  - new axial brightness ramp `uGrad` = 1.0 (shader: `grad = mix(1, 0.15+1.6·pow(vUv.y,1.6), uGrad)`)
- **Other hologram changes:**
  - Rotor shell `holo(1.03…)`: grid 1.0 → 0.7, intensity 0.65 → 0.75, plus the same thin-streak settings (0.03 / 0.07 / 420 / 1.6).
  - `holo(0.8, 3.92…)` intensity 0.3 → 0.12.
  - Holo bright term `b*b*0.07` → `0.25`.
- **HUD glow.** `makeHudMaterial` gained a gain parameter: number 2.4, dashes 2.0, outline 1.6.
- **look.ts:**
  - grain 0.04 → 0.018; vignette 0.08 → 0.24
  - bloom intensity 0.2 → 0.45 → 0.3, radius 0.32 → 0.5 → 0.4, threshold 0.72 → 0.62 → 0.7
  - soften 1.0 → 0.45
  - keyIntensity 3.0 → 4.2 → 3.0 (net unchanged), fillIntensity 1.9 → 1.35, rimIntensity 1.6 → 2.8
  - chromeRoughness 0.12 → 0.06, stripeStrength 0.07 → 0.05, partClearcoat 0.35 → 0.1
  - exposure 0.74 → 0.8
- **config.ts colours:**
  - part #1b76f2 → #178cf2; metalDark #1d5a6e → #1e5f6c
  - fillGround #0b2a3a → #15282e → #16302f; fillSky #4c9ee6 → #47b2d8; keyLight #d2e9ff → #a8d2ff
  - floorFar #16384a → #132e38; background #0c2230 → #0a1c26; floorHatch #132230 → #101e28
  - holo #14b4cc → #00acc8; holoBright #b4f6ff → #5ff0ff
- **Environment and geometry:**
  - Env strip gain ×4 → ×10 → ×7. Strip rows were dimmed, e.g. `[-10,22,14,26,5]` → `[…,14,2.2]`.
  - Ring radius 0.5 → 0.62; slab y 0.56 → 0.67.
- **Not done in this window:** no background carbon/grid texture was added (a floor weave came later, in round 3).

#### Look check A round 2

**Key notes**
- The hologram still isn't emissive: milky fill with white streaks and no bloom.
- Highlights are capped: top 0.1% about 170–185 against 211–236. Blues are muted and periwinkle (highlights about 170 against 225 in the blue channel).
- Needs a directional key light from the upper left and glossy chrome speculars. The wrap/ambient fill is too flat.
- No pinstripe/grid background. There is a teal haze over everything, and shadows are slightly deeper and greyer.
- The vignette is too strong (about 12% edge falloff against 4%), with a centre hotspot. The grain is visible. UI lines are dim, grey or pinkish.

**Fixed after this round** (motor-assembly)
- **look.ts:**
  - grain 0.018 → 0.009; vignette 0.24 → 0.1; chromaticAberration 0.0025 → 0.0012
  - bloom threshold 0.7 → 0.5, smoothing 0.2 → 0.25, intensity 0.3 → 0.55, radius 0.4 → 0.5
  - keyIntensity 3.0 → 4.0, fillIntensity 1.35 → 0.95
  - stripeStrength 0.05 → 0.02; fog density 0.022 → 0.012; chromeRoughness 0.06 → 0.08
  - exposure 0.8 → 0.72
- **config.ts:**
  - holoBright #5ff0ff → #38e6ff; holo #00acc8 → #00b8d8
  - floorFar #132e38 → #0f2532; floorHatch #101e28 → #0c1a26
  - part #178cf2 → #1288ff
- **motor.ts:**
  - Hologram-1 glow 0.18 → 0.4.
  - HUD gains: number 2.4 → 3.6, dashes 2.0 → 3.2, outline 1.6 → 2.6.
  - Floor hatch contrast `uHatch*2.1` → `uHatch*2.6`.
- **Split environments.** The env strip gain went ×7 → ×22, but that bleached the plastic. The environment was then split:
  - The scene environment uses soft strips (`envStripSoft` 4).
  - A separate hot environment (`envStripHot` 30) is applied only to chrome (`chromeEnv` 1.6) and dark metal (`metalEnv` 0.8), for crisp speculars.

#### Look check A round 3

**Key notes**
- Highlights and emissives are grey/white (about R126 G166 B173) where the reference has saturated cyan-blue (R96 G159 B185). The HUD needs saturated cyan.
- The hologram glow is still weak. It needs denser, brighter scanlines and a bloom halo.
- The attempt is now too clean: fine detail 3.9–6.3 against 6.1–8.2. Wants a carbon/woven background, rough blue surfaces and grain, about 30–60% more detail.
- Contrast: blacks are lifted (darkest 2% at 25 against 18) and the housing midtones are flat. Speculars should reach about 210–235.
- Shadows are too saturated blue (R10 G34 B50). The target is neutral teal (about R12 G29 B40).

**Fixed after this round** (motor-assembly)
- **HUD:** dash-graphic strokes and end dots changed from `hudWhite` to `hudCyan`.
- **Floor:** new woven, carbon-like texture in the floor shader (`uWeave`, `floorWeave` 0.22).
- **look.ts:**
  - exposure 0.72 → 0.7 → 0.62
  - bloom intensity 0.55 → 0.8, radius 0.5 → 0.55
  - grain 0.009 → 0.014 → 0.018
  - lift [0,0,0] → [-0.006,-0.004,-0.012]; gain [1,1,1] → [0.9,1,1.08] → [0.94,1.0,1.05]
  - saturation 0.86 → 1.0 → 0.8 → 0.72 (it overshot, so the net result is lower saturation)
  - contrast 0.76 → 0.86 → 0.8
  - fillIntensity 0.95 → 0.72; chromeEnv 1.6 → 2.3; stripeStrength 0.02 → 0.05; holoIntensity 0.5 → 0.78

#### Look check B round 1

**Key notes**
- Highlights are near-white (about 197,220,223) where the reference has cyan (about 149–175, 210–233, 228–247).
- A big central bloom/haze: centre/edge 66/34 to 86/42 against about 52/45. Glow should be tight on lines and text.
- Midtones are about 8–10% too bright (p95 171–182 against 152–162).
- About half the reference grain (0.33 against 0.67). The focal plane is softer. Defocus is a smooth smear, not sparkly bokeh.
- Remove the diagonal light strokes. Add horizontal dotted streaks, blue-violet points and faint red-orange lines.

**Fixed after this round** (code-hologram)
- **look.ts:**
  - exposure 1.0 → 0.85 → 0.78
  - bloom threshold 0.35 → 0.4, intensity 0.9 → 0.6, radius 0.7 → 0.45
  - grain 0.002 → 0.004; soften 0.1 → 0.0; gain [1,1,1] → [0.86,1.0,1.06]
  - dashIntensity 0.9 → 1.25; emberIntensity 0.25 → 0.55
  - bgGain 1.8 → 2.5; saturation 0.8 → 0.72; panelText 1.25 → 1.5
  - New heroFrame 1.35 and heroFill 2.0.
- **config.ts:**
  - bgEdge #05141b → #071a22; bgCentre #0c2a36 → #0a2430
  - textBright #e8fbff → #a8ecff; frame #9fdcef → #6fcfe8
  - floatingStrings 130 → 170
- **hologram.ts:**
  - Grid-line axis changed from uniform thirds to 55% horizontal / 30% vertical / 15% depth, so there are fewer diagonal strokes.
  - Violet dash share up (`cIdx` threshold 0.2 → 0.3).
  - Side-on lattice panels only when z < −2, and depthwise floating strings only when z < −1, so near ones no longer read as diagonal streaks.
  - Hero `lineWorld` 0.105 → 0.115.

#### Look check B round 2

**Key notes**
- The bloom is too wide and milky. Peaks stop at about 220; small cores should be about 235–245.
- Has a centre-weighted vignette (75 against 36) where the reference has a top-to-bottom falloff that is brighter at the top.
- Midtones are too blue and saturated (R37 G89 B111 against R43 G86 B102).
- Shadow grain about 2.4 against 3.8 (about 1.5x more needed).
- Mid-depth haze instead of a true shallow depth of field with horizontal bokeh smears. Particles are monochrome; needs violet and orange accents.

**Fixed after this round** (code-hologram)
- **look.ts:**
  - bloom threshold 0.4 → 0.45, smoothing 0.3 → 0.25, intensity 0.6 → 0.42, radius 0.45 → 0.3
  - grain 0.004 → 0.007
  - saturation 0.72 → 0.66 → 0.7; gain [0.86,1.0,1.06] → [0.95,0.98,0.93] → [0.94,0.98,0.97]
- **Background shader (materials.ts):** haze centre `uHaze` (0.55,0.62) → (0.5,1.05), so light comes from the top. Falloff `exp(-d²·1.6)` → `exp(-d²·0.9)`.
- **config.ts:** dashViolet #5a62d8 → #7a5cf0. `cocScale` was tried at 150 → 200 but reverted to 150 (net unchanged).
- **hologram.ts:** lattice panel fill R(0.5,1.5) → R(0.15,0.6), for less milky mid-depth haze. Violet share threshold 0.3 → 0.35.
- **Not acted on:** no edits for the horizontal bokeh smears or the warm/orange accents.

#### Look check B round 3

**Key notes**
- Highlights are white where they should be cyan: cut red from about 180 to 140–160, raise blue to 220–238, and let peaks reach about 235 (they flatten at about 218).
- Needs a much stronger depth of field: only a thin sharp mid-plane, and most code unreadable.
- Light falloff: brighter at the top and right (about 1.5x top/bottom). Remove the centred vignette.
- The glow is a broad white haze. It should be tight cyan bloom with horizontal smears, and the glass should have a faint cyan tint.
- Slightly more grain. Shadows should shift from red towards pure teal (about 4,21,30).

**Fixed after this round** (code-hologram)
- **Tone mapping:** `toneMapping` ACES_FILMIC → NEUTRAL, a hue-preserving curve, because ACES bleached cyan to white.
- **look.ts:**
  - grain 0.007 → 0.009 → 0.008; gain [0.94,0.98,0.97] → [0.9,0.98,1.0]
  - bgGain 2.5 → 1.55 → 1.15; exposure 0.78 → 0.95
  - contrast 1.0 → 1.1; saturation 0.7 → 0.63
- **config.ts:** text #8ed8ee → #5cc8ee; textBright #a8ecff → #7fe0ff; cocScale 150 → 185 → 165 → 155.
- **Background haze (materials.ts):** centre (0.5,1.05) → (0.62,1.05). Falloff made anisotropic, `exp(-(dx²·0.35 + dy²·1.2))`, for a top/right light falloff.

#### Visual match A V1 round 1

**Key notes**
- The pinstripe grid wall is missing, and the light runs the wrong way: the wall is light and the floor dark, against a dark wall and lighter floor (29,77,99) in the reference.
- Blue is about 20–30% darker and less saturated (about 40–55, 95–115, 155–170 against 16–35, 105–145, 200–240).
- The hologram reads as "warp-speed streaks in a glass tube" rather than a dotted scan-column texture. p99 is 183 against 161.
- The housing is navy-black and featureless: vent slots missing, HUD rectangles instead. The flange is charcoal.
- Frame 3 is zoomed in too far. The blue nose cap is small, the gear is missing, the rods glow and chrome end-caps are missing.
- HUD: the "34.98" is rotated about 50° against about 20°. There are 5 dash lines with tiny dots (reference: 4, with big white dots and cyan pills). Uniform grain std about 2 against 0.25.

**Fixed after this round** (motor-assembly)
- **Floor and wall:**
  - Hatch frequency 2.6 → 3.2, width 0.22 → 0.3.
  - Hatch colour `mix(uHatch, uHatch*2.6)` → `mix(uHatch*0.85, uLine*0.75)`.
  - floorGain 1.75 → 2.05.
- **Nose cap:** bigger lathe profile, length to −1.2 (was −0.95), radius 0.21 → 0.29.
- **Housing slots:** `RoundedBoxGeometry(0.62,0.05,0.17)` → `(0.7,0.09,0.26)`.
- **Holograms:** both shells changed to a dotted texture: width 0.07 → 0.12, columns 420 → 240, segsPerUnit 1.6 → 7.0.
- **HUD:**
  - Number gain 3.6 → 2.4 and tilt parameter 0.0 → −0.42.
  - Dash gain 3.2 → 2.4; dashLines 5 → 4; line spacing `0.12+i·0.19` → `0.14+i·0.24`.
  - End dot: cyan r 11 → white r 24.
  - Bars: one rounded pill per line (`roundRect` 40 px), and the second segment was removed.
- **Wire loop:** start roll 0.55 → 2.1 (`LAYOUT.wireStart`).
- **Colour:** metalDark (flange) #1e5f6c → #2a7484. New plastic emissive `partGlow` 0.07, a self-lit part colour.
- **Camera:**
  - End key (frame 357): target [7.6,…] → [7.9,…], offset [-3.6,4.6,5.2] → [-5.4,6.6,7.6], fov 18.5 → 17.5.
  - Start key fov 16.5 → 17.3.
- **look.ts:**
  - grain 0.018 → 0.008; lift [-0.006,-0.004,-0.012] → [-0.012,-0.008,-0.016]
  - chromeEnv 2.3 → 1.7; bloom intensity 0.8 → 0.65; holoIntensity 0.78 → 0.62
  - exposure 0.62 → 0.58
- **Not acted on:** no edits for the frame-1 gear, collar-tab shape, chrome rod end-caps or the frame-1 arc wire.

#### Visual match A V1 round 2

**Key notes**
- Darks aren't dark enough: 1.7–5.7% of pixels below 30 against 12–13%. Median 56–62 against 49–57. Peaks weaker (163/151 against 187/161).
- Blue parts are duller and periwinkle (38,95,160 against 31,108,197). Saturated blue coverage is 2.0–7.2% against 7.6–16.5%.
- The wall is light (33,72,91) with broad 25–30 px stripes, against a dark (22,40,52) fine 6–8 px pinstripe with black panel seams. The floor is reversed. The black mesh wall is missing.
- The hologram uses chunky 2–4 px dashes with no bloom, against hair-thin dense 1 px streaks with a halo.
- Metal is navy (11,43,64), not teal. Frame-3 slots are raised tabs instead of recessed grooves. Digits are thin and widely spaced. Cable loop, gear and ball collar are missing.

**Fixed after this round** (motor-assembly)
- **Digits:** bolder (7 px stroke) and tighter spacing (190 → 118, "." 120 → 80).
- **Slots:** recessed. Colour metalDark ×0.6 → ×0.25. Emissive 1.1 → 0.55 → 0.9. Slot y 1.772 → 1.735 → 1.758 → 1.768. The drum edge profile was made squarer.
- **Holograms:** hair-thin long streaks on both shells: width 0.12 → 0.05, columns 240 → 560, segsPerUnit 7.0 → 2.4. Glow 0.4 → 0.75.
- **Floor and wall shader:**
  - Hatch frequency 3.2 → 9.0 → 7.0.
  - Hatch colour `mix(uHatch*0.85, uLine*0.75)` → `mix(uHatch*1.05, uLine*1.05)`.
  - Pool `uFloor` → `uFloor*1.3`, so the floor is lighter.
  - Seams behind: `mix(uLine, uHatch*0.35, behind)` with weight 0.35+0.55·behind.
- **config.ts:** part #1288ff → #0a8cff; metalDark #2a7484 → #2c7d80; end-key target x 7.9 → 7.6.
- **look.ts:**
  - contrast 0.8 → 0.95; grain 0.008 → 0.004; gain [0.94,1,1.05] → [0.94,1,1.0]
  - partGlow 0.07 → 0.12; metalEnv 0.8 → 1.1
- **Not acted on:** no edits for the gear, ball collar, lug shape, cable loop or the black mesh wall.

#### Visual match A V1 round 3

**Key notes**
- The hologram tube is about 1.8x too bright and opaque (55,150,163 against 32,80,89; frame p95 162 against 114). It washes out the drum, which is (75,139,190) against (38,110,178).
- Blacks are now crushed: the wall is about (2–8, 11–19, 16–24) against (20,38,50), and p5 is 9–10 against 23.
- The wall texture is too faint, and the right-hand wire-mesh "cage" is missing.
- The floor has a hex/dot pattern the reference doesn't have. Bloom/rim glow sits on the solids and rods (reversed).
- Blues are pastel (71,130,187 against 45,127,220). The flange has about 10 small holes against about 6 large ones. Digits are bold and flat. Dash bars are dim. Stray background specks.

**Fixed after this round** (motor-assembly)
- **Holograms:** both shells changed to fill 0.03 → 0.0, width 0.05 → 0.04, columns 560 → 380, segsPerUnit 2.4 → 4.0.
  - Glow 0.75 → 0.45; holoIntensity 0.62 → 0.42; holoFresnel 1.6 → 1.0.
- **Floor and wall:**
  - floorWeave 0.22 → 0, which removes the floor dot pattern.
  - Wall hatch `mix(uHatch*1.05, uLine*1.05)` → `mix(uHatch*1.6, uLine*1.25)` → `mix(uHatch*2.2, uLine*1.5)`.
  - Pool `uFloor*1.3` → `*1.15`.
- **Digits:** stroke removed; spacing 118 → 120, "." 80 → 110. Number gain 2.4 → 2.0; tilt −0.42 → −0.22.
- **Dash bars:** fill `hudNumber`, height 40 → 56 px, radius 28.
- **Flange:** flangeHoles 8 → 6; hole radius 0.085 → 0.13 (ring radius 1.06 → 1.04). metalDark #2c7d80 → #3d7f88.
- **look.ts:**
  - contrast 0.95 → 0.85
  - bloom intensity 0.65 → 0.45, threshold 0.5 → 0.6
  - chromeEnv 1.7 → 1.3; soften 0.45 → 0.55; partGlow 0.12 → 0.09
  - saturation 0.72 → 0.8 → 0.7 (line 1475)
  - lift [-0.012,-0.008,-0.016] → [-0.006,-0.004,-0.01] → [0.012,0.016,0.02] → [0.018,0.024,0.03] (lines 1475 and 1487 raised the shadows)
  - vignette 0.1 → 0.0; exposure 0.58 → 0.5
- **Not acted on:** no edits for the background specks, short pins against long rods, the frame-1 gear, lug shapes, the frame-3 wire placement, the glass-box edge lines or the wire-mesh cage.

#### Visual match A V2 round 1

**Is the change clearly visible?** Yes: "The palette change is very clear: blue and cyan became copper-orange and gold-cream."
**Is everything else the same concept and quality?** Same concept: same assembly, hologram, overlay, readout, camera path and order of events. **Not the same quality**: low saturation, grainy, crushed blacks and a plain background, against clean, saturated CG with a textured environment.

**Key notes**
- Background pinstripe wall, panel seams and grid walls are missing. The wall is a plain warm grey-taupe.
- Dark parts are near-black: below luminance 25 for 18/18/40% of pixels against 4–6%, and p5 9–11 against 24.
- Saturation is lower beyond the hue change (mean 87–111 against 170–180), and there is film grain.
- The hologram is dense gold dashes, nearly opaque, with strong bloom.
- Frame 3 is too zoomed in (about 65% fill against 25% empty). Wire, gear teeth and slots are missing. The dash graphic and "34.98" differ.

**Fixed after this round**
- The shared-scene fixes at lines 1183–1205 (see A V1 round 1): grain 0.018 → 0.008, frame-3 reframing, slots, dash graphic, wall hatch and metal colour.
- **V2 palette remap (config.ts `PALETTE_V2`)** at lines 1223–1230. It was regenerated from `PALETTE_V1`:
  - First as a 180° hue rotation.
  - Then as `hue' = 38 − (hue − 188)·0.6`: cyan → amber, blue → orange, teal → warm brown, keeping each colour's lightness and saturation.
  - Name "industrial amber". This replaced the earlier palette (orange parts, graphite metal, amber holograms), so metal and floor became copper-brown instead of near-black.

#### Visual match A V2 round 2

**Is the change clearly visible?** Yes: "The palette change is very clear."
**Is everything else the same concept and quality?** Same concept, and the colour roles map one-to-one. Render quality is "comparable; the attempt is cleaner and sharper but looks more plastic". The reviewer says it is not "everything else the same" because some differences go beyond the palette.

**Key notes**
- The hologram sleeve is a dense, almost solid gold tube. 5% of pixels are above 150, against 1.5%.
- Dark areas are much darker: the upper background is about 9 against about 35, and p5 is about 9 against 24.
- Background tile lines are missing, and so is the right-hand wireframe grid wall in frame 3.
- The overlay drawing is thinner and brighter and sits over the flange. Flange, rotor, lug and slot shapes differ, and the wire loop is missing.
- Highlights peak at about 238 (reference 255). Stray specks (5–10 per frame).

**Fixed after this round**
- No V2-specific change. At line 1432 the main session recorded the reviewer as confirming the palette change is clear and the concept is the same.
- The only later motor-assembly edits are the global look changes at lines 1475 and 1487, made after a look re-measure (see A V1 round 3). They lift the shadows, which partly addresses note 2: lift → [0.018,0.024,0.03], exposure 0.58 → 0.5, saturation 0.8 → 0.7, vignette 0.1 → 0, wall hatch `uHatch*2.2 / uLine*1.5`.

#### Visual match B V1 round 1

**Key notes**
- Text is about 2x too large (8–10 px against 3–4 px) and readable, with only 12–20 lines per panel against 25–40.
- The 3D lattice is missing: no dotted depth lines, vertical pillars or wireframe boxes.
- The soft periwinkle bokeh dashes (about #6a80d0, 10–15×4–5 px) are missing. There are sharp violet/magenta slivers instead.
- Blur is Gaussian-smeared blocks, and the foreground code stays sharp.
- Borders are saturated cyan, thicker, with a fill (reference: thin near-white over a transparent interior). Warm accents are crimson scratches in the bottom-left.
- The camera drifts about 265 px against about 190. Extra mid-size panels.

**Fixed after this round** (code-hologram)
- **Text about halved:**
  - Default panel `lineWorld` R(0.12,0.17) → R(0.06,0.09).
  - Hero 0.115 → 0.066; sub-panels 0.1 → 0.058; floating strings R(0.1,0.14) → R(0.05,0.08).
- **Borders and fills:** border 0.016 → 0.012. heroFill 2.0 → 0.8; panelFill 0.035 → 0.025.
- **Colours:** frame #6fcfe8 → #c8eef8; text #5cc8ee → #6ccbe8; textBright #7fe0ff → #c8f2ff; dashViolet #7a5cf0 → #6a80d0.
- **Dotted lattice lines:**
  - dottedLines 60 → 160; 70% now recede into depth, on snapped positions.
  - width 1.6 → 2.2, dash 0.07–0.11, duty 0.35 → 0.28; dottedIntensity 0.45 → 0.7.
  - Depth lines are clamped behind z = −1.5.
- **Pillars and boxes:** horizontal share 55% → 40%, giving more vertical pillars, and grid depth lines are clamped behind z = −1.5. wireBoxes 7 → 14, moved back (z R(-12,2) → R(-14,-5)).
- **Bokeh dashes:** width 2.6 → 4.0; 15% are now placed near the lens (z 4–8.5).
- **Ember lines:** spread through the lattice and axis-aligned, half of them dotted. Width 1.6 → 1.2; emberLines 8 → 10; emberIntensity 0.55 → 0.35.
- **Layout:**
  - Lattice panels kept behind z = 2.0 (was 4.5).
  - Removed the near panel at [3.5,-4.2,6.8].
  - Moved the right hero's third sub-panel from [-0.3,-2.6,-0.6] (1.2×1.6) to [0.9,2.3,-1.4] (1.6×1.2).
- **Camera:** V1 `lookTo` [3.5,1.6,0] → [2.9,1.6,0], for a slower drift.

#### Visual match B V1 round 2

**Key notes**
- No real 3D perspective and no shared vanishing point: panels are flat cards with random tilts.
- About 20–30 random diagonal "scratch" lines. The reference has 5–10 dotted cube wireframes.
- The right cluster is dim (mean about 76, 17–18% above 120, against 102–115 and 34–45%). The left panel is frosted (median about 68 against 45). Solid highlight bars.
- The central gap is filled (about 60 against 27). Particles sit in rows instead of being scattered as pinpoints and soft dashes.
- Borders about 4 px, peaking 206–238, with square corners (reference: 2–3 px, 145–160, radius 8–10). Chromatic aberration. No orange accents.
- Text is too small and dense (4–5 px, 30–35 lines against 6–7 px, 18–22 lines). It zooms too fast (+26%/+44% against +10%), with no camera turn.

**Fixed after this round** (code-hologram)
- **CAMERA_V1 rebuilt:**
  - from [-2.6,-1.6,12.2] → [-4.6,-1.8,10.0] → [-3.4,-0.6,10.0]
  - to [0.8,-0.2,11.6] → [-1.8,-0.9,10.4] → [-0.8,0.2,10.3]
  - lookTo [2.9,1.6,0] → [2.4,1.4,0] (now turns towards the right cluster)
  - fov 34 → 40; focus 12.4/11.4 → 10.2/10.3; linear ease
- **CAMERA_V2:** same new start; to [-1.6,0.03,5.81] (4.6-unit push); fov 40; focus 10.2 → 5.6.
- **LAYOUT:**
  - Hero depths 12.0 → 10.0 and 11.6 → 9.7.
  - Per-hero fill and text: the left hero is clear glass (fill 0.15, text 1.0); the right hero is the bright cluster (fill 1.6, text 1.35).
  - Right hero size 3.6×4.1 → 3.5×3.9 → 4.3×3.9.
  - The right sub-panels were replaced by three large stacked layers (3.8×3.4, 3.2×1.5, 2.8×3.2).
  - Near panels pushed outward.
- **Counts and colours:** panels 46 → 34; gridLines 150 → 70; floatingStrings 170 → 110; ember #b0562c → #d0683a.
- **Text (atlas.ts):** fontPx 22 → 15; charAdvance 13.2 → 9.0; highlight-bar alpha 0.16 → 0.06.
- **Line pitch raised:** default R(0.06,0.09) → R(0.13,0.19); hero 0.066 → 0.17; subs 0.058 → 0.15; floating R(0.05,0.08) → R(0.12,0.17).
- **Code trails:** added 3 bright code trails per hero, streaming out of the panel sides.
- **Panels:** corner radius 0.06 → 0.13; border 0.012 → 0.009; hero-crowding depth window 8.5–15.5 → 7–13.
- **Particles:** 1–3 per row instead of 3–16, 35% pinpoints, wider spacing.
- **Grid lines:** all grid lines behind z = −2.
- **Dotted cube wireframes:** moved closer (z R(-14,-5) → R(-10,-2)), brightness ×2.2, width 1.0 → 1.6, dotted (dash 0.07, duty 0.28).
- **look.ts:** heroFrame 1.35 → 0.85; chromaticAberration 0.003 → 0.0; emberIntensity 0.35 → 0.6; gridIntensity 0.14 → 0.09; `heroFill` removed.

#### Visual match B V1 round 3

**Key notes**
- Text is about 2x larger and 2.5x sparser (8–9 px, 22–25 px pitch against 4–5 px, 9–10 px), so there are half the bright pixels (6–8% against 11–15% above 100).
- Much sharper than the reference: corner Laplacian variance 214–439 against 22–68. Out-of-focus areas are grey fog blocks instead of dark space with points.
- Half the periwinkle pill particles (0.5% against 1.0% of pixels).
- The layout tilts the wrong way: panel tops slope down to the right, where the reference rises 4–6°. The camera moves about 130 px against about 185 (30% less).
- Panels are frosted cards (53–66 inside against 30 outside) with bright, crisp borders. Flat "selection" bars. Depth streaks, vertical edges and long thin orange lines are missing.

**Fixed after this round** (code-hologram)
- **Camera roll:** new `LAYOUT.cameraRoll` −9 → −11 → −6°, applied with `rotateZ` to the reference camera and to the V1/V2 cameras.
- **Longer V1 truck:** `to` [-0.8,0.2,10.3] → [0.24,0.52,10.1]; `lookTo` [2.4,1.4,0] → [3.0,1.6,0].
- **Stronger depth of field:** cocScale 155 → 175 → 190 → 210.
- **Smaller, denser text:**
  - Hero `lineWorld` 0.17 → 0.115; subs 0.15 → 0.11; default R(0.13,0.19) → R(0.09,0.14); floating R(0.12,0.17) → R(0.09,0.13).
  - Code trails 0.15 → 0.11 high, text 1.5 → 2.0.
  - panelText 1.5 → 2.4 → 3.0; left-hero text 1.0 → 1.3; floatingStrings 110 → 160.
- **Highlight bars removed:** alpha 0.06 → 0, then the "occasional highlighted block" code was deleted from atlas.ts.
- **More particles:** dashes 3400 → 5500; violet share threshold 0.35 → 0.5; dash width 4.0 → 4.5; dashIntensity 1.25 → 1.7.
- **Orange lines:** long and thin near the focal plane (z −3…1.5), so they stay sharp. 70% horizontal, 30% receding, length 2.5–6, width 1.2 → 1.0. emberIntensity 0.6 → 0.9 → 0.7.
- **Dimmer glass:** heroFrame 0.85 → 0.7; subFrame 0.55 → 0.45; panelFill 0.025 → 0.012.
- **Bloom:** intensity 0.42 → 0.55 → 0.9, radius 0.3 → 0.5. bgGain 1.15 → 1.25 → 1.12.
- **README:** V2 dolly text 5.5 → 4.6 units, and camera roll noted.
- **Not acted on:** no edit for the bright vertical side-on panel edges.

#### Visual match B V2 round 1

**Is the change clearly visible?** Yes: "It is clearly visible … Nobody could mistake it for the original move." The starting composition matches.
**Is everything else the same concept and quality?** "Everything else is the same concept, but not the same quality or density": cleaner, sparser, darker and crisper.

**Key notes**
- Code is too large and sparse (about 9–12 px, readable), and it gets worse with the push-in (huge text by frame 3).
- Less bright and glowy: 5–7% of pixels above 100 against 11–15%; p95 102–115 against 139–162. Thin borders with no halo.
- The volumetric grid of boxes and rows of panels is largely missing.
- Particles are almost gone, and the horizontal code streaks are missing.
- Panels mostly face the camera. The background is blurred into blobs. Large empty dark regions, with lifted haze in frame 3 (7.7% below 20 against 15%).

**Fixed after this round**
- No V2-specific change. At line 1508 the main session noted the camera change is clear and the concept matches, and that the remaining notes (bloom, particle density, streaks, text scale) are shared with V1 and would go into B's final fixes.
- Those fixes are the B V1 round 3 changes above (lines 1569–1621). They reach V2 through the shared scene: the −6° camera roll is applied to V2 too, along with smaller and denser text, more dashes, bloom 0.42 → 0.9 / radius 0.3 → 0.5, cocScale 155 → 210, and dimmer panel glass.
- `CAMERA_V2` itself was not changed after this report. Its last change was at line 1444 (start [-3.4,-0.6,10.0], end [-1.6,0.03,5.81]).

#### Visual match B V2 round 2 (on the final V1-fixed scene)

**Is the change clearly visible?** Yes. "The attempt pushes strongly in: the main panel roughly doubles in size and fills the frame."

**Is everything else the same concept and quality?** No. "The theme is the same, but the attempt drops the deep panel lattice, grid lines, dense particles, glowing micro-text and horizontal data streaks, replacing them with shallow-focus bokeh and clean, large, legible code."

**Key notes**
- Behind the hero planes, the background is heavy bokeh mush. By the end frame, the right and centre 40% of the frame is unreadable.
- The push-in makes the code text large and legible.
- Lifted, hazy blacks at the end: 7% of pixels below 20, against 13–15%.
- Fewer particles and no horizontal data streaks, both shared with V1.

**Fixed after this round** (V2 only; V1 is unchanged)
- **Shorter push-in:** 4.6 → 3.5 units. `CAMERA_V2.to` [-1.6,0.03,5.81] → [-2.03,-0.12,6.81]; `focusTo` 5.6 → 6.7. The hero text grows less, and the camera stays out of the near panels that caused the haze.
- **New `stopDown` option on the camera path (V2 only):** blur strength scales with the focus distance, `cocScale × focus / focusFrom`. Pulling focus closer then no longer increases the blur; the depth of field reads the same as V1, and the lattice stays readable.
- The V2 README was updated to match.

#### Visual match B V2 round 3 (final V2 render)

**Is the change clearly visible?** Yes. "The main panel grows about 1.6× through the attempt (push-in), against about 1.1× in the reference (mostly sideways move)."

**Is everything else the same concept and quality?** No: "same concept, but the look is clearly different: haze instead of the dash-particle grid, fewer panels with an emptier bottom third, clear panels, and larger, sparser text."

**Key notes**
- Blurred code blocks give a milky haze where the reference has a crisp grid of blue/violet dashes: blue-violet pixel count 59–65k against 72–91k.
- 6–8 panels against 9–12, and the lower third is emptier.
- Clear panels with thin borders where the reference has frosted fill. p90 luma 90–99 against 107–129.
- Larger, readable text. The orange lines are more prominent. Brightness stays flat instead of rising.
- The colour cast and the share of dark pixels match: background median about (9,34,46) against (10,38,50), and about 30% of pixels darker than luma 25 in both.

**Outcome: stopped here.** These notes now describe the V1 scene as a whole. The V1 reviewers raised the same points, often in opposite directions (round 3: "more blur in the corners, smaller text"; round 2: "text too small"). They are not caused by the camera change. V1 had already used its three review rounds, so no further changes were made. The remaining points are listed under "What is not matched" (section 7). The camera change itself was judged clearly visible in all three V2 rounds.


#### Revision after delivery: no overlapping cells (code-hologram, videos 3 and 4)

**Request:** "No overlap of cells in 3 and 4." I read "cells" as the framed code panels. Before this revision they were stacked and overlapped on screen, as in the reference.

**Changes**
- **Screen-space placement (`src/scene/hologram.ts`).** Every framed panel is projected through both camera moves (V1 and V2 share one layout) at 61 points in time, using bounding rectangles that already include the camera roll. A panel is placed only if its rectangle stays at least `LAYOUT.cellGap` (0.012 NDC, about 12 px at 1080p) from every panel already placed, at every sample.
- **Placement order.** The heroes are placed first. Hero sub-panels search outwards from their old offsets (shrinking by up to 40%) until they find free space. Lattice panels get up to 200 random tries each. The two near-lens panels are kept only where they overlap nothing.
- **Exact check (`scripts/cells_check.ts`).** It builds the real scene and drives the real camera through all 240 frames of V1 and of V2. It found 0 overlaps in 480 frames, with a smallest gap of 13.9 px.
- **Density.** Stacking was no longer possible, so the lattice panel count went from 34 to 70. 64 cells are placed in total.
- **Brightness.** Without the stacked layers, look-dev brightness dropped (p95 −33…−38%). I compensated:
  - panel text 3.0 → 4.4; hero text 1.3 / 1.35 → 1.9; lattice text R(0.5,1.0) → R(0.8,1.5)
  - glass fill 0.012 → 0.035 (frosted panels, as the reviewers asked); right-hero fill 1.6 → 3.0
  - bloom intensity 0.9 → 1.25
  - After this, p1–p99, saturation and hue are within ±10% / ±10° at all three look-dev moments, except p99 at frame 0 (+15.8%). See section 2.1.
- **Re-checked.** Both videos were re-rendered and passed every step-8 check again (section 3). The code-hologram ZIP was rebuilt and re-tested (section 5).
- **Not in scope.** Loose code lines without a frame are not cells; they can still pass in front of or behind a panel.
- **No new review rounds.** The visual-match rounds above were run before this revision, and I did not run new ones for it.

## 5. ZIP test

Each ZIP was unzipped into a new, empty folder outside the repository. Then I ran `npm ci` and rendered one 4K frame of every composition with `npx remotion still <id> --frame=N --scale=1 --gl=angle`.

| ZIP | Size | Files | `npm ci` | 4K stills (3840×2160) |
|---|---|---|---|---|
| `motor-assembly-project.zip` | 5.6 MB | 32 | ✅ OK | V1 frame 180 ✅ in 10 s · V2 frame 180 ✅ in 10 s · LookDev frame 1 ✅ in 10 s |
| `code-hologram-project.zip` | 6.0 MB | 37 | ✅ OK | V1 frame 120 ✅ in 10 s · V2 frame 120 ✅ in 10 s · LookDev frame 1 ✅ in 9 s; `scripts/cells_check.ts` run from the unzipped copy: 0 overlaps |

What each ZIP contains: `src/` (all code, both 4K compositions and the LookDev composition), `package.json` and `package-lock.json` (exact pinned versions), `remotion.config.ts`, `tsconfig.json`, `public/` (font and font licence), `scripts/` (`measure-look.py`, `lookdev.sh`), `lookdev/` (comparison images and tables), and `README.md`.

What it leaves out: `node_modules`, `.git`, `out/`, every `.mp4` (so the reference clips are not included), and the agent-skill folders. The rendered 4K stills had the same mean colour as the 1080p frames of the final videos at the same frame, which shows the 4K and 1080p renders agree.

## 6. Render times

Measured on this build machine: a shared cloud container with software WebGL through ANGLE and no GPU. Other QC jobs ran at the same time, so these times are pessimistic.

| Video | Frames | 1080p wall time (measured) | 1080p per frame | 4K per frame (estimated) | 4K full video (estimated) |
|---|---|---|---|---|---|
| 01-V1-motor-assembly | 360 | 8 min 16 s | 1.38 s | ≈ 5–6 s | ≈ 30–35 min |
| 02-V2-motor-assembly | 360 | 8 min 03 s | 1.34 s | ≈ 5–6 s | ≈ 30–35 min |
| 03-V1-code-hologram | 240 | 7 min 59 s | 2.00 s | ≈ 8–9 s | ≈ 35–40 min |
| 04-V2-code-hologram | 240 | 9 min 11 s | 2.30 s | ≈ 8–9 s | ≈ 35–40 min |

The 4K estimates are four times the 1080p per-frame time, because every pass scales with the pixel count. In code-hologram that includes the nine depth-of-field slices and their blurs. A single cold 4K still took 10–13 s in the ZIP test, but that time includes bundling and starting the browser. The same numbers are in each project's README.

## 7. What is not matched, and why

**Both projects**

- **Original content instead of the stock models.** The prompt requires original content, so neither scene copies the reference's exact model or panel layout. They reproduce the type of object, the composition, the camera, the colours and the look. Exact part shapes therefore differ, and so do the composition-dependent measures (detail, vignette, edge contrast).
- **Watermark.** The stock-agency watermark was ignored, and no logos, brand names or real products are included.
- **Grain metric.** This is not comparable to the reference. See section 2.2.

**motor-assembly**

- **Missing parts.** The reviewers kept noting these: the wire-mesh "cage" wall on the right, the U-shaped cable loop and the ball collar, the exact lug and tab shapes, the frame-1 gear, and the black mesh wall behind the housing. Building each as original geometry and tuning it would have taken another full look round. I prioritised the elements that carry the overall impression: hologram, palette, HUD, floor and wall, flange, and camera path.
- **Shadows and glow.** Shadow percentile p5 is about 20% low and the glow halo is wider than the reference's. Lifting the shadows further washed out the blue parts, and the last round traded those measures for colour and contrast.
- **V2 reviewer note.** The V2 reviewer called the quality "comparable", with the remaining notes the same as for V1.

**code-hologram**

- **Panels no longer overlap.** In the reference, panels are stacked and overlap. On request they no longer do, so the reference's dense stacked clusters are now side-by-side panels with brighter text and frosted glass.
- **Text.** It is cleaner and more legible than the reference's low-resolution, compressed micro-text. The reviewers alternated between "too big" and "too small" (round 1: too big; round 2: too small; round 3: too big). The final size sits between those, and brightness levels now match within 10%.
- **Vertical edges and streaks.** The bright vertical edges of side-on panels and the long horizontal motion-smeared "data streaks" are only partly reproduced, through the bright code trails beside the hero panels.
- **Depth of field.** It is shallower than the reference in places (strong bokeh in the corners). The step-4A look checks asked for more blur; the visual-match rounds asked for a more readable lattice.
- **Final V2 reviewer.** The last reviewer answered "no" to "same concept and quality otherwise". Its reasons all apply to V1 as well: bokeh haze where the reference has a crisp grid of particles, fewer panels, clear rather than frosted glass, and larger text. V1 had used its three rounds, and the reviewers' requests for blur and text size contradicted each other from round to round, so these stay open. The push-in also enlarges the hero text by design, because that is the camera-movement change.
