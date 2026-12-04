# QC report: two references → four videos

| # | file | composition | what |
|---|---|---|---|
| 1 | `01-V1-hud-tunnel.mp4` | `V1-hud-tunnel` | Reference A, matched |
| 2 | `02-V2-hud-tunnel.mp4` | `V2-hud-tunnel` | Reference A, **palette** changed |
| 3 | `03-V1-ticker-table.mp4` | `V1-ticker-table` | Reference B, matched |
| 4 | `04-V2-ticker-table.mp4` | `V2-ticker-table` | Reference B, **camera angle** changed |

The projects are `hud-tunnel-project.zip` and `ticker-table-project.zip`. Both use Remotion 4.0.548,
three 0.178.0 (WebGL2) and postprocessing 6.39.6, with exact versions pinned. Compositions are
3840×2160 at 30 fps. The finals were rendered at 1080p with the required command.

<!--ANALYSIS-->
## 1. Step 2 analysis

Measured on the two attached clips (`refs/refA.mp4`, `refs/refB.mp4`). Both are 898×506 H.264
yuv420p previews at **25 fps** with a stock-agency watermark, which is ignored.

### Reference A → `hud-tunnel`

- **Duration.** ffprobe gives 10.04 s (251 frames at 25 fps), so 10.04 × 30 = 301.2 → **301 frames**
  (10.033 s). The difference is 0.007 s, under one frame.
- **2D or 3D.** **3D.** The tunnel is a cone of concentric rings seen in perspective from below
  and off-axis. Ring spacing, line width and blur all change continuously with depth, and floating
  rings pass in front of the core with parallax. Faking this in 2D would need a hand-built
  perspective for every ring. A real camera and depth-based defocus give it for free.
- **Does it loop?** Not exactly. Frame 250 differs from frame 0 by 4.3/255 mean, against
  2.1/255 between consecutive frames. Its motion is steady (the rings turn, dust drifts) and has
  no beats, so it is built as a loop: every ring turns exactly one repeat of its own pattern over
  the clip, and the dust and smoke run two 5 s cycles. Frame 301 equals frame 0.
- **What it shows.**
  - A HUD/sci-fi "funnel": stepped rings of circuit traces, tick marks, small blocks, dot grids
    and radial spokes: a wide disc whose centre steps down in bright tiers into a cone (the tunnel).
  - Notched rings float above the core.
  - Around them: fine dust, sparkle, a few soft bokeh discs and thin smoke.
  - The clip is near-monochrome cool grey. The hex values are sampled from frame 0:
    - darkest 2 %: `#040404`
    - shadows (p20–30): `#1d1d1e`
    - mid-grey panels (p45–55): `#3f4042`
    - light (p75–85): `#838385`
    - line highlights (p97–99): `#d7d7d9`
    - core: `#e7e8e9`
  - The background runs from `#1a1a1a` (top-left corner) to `#7e7e7e` (top-right, inside the glow).
  - Motion is slow and constant: the rings rotate (inner ones faster in angle), the dust drifts
    and the smoke breathes. There are no events or cuts, so there are no timing beats.
- **Light, atmosphere and texture.** Measured with `measure-look.py` on 5 frames; the numbers are in
  `qc/ref-A-look.txt` and the table below.
  - **Light.** One soft white key light sits above and right of the core, at about 72 % / 12 % of
    the frame. It is slightly blue: shadow hue ≈ 246–252°, highlight hue ≈ 228°, mean saturation
    only 0.04.
  - **Glow.** A wide glow falls to half its peak 0.17 frame widths from the hot spot and to 10 %
    at about 0.69 widths. The top half of the frame is lifted into haze (haze_top contrast 0.78,
    haze_bot 0.47). Brightness and contrast fade with depth.
  - **Shadows.** Deep but not crushed: p1 ≈ 0.016 and about 8 % of pixels are below 0.05.
  - **Texture.** Fine, low-amplitude film grain (1.6 on the block-std metric). The image is
    slightly soft overall, with a shallow depth of field: the mid rings are sharp and the near and
    far rings blurred.
- **Technology.** Remotion with raw three.js (WebGL2):
  - Procedural line, ring and particle geometry.
  - A postprocessing chain with depth of field, bloom, tone mapping, grade, grain and a ±1/255
    dither, rendered synchronously from `useCurrentFrame()`.
  - No textures or models: the design is lines and dots, which geometry draws crisply at any
    resolution.
- **Version 2 choice: palette.** The piece is defined by its structure and its soft key light, not
  by colour, which is almost grey. A complementary cyan-line / amber-light palette at full
  saturation changes the mood at a glance and keeps the design whole. A camera change would hide
  the funnel composition that makes the piece recognisable.

### Reference B → `ticker-table`

- **Duration.** ffprobe gives 10.00 s (250 frames at 25 fps), so **300 frames**, with no
  difference.
- **2D or 3D.** **3D.** The table is seen in steep perspective with roll: the rows fan out toward a
  vanishing point off-frame to the left. A depth of field band crosses the table diagonally, and the
  cells have bevels and sheen that respond to the light.
  - A real camera gives exact foreshortening and the depth of field band. It is solved from the
    reference with `scripts/fit-camera-B.py`: 5 detected row edges (rms 1.3 px) plus the price-column
    edge.
  - The column widths were measured through the same camera: about 4.0, 4.15, 4.15 and 4.3 row heights.
- **Does it loop?** No. Frame 249 differs from frame 0 by 5.2/255 mean, against 1.7/255 between
  frames. The camera drift returns to its start position, but every number is different by the
  end. The composition does the same: the measured drift (a Fourier fit, vertical and horizontal)
  returns to its start, and the values keep changing without wrapping. It is therefore not a
  seamless loop, which the spec requires only when the reference loops.
  - An earlier build wrapped the values to force a loop. The first visual-match sub-agent caught
    the cost: the end frame repeated the start frame's numbers. The wrap was removed (see section 4).
- **What it shows.**
  - A glossy table of financial-style numbers: three ID columns, prices, percentages and a ticker
    column with up and down arrows.
  - Silver and steel-blue tiles alternate row by row, with dark navy gaps.
  - Sampled on frame 0:
    - darkest: `#030b1a`
    - navy gaps and shadows (p20–30): `#2a3d56`
    - steel-blue tiles (p45–55): `#526b87`
    - silver tiles (p75–85): `#91a3b7`
    - highlights: `#b4c6d8` to `#cedeed`
  - Corners: `#4c586a` top-left, `#2d3848` bottom-right.
  - Motion: individual cells change value every 0.1–0.6 s at random, and the camera drifts slowly.
    There are no larger events.
- **Light, atmosphere and texture.** Numbers are in `qc/ref-B-look.txt` and the table below.
  - **Light.** A broad, soft, cool key from the upper left gives a gentle sheen gradient across
    the tiles. There is no hot spot: hi90 is 0.1 % and p99 is only 0.78.
  - **Colour.** Even colour throughout: hue ≈ 211–215° and saturation 0.35.
  - **Haze.** A light veil reduces contrast toward the far top-left (haze_top 0.61, haze_bot 0.49).
  - **Texture.** A clean CG surface with mild grain (1.3–1.5) and sharp text inside the focus
    band. The depth of field softens the near and far ends strongly, and there is faint dust.
- **Technology.** Remotion with raw three.js (WebGL2):
  - The table is painted into a canvas texture with the bundled Liberation Sans font (OFL), only
    when a value changes.
  - A single plane is lit by a custom shader for the bevel, sheen and veil.
  - Post-processing adds a depth of field patched to a diagonal (tilted) focus plane, bloom, tone
    mapping, grade, grain, sharpening and dither.
- **Version 2 choice: camera angle.** Its character is the steep perspective and the diagonal
  sweep of the rows. Moving the camera up to look steeply down onto the table, with the rows
  sloping the other way, gives a clearly different composition while the ticker column stays in
  view. Cells, colours, light and data stay identical. A
  palette change would lose the silver-blue look that defines it, and a different camera movement
  would barely show against the reference's very slow drift.
<!--/ANALYSIS-->
