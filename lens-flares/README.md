# lens-flares — six coloured lens-flare flashes on black (Remotion)

Two compositions at **3840×2160, 30 fps, 270 frames (9.000 s)**:

| Composition | What it is |
|---|---|
| `V1-lens-flares` | Matches the reference: six centred lens flares on pure black (warm white, steel, blue with anamorphic bars, lavender with a lens disc, red X, green X). Each pops in at about 55 % for 3 frames with one streak, flashes to full on the 4th frame, then fades by intensity to exactly `#000000`. |
| `V2-lens-flares` | Same flares, shapes and timing with **one change: the colour palette** (teal, gold, magenta, emerald, deep blue, orange). |
| `LookDev-lens-flares` | 3-frame still set (reference frames 6 / 134 / 225) used to tune exposure, wash, glow and streaks. |

**Why a palette change for V2:** in the reference, the only thing that changes from one beat to the next
is colour. Shape, position and timing are a fixed pattern, and the camera is locked on a centred source.
Re-hueing the six flares makes a new, usable set of flashes that reads as different at a glance while every
shape, streak, fade curve and exposure stays identical. Each flash's colours are rotated together so its wash
lands on the target hue; every component keeps its hue offset from the wash (so a cyan streak on a violet
wash still contrasts), and its HSV saturation and value. Shapes are untouched. A camera move would fight the reference's centred, symmetric design.

## Install

```bash
npm ci
```

Requires Node 20.19+ / 22.13+. Remotion downloads its own Chrome Headless Shell on first render.
(`remotion.config.ts` uses `/opt/pw-browsers/chromium_headless_shell` only if that path exists.)

## Render

4K:

```bash
npx remotion render V1-lens-flares out/V1-lens-flares-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-lens-flares out/V2-lens-flares-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-lens-flares out/03-V1-lens-flares.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-lens-flares out/04-V2-lens-flares.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single 4K still: `npx remotion still V1-lens-flares out/f134.png --frame=134 --scale=1 --gl=angle`

`--gl=angle` is required (WebGL 2 fragment shader).

## Where to change things

| What | File |
|---|---|
| V2 hues (target wash hue per flare) | `src/config.ts` → `V2_HUES`; the rotation itself is in `src/palette.ts` |
| Length of the pop-in, composition size/duration | `src/config.ts` |
| Every flare's shape and colour, start/end frames and per-frame fade curve | `src/flares.data.ts` (generated; edit by hand or regenerate) |
| Hand trims applied on top of the fits (violet glow/core/floor, green core size, green core irregularity) | `scripts/fit-flares/gen_data.py` → `TRIM`, `LUMP`, then re-run it |
| Exposure, highlight shoulder, grain (mono + colour), dither, supersampling | `src/look.ts` |
| The flare model itself (components and GLSL) | `src/flareModel.ts` |

## How it works

The reference was decomposed into a parametric flare: a coloured super-ellipse wash, an elliptical glow, a
hot core, an optional soft-edged lens disc, two streaks (a gaussian line plus an exponential halo, with
taper), anamorphic bars and a flat lift. The result is `shoulder(intensity × Σ components)` (linear up to a knee at 0.7, then a soft roll-off to white), evaluated per
pixel in one WebGL 2 fragment shader (`src/gl/FlareRenderer.ts`) with 2×2 supersampling, a hash grain (mono plus
per-channel, like codec noise) and a ±1/255 dither. The dither is never applied to pure black, so the gaps between flares are exactly `#000000`.

Parameters were fitted to the reference by least squares (`scripts/fit-flares/`: `fit2.py` fits the
peak and pop-in frames, `fit_joint.py` refits the broad components across each fade so the clipped core
shrinks like the reference, `fit_edge.py` sharpens the violet flare's lens-disc edge, and `gen_data.py` applies
a few look-dev trims and writes `src/flares.data.ts`). The fitting scripts need the
reference clip, which is not included.

Determinism: every value comes from `useCurrentFrame()`, with no `Math.random()` (a seeded mulberry32 is
in `src/random.ts`) and nothing on a clock.

## Render times

Measured on the build machine (4 shared vCPUs, software WebGL via ANGLE, no GPU). Includes encoding.

| Composition | 1080p (`--scale=0.5`), full render | 1080p per frame | 4K (`--scale=1`) per frame | 4K full render (estimate) |
|---|---|---|---|---|
| `V1-lens-flares` | 60.5 s for 270 frames | ≈ 0.22 s | ≈ 1.1 s (60-frame test: 67.3 s) | ≈ 5 min |
| `V2-lens-flares` | 60.1 s for 270 frames | ≈ 0.22 s | ≈ 1.1 s (60-frame test: 67.2 s) | ≈ 5 min |

The 4K figures come from a timed 60-frame segment (frames 60–119) rendered at `--scale=1`, which includes about 5 s of bundling. The shader takes 4 samples per pixel; setting `supersample: 1` in `src/look.ts` makes it about 3× faster, at the cost of slightly more aliased streaks.
