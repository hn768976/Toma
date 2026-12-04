# neon-line-chart

A 3D neon line chart. Two glowing lines (red and green) draw themselves across a dark,
perspective grid board, hold, then retract into their arrowheads. Their glow is reflected on the
glossy board. The piece is 10 s at 30 fps and loops seamlessly.

Built with Remotion 4 and three.js (WebGL 2) plus `postprocessing`. Every pixel is a pure
function of the frame number: there is no `Math.random`, no `requestAnimationFrame` and no clock.

## Compositions (4K, 3840×2160, 30 fps, 300 frames)

| ID | What it is |
|---|---|
| `V1-neon-line-chart` | Version 1: matches the reference, with a small dolly that eases out, holds and eases back |
| `V2-neon-line-chart` | Version 2: identical, except for the **camera movement** (see below) |
| `LookDev-neon-line-chart` | 3 look-development stills (0.5 s, 2.4 s, 5.0 s of V1) |

## Install and render

```bash
npm ci
# 4K
npx remotion render V1-neon-line-chart out/V1-neon-line-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-line-chart out/V2-neon-line-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# 1080p (how the delivered files were made)
npx remotion render V1-neon-line-chart out/01-V1-neon-line-chart.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still
npx remotion still V1-neon-line-chart out/frame150.png --frame=150 --scale=1 --gl=angle
```

`--gl=angle` is required, because the scene uses WebGL 2. `remotion.config.ts` also sets it.
Preview the compositions with `npm run dev`.

## Version 2: what changes and why

The **camera movement** changes. In V1 the camera makes a small dolly. In V2 it makes a slow orbit
around the middle of the chart: it swings about 55° to a right-hand three-quarter view, tilts 10°
more face-on and pulls back slightly so the whole chart stays in frame, then comes back. It follows
a cosine profile, so frame 0 and the loop point are exactly the V1 rest pose.

The reason: this design is genuinely 3D. The lines float above the board and cast a glow onto it,
and an orbit makes that depth and parallax obvious. A palette change would hide the depth. Colours,
timing, lines and look are untouched (`src/camera.ts`, `V2_ORBIT`).

## Where to change things

- **Colours, glow, light, grain, vignette, bloom:** `src/look.ts`. Every look setting lives here.
- **Line shapes, draw and erase timings, arrow size, grid size, labels, dust count:** `src/config.ts`.
  The line control points are in `src/data/line-paths.json`.
- **Camera (V1 dolly, V2 orbit):** `src/camera.ts`.

## Render times (this build machine, CPU-only SwiftShader WebGL)

Measured on the build machine (CPU-only, software WebGL via ANGLE/SwiftShader, no GPU):

| Output | Measured | Per frame |
|---|---|---|
| 1080p (`--scale=0.5`), 300 frames | 3 min 08 s on its own; 3 min 23 s while another render ran | ≈ 0.63–0.68 s |
| 4K (`--scale=1`), 30-frame sample from the ZIP test | 80 s marginal for 28 frames (while another render ran) | ≈ 2.85 s (estimate) |

Estimated full 4K render: about 300 × 2.85 s ≈ **14 min per composition** on the same machine; a
machine with a GPU-backed Chrome is much faster.

## Notes

- Font: Barlow (SIL Open Font License), bundled in `public/fonts/`.
- On machines that cannot download Remotion's Chrome Headless Shell, `remotion.config.ts` uses a
  local Playwright copy if one exists. Otherwise Remotion's own browser is used.
