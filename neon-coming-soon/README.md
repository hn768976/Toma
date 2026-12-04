# neon-coming-soon

A cyan glass-neon "COMING SOON" title, built in Remotion with WebGL 2. The text flickers on out of black, slowly pushes in and lights two anamorphic lens flares. It then dissolves from both ends towards the centre and fades back to black.

| Composition | What it is |
|---|---|
| `V1-neon-coming-soon` | Matches the reference as closely as possible. |
| `V2-neon-coming-soon` | Same concept, with one change: an amber/red neon palette. |
| `LookDev-neon-coming-soon` | 3 frames, one per look-dev key moment (2.0 s, 6.0 s, 8.0 s). |
| `LookDev-still-neon-coming-soon` | One still for quick look tuning. |

All compositions are 3840×2160, 30 fps and 346 frames (11.533 s). The reference is 11.545 s, so the difference is under one frame.

## Setup

```bash
npm ci
```

Remotion downloads its own headless Chrome on first render. If that download is blocked on your network, point it at any Chrome headless shell:

```bash
export REMOTION_BROWSER_EXECUTABLE=/path/to/chrome-headless-shell
```

`remotion.config.ts` only uses this variable when it is set.

## Render

4K masters (`--scale=1`):

```bash
npx remotion render V1-neon-coming-soon out/V1-neon-coming-soon-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-coming-soon out/V2-neon-coming-soon-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p delivery files (the ones that were delivered):

```bash
npx remotion render V1-neon-coming-soon out/01-V1-neon-coming-soon.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-coming-soon out/02-V2-neon-coming-soon.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

Always pass `--gl=angle`. The renderer is WebGL 2; WebGPU is not used.

### Render time (4-core cloud container, CPU-only ANGLE/SwiftShader, concurrency 2)

| | per frame | whole clip |
|---|---|---|
| 1080p (`--scale=0.5`), measured | 2.2 s (V1), 2.3 s (V2) | 13 min (V1), 13 min (V2) |
| 4K (`--scale=1`), estimated: 1080p time × 1.04, measured on a 60-frame test (the shader always draws the full 3840×2160 canvas; `--scale=0.5` only downsizes the capture) | ≈ 2.3 s (V1), 2.4 s (V2) | ≈ 13 min (V1), 14 min (V2) |

On a machine with a real GPU behind ANGLE, both are many times faster.

## What V2 changes, and why

V2 changes **only the colour palette**: cyan glass neon becomes amber/red neon, with warm haze and flares. Everything else is identical: text, layout, timing, camera push, flicker, flares and outro.

A palette change fits this reference best. The shot is a locked-off 2D title card, and its identity is the neon colour and glow. A different camera angle or move would fight the flat, centred typography. A new palette shows the same light, glass and bloom in a clearly different mood.

## Where to change things

- **`src/config.ts`**: the main place to edit.
  - `TEXT`: the words, font, width, letter spacing and stroke widths.
  - `TIMING`: black lead-in, reveal, zoom speed, when the flares turn on and off, and when the outro starts and ends.
  - `PALETTE_V1` / `PALETTE_V2`: every colour, as linear RGB.
  - `DUST`: drift speed.
  - `LOOKDEV_MOMENTS`: the look-dev key moments.
  - `COMP`: size, fps and duration.
- **`src/look.ts`**: exposure and tone map, glow and bloom weights, flare shape, haze, grain and dither. These were tuned in the LookDev composition.
- **`src/NeonTitle.tsx`**: per-frame animation curves (reveal, flicker, outro radius, flare paths).
- **`src/NeonRenderer.ts`**: the WebGL 2 passes:
  1. emission, at half-float;
  2. a 7-level bloom pyramid;
  3. a final composite with flares, haze, the tone map, grain and dither.
- **`src/gl.ts`**: small WebGL helpers and GLSL noise. **`src/random.ts`**: seeded `mulberry32`.

## Determinism

- Every visual value is a function of `useCurrentFrame()`.
- Randomness comes from `mulberry32` seeded at module level or from hashing in the shader. There is no `Math.random`, `Date.now`, rAF or React state.
- The font loads behind `delayRender`.
- Render targets are half-float, and the output gets ±1/255 triangular dither. The dither is faded out in pure black, so black stays pure black.
- A frame rendered from a cold start is byte-identical to the same frame inside a sequence render.

## Look-dev tools

- `scripts/measure-look.py`: measures one frame with numpy and Pillow. It reports luminance percentiles, saturation and hue, glow falloff, haze contrast, grain, detail and vignette.
- `scripts/compare.py`: builds the reference | ours | difference sheet and prints a target table.
- `scripts/lookdev.sh <reference.mp4>`: renders the LookDev composition and writes `lookdev/compare-<t>.png`.

## Credits

Font: Bebas Neue, by Dharma Type. SIL Open Font License; see `public/fonts/BebasNeue-OFL.txt`. All other content is original.
