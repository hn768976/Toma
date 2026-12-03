# ticker-grid

A 2D motion graphic: an amber LED stock-ticker board. It is a 7-column × 10-row table of
prices and red negative changes, seen as a glowing screen, with a soft central light, bloom,
an LED dot texture and a warm haze. Values tick every 0.08 s and all values change every
0.96 s; the cell shading stays fixed, as in the reference. It runs 10 s and, like the
reference, it does not loop.

Built with Remotion 4.0.548. The table is drawn with Canvas 2D, and a raw WebGL2 pass adds the
finish:
- softening and sharpening;
- a thresholded bloom pyramid in half-float targets;
- haze, light falloff and vignette;
- the LED mask, highlight shoulder, grain and ±1/255 dither.

All values come from the frame number and a seeded random generator.

| Composition | What it is |
| --- | --- |
| `V1-ticker-grid` | 3840×2160, 30 fps, 300 frames: matches the reference |
| `V2-ticker-grid` | Same board with a **palette change** (see below) |
| `LookDev/LookDev-ticker-grid` | 3 key moments (0 s, 5.0 s, 9.6 s) used to tune the look |

## Install

Node 20.19+, 22.13+ or 24+.

```console
npm ci
```

## Render the 4K versions

```console
npx remotion render V1-ticker-grid out/V1-ticker-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-ticker-grid out/V2-ticker-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (what was delivered): the same command with `--scale=0.5`.
A single frame: `npx remotion still V1-ticker-grid out/frame.png --frame=150 --scale=1 --gl=angle`.

Preview: `npm run dev`.

`remotion.config.ts` points Remotion at a local Chrome Headless Shell **only if** the
sandbox path it names exists. Elsewhere Remotion downloads its own browser as usual.

## Version 2: what changes and why

**V2 changes the palette only.** The layout, data, timing and look settings are identical
to V1.

V1 is the reference's warm amber board with red negative values. V2 is a cold
cyan/steel board with hot magenta negatives (`PALETTES.v2` in `src/config.ts`).

Why: the reference is a flat, front-on 2D screen. A camera angle or move would only distort a
table that is meant to be read. Colour carries the mood here: amber reads as a classic
trading-floor LED, cyan reads as a modern terminal. Swapping it changes the feel at a glance
while keeping the same design.

## Where to change things

- **`src/config.ts`**: everything content-related.
  - `PALETTES.v1` / `PALETTES.v2`: all colours.
  - `LAYOUT`: column edges, row height, font size, alignment, value pool per column, per-column
    light (`colLight`) and saturation (`colSat`).
  - `TIMING`: tick length and ticks per table.
  - `DATA`: seed, `litMap` (which cells are lit; fixed for the whole clip, as in the
    reference), how many values change per tick.
- **`src/table.ts`**: the table contents as a pure function of time.
- **`src/draw.ts`**: Canvas 2D drawing (cells, gap dots, digits, digit glow).
- **`src/look.ts`**: the look.
  - Softness and sharpening, bloom, haze.
  - Light centre, vignette, bottom falloff, exposure.
  - Highlight shoulder.
  - LED mask, grain, dither.
- **`src/finish.ts`**: the WebGL2 finish pass.
- **Font**: Arimo (SIL Open Font License 1.1), bundled in `public/fonts/` with its licence.
- **`scripts/measure-look.py`**: the look measurement tool used for matching.

## Render time

Measured in a 4-vCPU cloud container with software WebGL (SwiftShader), no GPU:

| | per frame | 300 frames |
| --- | --- | --- |
| 1080p (`--scale=0.5`) | 0.25 s (V1 74.1 s, V2 74.1 s measured for 300 frames) | ≈ 1.2 min |
| 4K (`--scale=1`), estimated | ≈ 1.0 s | ≈ 5.1 min |

The 4K estimate: 30 and 60 frames were rendered at both sizes from the fresh ZIP install, and
the difference gives the cost per extra frame without start-up (1080p 0.182 s, 4K 0.751 s, ×4.1).
The measured 1080p render time was then scaled by that ratio. On a machine with a GPU, expect
it to be much faster.

## Credits

Original artwork and randomly generated numbers; no logos, brands or stock media.
