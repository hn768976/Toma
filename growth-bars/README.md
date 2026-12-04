# growth-bars

A 20-second, 30 fps motion graphic. Eight glowing cyan bars rise in sequence over a dotted world map. Star-like nodes and a dashed connector join them, and a bright arrow then sweeps up through the bars and flashes at the tip. It is a 2D vector scene drawn with Canvas 2D and finished by a custom WebGL 2 compositor that uses half-float buffers.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-growth-bars` | 3840×2160, 30 fps | 600 (20.000 s) | Version 1: matches the reference as closely as possible. |
| `V2-growth-bars` | 3840×2160, 30 fps | 600 | Version 2: the same design with a **camera move** (see below). |
| `LookDev-growth-bars` | 3840×2160 | 3 | Look-dev stills at 1.2 s, 2.3 s and 10 s (used for tuning only). |

## Setup

```console
npm ci
npx remotion studio        # preview
```

Node 20.19+ / 22.13+ / 24+. Every dependency is pinned to an exact version in `package.json`, and the lockfile is included.

## Rendering

**4K masters (full composition size):**

```console
npx remotion render V1-growth-bars out/V1-growth-bars-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-growth-bars out/V2-growth-bars-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

**1080p deliverables (how the supplied MP4s were made):**

```console
npx remotion render V1-growth-bars out/03-V1-growth-bars.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-growth-bars out/04-V2-growth-bars.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

If Remotion cannot download its headless browser (offline or firewalled machines), point it at a local Chromium. Add `--browser-executable=/path/to/chromium` to the commands above. The deliverables were rendered with `--browser-executable=/opt/pw-browsers/chromium_headless_shell`.

The canvases are sized as composition size × `--scale`, so a 4K render draws natively at 3840×2160. It does not upscale.

### Render time

| | per frame | whole video (600 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), **measured** | ≈ 0.28 s (V1: 170 s total, including bundling and encoding) | ≈ 3 min |
| 4K (`--scale=1`), **estimated** | ≈ 1.0–1.2 s (4× the pixels; Canvas 2D blur filters and the bloom pyramid scale with area) | ≈ 10–12 min |

Measured on a 4-core cloud container with software GL (SwiftShader/ANGLE). A machine with a real GPU is much faster.

## What Version 2 changes, and why

**The change is the camera move.** V1 is locked off, as the reference is: phase correlation between frames shows zero camera motion. V2 keeps every element, colour and timing, but after the build has finished (from 2.4 s) the camera makes a slow, eased 2.5D dolly-in. It pushes from 1.00× to 1.35× toward the arrow head while drifting slightly sideways. Each layer moves by a different parallax factor: grid 0.35, map 0.55, labels 0.6, bars 1.0, arrow 1.08. That gives the flat scene depth.

Why the camera move:
- A palette change would lose the cyan-on-navy identity that defines the piece.
- The design is flat, so a camera-angle change would distort it.
- A slow push gives the long 17-second hold after the build a sense of motion and focus. It is visible at a glance, and the design is unchanged.

## Where to change things

All the data is in **`src/config.ts`**. All the look settings are in **`src/look.ts`**.

| To change… | Edit |
|---|---|
| Colours of bars, outlines, nodes, arrow, map, grid, labels | `palette` and `BAR_GRADIENT` in `src/config.ts` |
| Background, floor glow, streak, bloom, vignette, grain, softness, exposure | `look` in `src/look.ts` |
| Number, position and height of the bars | `bars` in `src/config.ts` (reference-pixel coordinates, scaled by `r()`) |
| Particle density | `PARTICLES_PER_KPX` |
| Bar start times, rise time, overshoot, arrow start/end, head flash | `timing` |
| Arrow path, width, head size | `arrowPts`, `ARROW_*` |
| Map extent, tilt, bend, dot spacing and size | `map` |
| Grid lines and number labels | `grid`, `labels` |
| V2 camera (start/end, zoom, target, parallax) | `camera` |
| Duration / fps / size | `DURATION_FRAMES`, `FPS`, `COMP_*` |

## How it is built

- `src/GrowthBars.tsx`:
  - Draws everything from `useCurrentFrame()`.
  - Renders synchronously in `useLayoutEffect`.
  - Holds the frame with `useDelayRender` until the font and the map geometry have loaded.
- `src/scene/draw.ts`: the Canvas 2D scene (grid, dotted map, labels, bars, particles, nodes, dashed connector, arrow) and the V2 camera/parallax transform.
- `src/scene/map.ts`: builds the dotted world map from Natural Earth data (`world-atlas` + `d3-geo` + `topojson-client`).
- `src/gl/compositor.ts`: the WebGL 2 compositor.
  - Analytic float background and floor streak.
  - A five-level RGBA16F bloom pyramid.
  - Lens softness, soft-clip, vignette and grain.
  - A triangular ±1/255 dither, so the gradients do not band.
- `src/random.ts`: seeded `mulberry32`. `Math.random`, `Date.now` and requestAnimationFrame are not used for visuals, so every frame is deterministic.
- `scripts/measure-look.py`, `look-table.py`, `compare.py`, `pair.py`, `region-diff.py`: the look-dev measurement tools. They need Python 3 with numpy and Pillow, plus ffmpeg for video input.

All content is original. The map is drawn from public-domain Natural Earth data. No images, footage or audio are used.
