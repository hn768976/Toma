# Step 2 — Reference analysis

Short names (the Inputs lines were left as placeholders, so I named them from content):

| | Reference | Short name |
|---|---|---|
| A | `refs/4221261145.mp4` | `neon-line-chart` |
| B | `refs/4129477527.mp4` | `fluted-glass` |

## A — `neon-line-chart` (refs/4221261145.mp4)

- **Source specs:** 900×506, 25 fps, 250 frames, H.264.
- **Duration:** 10.000 s → **300 frames at 30 fps** (exact, difference 0.000 s).
- **2D or 3D: 3D.** The chart is a plane seen in perspective (receding to the upper right), the neon
  lines float above the plane and cast a soft, offset copy of their glow onto it, and the camera
  makes a small dolly/pan (measured by tracking label patches: the left edge shifts −30 px and
  the right edge −6 px at 900 px width between 0–3.5 s, holds until ~6.5 s, then returns).
- **Loops: yes.** Frame 0 and the last frame are both the empty chart with the camera at rest
  (label patches match to 0 px).
- **What it shows:** a dark-grey perspective chart (grid 20 × 14 cells, light-grey border, axis
  numbers 0–20 on X and 10–70 on Y in a thin DIN-like face, grey `#9e9e9e`), a dark vignette,
  a few tiny white dust specks above the plane. Two neon curves start at the origin:
  - **red/orange** (core `#ffc290`, mid `#e75513`, glow `#a1321b`): rises to a peak at x≈3 (y≈60),
    falls to ~22 at x≈5, valley ~12 at x≈10, bump ~24 at x≈14, then an arrow pointing down-right to
    ~3 at x≈17;
  - **green** (core `#dfffdf`, mid `#74e377`, glow `#038504`): low hump ~12 at x≈2, ~9 at x≈4, rises
    to ~30 at x≈7, ~28 at x≈8, peak ~40 at x≈10, dips to ~5 at x≈13, small bump ~15 at x≈14,
    ~14 at x≈15.5, then an arrow shooting up to ~52 at x≈16.5.
  - Both lines have a white-hot core, a tight coloured glow and a wide faint halo; arrowheads are
    open chevrons; each casts a soft blurred copy on the plane (green's is stronger).
- **Timing beats** (measured from per-frame red/green pixel extents):
  0–0.8 s empty chart · 0.8–3.2 s both lines draw on from the origin (arc-length, fast then easing
  out; green slightly ahead early) · 3.2–7.0 s hold, steady glow · 7.0–9.5 s the tails retract
  along the paths toward the arrowheads (arrows stay) · ~9.5 s arrowheads vanish · 9.5–10 s empty.
  Camera: ease out to the dolly position 0–3.5 s, hold, ease back 6.5–10 s.
- **Light, atmosphere, texture** (`analysis/refA-look.json`, 5 frames):
  - neutral grey plane, brightest at the centre-left (p50 ≈ 0.07–0.10), true black outside the
    plane and in the corners (corner/centre ratio ≈ 0.08–0.14), p1 = 0;
  - light comes from the lines themselves (emissive) plus a soft, broad pool of light on the
    plane under the centre; no directional key; no fog, but the far (upper-right) part of the
    plane fades into darkness (contrast top 0.16–0.27 vs bottom 0.21–0.46);
  - glows: very tight core (50 % fall-off at ~0.01 of frame width), halo to ~0.02;
  - texture: clean CG, very light grain (0.0009–0.0019), sharp grid lines.
- **Technology:** **three.js (WebGL 2)** with the **`postprocessing`** package (half-float
  composer, mipmap bloom) driven entirely by `useCurrentFrame()`, custom shaders for the grid,
  ribbon-shaped neon lines with an analytic core+halo profile, a cast-glow pass on the plane, and a
  canvas-texture for the axis numbers (Barlow, OFL, bundled). I drive the three.js renderer
  directly from a Remotion component rather than through React Three Fiber, because R3F's
  composer integration needs `useFrame`, which the determinism rules forbid.
- **Version 2: camera movement.** The design is a true 3D scene (floating lines and cast glow), so
  the change that best shows it is a different camera move: a slow continuous orbit from a
  low-left three-quarter view to a higher right-hand view with a push-in, returning to the start
  pose so the loop stays seamless. Same chart, timing, colours and look.

## B — `fluted-glass` (refs/4129477527.mp4)

- **Source specs:** 898×506, 29.97 fps (30000/1001), 300 frames, H.264.
- **Duration:** 10.010 s → round(10.010 × 30) = **300 frames at 30 fps**; difference 0.010 s
  (< 1 frame, 0.033 s).
- **2D or 3D: 2D.** The camera is locked; everything is a flat refraction effect: soft blue
  light behind vertical fluted (ribbed) glass. A full-frame fragment shader reproduces it exactly
  and cheaply; a 3D camera adds nothing.
- **Loops: yes.** |frame 0 − frame 299| mean = 6.3/255, the same as a normal step between
  neighbouring frames (5.1–5.5), so it is a seamless loop.
- **What it shows:** ~28.5 vertical flutes across the frame (period ≈ 31.5 px at 898 px, i.e.
  3.5 % of width, mostly regular with a few narrow slivers), each flute showing a refracted,
  horizontally-compressed slice of soft blue light blobs that drift (mostly sideways and a little
  diagonally, ~0.1–0.3 frame widths per second) and swell/fade. Seams show a thin dark line with
  a thin bright highlight beside it.
  Colour ramp (median by brightness band): `#00031f` → `#011557` → `#0535ab` → `#4872fc` →
  `#dbdeff` (lavender-white hot spots). Background is near black but **not** pure black (p1 ≈ 0.0015).
- **Timing beats:** no cuts or events; continuous drift. Hot spots flare at ~1.5–2.5 s (top/middle),
  ~3–3.5 s (top-right), ~4.5–5 s (top-left), ~6 s (left), then dimmer until the loop point.
- **Light, atmosphere, texture** (`analysis/refB-look.json`):
  - light is the blobs themselves seen through glass; saturation very high (mean 0.89–0.95),
    hue 223–229° in shadows, mids and highlights (highlights desaturate to lavender);
  - large dark areas (28–49 % of pixels below 5 % brightness), p50 0.05–0.10, p99 0.39–0.98;
  - glows are broad and soft (50 % fall-off 0.01–0.07 of width; 10 % at up to 0.27);
  - texture: compression-like grain 0.0045–0.0054, vertical streak detail from the flutes;
    soft everywhere except the thin seam highlights.
- **Technology:** **WebGL 2 fragment shader** (one full-frame pass into a half-float target +
  a final pass with grain and ±1/255 dither), seeded and looped on a time circle
  (`@remotion/noise`-style loop maths done in the shader).
- **Version 2: colour palette.** The piece is a flat, camera-locked abstract; a camera change
  would mostly just crop it, while its whole character is its single saturated hue. Swapping the
  electric blue for a **molten amber/orange → magenta** ramp is instantly visible and keeps the
  exact same glass, motion and timing.

## Assumptions

- The stock-agency watermark ("shutterstock") is ignored and not reproduced.
- Axis numbers in A are generic chart labels (no brand or logo), so they are reproduced.
- No audio was provided; the finals have no audio stream.
