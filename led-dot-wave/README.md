# led-dot-wave

A 10-second, seamlessly looping LED dot-matrix wall. A soft noise field rolls across a grid
of 42 × 43 glowing dots, lighting them in drifting waves with bloom and a vertical LED
streak. It is built in Remotion with one WebGL2 fragment shader; every pixel is a pure
function of the frame number.

| Composition | What it is |
|---|---|
| `V1-led-dot-wave` | Version 1: the original electric-blue look |
| `V2-led-dot-wave` | Version 2: the same animation in an amber/sodium palette |
| `LookDev-led-dot-wave` | Look-dev still: renders one moment (`moment` 0/1/2) or any `frame` |

All compositions are 3840 × 2160 (16:9), 30 fps, 300 frames (10.000 s), with no audio.

## Install

Node 20.19+ / 22.13+ / 24+.

```console
npm ci
```

## Render in 4K

```console
npx remotion render V1-led-dot-wave out/V1-led-dot-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-dot-wave out/V2-led-dot-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render the 1080p deliverables, use `--scale=0.5`; everything else stays the same.
With `--scale=0.5` the WebGL canvas renders natively at 1920 × 1080, so it isn't
downsampled from 4K.

Preview in the studio with `npm run dev`.

If Remotion can't download its headless browser (offline machines), point it at a local
Chrome or Chromium:
`REMOTION_BROWSER_EXECUTABLE=/path/to/chrome npx remotion render ...`. `remotion.config.ts`
picks it up.

## What Version 2 changes, and why

**The palette, from electric blue to amber/sodium.** The reference is a flat, front-on 2D
LED wall with no camera, so a camera-angle or camera-move change would have nothing to act
on, or would turn it into a different piece. Its identity is the grid, the wave motion and
the bloom. The colour is the one free variable. Amber keeps the same luminance ramp: the same
dark floor, the same mids and the same near-white cores. So the waves, glow and contrast read
exactly the same, and the difference is obvious at a glance.

## Where to change things

| What | File |
|---|---|
| Palettes: colour ramp, dot core, halo colour (V1 blue, V2 amber) | `src/config.ts` → `PALETTES` |
| Grid: number and spacing of dot columns and rows | `src/config.ts` → `GRID` |
| Wave field: seed, scale, speed (`timeRadius`), contrast, octaves | `src/config.ts` → `FIELD` |
| Brightness over the loop (when the wall washes out or goes dark) | `src/config.ts` → `FIELD.brightnessCurve` (`[]` = no drift) |
| Duration, fps, size | `src/config.ts` → `COMP` |
| Look: exposure, dot size, halo and streak, bloom, veiling glare, grain, dither | `src/look.ts` → `LOOK` |
| Shader | `src/LedWall.tsx` |

Timing: the clip loops because the field's time axis runs once around a circle per
`COMP.durationInFrames`. If you change the duration, it still loops. `FIELD.timeRadius`
sets how fast the waves evolve.

`FIELD.brightnessCurve` is a short Fourier series over the loop, so it is periodic too. It was
fitted by `scripts/fit-timeline.mjs` to make the lit share follow the reference clip's
brightness from frame to frame. Re-running the fit needs that per-frame curve, which isn't
included. Edit or empty the coefficients by hand to change the rhythm.

## Determinism

- **Frame-pure.** Every value comes from `useCurrentFrame()`. Noise is seeded with
  `@remotion/noise`; grain and dither are hashed from the pixel and the frame. There's no
  `Math.random`, `Date.now`, `requestAnimationFrame` or React state.
- **Byte-identical frames.** A frame rendered alone ("cold") is byte-identical to the same
  frame inside a full render.
- **Pixel-exact loop.** Frame 300 is pixel-identical to frame 0.

## Render time (measured on a 4-core cloud container, software GL)

| Resolution | Time per frame |
|---|---|
| 1080p (`--scale=0.5`) | 0.92 s (V1), 0.96 s (V2): a full 300-frame render takes about 4.6–4.8 min |
| 4K (`--scale=1`, estimated) | about 4.3 s, so about 22 min for 300 frames (from a short 4K test: 3 vs 9 frames, startup excluded) |

## Files

- `src/`: the compositions.
- `scripts/measure-look.py`: look metrics, using numpy and Pillow.
- `scripts/lookdev.sh`: renders the 3 look-dev stills and compares them with reference
  frames. The reference frames aren't included.
- `scripts/fit-timeline.mjs`: fits `FIELD.brightnessCurve` to a per-frame brightness curve.
