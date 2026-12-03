# magenta-stage-glow

A seamless 12-second loop: a dark indigo stage with lavender light strips on its top and bottom
edges, and big soft magenta and violet light pools sweeping across it. It's one WebGL 2
fragment shader, driven entirely by `useCurrentFrame()`.

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-magenta-stage-glow` | 3840×2160 | 30 | 360 | 12.000 s |
| `V2-magenta-stage-glow` | 3840×2160 | 30 | 360 | 12.000 s |
| `LookDev` | 3840×2160 | 30 | 3 | the 3 look-development moments (start, middle, peak) |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ / 24+. All dependency versions are pinned in `package.json` and
`package-lock.json`.

## Render the 4K versions

```bash
npx remotion render V1-magenta-stage-glow out/V1-magenta-stage-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-magenta-stage-glow out/V2-magenta-stage-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (as delivered): same commands with `--scale=0.5`.

A single 4K frame (quick check):

```bash
npx remotion still V1-magenta-stage-glow out/frame.png --frame=180 --scale=1 --gl=angle
```

Preview in the Studio: `npm run dev`.

## What Version 2 changes, and why

Version 2 changes **only the colour palette**: magenta / violet / indigo become
**teal / ice-blue / deep ocean**. The design is nothing but coloured light on a flat stage, so
the palette *is* the design. A camera angle or move on a flat 2D gradient would barely read.

The swap is a 3×3 matrix applied in linear light, mapping the three key colours of V1 onto
the three V2 colours. Every light in the scene is a mix of those keys, so motion, glow shapes
and strip falloff stay identical between the versions.

The V2 keys are brightness-matched by `PALETTE_V2.keyScale` in `src/config.ts`, so V2 looks as
bright as V1. Saturated magenta looks much brighter than its luma suggests (the
Helmholtz–Kohlrausch effect), so a luma match made the teal look dull and flat. The scales come
from `scripts/fit-palette-scale.py`, which fits perceived lightness (CIELAB L* with the
Fairchild–Pirrotta correction) pixel by pixel against a rendered V1. The deep backdrop key is
set between that fit and a plain luma match, since the formula overstates near-black blues.
Only hue and saturation change; the light's shape, motion and timing are identical.

## Where to change things

| What | Where |
|---|---|
| Duration, FPS, size, palettes (V1 keys, V2 keys and V2 brightness match `keyScale`), speed, look-dev moments | `src/config.ts` |
| Exposure, ambient colour, side darkening, top/bottom light strips (colour and size of core and halo), dither, grain | `src/look.ts` |
| Light-pool motion: position, size, rotation and colour per keyframe (evenly spaced over the loop, periodic spline) | `src/data/lights.json` (`keys`: `[cx, cy, sx, sy, rotation, r, g, b] × K`, linear colour) |
| The shader | `src/shaders/stage.ts` |
| Spline and palette maths | `src/lightModel.ts` |

## Determinism and quality notes

- Every value comes from `useCurrentFrame()`. There's no `Math.random()`, no clocks and no
  `requestAnimationFrame`. A frame rendered on its own is byte-identical to the same frame in
  a full render.
- The motion is a periodic spline over the keyframes, so frame 360 = frame 0 and the clip
  loops seamlessly.
- Lighting is computed in float in linear light and encoded to sRGB once, with a ±1/255
  triangular dither (faded out at pure black and white) against banding. PNG intermediate
  frames are used (JPEG would add blocking to the gradients).
- The canvas follows the render scale, so `--scale=1` renders the shader natively at 3840×2160.

## Render times

Measured on this machine (4 vCPU, 15 GB RAM, no GPU; Chrome renders WebGL in software
through ANGLE/SwiftShader):

| | Per frame | Whole composition (360 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | 0.15 s | 57 s (plus about 4 s startup) |
| 4K (`--scale=1`), estimated from a measured 30-frame 4K render | 0.83 s | about 5 min |

A single 4K still takes about 3 s including startup. With a GPU (`--gl=angle` on a machine
with hardware OpenGL), expect it to be much faster.

## Tools

- `scripts/measure-look.py`: look measurements (exposure percentiles, saturation, hue by tone,
  glow falloff, haze, grain, detail, vignette) for a frame or video; `--compare` for diffs.
- `scripts/fit-palette-scale.py`: fits perceived-lightness scales for the V2 keys against a
  rendered V1 video (keep its key colours in sync with `config.ts`).
- `scripts/lookdev-compare.py`: reference | render | difference sheets plus the measurement
  table.
