# plexus-wave

An original Remotion piece: a glowing dot-mesh wave with a floating plexus network and shallow depth of field.
It is rendered with three.js directly (WebGL 2) and is fully frame-deterministic.

| Composition | Size | fps | Frames | What it is |
|---|---|---|---|---|
| `V1-plexus-wave` | 3840x2160 | 30 | 390 (13.000 s) | Matches the reference: a static camera; the wave breathes in a seamless loop. |
| `V2-plexus-wave` | 3840x2160 | 30 | 390 | Same scene, look and palette. **One change: camera movement.** The camera flies forward over the wave (the terrain scrolls exactly one repeat period per loop, so V2 also loops seamlessly). |

The `LookDev` folder holds three stills used for look matching (start, middle and peak moments).

**Why V2 is a fly-over:** the reference is a static, slowly breathing shot. A forward dolly gives the strongest at-a-glance difference without touching the look. The surface is built to repeat in depth, so the move can loop with no seam.

## Install

```bash
npm ci
```

## Render at 4K

```bash
npx remotion render V1-plexus-wave out/V1-plexus-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --concurrency=1 --timeout=120000
```

```bash
npx remotion render V2-plexus-wave out/V2-plexus-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --concurrency=1 --timeout=120000
```

For 1080p finals, use `--scale=0.5`. The renderer draws at the output size natively; it does not downscale a 4K image.
`--concurrency=1` is recommended: each frame is GPU-heavy, and parallel tabs on a software GL renderer time out.

## Where to change things

- **Colours:** `src/config.ts` → `PALETTE_V1` (background corners, dot low/high/far, line, node A/B, glow, sparkle, bloom tint). All values are sRGB hex.
- **Counts and density:** `src/config.ts` → `DOTS` (dot spacing `dx`/`dz`, size) and `PLEXUS` (node spacing, jitter, edge share, node size, line width, magenta share).
- **Shape and motion:** `src/config.ts` → `TERRAIN.waves`. `cycles` is the number of whole oscillations per loop; keep it an integer so the loop stays seamless.
- **Camera:** `src/config.ts` → `CAMERA` (fov, position, target, roll) and `FLYOVER.periodsPerLoop` (V2 speed; whole numbers only).
- **Timing:** `src/config.ts` → `DURATION_IN_FRAMES` and `FPS`.
- **Look:** `src/look.ts` → exposure, depth of field (focus, aperture), fog, bloom, vignette, grain and dither.
- **Random layout:** `src/config.ts` → `SEED`. All randomness comes from `mulberry32(SEED)`.

## Determinism

Everything is a pure function of `useCurrentFrame()`. There is no `Math.random`, wall clock or `requestAnimationFrame`, and no temporal accumulation.
Any frame rendered cold matches the same frame inside a full render byte for byte.

## Render time (this machine: 4 vCPU, software WebGL via SwiftShader/ANGLE, no GPU)

| Output | Time per frame | Full clip (390 frames) |
|---|---|---|
| 1080p (`--scale=0.5`) | 2.4 s (measured: 927 s for the full V1 render, including bundling) | about 15 min |
| 4K (`--scale=1`) | 6.1 s (measured on 5 frames) | about 40 min (estimated) |

A machine with a real GPU renders far faster: the cost is fill rate for about 900k depth-of-field dots, which a GPU handles easily.

## Look-dev tools

`./lookdev.sh path/to/reference.mp4` renders the three LookDev stills and compares them with a reference clip, using `scripts/measure-look.py` and `scripts/lookdev-compare.py` (Python 3 with numpy and Pillow, plus ffmpeg).
The reference clip is not included.
