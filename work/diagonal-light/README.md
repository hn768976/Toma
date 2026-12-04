# diagonal-light

An abstract, looping background: soft blue light drifting behind irregular diagonal glass panels
(37°). Original content. It is a single WebGL 2 fragment shader driven only by
`useCurrentFrame()`, so every frame is deterministic and the 302-frame clip loops seamlessly.

| Composition | What it is |
|---|---|
| `V1-diagonal-light` | Matches the reference: electric ultramarine. |
| `V2-diagonal-light` | Same design and motion with **one change: the palette** (deep violet into hot magenta). |
| `LookDev-start / -middle / -peak` | Look-development stills (frames 0, 150, 60). |

3840×2160, 30 fps, 302 frames (10.067 s). There's no audio.

## Install

Node 20.19+ / 22.13+ / 24+.

```bash
npm ci
```

On first render Remotion downloads its Chrome Headless Shell. If your machine blocks that
download, point `REMOTION_BROWSER` at any Chrome / Chrome Headless Shell binary. See `remotion.config.ts`.

## Render the 4K versions

```bash
npx remotion render V1-diagonal-light out/V1-diagonal-light-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-diagonal-light out/V2-diagonal-light-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render one 4K frame as a quick test:

```bash
npx remotion still V1-diagonal-light out/v1-frame150.png --frame=150 --scale=1 --gl=angle
```

1080p finals were rendered with the same command at `--scale=0.5`. Preview with `npm run dev`.

## Render times

The machine was a 4-vCPU cloud container with no GPU (SwiftShader through ANGLE).

| | per frame | whole clip (302 frames) |
|---|---|---|
| 1080p (measured) | 0.37 s | V1 111.7 s, V2 112.8 s |
| 4K (estimated, ×4 pixels) | ~1.5 s | ~7.5 min each |

A machine with a GPU will be several times faster.

## Version 2: what changes and why

V2 changes **only the colour palette**, from ultramarine to violet/magenta, plus its matching
hot-spot colour. The light field, strip layout, motion, timing, grain and camera are identical. This
reference is a flat, abstract light background with no camera to move. Its identity is its colour
and the way the light glides behind the panels, so a palette change is the one change that is
obvious at a glance while staying the same design. The magenta ramp keeps the same luminance
progression as the blue one, so the light shapes read the same.

## Where to change things

- **`src/config.ts`**
  - Duration: `VIDEO`.
  - Both colour ramps (`PALETTES`, 8 stops from the unlit panel to the hottest light) and `HOT`.
  - The panel layout: angle, mean width, irregularity, how flat each panel's light is, the per-panel slide and brightness, and the random seed (`STRIPS`).
  - The number of light-field harmonics.
- **`src/look.ts`**
  - Exposure, gamma, offset.
  - Panel edge highlight and shadow width and softness.
  - Haze and hot-spot start.
  - Grain, dither and vignette.
- **`src/lightfield.ts`**: the slowly moving light, stored as a 40×23 grid with a 12-harmonic Fourier series over the loop. It was measured from the reference with `scripts/extract-lightfield.py` and converted with `scripts/write-lightfield-ts.py`. Because it is periodic, the clip always loops.
- **`src/Root.tsx`**: composition IDs and which palette each version uses.

## Determinism

Everything is a pure function of the frame number:
- no `Math.random`, timers or `requestAnimationFrame`;
- grain is a PCG hash of pixel and loop frame;
- the WebGL canvas is redrawn synchronously in `useLayoutEffect`.

A frame rendered on its own matches the same frame in a full render byte for byte, and the frame
after the last equals frame 0.

## Scripts

- `scripts/measure-look.py`: look metrics for frames: luminance percentiles, saturation and hue, glow falloff, haze contrast, grain, detail and vignette. Run it with `--compare ref.json ours.json` to get a pass/fail table.
- `scripts/lookdev.sh`: renders the LookDev stills, round-trips them through the final H.264 settings, and prints the look table. The reference stills are not included.
- `scripts/compare.py`: makes reference | ours | difference side-by-sides.
