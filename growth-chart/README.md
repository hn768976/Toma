# growth-chart — glowing bar chart with a rising trend line (Remotion)

Two compositions at **3840×2160, 30 fps, 210 frames (7.000 s)**:

| Composition | What it is |
|---|---|
| `V1-growth-chart` | Matches the reference: navy "screen" glow on black, 20 white bars with a cyan bloom growing left→right, a neon-green trend line drawing on and ending in an arrowhead. |
| `V2-growth-chart` | Same design and timing with **one change: camera movement**. A 2D virtual camera starts close on the chart origin (1.9×), follows the tip of the green line as it climbs, and settles back to the V1 framing as the arrowhead lands (frame 128–158). |
| `LookDev-growth-chart` | 3-frame still set (reference frames 30 / 105 / 209) used to tune light, glow and texture. |

**Why camera movement for V2:** the reference is a flat, front-on HUD whose story is "growth over time".
A different palette would only restyle it. A camera that rides the line tip turns the same chart into a
guided reveal and ends on exactly the V1 composition, so it's clearly different at a glance while staying
the same design. The camera also scales the bloom (it's applied in world space), so the look holds while
zoomed. The background "monitor" glow and scanlines stay fixed to the screen, like a lens or display.

## Install

```bash
npm ci
```

Requires Node 20.19+ / 22.13+. Remotion downloads its own Chrome Headless Shell on first render.
(`remotion.config.ts` uses `/opt/pw-browsers/chromium_headless_shell` only if that path exists.)

## Render

4K (the full-resolution compositions):

```bash
npx remotion render V1-growth-chart out/V1-growth-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-growth-chart out/V2-growth-chart-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-growth-chart out/01-V1-growth-chart.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-growth-chart out/02-V2-growth-chart.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single 4K still: `npx remotion still V1-growth-chart out/f105.png --frame=105 --scale=1 --gl=angle`

`--gl=angle` is required (the renderer is a WebGL 2 pipeline). The canvas renders at the
output resolution (`--scale`), so 1080p is rendered natively, not downscaled.

## Where to change things

| What | File |
|---|---|
| Bar count, heights, positions; line path; arrowhead; axis/grid geometry | `src/config.ts` → `CHART` |
| Colours of bars, axes, gridlines, line | `src/config.ts` → `COLORS` |
| All timings (axes, gridline sweeps, bar stagger/duration, line tip keyframes, arrow) | `src/config.ts` → `TIMING` |
| V2 camera (zoom keyframes, follow strength, settle frames) | `src/config.ts` → `CAMERA_V2` |
| Look: background light, streak/scanline texture, glow radii/weights/tint, softness, grain, dither | `src/look.ts` |

Geometry is authored on the 596×336 grid the reference was measured on and scaled to 4K at draw time.

## How it works

`src/GrowthChart.tsx` draws two Canvas 2D layers each frame (white: axes, grid, bars; green: line and
arrow) and hands them to `src/gl/ChartRenderer.ts`, a WebGL 2 pipeline: half-float mip chain, separable
Gaussian glows at 4 radii (horizontally stretched to match the reference), a procedural background
(flat-topped super-ellipse light, static brushed horizontal streaks, scanlines), composite, then grain
(a fine hash of pixel and frame plus a coarser, compression-like grain on the reference-pixel grid) and a ±1/255 dither.

Determinism: every value comes from `useCurrentFrame()`. No `Math.random()` (a seeded mulberry32 is in
`src/chart/random.ts`), and no `requestAnimationFrame`, timers or state driving visuals. Drawing is
synchronous inside a `delayRender` / `continueRender` pair.

`scripts/measure-look.py` holds the look metrics used for matching (`python3 scripts/measure-look.py frame.png`).
`lookdev/compare-*.png` show reference | render | difference for the three look-dev moments.

## Render times

Measured on the build machine (4 shared vCPUs, software WebGL via ANGLE, no GPU). Includes encoding.

| Composition | 1080p (`--scale=0.5`), full render | 1080p per frame | 4K (`--scale=1`) per frame | 4K full render (estimate) |
|---|---|---|---|---|
| `V1-growth-chart` | 206.6 s for 210 frames | ≈ 0.98 s | ≈ 2.5 s (60-frame test: 153.0 s) | ≈ 9 min |
| `V2-growth-chart` | 192.5 s for 210 frames | ≈ 0.92 s | ≈ 2.6 s (60-frame test: 154.5 s) | ≈ 9 min |

The 4K figures come from a timed 60-frame segment (frames 60–119) rendered at `--scale=1`, which includes about 5 s of bundling. A machine with a GPU will be much faster.
