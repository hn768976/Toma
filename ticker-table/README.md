# ticker-table

A glossy 3D table of financial-style numbers, seen in steep perspective. Silver and steel-blue tiles
alternate row by row. Values flip at random moments, the ticker column shows its own values with an up or
down arrow, and the camera drifts slowly in a shallow depth of field.
The clip is 10 s (300 frames at 30 fps). Like the reference, it is not a seamless loop: the
camera drift returns to its start, but the numbers keep changing, so the last frame shows new values.

Built with Remotion 4 and three.js (WebGL2), with pmndrs `postprocessing` for depth of field, bloom,
tone mapping, grade, grain and dither. The table is painted into a canvas texture with the bundled
Liberation Sans font (SIL Open Font License; the font and its licence text are in `public/fonts/`). All numbers are random and seeded.
There are no image or stock assets.

## Compositions

| id | size | frames | what |
|---|---|---|---|
| `V1-ticker-table` | 3840x2160, 30 fps | 300 | matches the reference |
| `V2-ticker-table` | 3840x2160, 30 fps | 300 | same scene, different camera angle (see below) |
| `LookDev/LookDev-ticker-table` | 3840x2160 | 3 | the three look-dev moments (0, 4.4, 7.6 s) as stills |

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
npx remotion render V1-ticker-table out/V1-ticker-table-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-ticker-table out/V2-ticker-table-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered finals were made):

```bash
npx remotion render V1-ticker-table out/03-V1-ticker-table.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-ticker-table out/04-V2-ticker-table.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame:

```bash
npx remotion still V1-ticker-table out/V1-frame150-4k.png --frame=150 --scale=1 --gl=angle
```

## What Version 2 changes, and why

**The camera angle.** V1 uses the camera solved from the reference (`scripts/fit-camera-B.py`, which needs
Python 3 with numpy, ffmpeg and the reference clip): a 30.5° vertical lens from the lower right, looking up-left across the table,
so the rows fan out toward the left. V2 (`CAMERAS.v2` in `src/config.ts`) rises above the table
and looks steeply down onto it, with a 30° lens and a roll of 24°. The rows now slope down to the
right in a flatter, overhead perspective, and the ticker column with its arrows sits right of centre.

Everything else is identical: the table, data, timing, drift, lighting and the whole look. Only the
focus distance follows the new camera, so the sharp band still crosses the middle of the frame.

Why the camera angle: the reference's character is its steep perspective and the diagonal sweep of
the rows. Mirroring that sweep and moving closer gives a clearly different composition at a glance,
while the design (cells, colours, light, data flicker) stays obviously the same. A palette change
would undercut the cool silver-blue look that defines the piece.

## Where to change things

- **Colours:** `src/look.ts` → `PALETTE` (tile gradients, gaps, groove, text, haze, veil, dust, light).
- **Look:** `src/look.ts` → `LOOK`. This covers exposure, key light, sheen, fog, veil, bloom, grain,
  grade, sharpening, depth of field and vignette. V1 and V2 share it.
- **Counts and layout:** `src/config.ts`.
  - `ROWS`, `COLS`, `COL_KINDS`, `ROW_GAP`, `COL_GAP` and `TEXT_SIZE` set the table layout.
  - `DUST` sets the particle count.
- **Timing:** `src/config.ts`.
  - `DURATION_IN_FRAMES` is 300.
  - `CHANGE_INTERVAL` sets how often a cell changes value, in frames.
  - `DATA_SEED` seeds the values.
  - `DRIFT_FOURIER` / `DRIFT_X_FOURIER` are the vertical / horizontal camera drift, measured from the
    reference.
- **Camera:** `src/config.ts` → `CAMERAS.v1` / `CAMERAS.v2` (fov, lens distortion `k`, position,
  target, roll, focus distance).

## Determinism

- Everything is a pure function of `useCurrentFrame()`.
- Values come from seeded `mulberry32` schedules, with no `Math.random`, wall clock or animation-frame
  loop.
- The font and the scene load behind `delayRender`.
- Each frame repaints the table texture only when a value changes, then renders synchronously.
  Values are looked up from the frame number, so they do not depend on render order.
- Rendering one frame cold gives the same pixels as rendering it inside a full sequence.
- The film grain is a hash of the pixel position and the frame number. The post chain runs in
  half-float and ends with a ±1/255 dither.

## Render times

See `RENDER-TIMES.md`.
