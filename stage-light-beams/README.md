# stage-light-beams

A 20-second stage lighting show (600 frames at 30 fps), rebuilt in Remotion from
a reference clip. A truss holds two rows of six moving-head lights, coloured
purple, orange, blue, blue, orange, purple. The beams swing through haze, cross,
and three times flare straight at the lens.

All content is original and procedural, with no images, video or stock assets.
The beam swing angles were measured from the reference (`scripts/analysis/`) and
are stored as data in `src/data/choreography.json`.

- **3D.** three.js 0.178 on WebGL 2, driven directly. A multi-pass chain:
  1. Raymarched volumetric beams through drifting haze. Henyey–Greenstein
     scattering, half-float target at half resolution.
  2. Composite: fixture cores, halos, lens streaks, small distant lights, and a
     fine smoke texture.
  3. A 6-level bloom.
  4. ACES filmic tone mapping, vignette, dither.

  It does not use React Three Fiber, because a multi-pass chain there needs
  `useFrame`. Each frame is drawn synchronously from `useCurrentFrame()` in
  `useLayoutEffect`.
- **Deterministic.**
  - Randomness comes from seeded mulberry32 (`src/random.ts`) at module load.
  - Haze drift, grain and dither are pure functions of the frame number.
  - There is no `Math.random`, clock, `requestAnimationFrame`, `useFrame`,
    state, or temporal anti-aliasing.
  - Any frame rendered on its own is byte-identical to the same frame in a full
    render.
- **Black stays black.** Grain and dither fade out in pure black, so the
  background stays exactly #000000.

## Compositions (3840×2160, 30 fps, 600 frames)

| Id | What |
|---|---|
| `V1-stage-light-beams` | Version 1: matches the reference, with a locked-off camera fitted to the reference's perspective. |
| `V2-stage-light-beams` | Version 2: the same show filmed with a slow crane and orbit camera move. |
| `LookDev-stage-light-beams` | 3 frames (show frames 12, 180, 450) used to tune the look against the reference. |

## Install

```bash
npm ci
```

Node 20.19+, 22.13+ or 24+. Remotion downloads its own headless Chrome on the
first render.

## Render

4K masters:

```bash
npx remotion render V1-stage-light-beams out/V1-stage-light-beams-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-stage-light-beams out/V2-stage-light-beams-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p, the files that were delivered:

```bash
npx remotion render V1-stage-light-beams out/03-V1-stage-light-beams.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-stage-light-beams out/04-V2-stage-light-beams.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame:

```bash
npx remotion still V1-stage-light-beams out/frame-300-4k.png --frame=300 --scale=1 --gl=angle
```

Preview in the studio with `npm run dev`.

### Render times

These were measured on a 4-core cloud container with no GPU. WebGL ran in
software (SwiftShader), which is slow for raymarching.

| | per frame | whole video (600 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | about 4.7 s | about 47 min (V1 2,807 s, V2 2,836 s), including encoding |
| 4K (`--scale=1`), estimated | about 20 s | about 3.3 hours, plus encoding |

The 4K figure was estimated from a short `--scale=1` run of a few frames, scaled up to
the whole video. `remotion.config.ts` allows up to 5 minutes per frame, because a 4K
frame in software WebGL can take longer than Remotion's default 30 s.

On a machine with a GPU, expect it to be many times faster.

## What Version 2 changes, and why

Version 2 changes **only the camera movement**. The camera cranes up from
3.4 m to 6.6 m, pushes in from 11.2 m to 8.6 m, and orbits from 24° left of the
rig to 18° right, over the full 20 seconds with eased motion. The rig, the beams
and their choreography stay locked in the world. The lights, colours, timing,
haze and look are identical to Version 1.

Why the camera movement: the reference is a real 3D scene of beams in haze, shot
from one fixed position. A moving camera shows the volume and parallax of the
beams, which a fixed shot cannot. It is unmistakable at a glance and still
obviously the same show.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Size, fps and duration. The rig layout (columns, spacing, rows) and the column colours. The light colours. The fitted reference camera and the Version 2 camera move (`CAMERA_MOVE_V2`). The flare moments and pose (`FLARES`, `FLARE_POSE`). How far beams tilt toward the lens (`TILT`). Beam cone width and spill (`BEAM`). The number of small distant lights. |
| `src/look.ts` | The look, tuned against the reference, in order: exposure; haze density, noise and box; scattering and falloff; ray-march quality; cores, halos, streaks and bloom; smoke, grain and dither; vignette and saturation. |
| `src/data/choreography.json` | The beam swing angles per colour pair, sampled every 2 frames, measured from the reference by `scripts/analysis/beam_tracks.py` and `make_choreo.py`. |
| `src/choreography.ts` | Fixtures, beam directions for a frame, the flare blend, and the cameras. |
| `src/gl/shaders.ts`, `src/gl/StageRenderer.ts` | The render passes. |
| `src/StageLights.tsx` | The component: builds the frame state and draws it synchronously. |
| `lookdev/compare-*.png` | Look-dev side-by-sides: reference \| render \| difference ×2. |
| `scripts/measure-look.py` | The look measurements: luminance, saturation and hue by band, glow falloff, haze, grain, detail, vignette. Python 3 with numpy and Pillow. |
| `scripts/compare.py` | Makes the side-by-side images. |

## Notes

- `remotion.config.ts` uses a pre-installed headless Chrome only if the sandbox
  path in it exists. Anywhere else Remotion uses its own browser.
- No audio.
