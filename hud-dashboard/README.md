# hud-dashboard — glowing data-dashboard wall (Remotion + three.js)

An endless wall of glowing HUD widgets (rings, donuts, bar and line charts,
mountain charts, waveforms, gauges) in cyan, blue and a few orange accents,
seen at a steep angle through a shallow depth of field. Widgets fade and pop
in and out while the camera trucks across the wall. 20.000 s (600 frames at
30 fps), 3840 × 2160.

Built with three.js 0.178 and pmndrs `postprocessing` 6.39.6, driven
directly (no render loop and no React Three Fiber). The dashboard is a
seamless 32 × 32-unit Canvas2D tile, redrawn for each frame and repeated
across a large plane with exponential fog. Post chain: depth of field →
mipmap bloom → ACES tone mapping + vignette + grade (top-right haze,
left-edge shade, shadow desaturation, black lift, grain, ±1/255 dither) on
half-float buffers. Every value is a pure function of `useCurrentFrame()`, and
random layouts come from a seeded mulberry32. Any frame rendered on its own is
byte-identical to the same frame in a full render.

## Compositions

| id | what it is |
|---|---|
| `V1-hud-dashboard` | matches the reference: a constant-speed truck along the wall (content drifts right and slightly down) |
| `V2-hud-dashboard` | the one change: **camera movement**, a slow orbiting push-in |
| `LookDev-hud-dashboard` | 3-frame still used for look development (start / middle / peak) |

### What V2 changes and why

Only the camera path changes (`cameraV2` in `src/cameras.ts`, keys in
`CAMERA_V2` in `src/config.ts`). The wall, widgets, timing, palette and look
are identical to V1. V1's straight truck makes the wall read as a flat
moving texture. V2 arcs from a steep left-hand angle to a flatter, closer
right-hand view with eased in/out. The parallax, the changing perspective and
the focus band sliding across the widgets make the wall read as a real 3D
space. It is also the change that turns the shot into an establishing or
"reveal" move, which suits titles and openers, while staying the same
design.

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ / 24+.

## Render

4K (full resolution):

```bash
npx remotion render V1-hud-dashboard out/V1-hud-dashboard-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-dashboard out/V2-hud-dashboard-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (what the delivered MP4s were rendered with):

```bash
npx remotion render V1-hud-dashboard out/01-V1-hud-dashboard.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single frame:

```bash
npx remotion still V1-hud-dashboard out/frame300.png --frame=300 --scale=1 --gl=angle
```

If Remotion cannot download its headless browser, pass a local Chromium with
`--browser-executable=/path/to/chrome-headless-shell`. The canvas texture
density, the depth-of-field blur and the grain cell all scale with `--scale`,
so 1080p and 4K renders look the same.

## Where to change things

| what | where |
|---|---|
| colours (background, panels, grid, cyan/blue/orange widget colours, labels) | `src/config.ts` → `COLORS` |
| screen-door mesh over the wall | `src/config.ts` → `MESH` |
| line weight of rings, line charts and gauges | `src/config.ts` → `STROKE` |
| widget types and how often each appears | `src/config.ts` → `WIDGET_MIX` |
| widget timings (on / off durations, fade in / out) | `src/config.ts` → `LIFE` |
| wall angle | `src/config.ts` → `WALL_YAW`, `WALL_PITCH`, `WALL_ROLL` |
| camera path, speed, field of view | `src/config.ts` → `CAMERA_V1` (V1), `CAMERA_V2` (V2) |
| layout randomness | `src/config.ts` → `SEED` |
| duration | `src/config.ts` → `DURATION_IN_FRAMES` |
| exposure, fog, haze, black lift, saturation, depth of field, bloom, vignette, grain | `src/look.ts` → `LOOK` |

## Render time

Measured on a 4-core cloud container with software (SwiftShader/ANGLE) WebGL, no GPU:

| render | frames | measured time | per frame |
|---|---|---|---|
| 1080p (`--scale=0.5`), V1 | 600 | __HV1__ s | __HV1F__ s |
| 1080p (`--scale=0.5`), V2 | 600 | __HV2__ s | __HV2F__ s |
| 4K (`--scale=1`), estimated | 600 | ≈ __H4K__ s | ≈ __H4KF__ s |

4K is estimated as 3.5× the 1080p per-frame time: the canvas texture and post-processing scale with
pixel count, while the per-frame widget drawing does not entirely. On a machine with a GPU, expect it to be much faster.

## Files

- `src/Root.tsx`: composition registry
- `src/HudDashboard.tsx`: the React component (fonts behind `delayRender`, one render per frame)
- `src/scene.ts`: three.js scene, post-processing chain and grade shader
- `src/dashboard.ts`: the procedural widget wall (Canvas2D)
- `src/cameras.ts`: V1 and V2 camera paths
- `src/config.ts`: layout, colours, timing, cameras
- `src/look.ts`: look settings
- `public/fonts/`: Exo 2 (SIL Open Font License, see `OFL-Exo2.txt`)
- `lookdev/`: look-development side-by-sides (reference | render | difference) and measures
