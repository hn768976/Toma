## 1. Analysis (step 2)

The input lines in the prompt were placeholders. I used the two attached clips and gave them the short
names **oil-drums** (clip A, `54ef472a-1109330867-preview.mp4`) and **data-hud** (clip B,
`5b7c56bc-3954404575-preview.mp4`).

| | A: oil-drums | B: data-hud |
|---|---|---|
| ffprobe | 900×474, h264, yuv420p, 30/1, **510 frames, 17.000 s**, no audio | 898×506, h264, yuv420p, 30/1, **600 frames, 20.000 s**, AAC audio (stock music preview) |
| 2D or 3D | **3D**: cylinders with real shading, parallax between the two rows, and labels that wrap around the curved surface | **3D**: a flat HUD plane seen in perspective with a tilted, rolled camera, tilt-shift depth of field, and depth fade |
| Loops? | **Yes.** The last→first frame difference is 3.45, against a median step of 3.07 (mean abs, 0–255), so the wrap is the same size as an ordinary step. | **No.** The last→first difference is 17.9, against a median step of 1.7. It is a single continuous truck shot. |
| Elements | Two staggered rows of 55-gal steel drums (top row cut by the frame, third-row lids at the bottom edge), an off-white oval label with condensed bold "OIL", an amber flammable diamond, rolling hoops and chimes | A dark board with a grid and glowing intersection nodes, node graphs, bar and line charts, number columns, ring gauges, dot matrices, translucent panels and small amber markers |
| Colours (median per band) | black `#010101` (47%), shadow `#0c0c0b` (31%), drum mid-tones `#41403f` (19%), label highlight `#ada8a4` (3%), amber diamond `#935d3d` / about `#e8781c` at its peak | void `#090512` (9%), board shadow `#081729` (74%), cobalt mid-tones `#0a3f62` (17%), bright `#988b7d` (1%), amber `#9e7257` / about `#ffae3a` at its peak |
| Light | One soft key light raking from the right and slightly behind, low fill, labels catch more light than the satin black paint, no rim light | Self-lit (emissive) graphics only. Bloom on bright accents, no directional light. |
| Atmosphere | Black void with a slight depth fade on the back row and no haze | Navy/indigo depth fade toward the far edge and blotchy "data mist" |
| Texture | Compressed and soft (grain std ≈ 0.2 on 0–255), satin paint with fine mottling | Compressed and soft, with fine dot and hatch textures inside panels |
| Camera | Front-on lateral truck to the left at about 0.0116 frame widths per frame | Constant-velocity truck across a tilted board: elevation about 38°, roll about −12°, vertical FOV about 34° |

**Assumptions**
- The output is 16:9 3840×2160, as specified. The reference aspects (1.90 and 1.77) are matched by
  framing, not by letterboxing.
- The stock watermark and the reference audio are ignored. No audio was provided, so the outputs are silent.
- "OIL" and the generic flammable-liquid diamond are generic text and symbols, not a brand. Both are
  redrawn from scratch: our own canvas drawing in the OFL font Oswald.
- All HUD content (numbers, labels such as "DATA", "SYS" and module layout) is procedurally generated from a seed.

**Technology (step 3).** Both are three.js scenes in Remotion via `@remotion/three` (WebGL2, ANGLE),
with `postprocessing` for bloom, depth of field, vignette and a custom finish pass. Versions are pinned:
- remotion and @remotion/* 4.0.548
- three 0.178.0
- @react-three/fiber 9.2.0
- postprocessing 6.39.6
- react 19.3.1

There is no WebGPU, no animation library with its own clock, and no AI or stock assets: all geometry
and textures are generated in code, and the fonts are OFL.

**Version 2 choices**
- **oil-drums → camera angle.** The camera is yawed 34° and tilted up 3°, so the rows recede
  diagonally into the dark. The design relies on black-on-black paint, so a palette change would
  damage it. The oblique angle shows that the scene is real 3D, and the loop stays exact because the
  move is still parallel to the rows.
- **data-hud → palette** (navy/cobalt/amber → wine-black/magenta/mint). A HUD's identity is its
  colour code, and a re-skin is the change a viewer notices first. A new camera angle or move would
  fight the reference's single steady truck shot.
