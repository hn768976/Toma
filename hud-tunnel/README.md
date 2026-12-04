# hud-tunnel

A monochrome sci-fi HUD "funnel": stepped rings of circuit traces, ticks, blocks and spokes form a
wide disc lit by a soft white key light. At its centre, tiers of fine, bright line work step down
into a cone (the tunnel), ringed by a band of light slabs. Three notched rings float over the core, while
dust, fine sparkle and thin smoke drift through a shallow depth of field. Every ring turns by one
repeat of its own pattern over the clip, so the 10.03 s video (301 frames at 30 fps) loops seamlessly.

Built with Remotion 4 and three.js (WebGL2), with pmndrs `postprocessing` for depth of field, bloom,
tone mapping, grade, grain and dither. All content is procedural. There are no image, model or
stock assets.

## Compositions

| id | size | frames | what |
|---|---|---|---|
| `V1-hud-tunnel` | 3840x2160, 30 fps | 301 | matches the reference |
| `V2-hud-tunnel` | 3840x2160, 30 fps | 301 | same scene, different palette (see below) |
| `LookDev/LookDev-hud-tunnel` | 3840x2160 | 3 | the three look-dev moments (0, 2.0, 3.6 s) as stills |
| `QC/QC-V1-hud-tunnel-loop`, `QC/QC-V2-hud-tunnel-loop` | 3840x2160 | 302 | one frame longer, to check that frame 301 equals frame 0 |

## Install and preview

```bash
npm ci
npx remotion studio
```

Remotion downloads its own headless Chrome the first time it renders. On a machine without network
access, point it at a local Chrome or Chrome Headless Shell instead:

```bash
export REMOTION_BROWSER_EXECUTABLE=/path/to/chrome-headless-shell
```

## Render

4K (the full composition size):

```bash
npx remotion render V1-hud-tunnel out/V1-hud-tunnel-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-tunnel out/V2-hud-tunnel-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered finals were made):

```bash
npx remotion render V1-hud-tunnel out/01-V1-hud-tunnel.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-tunnel out/02-V2-hud-tunnel.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame:

```bash
npx remotion still V1-hud-tunnel out/V1-frame150-4k.png --frame=150 --scale=1 --gl=angle
```

Render times: see the end of this file.

## What Version 2 changes, and why

**The palette.** V2 keeps the geometry, camera, motion, light placement and every look setting from
V1, and changes only the colours (`PALETTES.v2` in `src/look.ts`): cyan hologram lines on
near-black, lit by a warm amber key and glow, with full colour saturation (V1 is graded almost to
monochrome, as the reference is).

Why the palette: the reference's character comes from its structure and light, not its colour, which
is almost grey. A complementary cyan/amber scheme shows the same design in a clearly different mood
at a glance. A camera change would hide the design that makes this piece recognisable.

## Where to change things

- **Colours:** `src/look.ts` → `PALETTES.v1` / `PALETTES.v2` (lines, panels, key light, background
  glow, haze, dust, grade tints, saturation).
- **Look:** `src/look.ts` → `LOOK`. This covers exposure, key light position, intensity and falloff,
  the background glow shape, fog, veil, smoke, dust brightness, bloom, grain, grade, lens softness,
  depth of field and vignette. V1 and V2 share it.
  - The depth of field is a focus sphere around the core: everything within `dof.sharpRadius` of
    `dof.focusPoint` is sharp, and the blur grows to full over a further `dof.focusRange`
    (`bokehScale` sets its size).
- **Counts and structure:** `src/config.ts`.
  - `RING_SEED`, `RING_START`, `RING_END` and `DETAIL` control the procedural rings.
  - `KIND_WEIGHTS` sets the mix of pattern types.
  - `FLOATING` holds the hand-placed parts: the three floating rings, the stepped tiers of the core
    and the band of light slabs (`SLAB_BAND`).
  - `DUST`, `SPARKLE` and `BOKEH` set particle counts and sizes.
  - `WISPS` controls the smoke.
  - `FUNNEL` sets the cone shape.
  - `CAMERA` holds the camera.
- **Timing:** `src/config.ts`.
  - `DURATION_IN_FRAMES` is 301.
  - `CYCLES` sets the 5 s dust and smoke cycle (two per clip).
  - `ROTATION_FRAMES` is the time for one pattern repeat of ring rotation.
  - `FOLDS_PER_UNIT` controls rotation speed: more repeats per ring means slower rotation.

## Determinism

- Everything is a pure function of `useCurrentFrame()`.
- Randomness uses a seeded `mulberry32`, with no `Math.random`, wall clock or animation-frame loop.
- The scene is built once behind `delayRender`. Each frame is rendered synchronously in a layout
  effect, with its own `delayRender` / `continueRender`.
- Rendering one frame cold gives the same pixels as rendering it inside a full sequence.
- The film grain is a hash of the pixel position and the frame number taken modulo 301, so it wraps
  with the loop too.
- The post chain runs in half-float and ends with a ±1/255 dither, which prevents banding in the
  soft glow.

## Render times

See `RENDER-TIMES.md`.
