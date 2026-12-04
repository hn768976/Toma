# hud-alert — Remotion + three.js

Two compositions recreating the look and motion of reference B: a red sci-fi "ALERT" HUD on a slightly angled screen. It has flickering ALERT text and warning triangle, a running readout, bar meters, data dots, scrolling code behind it, a slow camera push, and a shallow depth of field.

Everything is generated in code:

- canvas-drawn textures on a 3D plane;
- shader-built background, glow and smudges;
- a custom deterministic HDR post chain: depth of field, bloom, chromatic aberration, grain and dither.

The code text is original pseudo-code. The only files used are the Rajdhani and Share Tech Mono fonts (SIL OFL), bundled in `public/fonts`.

| Composition | Size | FPS | Frames | Length |
|---|---|---|---|---|
| `V1-hud-alert` | 3840×2160 | 30 | 300 | 10.000 s (same as the reference) |
| `V2-hud-alert` | 3840×2160 | 30 | 300 | 10.000 s |
| `LookDev-hud-alert` | 3840×2160 | 30 | 3 | look-dev stills (frames 0, 150, 297 of V1) |

## Setup

```bash
npm ci
```

Node 20.19+ / 22.13+ is required. Versions are pinned exactly: remotion 4.0.548, three 0.178.0, react 19.3.1.

If the machine cannot download Remotion's headless Chrome, point it at a local Chrome or Chromium headless shell. `remotion.config.ts` reads this variable only when it is set:

```bash
export REMOTION_BROWSER=/path/to/chrome-headless-shell
```

## Render

1080p (this is how the delivered MP4s were made):

```bash
npx remotion render V1-hud-alert out/03-V1-hud-alert.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-alert out/04-V2-hud-alert.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

Full 4K:

```bash
npx remotion render V1-hud-alert out/03-V1-hud-alert-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-alert out/04-V2-hud-alert-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

All blur radii, grain cells and line widths scale with the frame height, so a 4K render is the same picture with more detail.

Render time, measured on a 4-core CPU-only container (software WebGL):

- 1080p: about 5.8 s per frame with one render running (about 6.5 s per frame per render when four renders share the four cores). The full 300-frame V1 took 32.3 min with four renders in parallel.
- 4K: about 26 s per frame (a single-frame 4K still, minus the measured bundling and browser start-up).

## What V2 changes, and why

**V2 changes the palette.** Reference B's identity is its single-hue, red "danger" grade. V2 keeps the identical design, layout, camera, timing and look settings, and swaps the palette for an icy cyan "system" grade with an amber accent bar. It is one switch (`PALETTE_V1` → `PALETTE_V2` in `src/config.ts`). This is the clearest change that keeps the concept: the same alert HUD in a different mood, readable at a glance.

## Where to edit

- **`src/config.ts`**: content and timing.
  - `PALETTE_V1` / `PALETTE_V2`: every colour (hex): background left and right, hotspot, code, frame lines, readout, ALERT, bars, dots, dust, haze.
  - `LAYOUT`: positions and sizes in plane units (≈ reference pixels): panel, tabs, triangle, ALERT text, bars, dots, code, hotspot.
  - `TIMING`: bar update holds, dot flicker rate, readout rate, and the seeded flicker used when `FLICKER_SOURCE = "procedural"`.
  - `FLICKER_SOURCE`:
    - `"measured"` (default): ALERT and triangle brightness follow the per-frame envelopes in `src/flicker.ts`, which were measured from the reference timing.
    - `"procedural"`: seeded flicker instead.
  - `FLICKER_GAMMA`: shapes the measured envelopes (ALERT 1.0, triangle 1.5, so the triangle stays faint at the start).
  - `CAMERA`: field of view, distance, yaw/pitch, push-in and swing.
  - `FPS`, `DURATION_FRAMES`.
- **`src/look.ts`**: every look setting, shared by V1 and V2.
  - `SURFACE`: layer gains (`alertGain` is the sharp neon core, `glyphHalo` its soft glow), background pool, smudge, streak, screen mesh, and `codeInPanel` (how much of the background code is held back behind the panel glass).
  - `LOOK`: exposure and tone map, depth of field, bloom, chromatic aberration, vignette, grain, dither.
- **`src/hud.ts`**: how each layer is drawn: code, frame, glyph masks, readout, bars, dots.
- **`src/scene.ts`**: the plane shader that composites the layers, and the camera.
- **`src/engine/`**: the shared deterministic renderer: `Stage.tsx`, `post.ts`, `rng.ts`, `fonts.ts`.

## Determinism

Each frame is a pure function of `useCurrentFrame()`:

- seeded mulberry32 and stateless hashes, no `Math.random`;
- no requestAnimationFrame, `Date.now`, `useState` or accumulation;
- fonts load behind `delayRender`.

Rendering any frame cold gives the same image as reaching it during a full render.

Banding is avoided with half-float render targets plus ±1/255 dither, which is masked off pure black and pure white.

## Look-dev tools

```bash
python3 scripts/measure-look.py ref.png mine.png --compare-out compare.png
scripts/lookdev.sh LookDev-hud-alert /path/to/reference.mp4 "0 150 297"
```

`lookdev/` holds the final comparisons (`compare-<frame>.png`) and metrics (`lookdev-final.txt`).
