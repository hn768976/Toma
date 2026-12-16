# microbe-drift (Remotion + three.js)

A slow dolly through a bright, milky medium full of solid microbes: round cocci, rods, short
chains and spiked (ciliated) cells with fine, slightly uneven cilia. A deep layered depth of field melts the background into
soft bokeh. Cell bodies are **opaque**, with depth test and depth write on, so nothing shows through
them. Softness comes only from shading (a slightly darker centre fading to a lighter fresnel rim,
no dark outline, bumpy texture) and from the depth-of-field blur.
Everything is procedural, with no images or models.

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-microbe-drift` | 3840×2160 | 30 | 211 | 7.033 s |
| `V2-microbe-drift` | 3840×2160 | 30 | 211 | 7.033 s |
| `LookDev-microbe-drift` | 3840×2160 | 30 | 3 | look-dev stills (frames 0, 105, 180) |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ is required. Remotion downloads its own Chrome Headless Shell on first render.
If your machine cannot download it, set `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Render 4K

```bash
npx remotion render V1-microbe-drift out/V1-microbe-drift-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-microbe-drift out/V2-microbe-drift-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still (frame 105):
npx remotion still V1-microbe-drift out/v1-f105-4k.png --frame=105 --scale=1 --gl=angle
```

For 1080p, use `--scale=0.5`. That is how the delivered MP4s were made.

## What Version 2 changes, and why

**The colour palette only.** V1 uses the reference's blue stain on lab white. V2 re-stains the
same cells magenta-violet (a safranin/fuchsine-style stain) on a faintly warm white. Camera,
cells, depth of field and timing are identical. The reference is a flat, frontal dolly with no
strong perspective to re-angle, so a stain colour change is the clearest single change. It is
also the natural variation for microscopy imagery.

## Where to change things

- `src/config.ts`: duration, camera dolly (heading, travel, focus), population (count, mix,
  sizes, drift, spin), the hand-placed hero cells, and the two palettes (`PALETTES.v1` / `v2`).
- `src/look.ts`: exposure, light direction/amount, translucency (core/rim alpha, rim glow,
  outline), surface texture at three scales (lumps, mottling, bump), fog, depth of field
  (`dofK`, `dofMin`, `dofMax`, `defocusFade`), diffusion, grain and vignette.
- `src/scene/world.ts`: the layered depth-of-field renderer. `src/scene/shaders.ts`: GLSL.

## How the depth of field works

Every cell gets a blur size from its distance to the focus plane (thin-lens model). Cells are
sorted into 15 blur layers (7 behind focus, 1 in focus, 7 in front), and each cell crossfades
between its two nearest layers so that blur changes smoothly.

Each layer is rendered opaque, with depth testing, into an MSAA half-float target. It is then
Gaussian-blurred at a matching downsample level and composited back to front:
- Defocused layers are lightened in colour toward the medium, never made transparent.
- The in-focus and near-camera layers have their blurred coverage re-solidified, so a blurred
  foreground cell is a solid soft shape that fully covers whatever is behind it.

## Determinism

There is no `useFrame`, `requestAnimationFrame`, `Date.now()` or `Math.random()`: all
randomness comes from a module-level seeded `mulberry32`, and each frame is drawn in a layout
effect keyed on `useCurrentFrame()`. Grain and dither are a hash of pixel and frame. WebGL 2
only (`--gl=angle`).

## Render time

Measured on the build machine: 4 vCPU, no GPU, so WebGL ran on SwiftShader through ANGLE.

| Output | Time |
|---|---|
| 1080p (`--scale=0.5`), full 211-frame video | 1293–1423 s, so **≈6.1–6.7 s/frame** (the layered depth of field runs about 15 render+blur passes per frame) |
| 4K (`--scale=1`), single still | see `QC-report.md` (ZIP test) |
| 4K full video (estimate) | ≈4× the pixels, so **≈25 s/frame** (≈90 min per video) on the same machine. A real GPU is far faster. |
