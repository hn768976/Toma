# glass-chip

A translucent glass microchip sits on a circuit board and turns slowly on a turntable. The pins
glow along its edge, dust floats past, and the depth of field is shallow. The scene is procedural
three.js (WebGL 2) with pmndrs `postprocessing`, rendered frame by frame inside Remotion. The clip
is a 10 s seamless loop.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-glass-chip` | 3840×2160, 30 fps | 300 (10.000 s) | Version 1: matches the reference (greyscale) |
| `V2-glass-chip` | 3840×2160, 30 fps | 300 (10.000 s) | Version 2: same shot, new colour palette |
| `LookDev-glass-chip` | 3840×2160 | 3 | Look-development stills at t = 0, 3.4 and 5.0 s |
| `LoopCheck-glass-chip` | 3840×2160 | 301 | Verification only; frame 300 equals frame 0 |

## Install

Node 20.19+ or 22.13+:

```bash
npm ci
```

## Render the 4K versions

```bash
npx remotion render V1-glass-chip out/V1-glass-chip-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-glass-chip out/V2-glass-chip-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render a single 4K frame as a test:

```bash
npx remotion still V1-glass-chip out/v1-frame150.png --frame=150 --scale=1 --gl=angle
```

The 1080p finals used the same command with `--scale=0.5`. The canvas renders natively at the
output size: at `--scale=0.5` the WebGL buffer is 1920×1080, not a downscale. Blur sizes for
bloom and depth of field scale with the resolution, so 1080p and 4K look the same.

`remotion.config.ts` points Remotion at a local Chrome Headless Shell only if
`/opt/pw-browsers/...` exists. Otherwise Remotion downloads its own browser as usual.

## What Version 2 changes, and why

**The colour palette.** The final grade maps luminance onto a three-stop gradient: deep indigo
`#0B103A` in the shadows, cyan `#1F9CB4` in the midtones and warm amber `#FFE0A8` on the glowing
pins and highlights.

The reference is entirely monochrome, and its camera already moves (a slow turntable with a
shallow focus). A new palette is the one change a viewer sees at a glance without breaking the
composition. Everything else is the same code with the same values: geometry, motion, light, fog,
dust, bloom and depth of field.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Frame rate, size and duration. Camera (field of view, angle, distance, degrees turned per loop). Chip dimensions and pin pitch. Dust count and seeds. **Palettes** (`PALETTES.v1` / `PALETTES.v2`). |
| `src/look.ts` | Every look setting: exposure, the brightness of board, glass, die, pins and dust, glow, back light, fog and haze, bloom, depth of field, vignette and grain. Colours are written as display values (0–255) through `D()`. |
| `src/engine/scene.ts` | Scene construction and the per-frame `setTime(t)`. Everything is a pure function of time. |
| `src/engine/textures.ts` | Procedural trace, print and die artwork. All of it is drawn with 4-fold symmetry. |
| `src/engine/post.ts` | Post chain: depth of field → dust overlay → bloom → grade (tone map, palette, vignette, grain, ±1/255 dither). |
| `scripts/measure-look.py` | The look measurement script (numpy + Pillow): `python3 scripts/measure-look.py frame.png …` |

### Loop and determinism

- The turntable turns exactly 90° per loop, and the whole scene has 4-fold symmetry (artwork, pin
  count, dust), so frame 300 is identical to frame 0.
- Dust moves on closed orbits, one cycle per loop.
- Grain and dither are seeded from `frame % 300`.
- There is no `Math.random`: all randomness comes from `mulberry32` with fixed seeds.
- There are no clocks and no `useFrame`/`requestAnimationFrame`. Each Remotion frame renders
  synchronously behind `delayRender`.

## Render time per frame

Measured on this build machine with software GL (SwiftShader via ANGLE) and `--concurrency=2`.
A machine with a GPU will be much faster.

| | Per frame | Whole clip |
|---|---|---|
| 1080p (measured, V1) | 1.08 s | 323.5 s (5 min 24 s) for 300 frames |
| 1080p (measured, V2) | 1.07 s | 320.7 s (5 min 21 s) for 300 frames |
| 4K (estimated, about 4× the pixels) | about 4.3 s | about 21–22 min for 300 frames |
