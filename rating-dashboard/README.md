# rating-dashboard — Remotion + three.js

Two compositions recreating the look and motion of reference A (a rating/feedback UI on a tilted glass panel, seen through a long lens while the camera slides along it). All pixels are generated from code: canvas-drawn UI textures on a 3D plane, plus a custom deterministic HDR post chain (depth of field with a tilt-shift focal band, bloom, grain, dither). There are no image, video or stock assets; the only files used are the Open Sans fonts (SIL OFL), bundled in `public/fonts`.

| Composition | Size | FPS | Frames | Length |
|---|---|---|---|---|
| `V1-rating-dashboard` | 3840×2160 | 30 | 390 | 13.000 s (same as the reference) |
| `V2-rating-dashboard` | 3840×2160 | 30 | 390 | 13.000 s |
| `LookDev-rating-dashboard` | 3840×2160 | 30 | 3 | look-dev stills (frames 0, 195, 387 of V1) |

## Setup

```bash
npm ci
```

Node 20.19+ / 22.13+ is required. Versions are pinned exactly: remotion 4.0.548, three 0.178.0, react 19.3.1.

If the machine cannot download Remotion's headless Chrome (for example, no internet at render time), point it at a local Chrome or Chromium headless shell. `remotion.config.ts` reads this variable only when it is set:

```bash
export REMOTION_BROWSER=/path/to/chrome-headless-shell
```

## Render

1080p (this is how the delivered MP4s were made):

```bash
npx remotion render V1-rating-dashboard out/01-V1-rating-dashboard.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-rating-dashboard out/02-V2-rating-dashboard.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

Full 4K:

```bash
npx remotion render V1-rating-dashboard out/01-V1-rating-dashboard-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-rating-dashboard out/02-V2-rating-dashboard-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

The look is resolution-independent: every blur radius, grain cell and line width is defined as a fraction of the frame height. A 4K render is therefore the same picture with more detail.

Render time, measured on a 4-core CPU-only container (software WebGL through ANGLE/SwiftShader):

- 1080p: about 4.4 s per frame with one render running (about 4.9 s per frame per render when four renders share the four cores). The full 390-frame V1 took 31.5 min with four renders in parallel.
- 4K: about 20 s per frame (a single-frame 4K still, minus the measured bundling and browser start-up; 4× the pixels of 1080p).

On a machine with a real GPU it will be much faster.

## What V2 changes, and why

**V2 changes the camera movement.** Reference A is defined by its camera: a slow telephoto slide along the panel. V1 reproduces that slide (4.95 plane units along the header direction, sine ease, 0–12.1 s).

V2 keeps the same design, content, timing and look but moves the camera differently:

- a 24° orbit around the panel normal;
- a 12 % push-in, plus a drift of the focus point from the rating block to the review cards (it ends on three complete cards);
- a 9° lift.

The camera rolls round the dashboard and closes in on the review cards, instead of sliding sideways. Because the depth of field follows the camera, the focus band now sweeps diagonally across the UI. A camera-movement change shows most clearly what V2 is, while staying obviously the same piece.

## Where to edit

- **`src/config.ts`**: content and timing.
  - `COLORS`: every UI colour (hex).
  - `COUNTS`: per-star review counters (`start + rate × seconds`).
  - `BADGE`: the average-rating badge digits and how often the decimal changes.
  - `LAYOUT`: positions and sizes, cards, stars and avatars.
  - `CAMERA`: the lens and pose recovered from the reference.
  - `MOVE_V1` / `MOVE_V2`: the camera moves (amount, easing start and end in seconds).
  - `FPS`, `DURATION_FRAMES`.
- **`src/look.ts`**: every look setting, shared by V1 and V2.
  - Exposure, tone map, contrast, grade.
  - Depth of field (focus band position, width and slopes).
  - Bloom, chromatic aberration, sharpening, grain, dither.
  - Vignette.
  - The screen haze (`SURFACE.screenHaze`).
- **`src/ui.ts`**: how the UI is drawn: stars, cards, avatars, badge and counters.
- **`src/scene.ts`**: the 3D plane shader and the camera moves.
- **`src/engine/`**: the shared, deterministic renderer: `Stage.tsx` (Remotion ↔ three.js), `post.ts` (post chain), `rng.ts` (seeded random), `fonts.ts`.

## Determinism

Each frame is a pure function of `useCurrentFrame()`:

- No `Math.random`: a seeded mulberry32 and stateless hashes are used instead.
- No `requestAnimationFrame`, `Date.now`, `useState` or temporal accumulation.
- Fonts load behind `delayRender`.

Rendering any frame cold gives the same image as reaching it during a full render.

Banding is avoided by:

- half-float render targets;
- ±1/255 triangular dither, which is masked off pure black and pure white.

## Look-dev tools

```bash
python3 scripts/measure-look.py ref.png mine.png --compare-out compare.png   # metrics + ref | mine | diff image
scripts/lookdev.sh LookDev-rating-dashboard /path/to/reference.mp4 "0 195 387"
```

`lookdev/` holds the final look-dev comparisons (`compare-<frame>.png`) and their metrics (`lookdev-final.txt`).
