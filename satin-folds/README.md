# satin-folds

Deep violet satin folds, rendered as a WebGL 2 shader with a real 3D camera in Remotion. The folds flow slowly across the frame. A soft pink-violet light sweeps along the bottom of the cloth from right to left between about 4 s and 9 s.

| Composition | What it is |
|---|---|
| `V1-satin-folds` | Matches the reference as closely as possible: a locked-off camera looking straight down. |
| `V2-satin-folds` | Same concept, with one change: the camera moves. It slowly pushes in, tilts 30° and banks across the folds. |
| `LookDev-satin-folds` | 3 frames, one per look-dev key moment (1.0 s, 10.0 s, 7.0 s). |

All compositions are 3840×2160, 30 fps and 450 frames (15.000 s). The reference is 15.015 s, so the difference is under one frame.

## Setup

```bash
npm ci
```

If Remotion's own Chrome download is blocked on your network, point it at any Chrome headless shell:

```bash
export REMOTION_BROWSER_EXECUTABLE=/path/to/chrome-headless-shell
```

## Render

4K masters (`--scale=1`):

```bash
npx remotion render V1-satin-folds out/V1-satin-folds-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-satin-folds out/V2-satin-folds-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p delivery files:

```bash
npx remotion render V1-satin-folds out/03-V1-satin-folds.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-satin-folds out/04-V2-satin-folds.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

Always pass `--gl=angle`. The renderer is WebGL 2; WebGPU is not used.

### Render time (4-core cloud container, CPU-only ANGLE/SwiftShader, concurrency 2)

| | per frame | whole clip |
|---|---|---|
| 1080p (`--scale=0.5`), measured | 5.2 s (V1), 5.9 s (V2) | 39 min (V1), 44 min (V2) |
| 4K (`--scale=1`), estimated: 1080p time × 1.00, measured on a 60-frame test (the shader always draws the full 3840×2160 canvas; `--scale=0.5` only downsizes the capture) | ≈ 5.2 s (V1), 5.9 s (V2) | ≈ 39 min (V1), 44 min (V2) |

## What V2 changes, and why

V2 changes **only the camera movement**. V1 is a locked-off top-down view. V2 dollies in from 1.12× to 0.66× the reference distance, tilts up 30°, rolls from +4° to −8° and yaws −10°, eased over the whole clip. The palette, lighting, fold flow, light sweep and timing are identical.

Camera movement fits this reference best. The cloth is a real height field lit in 3D, so a moving camera shows depth, perspective foreshortening and changing highlights. Those are things the flat reference view never shows. A palette change would only recolour a shot whose identity is its violet. A static angle change would show the depth in only one framing.

## Where to change things

- **`src/config.ts`**: the main place to edit.
  - `FOLD_FIELD`: the fold layout, a polynomial whose integer level lines are the crests.
  - `FOLDS`: depth, crest shape, flow speed (`drift`, folds per second) and undulation.
  - `PALETTE_V1`: all colours, as sRGB hex.
  - `SWEEP`: when the travelling light fades in and out, and its path.
  - `CAMERA_V1` / `CAMERA_V2`: camera keys (target, distance, pitch, roll, yaw).
  - `CAMERA_FOV_DEG`: field of view.
  - `COMP`: size, fps and duration.
- **`src/look.ts`**: exposure and tone map, key, fill and sweep lights, satin BRDF lobes, trough occlusion, light pools, grain and dither.
- **`src/Satin.tsx`**: the camera rig and easing, and the sweep envelope.
- **`src/SatinRenderer.ts`**: the fragment shader. It does camera ray to plane, fold height field, anisotropic satin shading, tone map, grain and dither.

## Determinism

- Every visual value is a function of `useCurrentFrame()`.
- Noise comes from hashes in the shader that depend on the frame number. There is no `Math.random`, `Date.now`, rAF or React state.
- The output gets ±1/255 triangular dither to prevent banding. The background is not pure black, white or green.
- A frame rendered from a cold start is byte-identical to the same frame inside a sequence render.

## Look-dev tools

- `scripts/measure-look.py`: measures one frame (numpy and Pillow).
- `scripts/compare.py`: builds the reference | ours | difference sheet and prints a target table.
- `scripts/lookdev.sh <reference.mp4>`: renders the LookDev composition and writes `lookdev/compare-<t>.png`.

All content is original.
