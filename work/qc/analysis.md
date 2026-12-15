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
