## 1. Step 2 — Reference analysis

Short names (the prompt's Inputs lines were left as placeholders, so I chose these):
**A = `diagonal-light`**, **B = `data-globe`**.

### Reference A — `diagonal-light`

| | |
|---|---|
| Source | 898×506, H.264, **23.976 fps**, 241 frames |
| Duration (ffprobe) | **10.0517 s** |
| Frames at 30 fps | round(10.0517 × 30) = **302 frames** = 10.0667 s (**+0.015 s**, under half a frame) |
| 2D or 3D | **2D.** The panels are flat, parallel diagonal bands seen square-on. There is no parallax, perspective or occlusion change, so a camera adds nothing. One full-frame shader reproduces it exactly. |
| Loops? | **Yes.** Frame 240 ≈ frame 0 (mean abs diff below the compression noise), so the light motion is periodic over the clip. The composition loops: the frame after the last equals frame 0. |
| What it shows | Irregular, semi-transparent glass panels at **37°** (lower-left to upper-right), with slightly bevelled bright and dark edges. Soft blue light glows behind them: a broad bright mass that drifts and breathes, brightest in the centre and upper centre, with the panels staggering it into steps. |
| Colours | Black level **#00138b** (constant: the darkest pixels never go below it). Mid **#0621a7**. Lit **#0f54e6**. Hottest **#2563eb**. Saturation ≈ 0.96 throughout; hue 225–232°. |
| Timing beats | 0–3 s: the light mass sits low-centre and rises. 3–6 s: it peaks and spreads right (the brightest moment is around frame 48 of the reference). 6–10 s: it sinks back and returns to the start state, ready to loop. The motion is slow and smooth: no cuts, flashes or events. |
| Light and atmosphere | One soft, diffuse light behind the panels, with no hard source. The glow falls off very gradually: r50 ≈ 0.17 and r10 ≈ 0.34 of the frame width. A milky haze spills across the panel edges. Nothing is darker than the navy floor, and there's no vignette (corner/centre ≈ 0.35 because the light is central). |
| Texture | Very clean. The only "grain" is faint H.264 compression noise (high-pass std ≈ 0.0001 at 600 px). Panel edges are crisp but soft-shouldered. Low detail (Laplacian variance ≈ 0.3–1.4). |
| Technology | A **WebGL 2 fragment shader** in a canvas. Every pixel is a function of position and loop phase. The light field was measured from the reference as a 40×23 grid × 12 temporal Fourier harmonics, so it is periodic by construction. Strips, bevels, haze, ramp, grain and dither are computed in the shader. There is no 3D library and no external asset. |
| V2 choice | **Palette** (ultramarine → violet/magenta). There's no camera here: it's a flat abstract light, so a camera angle or move would either do nothing or break the design. The design is its colour and light, so a palette change is the one change visible at a glance that keeps everything else identical. |

### Reference B — `data-globe`

| | |
|---|---|
| Source | 600×316, H.264, **30 fps**, 322 frames |
| Duration (ffprobe) | **10.7333 s** |
| Frames at 30 fps | **322 frames** (exact, 0 s difference) |
| 2D or 3D | **3D.** A low, oblique camera skims over a curved surface. There is strong perspective (glyphs shrink about 2.5× from bottom to top), a visible curvature, and depth of field that depends on distance. This needs a real 3D camera and a depth buffer. |
| Loops? | **No.** The last frame is far from frame 0. |
| What it shows | A huge globe tiled with monospace characters in rows (blue, flickering and changing). Glowing cyan-green **>KEYWORD<** tags are embedded in the rows. The surface rolls away from the camera (text drifts up the frame and recedes), and there is a faint cell grid. A soft light pool sits in the upper right. Two thin, white-hot **orbit lines** (circle arcs just above the surface) sweep in: one at the top right from about frame 108, one at the lower left from about frame 228. |
| Colours | Background or gap **#00001c–#071152** (deep navy, never pure black). Glyphs **#2764d4**-ish (≈ 39,100,212). Keywords **#50c7e9 → #67e4f1** (cyan-aqua). Hot cores and arcs **#e4f6fc**. Hue: shadows 241°, mids 231°, highs 217° (the highlights lean cyan). |
| Timing beats | 0–3.5 s: steady roll, keywords drifting up. About 3.6 s: the top-right orbit line appears and slides down and left. About 5.4 s: the middle of the move, with the densest keywords. About 7.6 s: the lower-left orbit line sweeps in. 7.6–10.7 s: both lines hold while the text keeps rolling. The motion is constant-speed with no ease. |
| Light and atmosphere | A cool blue key pool in the **upper right**, soft and broad, with a hot cyan-white core. The rest is dim fill that falls into navy toward the left and bottom. Depth fades through a **shallow depth of field**: a sharp diagonal band through the middle, with soft far rows and a blurred foreground. Bloom on keywords and lines. Corner/centre brightness ≈ 1.9, because the top-right corner is the brightest. |
| Texture | The glyphs are thin and crisp in the focus band. There's a fine compression and sensor texture: grain ≈ 0.03 at 600 px, which is really glyph micro-texture in "flat" blocks. High detail (Laplacian variance ≈ 95). |
| Technology | **three.js 0.178 (WebGL 2)**: a sphere with a custom GLSL ShaderMaterial (glyph atlas from an OFL font, a cell DataTexture, flicker, a grid, key/fill/haze lighting, fog). The orbit lines are torus tubes with additive halos. pmndrs **postprocessing 6.39.6** provides depth of field, mipmap bloom and ACES Filmic tone mapping, plus a custom grade, grain and dither effect on half-float buffers. I used raw three.js in `useLayoutEffect` rather than React Three Fiber, so each Remotion frame renders synchronously and deterministically, with no `useFrame` and no render loop. |
| V2 choice | **Camera angle.** The reference is defined by its camera: very low and oblique, so the globe reads as an endless plane. Tilting the camera up from the same position (same height and lens), so the **curved horizon** comes into frame, is the clearest single change that is still the same design, and it shows in every still. A palette change would read as a recolour, and a camera move would be hard to see in a 10-second clip that already moves. |

Assumptions:
- The stock watermark is ignored.
- The keyword words are replaced with our own generic ones: Mobile, Stream, Strategy, Insights, Firewall and others.
- The font is IBM Plex Mono (OFL), not the reference's font.
- The reference's two white orbit lines were built and matched first. At your request they were then **removed** from both versions (`RINGS.enabled = false`); the code and fitted paths are kept.
- Output is 16:9 as required, while reference B is 1.90:1, so there is a small framing difference at the sides.
