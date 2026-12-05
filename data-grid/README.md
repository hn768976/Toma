# data-grid

An original 3D motion loop: a glowing, skewed grid of fine lines and bright nodes lies
on a plane under a pale blue sky glow. It has shallow depth of field, fine dust along
the plane and large soft bokeh motes in the foreground. The grid slides left and
slightly away, and the loop is seamless.

It is built in Remotion with three.js through `@remotion/three` (WebGL 2) and uses no
image, video or AI assets.

| Composition | Size | Frames | What it is |
| --- | --- | --- | --- |
| `V1-data-grid` | 3840×2160, 30 fps | 390 (13.0 s), seamless loop | The closest match to the reference: low, grazing camera |
| `V2-data-grid` | 3840×2160, 30 fps | 390 (13.0 s), seamless loop | Same scene, seen from a high, steep camera angle |
| `LookDev-data-grid` | 3840×2160 | 3 | Three look-development moments of V1 (start, middle, end) |
| `LoopCheck-data-grid` | 3840×2160 | 1 | The frame after the last; must equal frame 0 |

## Install

Requires Node 20.19+, 22.13+ or 24+.

```bash
npm ci
```

## Preview

```bash
npm run dev
```

## Render at 4K (full composition size)

```bash
npx remotion render V1-data-grid out/V1-data-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-data-grid out/V2-data-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

The delivered 1080p files used the same command with `--scale=0.5`. The scene renders
at the output resolution, and every size in pixels (line widths, blur, dust) is defined at
1080p and scaled. That means 1080p and 4K show the same picture.

## What Version 2 changes, and why

**The change is the camera angle only.**

| | V1 | V2 |
| --- | --- | --- |
| Height above the plane | 1.4 cells | 4.5 cells |
| Tilt | 11° down | 32° down |
| Turn | 0° | 12° |

Focus stays on the ground point at frame centre (8.5 instead of 7.3 units away); fog and
the near fade scale with that focus distance so the view keeps the same depth cues. Palette,
grid, dust, motion, loop and look settings are identical.

Why: the reference's character comes from its low, grazing perspective. The grid
recedes to a hazy horizon and only a thin band is sharp. A high, steep view of the
same world turns that into a wide, receding field of square cells that is mostly in
focus. It is a clearly different shot from the same scene, and it keeps the colour, the
glow and the seamless loop.

## Where to change things

- **`src/config.ts`**:
  - colours (`palette`: background centre and edge, line, dot and dust colours)
  - grid (`cell`, `yawDeg`, `loopCells`: how many whole cells the grid travels per loop, which sets speed and direction)
  - counts (`dust.fineCount`, `dust.moteCount`, `tileCells`, `seed`)
  - timing (`DURATION_IN_FRAMES`, `FPS`)
  - the two camera presets
- **`src/look.ts`**: every look setting, in tuning order:
  - exposure
  - background glow (the light)
  - haze and fog
  - depth-of-field aperture
  - line, dot, speck and dust glow
  - grain
  - diffusion and vignette (the lens)
- **`src/shaders.ts`**: the GLSL:
  - `GRID_FRAG`: analytic anti-aliased lines, nodes and specks, with depth-of-field blur per pixel
  - `DUST_*`: dust and bokeh points
  - `FINAL_FRAG`: background, diffusion, haze, ACES tone map, grain and dither
- **`src/GridScene.tsx`**: the scene, camera and render pipeline.

## Determinism and the loop

- Every value derives from `useCurrentFrame()`.
- The dust layout comes from a seeded `mulberry32` at module level.
- Nothing runs on a clock: there is no `useFrame` and no `requestAnimationFrame`.
- Each frame renders synchronously into a half-float target and then to the canvas, inside `delayRender`.
- The output gets a ±1/255 triangular dither, the same on R, G and B and fixed over time, so H.264 keeps more of it in the smooth sky (dither that changes every frame is discarded by the encoder).
- The grid moves a whole number of cells per loop.
- Each dust particle rides with the grid for exactly one loop, fading in and out at the ends of its life, so the loop is seamless.
- The grain pattern repeats with the loop.
- A frame rendered on its own is byte-identical to the same frame from a full render.

## Render times

These were measured in the build sandbox, which has 4 vCPUs and no GPU (SwiftShader through ANGLE):

| | Per frame | Whole video |
| --- | --- | --- |
| 1080p (`--scale=0.5`), V1 | 0.37 s | 2.4 min (143 s, 390 frames) |
| 1080p (`--scale=0.5`), V2 | 0.34 s | 2.2 min (134 s) |
| 4K (`--scale=1`), measured | 1.75 s (20-frame 4K render: 37 s; one `remotion still`: 5 s including start-up) | |
| 4K estimate for the full video | | about 11 min per version |

A machine with a GPU will be much faster.

## Notes

- `remotion.config.ts` points Remotion at a Playwright headless shell, but only if that
  exact sandbox path exists. On any other machine Remotion uses its own browser.
- No audio, because the reference has none.
