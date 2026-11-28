# conveyor-parcels

Strapped cardboard parcels riding a roller conveyor through a warehouse: a long lens travelling
with the parcels, shallow depth of field, and a hard light zone that sweeps over them once per clip.

Built with Remotion, `@remotion/three` and React Three Fiber on WebGL 2. Everything is procedural:
there are no image, model or font assets to load.

| Composition | Size | Length | What it is |
|---|---|---|---|
| `V1-conveyor-parcels` | 3840x2160, 30 fps | 313 frames (10.43 s) | Matches the reference: warm tungsten light, kraft-brown cartons. |
| `V2-conveyor-parcels` | 3840x2160, 30 fps | 313 frames (10.43 s) | Same scene, cold "night shift" colour palette. |
| `LookDev` | 3840x2160 | 3 frames | The three look-development stills (start, light arriving, fully lit). |

The belt, the parcels and the light are periodic (one light zone per clip), but the warehouse behind
drifts slowly and does not return to its start, as in the reference. The clip is therefore not a
seamless loop. See "Motion and looping" below for the one-line switch that makes it one.

## Install

```bash
npm ci
```

Node 20.19+, 22.13+ or 24+. Remotion downloads its own headless browser on the first render.

## Render

4K masters (the compositions' native size):

```bash
npx remotion render V1-conveyor-parcels out/01-V1-conveyor-parcels-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-conveyor-parcels out/02-V2-conveyor-parcels-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

(or `npm run render:v1` / `npm run render:v2`)

1080p, as delivered:

```bash
npx remotion render V1-conveyor-parcels out/01-V1-conveyor-parcels.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-conveyor-parcels out/02-V2-conveyor-parcels.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still, to check an install:

```bash
npx remotion still V1-conveyor-parcels out/v1-frame.png --frame=156 --scale=1 --gl=angle
npx remotion still V2-conveyor-parcels out/v2-frame.png --frame=156 --scale=1 --gl=angle
```

Preview: `npm run dev`.

`remotion.config.ts` sets what the commands above leave out: ANGLE (WebGL 2), lossless PNG frames
between the browser and the encoder, the BT.709 colour matrix (the stream is tagged BT.709,
limited range, like the reference), and a long first-frame timeout.

The drawing buffer follows `--scale`, so `--scale=0.5` renders 1920x1080 buffers and `--scale=1`
renders 3840x2160. Every blur radius, glow size and grain size is defined relative to frame height,
so the two look the same.

## Render time

Measured on a 4-core cloud server **without a GPU** (Chrome falls back to software WebGL), one
render tab (`--concurrency=1`):

| | per frame | whole clip (313 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | 6.2 s | 32 min |
| 4K (`--scale=1`), estimated from a 4-frame 4K sample | about 21-24 s | about 2 h |

The very first frame is slower because every shader is compiled then: about 55 s at 1080p and
about 4 minutes at 4K on that machine. `remotion.config.ts` raises Remotion's frame timeout to
15 minutes to allow for it. With a GPU both figures drop by an order of magnitude or more; the
frames themselves are the same.

## What Version 2 changes, and why

Version 2 changes **only the colour palette**: cold blue-white light, pale grey cartons with orange
straps, blue-cyan distant lamps. The shot is defined by its locked framing and by the light that
travels over the parcels, so a palette change reads at a glance without touching the concept.
Geometry, camera, motion, timing and every look setting are shared with Version 1. The palettes
are `PALETTES.v1` and `PALETTES.v2` in `src/config.ts`; the only other difference is a slight cool
tint in the shadows (`GRADE_V2` in `src/look.ts`).

## Where to change things

| To change | Edit |
|---|---|
| Colours (cartons, straps, rollers, backdrop, lamps, light colours) for either version | `PALETTES` in `src/config.ts` |
| Camera (lens, height, tilt) | `CONFIG.camera` in `src/config.ts` |
| Speed of travel (rollers per loop) | `CONFIG.travel` |
| Length and timing of the light zone | `CONFIG.lightZone` |
| Parcels: sizes, positions, straps, label | `CONFIG.parcels` |
| Parcel vibration | `CONFIG.vibration` |
| Backdrop density, drift speed (`parallax`), position of the distant lamp, random seed | `CONFIG.backdrop` |
| Duration, frame rate, composition size | top of `src/config.ts` |
| Exposure, tone mapping, light levels and directions | `LIGHTS` and `LOOK` in `src/look.ts` |
| Haze, depth of field, bloom, grade, lens softness, grain | `LOOK` in `src/look.ts` |
| Roller highlights and glare | `LIGHTS.rollers` in `src/look.ts` |

## How it is built

- `src/world.ts` builds the scene once (seeded `mulberry32`, never `Math.random()`) and exposes
  `update(frame)`, a pure function of the frame number.
- `src/engine/Stage.tsx` hands React Three Fiber a renderer whose `render()` runs the post
  pipeline, so `<ThreeCanvas>` advancing once per Remotion frame renders the whole chain.
  There is no `useFrame`, no animation loop and no clock.
- `src/engine/pipeline.ts` is the image chain on half-float targets: depth haze, depth of field,
  bloom, lens softness and chromatic aberration, tone mapping, grade, film grain and a 1/255
  dither.
- `scripts/measure-look.py` (numpy + Pillow) measures a frame's look and compares it with a
  reference frame; `lookdev/` holds the side-by-side comparisons.

## Motion and looping

The camera and parcels travel exactly 64 roller pitches in 313 frames, the light zone repeats every
64 pitches, and the vibration noise is sampled on a circle, so the belt, the parcels and the light
end exactly where they started.

The warehouse behind them is built close to the belt but stands in for a hall three times larger
and further away, so it drifts three times slower (`CONFIG.backdrop.parallax` in `src/config.ts`).
That matches the reference, whose background slides about 6% of the frame width over the clip and
does not return. Set `parallax` to `1` and the hall repeats once per clip: frame 313 is then
identical to frame 0 and the video loops seamlessly, at the cost of a faster-moving background.
