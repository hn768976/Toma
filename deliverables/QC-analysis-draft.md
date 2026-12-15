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
