# led-wall — LED bulb wall (Remotion)

A 24 × 14 grid of incandescent-style bulbs behind glass, flashing through
row, column, wipe, stripe and noise patterns and quick strobe blackouts, with
soft warm bloom that fills the gaps when many bulbs are lit. 10.03 s (301 frames at 30 fps), 3840 × 2160.

Everything is drawn by a custom WebGL2 pipeline (bulb pass into a half-float
target, 6-level bloom, tone curve, vignette, grain, ±1/255 dither). Every
value is a pure function of `useCurrentFrame()`, so any frame can be rendered
on its own and comes out byte-identical to the same frame in a full render.

## Compositions

| id | what it is |
|---|---|
| `V1-led-wall` | matches the reference: warm tungsten bulbs on a black/violet backing |
| `V2-led-wall` | the one change: **palette** (warm tungsten → cold "ice" blue-white) |
| `LookDev-led-wall` | 3-frame still used for look development (start / middle / peak) |
| `LookCheck-led-wall` | 5-frame still (1, 3, 5, 7, 9 s) with reference-like bulb states, for checking the look |

### What V2 changes and why

Only the palette changes, via `ICE` in `src/look.ts`. The bulb pattern, timing,
camera, bloom, grain and every other setting are identical to V1. A palette
swap shows how much of the reference's mood comes from colour alone. Warm
tungsten reads as stage, cabaret or retro marquee. The same choreography in
icy blue-white reads as cold, clinical and futuristic (club, server room,
winter). It is also the change that keeps the shot's rhythm and composition
directly comparable side by side.

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ / 24+.

## Render

4K (full resolution):

```bash
npx remotion render V1-led-wall out/V1-led-wall-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-wall out/V2-led-wall-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (what the delivered MP4s were rendered with):

```bash
npx remotion render V1-led-wall out/03-V1-led-wall.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single frame (for checks):

```bash
npx remotion still V1-led-wall out/frame150.png --frame=150 --scale=1 --gl=angle
```

The renderer needs WebGL 2 with `EXT_color_buffer_float`, which `--gl=angle`
provides. If Remotion cannot download its headless browser, pass a local
Chromium with `--browser-executable=/path/to/chrome-headless-shell`.

## Where to change things

| what | where |
|---|---|
| colours (lit bulb, hot core, off-bulb glass, backing, glint, halo) | `src/look.ts` → `WARM` (V1) and `ICE` (V2) |
| exposure, bloom, halo, streaks, glint, vignette, grain | `src/look.ts` → `LOOK` |
| grid size (columns / rows), bulb size | `src/config.ts` → `COLS`, `ROWS`, `BULB_RADIUS` |
| duration | `src/config.ts` → `DURATION_IN_FRAMES` |
| bulb response (attack / decay / residual glow / shimmer) | `src/config.ts` → `ATTACK_FRAMES`, `DECAY_FRAMES`, `RESIDUAL`, `SHIMMER` |
| pattern timings (the cue list: start times, rows, columns, wipes, stripes, noise, flashes) | `src/config.ts` → `CUES` (each cue has a start time in seconds) |
| global timing offset of all cues | `src/config.ts` → `CUE_LEAD` |
| randomness (shimmer, per-bulb variation; star glints are off by default, `GLINT_RATE`) | `src/config.ts` → `SEED` (seeded mulberry32; never `Math.random()`) |

## Render time

Measured on a 4-core cloud container with software (SwiftShader/ANGLE) WebGL, no GPU:

| render | frames | measured time | per frame |
|---|---|---|---|
| 1080p (`--scale=0.5`), V1 | 301 | __LV1__ s | __LV1F__ s |
| 1080p (`--scale=0.5`), V2 | 301 | __LV2__ s | __LV2F__ s |
| 4K (`--scale=1`), estimated | 301 | ≈ __L4K__ s | ≈ __L4KF__ s |

4K is estimated as 4× the pixels of 1080p at the measured per-frame time, plus 10% for encoding: the
bulb, bloom and composite passes all scale with pixel count. On a machine with a GPU, expect it to be much faster.

## Files

- `src/Root.tsx`: composition registry
- `src/LedWall.tsx`: the React component (canvas, `delayRender` per frame)
- `src/renderer.ts`: the WebGL2 pipeline and shaders
- `src/patterns.ts`: the deterministic bulb-state table (precomputed per frame at module load)
- `src/config.ts`: layout, timing and cues
- `src/look.ts`: palettes and look settings
- `src/lookdev-ref.json`: bulb states used only by the LookDev still
