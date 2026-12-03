# graph-paper

An original Remotion piece: a sheet of square-grid paper with a stop-motion "boil".
Twelve slightly different drawings of the sheet (position, exposure, grain and line ink) cycle on 5- and 6-frame holds.
It is rendered with a single WebGL 2 fragment shader and is fully frame-deterministic.

| Composition | Size | fps | Frames | What it is |
|---|---|---|---|---|
| `V1-graph-paper` | 3840x2160 | 30 | 342 (11.400 s) | Matches the reference: warm off-white paper, faint grey grid, uneven light and a 12-drawing boil. Loops seamlessly. |
| `V2-graph-paper` | 3840x2160 | 30 | 342 | Same grid, light, texture and boil. **One change: palette.** The sheet becomes blueprint stock: deep blue paper with light lines. |

The `LookDev` folder holds three stills (drawings 2, 5 and 9: the start, middle and darkest moments).

**Why V2 changes the palette:** the shot is a static, flat sheet. A camera angle or move would turn it into a different shot and fight the boil.
A palette swap keeps every timing and texture decision identical while giving an unmistakable at-a-glance difference.

## Install

```bash
npm ci
```

## Render at 4K

```bash
npx remotion render V1-graph-paper out/V1-graph-paper-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --concurrency=1 --timeout=120000
```

```bash
npx remotion render V2-graph-paper out/V2-graph-paper-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --concurrency=1 --timeout=120000
```

For 1080p finals, use `--scale=0.5`. The shader draws at the output size natively.

## Where to change things

- **Colours:** `src/config.ts` → `PALETTE_V1` / `PALETTE_V2` (paper, ink, vertical and horizontal line strength). All values are sRGB hex.
- **Grid:** `src/config.ts` → `GRID` (pitch and origin, in px at 4K).
- **Boil timing:** `src/config.ts` → `BOIL` (number of drawings, holds per loop, per-drawing exposure, sheet jitter and rotation).
  Holds fall at `round(i * duration / holds)`. Keep `holds` a multiple of `drawings` so the loop stays seamless.
- **Timing:** `src/config.ts` → `DURATION_IN_FRAMES` and `FPS`.
- **Look:** `src/look.ts` → the measured light wash table (`WASH`), mottling, fibres, grain, line width, variation and breaks, warm/cool split tone and dither.
- **Random layout:** `src/config.ts` → `SEED`.

## Determinism

Everything is a pure function of `useCurrentFrame()`. There is no `Math.random`, wall clock or `requestAnimationFrame`.
Any frame rendered cold matches the same frame inside a full render byte for byte.

## Render time (this machine: 4 vCPU, software WebGL via SwiftShader/ANGLE, no GPU)

| Output | Time per frame | Full clip (342 frames) |
|---|---|---|
| 1080p (`--scale=0.5`) | 0.55 s (measured) | about 3 min (measured: 184 s including bundling) |
| 4K (`--scale=1`) | 1.9 s (measured on 10 frames) | about 11 min (estimated) |

These times were measured while a second render shared the CPU. A machine with a real GPU renders much faster.

## Look-dev tools

`./lookdev.sh path/to/reference.mp4` renders the three LookDev stills and compares them with a reference clip, using `scripts/measure-look.py` and `scripts/lookdev-compare.py` (Python 3 with numpy and Pillow, plus ffmpeg).
The reference clip is not included.
