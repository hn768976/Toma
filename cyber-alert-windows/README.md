# cyber-alert-windows (Remotion + three.js)

A 3D field of floating frosted-glass app windows in deep blue space.
The camera flies forward through blurred windows and settles on a large window with a red warning triangle in the middle.
Small red triangles flicker around it; icon tiles (folder, document, AI, DATA) and invented code text float nearby.
All UI is generic and original: no real browser, app, OS, logo or brand.

| Composition | What it is |
|---|---|
| `V1-cyber-alert-windows` | Matches the reference: fast forward push, eased settle on the hero window by ~2.3 s, then slow push-in and drift |
| `V2-cyber-alert-windows` | Same scene, **one change: the camera movement** (a lateral arc from the right side instead of a forward push) |
| `LookDev-cyber-start / -mid / -end` | Look-development stills at the reference's three key moments (frames 15, 75, 357) |

Both videos are 3840×2160, 30 fps, 360 frames (12.000 s), no audio.

## Install

Requires Node 20.19+ or 22.13+.

```bash
npm ci
```

## Render in 4K

```bash
npx remotion render V1-cyber-alert-windows out/01-V1-cyber-alert-windows-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cyber-alert-windows out/02-V2-cyber-alert-windows-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still
npx remotion still V1-cyber-alert-windows out/01-V1-cyber-alert-windows.png --frame=105 --scale=1 --gl=angle
```

For 1080p, use `--scale=0.5`. The drawing buffer follows the render scale, and blur sizes (depth of field, bloom) are scaled with it, so 1080p and 4K look the same.

## What Version 2 changes, and why

**The camera movement.** Instead of pushing straight forward, the camera starts far to the right of the field. It arcs sideways around the hero window, yawing as it goes, and settles on the same front framing. The rest of the clip (slow push-in, pulses, flicker) is identical.
The design is about three depth layers (near blurred, sharp middle, far blurred). A lateral move shows their parallax much more strongly than a straight push: panels slide past edge-on instead of rushing at the lens. It's obvious at a glance, and the palette, panels, alerts and final framing stay the same.
Only `CAMERA_V2` in `src/config.ts` differs from Version 1.

## Where to change things

| What | Where |
|---|---|
| Colours (background, glass, rims, title bar, dots, code text, alert red) | `src/config.ts`: `COLORS` |
| Hero window size, warning-triangle positions | `src/config.ts`: `HERO`, `HERO_ALERTS` |
| Hand-placed neighbours (icon tiles, near blurred panels, fly-by alerts, code sheets) | `src/config.ts`: `HERO_NEIGHBOURS` |
| Number and spread of fly-through windows | `src/config.ts`: `FIELD` (`count`, ranges, `farCount`); `SEED` reshuffles |
| Camera paths and settle time | `src/config.ts`: `CAMERA_V1`, `CAMERA_V2`, `TIMING.settle` |
| Pulse and flicker speed | `src/config.ts`: `TIMING` |
| Exposure, glass opacity, alert glow, depth of field, bloom, motion blur, grain, vignette | `src/look.ts` (shared by V1 and V2) |
| Panel face drawing (title bar, icons, code text) | `src/panelTextures.ts` |

## How it's built

- Plain three.js (WebGL 2) inside a Remotion component (`src/engine/ThreeStage.tsx`).
  - The world is created once behind `delayRender` (including the bundled font load) and redrawn from `useCurrentFrame()` only.
  - There's no `useFrame`, `requestAnimationFrame`, `Date.now()` or `Math.random()`.
  - Everything is seeded with `mulberry32`.
- Window faces are drawn once into canvas textures with the bundled JetBrains Mono (SIL OFL, `public/fonts/`).
- **Warning triangles:** SDF outlines with an exclamation mark.
  - The red stroke is opaque (premultiplied "over"), so it stays red on cyan glass; the round halo adds on top and fades to zero before the quad edge.
  - The main triangle pulses slowly; the small ones fade out and back in at seeded, different times.
- **Motion blur:** during the fast move each frame averages 10 camera sub-frames in HDR (`src/engine/AccumRenderPass.ts`). The sub-frame times come from the frame number, so it's deterministic.
- **Post-processing** (pmndrs `postprocessing`): half-float HDR, then depth of field focused on the plane of the hero window, mipmap bloom, vignette, a hue-preserving tone curve (`src/engine/HuePreservingToneEffect.ts`: a 5× red stays red on screen while still feeding the bloom), frame-seeded grain and ±1/255 dither, then SMAA.
  - MSAA is off because a multisampled depth blit breaks depth of field under ANGLE; SMAA does the anti-aliasing.

## Render time (measured on this machine: 4 CPU cores, software WebGL via ANGLE/SwiftShader, no GPU)

| | per frame | whole video (360 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | ≈ 1.2 s on average (435 s for V1, 427 s for V2, concurrency 2, sharing the CPU with another render). The motion-blurred fast-move frames (about the first 70) cost several times a normal frame. | ≈ 7 min |
| 4K (`--scale=1`), estimated | ≈ 4.5 s on average (4× the pixels; a single 4K still takes ≈ 10–15 s including browser start-up) | ≈ 27 min |

A machine with a GPU renders much faster.

## Scripts (in `scripts/`)

`scripts/measure-look.py` measures exposure, grade, glow falloff, haze, grain, detail and vignette.
`scripts/compare.py` makes the reference | attempt | difference images in `lookdev/`.
