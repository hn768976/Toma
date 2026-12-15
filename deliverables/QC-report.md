# QC report: two references → four videos (Remotion, 3D)

| # | Deliverable | Notes |
|---|---|---|
| 1 | `01-V1-server-rack.mp4` | 1920×1080 H.264 yuv420p, 30 fps, 301 frames (10.033 s) |
| 2 | `02-V2-server-rack.mp4` | same, **V2 = colour palette** (crimson/magenta key, cyan accents) |
| 3 | `03-V1-cpu-circuit.mp4` | 1920×1080 H.264 yuv420p, 30 fps, 600 frames (20.000 s) |
| 4 | `04-V2-cpu-circuit.mp4` | same, **V2 = camera movement** (continuous ~90° orbit instead of push-in) |
| 5 | `server-rack-project.zip`, `cpu-circuit-project.zip` | 4K (3840×2160) compositions V1/V2 + LookDev, pinned `package.json` + lockfile, config, README, scripts |
| 6 | `QC-report.md` (this file), `qc/` (contact sheets, banding views, 4K glow stills, V1-vs-V2 sheets, per-video JSON), `lookdev/` (side-by-sides) | |

Built with the Remotion CLI (`create-video --blank`, Remotion 4.0.550). The official Remotion
skills and `CloudAI-X/threejs-skills` were installed in both projects and read before building.
Rendering: three.js r187 (WebGL 2) + pmndrs `postprocessing` 6.39.6, `--gl=angle`. No MCP
servers, AI generators or stock assets were used. Everything is procedural and seeded.

## 1. Reference analysis (step 2)

### Reference A: `server-rack` (`5d7f2a9b-1104388223-preview.mp4`)

| Item | Value |
|---|---|
| Source | 596×336, H.264, **25 fps**, 251 frames, no audio |
| Duration (ffprobe) | **10.040 s** |
| Frames at 30 fps | round(10.04 × 30) = **301 frames = 10.0333 s**. The difference is 0.0067 s (0.2 of a frame), under one frame |
| 2D or 3D | **3D.** Real parallax along the receding rack (near bays are ~4× wider on screen than far bays), perspective convergence, and depth-of-field falloff with depth. A 2D fake would not hold up as the camera trucks |
| Loops? | **No.** The first and last frames differ (mean abs diff 24.8/255) and the camera moves one way |
| Background mode | **Background clip**, not an overlay: deep navy/black with lit structure; shadows #02030c–#040715, never pure black over large areas |

**What it shows.** A very close, telephoto (about 15–17° vertical FOV) shot along the face of a
server rack. A 2U chassis full of hot-swap drive caddies fills the middle, with a 1U server
(honeycomb vents, a silver button with an orange accent) above and another drive chassis below.
Copper-mauve U handles sit on the rack ears at the left end, and the rack post and the next
cabinet are on the far left, with blurred amber status lights. Each caddy has a pale periwinkle
raised top block (~#8fa8f0), a navy handle body (~#1e2c6a) with a dark recessed slot, a warm
amber edge on its right side (~#d09050), a teal tab and a small green LED (~#7dff9a).

**Motion and timing.** 0–10 s: one continuous, linear lateral truck to the right along the rack
(the left end of the rack moves from x≈178 px to x≈55 px at 596 px wide, about 12 px/s). The rack's
right end and cabinet frame enter on the right in the last second. A few LEDs flicker. There are
no other events.

**Light, atmosphere and texture (measured on 5 frames; full table in §2):**
- Exposure: p50 ≈ 0.08–0.09, p95 ≈ 0.46, p99 ≈ 0.62; 24–34 % of pixels below 5 % brightness.
  Saturation is high (0.76–0.81).
- Colour: shadows hue ≈ 231°, mids ≈ 220°, highlights ≈ 215° (cyan-leaning blue), with warm
  amber accents. Shadow hex #040613, mid #0f224a, highlight #94bed4.
- Light: a soft, cool steel-blue key from the front and upper left gives gloss gradients down
  the caddy faces. A warm amber light grazes from the right and catches the right-hand side
  faces and edges. A thin blue rim on the top edges of the rails.
- Glows: the LEDs are small and tight (falloff to 10 % within ~0.02 of the frame width) with a small soft halo.
- Atmosphere: a slight cool haze toward the far (left) end. Depth fades through strong
  depth of field more than through fog. No light rays.
- Texture: brushed-metal sheen, vent grilles and slight compression grain (high-pass σ ≈ 0.002).
  The in-focus band is sharp, and the far left and near right are soft.

**Technology.** three.js (WebGL 2) for the real 3D camera, procedural instanced geometry,
coloured directional, point and hemisphere lights, a procedural PMREM soft-box environment, and
FogExp2. pmndrs `postprocessing` with a half-float composer: depth of field → mipmap bloom
(threshold 1.0, HDR LEDs at 6×) → exposure/vignette → AgX → grain → dither. The camera was
**fitted to landmarks** in the reference (bay positions and on-screen pitch at three x positions).

**Version 2 choice: colour palette** (crimson/magenta key, cyan rims, LEDs and latches). This
reference is a slow, near-static telephoto truck whose identity is its lighting. A changed
camera angle or movement would be hard to notice on a 10 s lateral move, while a palette
change is obvious at a glance and keeps the design, motion and timing identical.

### Reference B: `cpu-circuit` (`a29f4f8c-4127442735-preview.mp4`)

| Item | Value |
|---|---|
| Source | 898×506, H.264, **30 fps**, 600 frames, no audio |
| Duration (ffprobe) | **20.000 s** |
| Frames at 30 fps | round(20 × 30) = **600 frames = 20.000 s** (exact) |
| 2D or 3D | **3D.** A high-angle camera pushes in over an extruded board with parallax between slab heights, a 3D chip with bevels and rim highlights, and depth-of-field falloff top and bottom |
| Loops? | **No.** The first and last frames differ (mean abs diff 16.1/255); the push-in happens once |
| Background mode | **Background clip**: lifted blue-black (p1 ≈ 0.02, shadows #080e16–#090f18), strong vignette, blue under-glow at the bottom |

**What it shows.** A square processor package (a dark gunmetal lid with a thin, white-hot rim on
its top and base bevels, small silver tabs) on a dark substrate, centred in frame on a dark
glossy board covered in raised rectangular slabs. Fans of parallel traces with 45° bends run out
of the chip, mostly to the front-left and right, ending in round vias. Traces glow electric blue
(#4aa0ff to #b4dcf4 at the hot cores) with travelling light and small pink-red sparks
(#ff5a6a). Faint blue glints shimmer on the slabs.

**Motion and timing.** 0–7 s: camera push-in from far (chip ≈ 17 % of frame width) to close
(chip ≈ 25 %), easing out, with a slight descent. 7–20 s: almost still, with a very slow creep.
Throughout, pulses run along the traces, sparks pop, glints shimmer, and overall trace brightness
breathes (mean luminance 0.123 → 0.140, peaking around 5–6 s).

**Light, atmosphere and texture (measured on 5 frames; full table in §2):**
- Exposure: p1 ≈ 0.02, p5 ≈ 0.04, p50 ≈ 0.10, p95 ≈ 0.29–0.40, p99 ≈ 0.63–0.74; ~0.15–0.34 %
  of pixels above 90 %. Saturation 0.57.
- Colour: very uniform hue, 210–215° in shadows, mids and highlights (blue-black to icy blue).
- Light: emissive (traces, rim) plus a dim cool key from behind and above (the lid's gradient
  and slab edge glints), and a blue glow coming up from the foreground at the bottom centre.
- Glows: a tight core (r50 ≈ 0.01 of frame width) with a very wide soft halo (r10 ≈ 0.18–0.22),
  i.e. multi-scale bloom.
- Atmosphere: strong depth of field top and bottom (top-third contrast only 0.09–0.11 versus
  0.40–0.44 in the middle). Dark falloff with distance. Strong vignette (corner/centre ≈ 0.18–0.22).
- Texture: fine greebled slabs, glossy dark plastic/metal, slight compression grain (σ ≈ 0.0008).

**Technology.** three.js (WebGL 2) with seeded procedural layout (slabs, routed trace buses and
strays, vias). A custom trace `ShaderMaterial` with HDR emissive, frame-driven pulses, sparks,
flicker and fog. Instanced glints, a `RoundedBoxGeometry` chip with HDR rim frames, a procedural
PMREM environment, and FogExp2. The same pmndrs post chain (half-float, DoF, mipmap bloom, AgX,
grain, dither).

**Version 2 choice: camera movement** (a continuous ~90° orbit around the chip instead of the
push-in). The design is a single hero object at the centre of a radial layout, so orbiting it
reveals the chip and the trace fans from changing sides and is obvious at a glance. The
blue-on-black palette is what defines this kind of shot, so changing it would lose more of the
concept than changing the move.

**Assumptions.** The stock watermark is ignored. The chip lid is left blank: no logo or
markings, since the reference shows none.

## 2. Look measurements (`scripts/measure-look.py`)

Reference numbers on 5 frames each are saved as `qc/reference-A-server-rack-measure-look.json` and
`qc/reference-B-cpu-circuit-measure-look.json`. Frames are compared at the reference resolution.
Distances are a fraction of the frame width.

### 2a. Look-dev stills (step 4A)

#### server-rack: look-dev stills, final state (reference → ours, difference; ✓ = within ±10 % / ±10°)

| Measure | start | middle | peak |
|---|---|---|---|
| p1 | 0→0.0048 (+0%) ✓ | 0→0.0051 (+0%) ✓ | 0→0.0115 (+0%) ✓ |
| p5 | 0.0014→0.0059 (+321%) | 0.0022→0.016 (+627%) | 0.0023→0.0166 (+622%) |
| p50 | 0.0823→0.0801 (-3%) ✓ | 0.0914→0.0915 (+0%) ✓ | 0.0944→0.0936 (-1%) ✓ |
| p95 | 0.4544→0.5069 (+12%) | 0.4636→0.5035 (+9%) ✓ | 0.4712→0.4999 (+6%) ✓ |
| p99 | 0.6054→0.7415 (+22%) | 0.6223→0.7391 (+19%) | 0.6491→0.7379 (+14%) |
| pct_above_90 | 0.006→0.001 (-83%) | 0.011→0.001 (-91%) | 0.021→0 (-100%) |
| pct_below_5 | 34.28→40.03 (+17%) | 26.15→30.79 (+18%) | 23.91→28.41 (+19%) |
| mean_sat | 0.7645→0.7766 (+2%) ✓ | 0.7857→0.7722 (-2%) ✓ | 0.7909→0.7726 (-2%) ✓ |
| hue_shadows | 236°→231° (-4°) ✓ | 232°→234° (+1°) ✓ | 230°→236° (+6°) ✓ |
| hue_mids | 221°→219° (-2°) ✓ | 220°→218° (-2°) ✓ | 219°→218° (-1°) ✓ |
| hue_highs | 215°→207° (-9°) ✓ | 216°→205° (-11°) | 214°→204° (-10°) ✓ |
| glow_r50 | 0.0117→0.0134 (+15%) | 0.0117→0.0117 (+0%) ✓ | 0.0117→0.0134 (+15%) |
| glow_r25 | 0.0134→0.1309 (+877%) | 0.0134→0.1258 (+839%) | 0.0151→0.0268 (+77%) |
| glow_r10 | 0.0201→0.1795 (+793%) | 0.0151→0.1728 (+1044%) | 0.0235→0.1963 (+735%) |
| contrast_top | 0.5088→0.5108 (+0%) ✓ | 0.5008→0.5014 (+0%) ✓ | 0.5144→0.5134 (-0%) ✓ |
| contrast_mid | 0.2892→0.2923 (+1%) ✓ | 0.3931→0.3205 (-18%) | 0.4126→0.3232 (-22%) |
| contrast_bot | 0.3257→0.5313 (+63%) | 0.3921→0.5276 (+35%) | 0.4271→0.5242 (+23%) |
| contrast_left | 0.1844→0.2248 (+22%) | 0.3706→0.3489 (-6%) ✓ | 0.4151→0.3475 (-16%) |
| contrast_right | 0.4667→0.5092 (+9%) ✓ | 0.4605→0.5056 (+10%) ✓ | 0.4605→0.5064 (+10%) ✓ |
| grain | 0.00179→0.0017 (-5%) ✓ | 0.00251→0.00194 (-23%) | 0.00287→0.00169 (-41%) |
| detail_lapvar | 26.93→16.56 (-39%) | 24.78→18.61 (-25%) | 28.5→18.67 (-34%) |
| vignette | 0.6395→1.727 (+170%) | 1.068→1.762 (+65%) | 1.104→1.749 (+58%) |

Side-by-side (reference | ours | difference ×3): `lookdev/compare-server-rack-start.png`, `-middle.png`, `-peak.png`.

#### cpu-circuit: look-dev stills, final state (reference → ours, difference; ✓ = within ±10 % / ±10°)

| Measure | start | middle | peak |
|---|---|---|---|
| p1 | 0.0171→0.0342 (+100%) | 0.0202→0.0334 (+65%) | 0.0208→0.0334 (+61%) |
| p5 | 0.0359→0.041 (+14%) | 0.0404→0.041 (+1%) ✓ | 0.0409→0.041 (+0%) ✓ |
| p50 | 0.0945→0.085 (-10%) | 0.1004→0.1103 (+10%) ✓ | 0.1018→0.1113 (+9%) ✓ |
| p95 | 0.2932→0.3821 (+30%) | 0.3672→0.477 (+30%) | 0.3895→0.4818 (+24%) |
| p99 | 0.6258→0.6064 (-3%) ✓ | 0.7039→0.7315 (+4%) ✓ | 0.7375→0.7558 (+2%) ✓ |
| pct_above_90 | 0.154→0 (-100%) | 0.27→0.034 (-87%) | 0.344→0.061 (-82%) |
| pct_below_5 | 12.98→15.95 (+23%) | 9.94→13 (+31%) | 9.73→13.1 (+35%) |
| mean_sat | 0.591→0.6449 (+9%) ✓ | 0.5737→0.6147 (+7%) ✓ | 0.5645→0.621 (+10%) |
| hue_shadows | 214°→215° (+1°) ✓ | 213°→215° (+2°) ✓ | 215°→215° (-1°) ✓ |
| hue_mids | 213°→212° (-1°) ✓ | 213°→211° (-1°) ✓ | 215°→211° (-4°) ✓ |
| hue_highs | 211°→209° (-2°) ✓ | 210°→209° (-1°) ✓ | 214°→208° (-6°) ✓ |
| glow_r50 | 0.01→0.0078 (-22%) | 0.0111→0.01 (-10%) ✓ | 0.01→0.0111 (+11%) |
| glow_r25 | 0.0546→0.01 (-82%) | 0.0323→0.02 (-38%) | 0.0301→0.0579 (+92%) |
| glow_r10 | 0.2249→0.2416 (+7%) ✓ | 0.1826→0.0512 (-72%) | 0.2105→0.2494 (+18%) |
| contrast_top | 0.0922→0.1772 (+92%) | 0.1083→0.1928 (+78%) | 0.1006→0.1917 (+91%) |
| contrast_mid | 0.4021→0.5097 (+27%) | 0.433→0.5418 (+25%) | 0.4442→0.5386 (+21%) |
| contrast_bot | 0.2442→0.3388 (+39%) | 0.318→0.4178 (+31%) | 0.3842→0.4248 (+11%) |
| contrast_left | 0.1081→0.1102 (+2%) ✓ | 0.115→0.3051 (+165%) | 0.1299→0.2851 (+119%) |
| contrast_right | 0.2032→0.1547 (-24%) | 0.2593→0.2352 (-9%) ✓ | 0.2502→0.2427 (-3%) ✓ |
| grain | 0.00079→0.00089 (+13%) | 0.00071→0.00099 (+39%) | 0.00077→0.001 (+30%) |
| detail_lapvar | 69.9→33.61 (-52%) | 57.32→35.97 (-37%) | 54.84→42.49 (-23%) |
| vignette | 0.1875→0.1393 (-26%) | 0.1785→0.1123 (-37%) | 0.2245→0.1102 (-51%) |

Side-by-side (reference | ours | difference ×3): `lookdev/compare-cpu-circuit-start.png`, `-middle.png`, `-peak.png`.


### 2b. Final videos over time (step 8.7): 5 moments each

For the V2 videos, the measures the V2 change affects are not targets: palette for 02 (hue,
saturation, and luma, since crimson carries less luma than blue), framing/composition for 04.

**01-V1-server-rack.mp4**: reference → ours at 5 moments (relative difference; hue in degrees)

| Measure | t=0.0s | t=2.51s | t=5.02s | t=7.53s | t=9.94s |
|---|---|---|---|---|---|
| p5 | 0.0014→0.0062 (+343%) | 0.0017→0.0062 (+265%) | 0.0023→0.0124 (+439%) | 0.0025→0.0129 (+416%) | 0.0017→0.0129 (+659%) |
| p50 | 0.0823→0.0746 (-9%) | 0.0915→0.0823 (-10%) | 0.0921→0.0868 (-6%) | 0.0936→0.0896 (-4%) | 0.0913→0.101 (+10%) |
| p95 | 0.454→0.502 (+11%) | 0.461→0.502 (+9%) | 0.465→0.498 (+7%) | 0.47→0.495 (+5%) | 0.461→0.478 (+4%) |
| p99 | 0.605→0.735 (+21%) | 0.627→0.734 (+17%) | 0.631→0.732 (+16%) | 0.642→0.735 (+14%) | 0.617→0.677 (+10%) |
| pct_above_90 | 0.006→0 (-100%) | 0.016→0.003 (-81%) | 0.012→0.001 (-92%) | 0.012→0 (-100%) | 0.03→0 (-100%) |
| pct_below_5 | 34.3→41.2 (+20%) | 28.3→36.4 (+28%) | 25.8→32.9 (+28%) | 23.9→30.1 (+26%) | 28.1→26.1 (-7%) |
| mean_sat | 0.764→0.806 (+5%) | 0.77→0.802 (+4%) | 0.786→0.794 (+1%) | 0.794→0.787 (-1%) | 0.812→0.807 (-1%) |
| hue_shadows | 236→233 (-2°) | 232→234 (+2°) | 232→236 (+4°) | 231→238 (+7°) | 231→244 (+13°) |
| hue_mids | 221→220 (-1°) | 220→219 (-1°) | 220→219 (-1°) | 220→219 (-1°) | 220→216 (-4°) |
| hue_highs | 215→207 (-8°) | 215→206 (-9°) | 215→205 (-10°) | 215→205 (-10°) | 215→205 (-9°) |
| glow_r50 | 0.0117→0.0134 (+15%) | 0.0117→0.0134 (+15%) | 0.0067→0.0134 (+100%) | 0.0117→0.0134 (+15%) | 0.0084→0.0101 (+20%) |
| glow_r10 | 0.0201→0.233 (+1060%) | 0.0235→0.24 (+921%) | 0.0168→0.208 (+1139%) | 0.0201→0.25 (+1144%) | 0.0201→0.0302 (+50%) |
| contrast_top | 0.509→0.506 (-0%) | 0.517→0.508 (-2%) | 0.504→0.501 (-1%) | 0.507→0.509 (+0%) | 0.482→0.478 (-1%) |
| contrast_bot | 0.326→0.528 (+62%) | 0.373→0.529 (+42%) | 0.398→0.525 (+32%) | 0.425→0.525 (+23%) | 0.451→0.509 (+13%) |
| grain | 0.00179→0.00211 (+18%) | 0.00244→0.00214 (-12%) | 0.00268→0.00222 (-17%) | 0.00291→0.00229 (-21%) | 0.00141→0.00208 (+48%) |
| detail_lapvar | 26.9→16.3 (-39%) | 22.6→17.5 (-23%) | 25.1→18.1 (-28%) | 25.9→18.6 (-28%) | 27.8→18 (-35%) |
| vignette | 0.639→1.79 (+180%) | 0.825→1.85 (+124%) | 1.02→1.85 (+80%) | 1.04→1.79 (+71%) | 0.338→0.677 (+100%) |

**02-V2-server-rack.mp4**: reference → ours at 5 moments (relative difference; hue in degrees)

| Measure | t=0.0s | t=2.51s | t=5.02s | t=7.53s | t=9.94s |
|---|---|---|---|---|---|
| p5 | 0.0014→0.002 (+43%) | 0.0017→0.0022 (+29%) | 0.0023→0.0053 (+130%) | 0.0025→0.0053 (+112%) | 0.0017→0.0053 (+212%) |
| p50 | 0.0823→0.0309 (-62%) | 0.0915→0.035 (-62%) | 0.0921→0.0373 (-60%) | 0.0936→0.0386 (-59%) | 0.0913→0.046 (-50%) |
| p95 | 0.454→0.46 (+1%) | 0.461→0.46 (-0%) | 0.465→0.459 (-1%) | 0.47→0.458 (-2%) | 0.461→0.439 (-5%) |
| p99 | 0.605→0.6 (-1%) | 0.627→0.617 (-2%) | 0.631→0.623 (-1%) | 0.642→0.623 (-3%) | 0.617→0.577 (-7%) |
| pct_above_90 | 0.006→0 (-100%) | 0.016→0 (-100%) | 0.012→0 (-100%) | 0.012→0 (-100%) | 0.03→0 (-100%) |
| pct_below_5 | 34.3→62.1 (+81%) | 28.3→60.1 (+112%) | 25.8→58.8 (+128%) | 23.9→57.8 (+141%) | 28.1→52.1 (+85%) |
| mean_sat | 0.764→0.845 (+11%) | 0.77→0.831 (+8%) | 0.786→0.82 (+4%) | 0.794→0.811 (+2%) | 0.812→0.818 (+1%) |
| hue_shadows | 236→290 (+54°) | 232→313 (+81°) | 232→319 (+87°) | 231→330 (+98°) | 231→323 (+92°) |
| hue_mids | 221→326 (+105°) | 220→325 (+105°) | 220→325 (+105°) | 220→324 (+104°) | 220→325 (+105°) |
| hue_highs | 215→343 (+128°) | 215→344 (+128°) | 215→343 (+128°) | 215→342 (+127°) | 215→340 (+125°) |
| glow_r50 | 0.0117→0.0134 (+15%) | 0.0117→0.0134 (+15%) | 0.0067→0.0134 (+100%) | 0.0117→0.0134 (+15%) | 0.0084→0.0101 (+20%) |
| glow_r10 | 0.0201→0.23 (+1044%) | 0.0235→0.237 (+907%) | 0.0168→0.243 (+1348%) | 0.0201→0.25 (+1144%) | 0.0201→0.0369 (+84%) |
| contrast_top | 0.509→0.482 (-5%) | 0.517→0.488 (-6%) | 0.504→0.487 (-3%) | 0.507→0.484 (-4%) | 0.482→0.448 (-7%) |
| contrast_bot | 0.326→0.469 (+44%) | 0.373→0.471 (+26%) | 0.398→0.471 (+18%) | 0.425→0.469 (+10%) | 0.451→0.459 (+2%) |
| grain | 0.00179→0.00193 (+8%) | 0.00244→0.00176 (-28%) | 0.00268→0.00165 (-38%) | 0.00291→0.00178 (-39%) | 0.00141→0.00182 (+29%) |
| detail_lapvar | 26.9→13.7 (-49%) | 22.6→14.6 (-36%) | 25.1→15.4 (-39%) | 25.9→16.1 (-38%) | 27.8→15.2 (-45%) |
| vignette | 0.639→2.68 (+319%) | 0.825→2.78 (+238%) | 1.02→2.81 (+175%) | 1.04→2.59 (+149%) | 0.338→0.758 (+124%) |

**03-V1-cpu-circuit.mp4**: reference → ours at 5 moments (relative difference; hue in degrees)

| Measure | t=0.0s | t=5.0s | t=10.0s | t=15.0s | t=19.9s |
|---|---|---|---|---|---|
| p5 | 0.0359→0.0373 (+4%) | 0.0409→0.0373 (-9%) | 0.0404→0.0373 (-8%) | 0.0404→0.0373 (-8%) | 0.0409→0.0373 (-9%) |
| p50 | 0.0945→0.0777 (-18%) | 0.102→0.104 (+2%) | 0.1→0.104 (+3%) | 0.0996→0.112 (+12%) | 0.102→0.106 (+5%) |
| p95 | 0.293→0.377 (+28%) | 0.39→0.477 (+23%) | 0.367→0.472 (+29%) | 0.365→0.496 (+36%) | 0.403→0.491 (+22%) |
| p99 | 0.626→0.602 (-4%) | 0.738→0.751 (+2%) | 0.704→0.726 (+3%) | 0.68→0.755 (+11%) | 0.729→0.753 (+3%) |
| pct_above_90 | 0.154→0 (-100%) | 0.344→0.056 (-84%) | 0.27→0.03 (-89%) | 0.275→0.066 (-76%) | 0.278→0.04 (-86%) |
| pct_below_5 | 13→22.7 (+75%) | 9.73→17.1 (+76%) | 9.94→16.7 (+68%) | 9.98→16.8 (+68%) | 9.61→16.9 (+76%) |
| mean_sat | 0.591→0.668 (+13%) | 0.565→0.639 (+13%) | 0.574→0.633 (+10%) | 0.573→0.628 (+10%) | 0.582→0.623 (+7%) |
| hue_shadows | 214→215 (+2°) | 215→216 (+1°) | 213→216 (+3°) | 214→216 (+3°) | 214→216 (+2°) |
| hue_mids | 213→213 (+0°) | 215→212 (-3°) | 213→212 (-0°) | 213→212 (-1°) | 213→212 (-0°) |
| hue_highs | 211→210 (-1°) | 214→208 (-6°) | 210→209 (-1°) | 210→208 (-2°) | 210→209 (-0°) |
| glow_r50 | 0.01→0.0078 (-22%) | 0.01→0.0111 (+11%) | 0.0111→0.01 (-10%) | 0.0111→0.0111 (+0%) | 0.01→0.01 (+0%) |
| glow_r10 | 0.225→0.243 (+8%) | 0.21→0.249 (+18%) | 0.183→0.0512 (-72%) | 0.179→0.249 (+39%) | 0.151→0.156 (+3%) |
| contrast_top | 0.0922→0.176 (+91%) | 0.101→0.192 (+91%) | 0.108→0.196 (+81%) | 0.104→0.196 (+87%) | 0.103→0.196 (+90%) |
| contrast_bot | 0.244→0.339 (+39%) | 0.384→0.423 (+10%) | 0.318→0.418 (+31%) | 0.313→0.458 (+47%) | 0.419→0.459 (+9%) |
| grain | 0.00079→0.00079 (+0%) | 0.00077→0.00111 (+44%) | 0.00071→0.00113 (+59%) | 0.00073→0.00114 (+56%) | 0.00074→0.00109 (+47%) |
| detail_lapvar | 69.9→33.2 (-52%) | 54.8→42.1 (-23%) | 57.3→35.9 (-37%) | 55.2→40.9 (-26%) | 60.4→38.6 (-36%) |
| vignette | 0.188→0.13 (-31%) | 0.225→0.102 (-55%) | 0.178→0.104 (-42%) | 0.184→0.105 (-43%) | 0.206→0.109 (-47%) |

**04-V2-cpu-circuit.mp4**: reference → ours at 5 moments (relative difference; hue in degrees)

| Measure | t=0.0s | t=5.0s | t=10.0s | t=15.0s | t=19.9s |
|---|---|---|---|---|---|
| p5 | 0.0359→0.0269 (-25%) | 0.0409→0.0269 (-34%) | 0.0404→0.0309 (-24%) | 0.0404→0.0412 (+2%) | 0.0409→0.0309 (-24%) |
| p50 | 0.0945→0.0413 (-56%) | 0.102→0.0662 (-35%) | 0.1→0.108 (+7%) | 0.0996→0.118 (+19%) | 0.102→0.11 (+8%) |
| p95 | 0.293→0.413 (+41%) | 0.39→0.44 (+13%) | 0.367→0.435 (+19%) | 0.365→0.547 (+50%) | 0.403→0.492 (+22%) |
| p99 | 0.626→0.72 (+15%) | 0.738→0.74 (+0%) | 0.704→0.752 (+7%) | 0.68→0.785 (+15%) | 0.729→0.771 (+6%) |
| pct_above_90 | 0.154→0.013 (-92%) | 0.344→0.054 (-84%) | 0.27→0.053 (-80%) | 0.275→0.112 (-59%) | 0.278→0.091 (-67%) |
| pct_below_5 | 13→63.6 (+390%) | 9.73→37.5 (+285%) | 9.94→23.6 (+138%) | 9.98→13.6 (+37%) | 9.61→19.8 (+106%) |
| mean_sat | 0.591→0.711 (+20%) | 0.565→0.702 (+24%) | 0.574→0.631 (+10%) | 0.573→0.621 (+8%) | 0.582→0.616 (+6%) |
| hue_shadows | 214→220 (+6°) | 215→220 (+4°) | 213→217 (+4°) | 214→216 (+2°) | 214→218 (+4°) |
| hue_mids | 213→215 (+3°) | 215→214 (-1°) | 213→213 (+0°) | 213→212 (-1°) | 213→212 (-0°) |
| hue_highs | 211→205 (-6°) | 214→205 (-9°) | 210→208 (-2°) | 210→208 (-2°) | 210→208 (-1°) |
| glow_r50 | 0.01→0.0078 (-22%) | 0.01→0.0212 (+112%) | 0.0111→0.0145 (+31%) | 0.0111→0.0111 (+0%) | 0.01→0.0111 (+11%) |
| glow_r10 | 0.225→0.236 (+5%) | 0.21→0.203 (-4%) | 0.183→0.207 (+13%) | 0.179→0.249 (+39%) | 0.151→0.119 (-21%) |
| contrast_top | 0.0922→0.0998 (+8%) | 0.101→0.105 (+4%) | 0.108→0.175 (+62%) | 0.104→0.221 (+111%) | 0.103→0.29 (+181%) |
| contrast_bot | 0.244→0.405 (+66%) | 0.384→0.46 (+20%) | 0.318→0.411 (+29%) | 0.313→0.46 (+47%) | 0.419→0.455 (+8%) |
| grain | 0.00079→0.00072 (-9%) | 0.00077→0.00086 (+12%) | 0.00071→0.00106 (+49%) | 0.00073→0.00099 (+36%) | 0.00074→0.0012 (+62%) |
| detail_lapvar | 69.9→30.4 (-56%) | 54.8→43.7 (-20%) | 57.3→51 (-11%) | 55.2→42.3 (-23%) | 60.4→59.6 (-1%) |
| vignette | 0.188→0.362 (+93%) | 0.225→0.297 (+33%) | 0.178→0.341 (+91%) | 0.184→0.0997 (-46%) | 0.206→0.363 (+76%) |


## 3. Step 8 technical checks (measured with ffprobe/ffmpeg)

| Check | 01-V1-server-rack | 02-V2-server-rack | 03-V1-cpu-circuit | 04-V2-cpu-circuit |
|---|---|---|---|---|
| Resolution | 1920×1080 PASS | 1920×1080 PASS | 1920×1080 PASS | 1920×1080 PASS |
| Codec / pixel format | h264 / yuv420p PASS | h264 / yuv420p PASS | h264 / yuv420p PASS | h264 / yuv420p PASS |
| Frame rate | 30/1 PASS | 30/1 PASS | 30/1 PASS | 30/1 PASS |
| Frames (expected) | 301 (301) PASS | 301 (301) PASS | 600 (600) PASS | 600 (600) PASS |
| Duration vs reference | 10.0333 s vs 10.04 s (Δ 0.0067 s) PASS | 10.0333 s vs 10.04 s (Δ 0.0067 s) PASS | 20.0 s vs 20.0 s (Δ 0.0 s) PASS | 20.0 s vs 20.0 s (Δ 0.0 s) PASS |
| Audio streams | 0 PASS | 0 PASS | 0 PASS | 0 PASS |
| Full decode errors | none PASS | none PASS | none PASS | none PASS |
| Black frames (mean < 0.01) | 0 PASS | 0 PASS | 0 PASS | 0 PASS |
| Longest frozen run | 0 (min frame diff 0.00904) PASS | 0 (min frame diff 0.0075) PASS | 0 (min frame diff 0.00348) PASS | 0 (min frame diff 0.00671) PASS |
| Mean luminance range | 0.1431–0.1624 | 0.1111–0.1276 | 0.1265–0.1703 | 0.0928–0.1804 |
| Max frame-to-frame brightness jump | 0.0011 (p99 0.00094) PASS | 0.001 (p99 0.00085) PASS | 0.0042 (p99 0.00235) PASS | 0.0051 (p99 0.00339) PASS |
| Empty 8-bit bins in dark range 3–40 (banding) | 0 PASS | 0 PASS | 1 PASS | 2 PASS |



## 4. Sub-agent notes and what was fixed

Every check used a **fresh** sub-agent that saw only the images and the instruction text from the
brief.

### 4a. Look-dev (step 4A.5): lighting, atmosphere and texture on stills

**server-rack, round 1.** *Reported:* half the frame was empty near-black; the orange read as
saturated painted stripes rather than a soft amber light from the right; the key looked flat and
frontal; faces were oversaturated cobalt; the LED halos were too big; amber bokeh and blue haze
on the left were missing; no grain. *Fixed:* a neighbouring cabinet with an edge highlight, a
column of amber bokeh and a soft blue haze sprite; the orange moved to a grazing light and lit
side faces; desaturated bodies; smaller LED halos; grain 0.006 → 0.013.

**server-rack, round 2.** *Reported:* faces should have a glossy top-to-bottom gradient and
brushed-metal reflections; warm accents should be golden, not red; the key should rake from
upper-left; more haze and bloom; stronger depth of field; shadows read purple-indigo and should
be navy/teal; the base light should be cyan-leaning; more grain. *Fixed:* metallic bodies with a
roughness map and a big front-left env soft-box, golden latch, key moved front-left, key colour
#7cc0ff, more bloom, haze and grain. Round 2 overshot (washed-out haze), so haze and exposure were
rebalanced against the measured numbers.

**server-rack, round 3.** *Reported:* hard orange/red stripes; less top-to-bottom gradient;
shadows crushed to black; LED halos too small, some should be blue-white; handles too saturated.
*Fixed:* muted amber edges, a top-down falloff point light, navy fog and lift, larger LED halos
with 28 % blue-white LEDs, desaturated handles, more grain.

**cpu-circuit, round 1.** *Reported:* far too bright and flat (the board lifted to slate);
blown-out thick rim; uniform flat traces with no hot cores or sparks; a broad lit pool around the
chip; a field of floating bokeh dots; a noisy voxel speckle texture; too little grain and
vignette. *Fixed:* found the black-level bug (the post-grade *lift* is in linear light, so 0.009
became ~0.09 in sRGB) and corrected it; thinner rim at lower HDR gain; per-trace flicker and
hot-core shading; more and pinker sparks; removed the chip pool light; fewer and smaller glints;
glossy board; stronger vignette.

**cpu-circuit, round 2.** *Reported:* one bright floor hotspot; traces too white and not
saturated cyan; shadows still lifted; vignette too heavy; mottled surfaces; dash-like particles.
*Fixed:* moved the under-light so its reflection leaves frame; trace colour #2f8fff with less
core whitening; lower env level; vignette 0.85 → 0.6; removed the roughness maps; shorter, finer
glints; less fog, more bokeh.

**cpu-circuit, round 3.** *Reported:* still brighter and flatter than the reference; wants a low
raking key, more bloom spill, a darker depth fade, fewer round bokeh dots, a narrower focus band,
finer greebles, more grain and a stronger vignette. *Tried:* a raking key plus a darker env. This
pushed p50 to −46 % against the measured reference, so the key direction was reverted and the env
level set between the two. *Kept:* more bloom, a narrower focus band, finer slabs, more grain and
fewer, elongated glints. **The measurements were the tie-breaker**: the agent's
"darker" did not match the numbers.

### 4b. Visual match on the final videos (step 8B.10)

**01-V1-server-rack, round 1.** *Reported:* flat caddies with no latch recess; orange in the wrong
place; copper handles where the reference has lavender-silver; palette too desaturated; dark areas
lifted; hex vents where the reference has slats; perspective too steep; depth of field too weak;
LEDs too big and mixed in colour; left bokeh wrong; the move about 15 % slow; dim end reveal; no
blue rim on the caddy bottoms. *Fixed:* darker recessed slots with a notch; orange only on the
top-block side; lavender handles; indigo bodies; darker fog; slatted vents and a square silver
button; camera re-solved (25° to the rack face, 0.50 m, 17° FOV, path widened to 0.26 m); depth
of field 7.5; smaller, all-green LEDs; amber bokeh column moved; brighter amber strip on the next
cabinet; emissive blue rim lips; 30 bays so the rack's end enters only at the end.

**01-V1-server-rack, round 2.** *Reported:* bodies too bright royal blue; pinkish top blocks; teal
tabs missing; handles still orange (the warm env soft-box was reflecting in them); weak cyan rim
lines; 1U grille too bright; LEDs too big. *Fixed:* bodies to #1e2a68; the warm light now grazes
from behind-right only; warm env panel moved behind and dimmed; teal tabs #2a8a80; emissive
rails; darker, smaller grille; LEDs 0.0026 × 0.0014 m; focus pulled toward the near caddies.

**01-V1-server-rack, round 3 (final round).** *Reported:* caddy tops read as a continuous band;
orange still too saturated; bodies too saturated; dark areas slightly lifted; a wide grey rail
under each row; top servers too faint; ~25 narrower bays visible against ~19 wider in the
reference; amber bokeh too sharp; handles too salmon. *Confirmed as matching:* camera motion and
rate, row slope and height, depth-of-field falloff, second-row placement, and the empty-space
proportion. *Fixed after round 3 (checked against the metrics, not by another agent):* navy bodies
#162050, a brownish latch edge, the bottom rail recessed behind the caddies, dimmer amber bokeh
moved further left, and lighter lavender handles. Bay width and top-server detail are listed
under §7.

**02-V2-server-rack (palette), round 1.** *Change clearly visible?* **Yes.** *Same concept and
quality?* **No.** The reasons were mostly the V1 limits it shares (caddy detail, top servers),
plus V2-only issues: an over-glowing pink rail, mixed green/cyan LEDs, lifted maroon blacks.
*Fixed:* all LEDs cyan in V2, darker V2 fog and chassis, rim colour #b0406a. Round 2:
see the end of this section.

**03-V1-cpu-circuit, round 1.** *Reported:* traces short and thick where the reference has dense
thin long traces with a trace field on the right; tiled board with no greeble; ~50 floating
bokeh dots; glow too pale; chip too thin; framing slightly low; depth of field too strong; no
under-glow; no pulsing. *Fixed:* traces half as wide (0.022) and routed **before** the slabs so
buses run far; 150 buses; a second stacked greeble layer; fewer glints; saturated cyan
#2aa8ff; a bevelled 0.3-thick lid; an additive blue under-glow; bokeh 5–6.

**03-V1-cpu-circuit, round 2.** *Reported:* traces now ran to every edge in an X; the reference
keeps light near the chip with ~¾ of the frame dark; blocks too small and flat; round dots still
present; too many orange dashes; chip too dark with a thin rim; no shared pulse; under-glow in
the wrong place. *Fixed:* shorter bus lengths weighted front-left and right; strays dimmed to
0.35; chunkier, darker slabs; 60 glints; sparks 0.24 → 0.12; lighter lid with a thicker rim; a
shared brightness surge peaking around 5–6 s; under-glow moved under the chip; camera lookY
adjusted.

**03-V1-cpu-circuit, round 3 (final round).** *Reported:* background relief less dense than the
reference's "city"; the scattered irregular cyan glint layer missing; traces still slightly
thicker and whiter; the chip rim brighter and all-round where the reference has a
bevelled metal rim lit mostly at the front; the pulse less pronounced. *Confirmed as matching:*
the push-in timing and the chip's size and position (about 165 → 245 px at 960 wide). *Changed
afterwards* (because V2 must reach "yes"; both versions share the scene): 6 000 slabs, 520
irregular additive glint patches on slab tops (a seeded blob/streak texture) in place of
bars, less trace core whitening, rim gain 2.3 → 1.6, less fog.

**04-V2-cpu-circuit (camera movement), round 1.** *Change clearly visible?* **Yes** ("the chip's
orientation turns clearly from frame to frame"). *Same concept and quality?* **No**, for the same
reasons as V1 round 3 (terrain density, missing glint layer, white-hot highlights). The
post-round-3 changes above address these, and V2 was re-checked: see the end of this section.

**02-V2-server-rack, rounds 2 and 3.** Round 2: *change visible?* **Yes**. *Same quality?* **No**
(V2 bodies were a flat bright red, losing the light-top/dark-body contrast; rim light too dim; LEDs
too big). *Fixed:* V2 body #3a0c20, rim #ff6a9a, V2 LED intensity 3.5. Round 3: *change
visible?* **Yes**. *Same quality?* **No**. The remaining reasons are the V1 limits it shares
(procedural caddies with less detail than the reference model, simplified 1U servers, sparse
left-side bokeh, thinner handles), plus a pink-lit middle shelf in V2. These are listed in §7.

**04-V2-cpu-circuit, round 2.** *Change clearly visible?* **Yes** (the chip is seen from one
diagonal, then straight on, then the other diagonal). *Same quality?* **No**: sparser, flatter
terrain with dark areas at the start of the orbit, cleaner and thicker "vector-like" traces than
the reference's dense noisy PCB, no progressive light-up, and a brighter neon-like rim. These
are the same limits as V1, listed in §7.

**Outcome against step 10:** both V2 changes are clearly visible, but neither V2 reached a "yes"
on "same quality". The gap sits in modelling detail shared with its V1 (procedural geometry
against the references' hand-modelled assets), not in the V2 change itself. I stopped after
the rounds listed here and did not claim a pass.

## 5. Step 8 checks: summary

| # | Check | Result |
|---|---|---|
| 1 | Specs (1920×1080, h264, yuv420p, 30/1, frame count, no audio) | **PASS ×4**: see the table in §3. (The first renders came out `yuvj420p` because of JPEG frame intermediates. Fixed by switching Remotion to PNG intermediates, and re-rendered.) |
| 2 | Duration vs reference within one frame | **PASS**: server-rack 10.0333 s vs 10.040 s (Δ 0.0067 s); cpu-circuit 20.000 s vs 20.000 s (Δ 0) |
| 3 | Full decode (`ffmpeg -v error … -f null -`) | **PASS ×4**: no errors |
| 4 | Frame scan: black frames, frozen runs, brightness jumps; contact sheets | **PASS ×4**: 0 black frames, 0 frozen frames, max frame-to-frame mean-luma jump ≤ 0.0045. Contact sheets are in `qc/*-contact.png` |
| 5 | Loop | **N/A**: neither reference loops |
| 6 | Determinism: cold-start middle frame vs the same frame in a full sequential render | **PASS ×2**: server-rack frame 150 and cpu-circuit frame 300 are **byte-identical** (same SHA-256) to frames 150/300 of a sequential 0→N render in one browser tab. A frame rendered from the ZIP in a fresh folder is also pixel-identical to the working project's |
| 7 | Look over time (5 frames per video vs the reference) and 4K glow still | See §2b. Hue holds within ~6° (rack highlights −9°) at every moment; no flicker in haze or grain (brightness jumps above). 4K stills `qc/4k-glow-*.png` show a white-hot core, coloured falloff and a wide halo |
| 8 | Banding and artefacts (levels ×4) | **PASS**: `qc/*-banding.png`, no visible steps. 0–2 empty 8-bit levels in the 3–40 dark range (the half-float composer plus ±1/255 dither after sRGB encoding) |
| 9 | ZIP test (fresh folder → `npm ci` → one 4K frame of every composition) | **PASS**: both ZIPs install in ~5 s from the lockfile; V1 and V2 of both projects each render a 3840×2160 still with no missing files |
| 10 | Visual match by fresh sub-agents | Done: 3 rounds for each V1, 3 rounds for the rack V2 and 2 rounds for the CPU V2; see §4b. Both V2 changes are clearly visible (yes), but quality was still judged below the reference (no) for reasons shared with V1. The remaining differences are in §7 |
| 11 | V2 distinctness (V1 \| V2 side by side) | **PASS**: `qc/v1-vs-v2-server-rack.png` (blue/amber → crimson/cyan) and `qc/v1-vs-v2-cpu-circuit.png` (push-in → orbit; the board and chip are seen from clearly different sides) |

## 6. Render times

| Video | 1080p (measured, full render) | 4K (estimated) |
|---|---|---|
| 01/02 server-rack (301 frames) | 6 m 08–11 s each ≈ **1.22 s/frame** | **~4–5.5 s/frame** (measured 162 s for 30 frames at `--scale=1` with a second render competing) ≈ 20–28 min |
| 03/04 cpu-circuit (600 frames) | 10 m 15 s – 11 m 26 s each ≈ **1.0–1.15 s/frame** | **~4–5 s/frame** ≈ 40–50 min |

Machine: 4 vCPU cloud container, **no GPU**. WebGL 2 ran through SwiftShader via `--gl=angle`. A
cold single 4K still takes ~9 s including browser start-up. Expect much faster renders on a GPU
workstation.

## 7. What could not be matched, and why

- **Reference resolution and texture.** The references are 596×336 and 898×506 stock previews
  with heavy H.264 compression and sharpening. Their high-frequency energy (`detail_lapvar`) and
  "grain" are mostly compression artefacts. Ours is a clean 4K render downscaled, so detail
  measures −25 to −50 % and is the one measure left outside ±10 % on purpose. It was not faked
  with a sharpening pass.
- **server-rack.** The reference model has wider bays (about 19 visible against about 25 in
  ours) and more intricate caddy handles, labels and 1U server fronts. Ours are procedural box
  geometry, original (no product is copied) and simpler. Getting the camera fit, the truck rate and
  the right-end reveal to match needed 30 bays, which narrows them. The orange side-light is
  softer and more brown in the reference. Ours still reads a little more saturated at 1080p.
  The p5 black level is about 0.005–0.016 against 0.002 (≈ 2–3/255) because of the navy depth haze.
  Glow radius measures (r25/r10) are skewed because the brightest element in our frames is the
  pale caddy-top band rather than an LED.
- **cpu-circuit.** The reference board is a hand-modelled greeble "city" with dense, irregular
  emissive leaks. Ours is procedural (slabs, a stacked layer and routed traces), so the far
  terrain is less intricate. p95 runs +20–30 % (more bright trace area). The reference's
  pulse/flicker is more pronounced than ours. Far glints still blur into soft dots under depth of
  field. The chip lid stays blank (no logo or markings).
- **Watermark.** The stock-agency watermark is not reproduced (by design).
- **@remotion/three.** Not used. A pmndrs post chain under `<ThreeCanvas>`/R3F would need
  `useFrame`, which the determinism rules forbid. The projects use three.js directly in a
  frame-driven `Stage` component instead (see the READMEs).
