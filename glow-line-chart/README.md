# glow-line-chart

A 3D motion graphic: two glowing data lines (blue and pink) run across a perspective grid.
They rise into a jagged line chart in a sweep from far-left to near-right, hold, and then
fall back flat again. There is shallow depth of field, hexagonal bokeh, sparkle particles, a
navy haze and bloom. It is 10 s long and loops seamlessly (frame 300 = frame 0).

Built with Remotion 4.0.548 and three.js 0.181.2 (WebGL2, custom GLSL3 splat shaders). Every
value comes from the frame number, so any frame renders the same on its own as in a full
render.

| Composition | What it is |
| --- | --- |
| `V1-glow-line-chart` | 3840×2160, 30 fps, 300 frames: matches the reference |
| `V2-glow-line-chart` | Same scene with a **camera movement** (see below) |
| `LookDev/LookDev-glow-line-chart` | 3 key moments (0 s, 3.2 s, 5.0 s) used to tune the look |

## Install

Node 20.19+, 22.13+ or 24+.

```console
npm ci
```

## Render the 4K versions

```console
npx remotion render V1-glow-line-chart out/V1-glow-line-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-glow-line-chart out/V2-glow-line-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (what was delivered): the same command with `--scale=0.5`.
A single frame: `npx remotion still V1-glow-line-chart out/frame.png --frame=150 --scale=1 --gl=angle`.

Preview: `npm run dev`.

`--gl=angle` is required (WebGL2 through ANGLE; WebGPU is not used).
`remotion.config.ts` points Remotion at a local Chrome Headless Shell **only if** the
sandbox path it names exists. Elsewhere Remotion downloads its own browser as usual.

## Version 2: what changes and why

**V2 changes the camera movement only.** Colours, data, timing, look and grid are identical
to V1.

V1 is a locked-off camera, as in the reference. In V2 the camera does a slow looping dolly
arc along the chart (`V2_MOVE` in `src/config.ts`):
- it trucks sideways up to 9 units with a yaw swing of 0.16 rad;
- it bobs up and down 1.6 units;
- it pushes 4 units closer in the middle of the move;
- the focus point slides along the blue line with the camera.

The move is a whole number of sine cycles per 10 s, so V2 still loops seamlessly.

Why: the reference is a static shot, so the depth of field and the 3D grid are its strongest
features. A moving camera shows them off (parallax on the grid, bokeh shifting, the focus
travelling along the chart) without changing the design. A palette change would have weakened
the blue/pink identity, and a different fixed angle would have read as a near-copy.

## Where to change things

- **`src/config.ts`**: everything content-related.
  - `COLORS`: line, ring, grid, particle and bokeh colours.
  - `CAMERA`: fitted camera and focus distance.
  - `V2_MOVE`: the V2 camera move.
  - `CHART`: node spacing, amplitudes, seeds.
  - `TIMING`: rise/fall times and sweep (seconds).
  - `GRID`: spacing and planes.
  - `PARTICLES`: counts, spread, drift.
- **`src/look.ts`**: the look.
  - Exposure.
  - Depth of field (aperture, near bias, max blur).
  - Line and ring sizes, intensities.
  - Bloom, haze, vignette, grain, dither, highlight shoulder.
- **`src/scene.ts`**: builds each frame (geometry, depth of field per element).
- **`src/renderer.ts`**: the WebGL2 pipeline.
  - Additive splats into a half-float target.
  - 3-level bloom.
  - Final pass: exposure, vignette, haze, shoulder, grain, ±1/255 dither.
- **`scripts/measure-look.py`**: the look measurement tool used for matching
  (`python3 scripts/measure-look.py --compare ref.png mine.png --out side.png`).

## Render time

Measured in a 4-vCPU cloud container with software WebGL (SwiftShader), no GPU:

| | per frame | 300 frames |
| --- | --- | --- |
| 1080p (`--scale=0.5`) | __A1080__ | __A1080T__ |
| 4K (`--scale=1`), estimated | __A4K__ | __A4KT__ |

The 4K estimate comes from timing single 4K frames. On a machine with a GPU, expect it to be
much faster.

## Credits

Original artwork; no logos, brands or stock media. Fonts: none.
