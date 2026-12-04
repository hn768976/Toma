# stock-candles

A 2D Remotion piece: a defocused grid of changing numbers behind a candlestick
chart with three trend lines. The lines draw on, the candles flicker in left to
right and settle, everything drifts and is wiped away, and the shot loops
seamlessly (frame 300 = frame 0).

- `V1-stock-candles`: matches the reference (neutral grey grid, white/red chart on pure black).
- `V2-stock-candles`: **palette change only**. Hollow "up" candles turn teal-green,
  filled "down" candles amber, the trend lines cyan and orange, and the grid
  blue-grey. Layout, timing, motion and look settings are identical.
  *Why:* it is the variation a client is most likely to want from a chart
  template (a brand colour pass, or a "bull market" colourway). Swapping the hue
  roles tests that the design holds up without its red/white identity, while
  staying obviously the same piece.

Both compositions are 3840×2160, 30 fps, 300 frames (10.000 s), no audio.

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ / 24+. Every package version is pinned in `package.json` / `package-lock.json`.

## Render (4K)

```bash
npx remotion render V1-stock-candles out/V1-stock-candles-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-stock-candles out/V2-stock-candles-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p deliverables used `--scale=0.5` instead of `--scale=1`.

One 4K still, for a quick check:

```bash
npx remotion still V1-stock-candles out/v1-frame150.png --frame=150 --scale=1
```

If your machine cannot download Remotion's headless Chrome, point it at an
installed one with `--browser-executable=/path/to/chrome-headless-shell`.

Preview and edit live: `npm run dev` (Remotion Studio).

## Where to change things

| What | Where |
|------|-------|
| Colours of V1 and V2 | `src/config.ts`, `PALETTES.v1` / `PALETTES.v2` |
| Grid geometry, font size, number update rates | `src/config.ts`, `GRID` |
| Candle data (rest position, settle and drift per candle) | `src/config.ts`, `CANDLES` |
| Candle timings (appear / vanish sweep, flicker, settle, drift) | `src/config.ts`, `CANDLE_*` constants |
| Trend line paths, draw/erase start and speed, width | `src/config.ts`, `LINES` |
| Look (grid blur, hot-spot falloff, text/rule gain, chart softness, glow) | `src/look.ts` |
| Look-dev still moments | `src/config.ts`, `LOOKDEV_TIMES` (composition `LookDev-stock-candles`) |

Geometry is in "reference pixels" (an 898 px wide frame) and scaled to 4K by `REF_SCALE`.

## Determinism

Everything is a pure function of the frame number: seeded `mulberry32` / a
stateless hash instead of `Math.random()`, no timers or state driving visuals.
The Arimo Bold font (SIL Open Font License, from `@fontsource/arimo`) is bundled
in `public/fonts` and loaded behind `delayRender`. Number cells update on periods
that divide 300 frames, so the clip loops.

## Render times (measured in a 4-vCPU cloud container, software GL)

| Output | Time |
|--------|------|
| 1080p (`--scale=0.5`), full 300 frames incl. bundling | ~66–73 s (≈0.2 s/frame) |
| 4K (`--scale=1`), one still from a fresh `npm ci` | 4.1 s cold, 2.7 s warm, incl. bundling and browser start (1080p still: 2.3 s) |
| 4K full render, estimated | ≈0.6–0.9 s/frame ≈ 3–5 min |

## Scripts

- `scripts/measure-look.py`: look measurements (numpy + Pillow), see the file header.
- `scripts/lookdev.sh`: renders the LookDev stills and writes `lookdev/compare-*.png` and `lookdev/look-table.txt`.
