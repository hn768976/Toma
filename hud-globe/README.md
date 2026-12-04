# hud-globe

A 17-second, 30 fps motion graphic. A glassy green Earth spins westward inside a financial "trading terminal" HUD. Over the first ~3.6 s the HUD builds in: a chart panel with candlesticks, a price ladder, currency-pair tabs, tables, progress and step chevrons, donut gauges, connector arrows and bar strips. It then stays live (scrolling chart, ticking numbers, filling progress) while the HUD drifts slowly right and pushes in a little, and the globe turns glassy.

The globe is 3D (three.js), the HUD is a 2D Canvas layer on a screen-space quad, and the post-processing is pmndrs `postprocessing` on half-float buffers.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-hud-globe` | 3840×2160, 30 fps | 511 (17.033 s; reference 17.04 s) | Version 1: matches the reference (mint-green terminal). |
| `V2-hud-globe` | 3840×2160, 30 fps | 511 | Version 2: the same design with a different **colour palette** (amber terminal). |
| `LookDev-hud-globe` | 3840×2160 | 3 | Look-dev stills at 0.5 s, 4 s and 12 s (used for tuning only). |

## Setup

```console
npm ci
npx remotion studio        # preview
```

Node 20.19+ / 22.13+ / 24+. Every dependency is pinned to an exact version in `package.json`, and the lockfile is included. The fonts (Rajdhani, Share Tech Mono; SIL OFL) are in `public/fonts`.

## Rendering

**4K masters (full composition size):**

```console
npx remotion render V1-hud-globe out/V1-hud-globe-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-globe out/V2-hud-globe-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

**1080p deliverables (how the supplied MP4s were made):**

```console
npx remotion render V1-hud-globe out/01-V1-hud-globe.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-globe out/02-V2-hud-globe.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

If Remotion cannot download its headless browser (offline or firewalled machines), point it at a local Chromium. Add `--browser-executable=/path/to/chromium` to the commands above. The deliverables were rendered with `--browser-executable=/opt/pw-browsers/chromium_headless_shell`.

The WebGL canvas is sized as composition size × `--scale`, so a 4K render draws natively at 3840×2160. It does not upscale.

### Render time

| | per frame | whole video (511 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), **measured** | ≈ 0.9 s (V1: 463 s total on an idle machine, including bundling and encoding; 580 s with other jobs running) | ≈ 8–10 min |
| 4K (`--scale=1`), **estimated** | ≈ 3.5 s (4× the pixels; the globe shader, MSAA, bloom mip chain and HUD texture upload all scale with area) | ≈ 30 min |

Measured on a 4-core cloud container with software GL (SwiftShader/ANGLE). A machine with a real GPU is much faster.

## What Version 2 changes, and why

**The change is the colour palette:** the mint-green terminal becomes an **amber/gold terminal**. Everything else is identical: every element, light direction, timing, camera move, bloom and grain.

The V2 palette is derived from the V1 palette in code (`PALETTE_V2` in `src/config.ts`):
- Every colour keeps its saturation and its luminance (perceived brightness, matched in linear light); only the hue moves.
- The greens map to an amber band (hue 30–52°).
- The cool blue-teal shadows map to a deep warm brown (hue 22°).
- The background, nebula and ocean colours get an extra ×1.35 luminance lift (`AMBER_DARK_LIFT`). Warm browns look darker than cool navies of the same luminance, so without the lift V2 read as an empty black frame.

As a result, the brightness, contrast and split-tone structure of V2 match V1 (measured mean luminance 0.130 against 0.126, and 16.9 % against 16.8 % of pixels below 5 %).

Why the palette:
- The reference is a monochrome, colour-graded design, so the colour is its most recognisable property and a palette swap reads at a glance.
- The HUD is a screen-space overlay locked to the frame. A different camera angle or a bigger camera move would tear the HUD away from the globe and change the concept.

## Where to change things

All the data is in **`src/config.ts`**. All the look settings are in **`src/look.ts`**.

| To change… | Edit |
|---|---|
| Colours (HUD, globe ocean/land/ice/rim, lights, background, nebula, stars) | `PALETTE_V1`. V2 follows automatically through the `AMBER` hue mapping, or replace `PALETTE_V2` with hand-picked values. |
| Globe position, size, field of view, start longitude, spin speed and direction, tilt, roll | `globe` |
| HUD drift and push-in speed | `PAN_PER_SECOND`, `HUD_ZOOM_PER_SECOND` |
| HUD build-in timings (when each panel appears) | `build` |
| HUD text and data (pairs, table rows, ladder prices, time axis, steps, menu, chips) | `pairs`, `tableRows`, `ladder`, `times`, `steps`, `menu`, `chips` |
| HUD layout and element counts | `src/hud/draw.ts` (reference-pixel coordinates × `K`) |
| Light direction and strength, rim, halo, globe glassiness, nebula, stars, HUD opacity, fill and glow, bloom, vignette, grain, softness, black lift | `look` in `src/look.ts` |
| Duration / fps / size | `DURATION_FRAMES`, `FPS`, `COMP_*` |

## How it is built

- `src/HudGlobe.tsx`: a small imperative pipeline built once per canvas. `render(t)` is called synchronously in `useLayoutEffect` with `t = frame / fps`.
  - No R3F and no frame loop; postprocessing gets a fixed delta of `composer.render(0)`.
  - The frame is held with `useDelayRender` until the fonts and the land mask are ready.
- `src/earth.ts`: rasterises a 4096×2048 equirectangular land mask from Natural Earth `world-atlas` (land-50m) with `d3-geo`.
- `src/gl/shaders.ts`:
  - **Globe:** land mask, simplex-fBm terrain, wrapped key light, cool fill, key-biased Fresnel rim, glassy inner glow.
  - **Background:** gradient, fBm nebula, sparse stars, dust, key-biased atmosphere halo.
  - **HUD composite.**
  - **Finish effect:** lens softness, vignette, black lift, value-noise grain, triangular ±1/255 dither.
- `src/hud/draw.ts`: the Canvas 2D HUD. All motion comes from `t`; the noise is `@remotion/noise` and seeded `mulberry32`.
- The post chain:
  - `EffectComposer` with `HalfFloatType` and 4× MSAA.
  - `RenderPass` → mipmap `BloomEffect` → ACES filmic tone mapping → `Finish`.
- `scripts/`: the look-dev measurement tools (Python 3 with numpy and Pillow, plus ffmpeg).

All content is original. The pairs and tickers are generic currency codes, the map is public-domain Natural Earth data, and no images, footage, logos or audio are used.
