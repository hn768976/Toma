## 1. Analysis (Step 2)

### Reference A: `rating-dashboard`

| Item | Finding |
|---|---|
| Duration / frames | 13.000 s, 390 frames, 30/1 fps, 596×336 preview (ffprobe) |
| 2D or 3D | **3D.** A flat UI panel lying on a tilted plane, filmed through a long lens. Perspective foreshortening and a depth-of-field band confirm the 3D camera. |
| Loop | No. The clip starts mid-move and the counters keep growing; first and last frames differ completely. |
| Camera | Telephoto. Fitted from a homography of the 5×5 star grid: vertical FOV ≈ 11.0°, focal ≈ 1741 px at 336 px height. The camera slides along the panel's header direction on a sine ease, effectively finishing by 12.1 s. The pan was fitted frame by frame with a warp search: 4.95 units in x and −0.15 in y. |
| Elements | Header "Send us your feedback" over a hatched band; average-rating badge (4.x, the decimal re-rolls every 9–12 frames); 5×5 star grid (yellow/grey); per-row review counters growing linearly; three vertical rules; four review cards (avatar disc, "Your Review" pill, star rating); fine diagonal LCD lines over the whole surface. |
| Colours (sampled) | Panel #284F5E; badge #438B9A; whites #FCECF7 (pinkish); star yellow #FCDF3A; grey star #B6B1B8; avatar blue #1E9AD0; ring #3E94BA; review label #2B92C4; haze toward top right ≈ #62899B |
| Timing beats | Pan eases in from 0 s and settles at about 12.1 s. The counters run continuously (5★ ≈ 626/s, 4★ ≈ 186/s, 3★ ≈ 11/s, 2★ ≈ 4/s, 1★ ≈ 0.3/s). The badge decimal flips every 9–12 frames throughout. |
| Light / atmosphere / texture (measure-look.py, 5 frames) | Flat, even UI light with no key light. A screen-anchored milky haze lifts the top-right toward #62899B. Effectively no grain (std ≈ 0.000–0.0013; compression removes it). Mild sharpening. Strong tilt-shift style depth of field: a steep sharp band across the centre, with blur growing toward the left and right. Corners are slightly brighter than the centre at the start (vignette ratio 1.20) because of the haze. |
| Tech choice | three.js (WebGL2 via ANGLE). One textured plane carries canvas-drawn UI (static layer plus a per-frame dynamic layer). A custom HDR post chain adds depth of field with a camera-fixed tilt band, bloom, chromatic aberration, limited-overshoot sharpen, grain and dither. Everything is driven by `useCurrentFrame()`. |
| V2 choice | **Camera movement.** A's identity is its sliding telephoto move, so V2 orbits 24°, lifts 9°, pushes in 12% and drifts from the rating block to the review cards instead of sliding. |

### Reference B: `hud-alert`

| Item | Finding |
|---|---|
| Duration / frames | 10.000 s, 300 frames, 30/1 fps, 596×336 preview; no cuts |
| 2D or 3D | **3D (2.5D).** A HUD screen plane yawed about 17–20° (the right side recedes), plus a slow push-in and slight drift. Depth of field leaves a vertical sharp band through the panel, with the code on the left and the bars on the right soft. |
| Loop | No. The push-in is one-directional and the readout keeps changing. |
| Elements | Chamfered HUD frame with top and bottom tabs; readout (e.g. 15138.98) changing every frame; warning triangle; large "ALERT" word with a dim offset copy behind it; four segmented bar meters (orange, blue, orange, dim) on tall translucent grey bands; data dot matrix; scrolling code text behind; a red hotspot at upper left; dust and scratches on the glass; faint display mesh; angled HUD lines. |
| Colours (sampled) | Background left #430D06 → right #1D0403; centre #34100A; hotspot #9B2B17; ALERT core (220, 72, 6) ≈ #DC4806, edges #E76123; code #762619–#834034; bars orange #F0621C, blue (muted) ≈ #3C7AB4 |
| Timing beats | ALERT flicker: holds of 1–3 frames, about 61% full, 30% mid, 9% low. Triangle dims to about 0.42 for 2–6 frames and is full about 70% of the time. Readout changes every frame. Bars step every 10–20 frames. Code scrolls up about 16 px/s at native scale. Push-in runs over the whole 10 s. Per-frame envelopes were measured for ALERT and the triangle. |
| Light / atmosphere / texture (5 frames) | Monochrome red grade, saturation about 0.83. Hues: shadows 3.7°, mids 6.3°, highlights 11.3°. Low key (p50 ≈ 0.089, p95 ≈ 0.20). Emissive glow on ALERT and the lines; a smoky, uneven background; a soft vignette (corner/centre ≈ 0.41); low grain (≈ 0.0013); heavy defocus outside the centre band. |
| Tech choice | three.js plane with layered canvas textures: scrolling code (repeat-wrapped, mip-biased for softness), static HUD, glyph masks (R=ALERT, G=triangle, B=offset copy), a per-frame layer for bars, and a bright layer for readout and dots. A shader-built background provides the gradient, light pool, smudge noise, hotspot and streak. Same post chain as A. Flicker follows the measured envelopes, which are timing data only. |
| V2 choice | **Palette.** B's identity is its single-hue red danger grade, so V2 is the same piece in an icy-cyan "system" grade with an amber accent bar. Only the palette changes. |

### Assumptions made

- The "shutterstock" watermark in both references is ignored. It is not reproduced and not counted as a look feature.
- Text, numbers, avatars, code and icons are original, drawn in code to match the style; they are not copies.
- Badge decimals (A) and bar levels (B) follow seeded random sequences with the measured timing, not the reference's exact values.
- The ALERT and triangle brightness envelopes in V1 of B reuse the reference's measured per-frame timing. This is timing data only (no pixels), and a switch in `config.ts` turns on a procedural flicker instead.
