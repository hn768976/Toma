# asteroid-tumble

A cratered, rocky asteroid tumbles slowly against pure black space. A hard key light from the
right leaves the night side almost black. The scene is procedural three.js (WebGL 2) with
pmndrs `postprocessing` for the grade, rendered frame by frame inside Remotion. The clip is a
seamless 10.033 s loop.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-asteroid-tumble` | 3840×2160, 30 fps | 301 (10.033 s) | Version 1: matches the reference (locked-off camera) |
| `V2-asteroid-tumble` | 3840×2160, 30 fps | 301 (10.033 s) | Version 2: same rock and light, moving camera |
| `LookDev-asteroid-tumble` | 3840×2160 | 3 | Look-development stills at t = 0, 2.5 and 5.0 s |
| `LoopCheck-asteroid-tumble` | 3840×2160 | 302 | Verification: frame 301 (time wraps) equals frame 0 |
| `SeamCheck-asteroid-tumble` | 3840×2160 | 302 | Verification: frame 301 with time *not* wrapped; shows that the rock really is back where it started |

The reference is 10.040 s, so 301 frames at 30 fps is 0.007 s shorter (less than a quarter of a frame).

## Install

Node 20.19+ or 22.13+:

```bash
npm ci
```

## Render the 4K versions

```bash
npx remotion render V1-asteroid-tumble out/V1-asteroid-tumble-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-asteroid-tumble out/V2-asteroid-tumble-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render a single 4K frame as a test:

```bash
npx remotion still V1-asteroid-tumble out/v1-frame150.png --frame=150 --scale=1 --gl=angle
```

The 1080p finals used the same command with `--scale=0.5`. The WebGL canvas renders natively at
the output size.

`remotion.config.ts` points Remotion at a local Chrome Headless Shell only if
`/opt/pw-browsers/...` exists. Otherwise Remotion downloads its own browser as usual.

## What Version 2 changes, and why

**The camera movement.** Version 1 has a locked-off camera, like the reference. Version 2 opens
on a wide shot, with the rock small and plenty of black around it. The camera dollies in to a
tight close-up at mid-loop (the rock fills and overflows the frame) and pulls back out by the end.
During the move it drifts ±12° around the rock and rises and falls ±6°, and the rock slides
slightly right in frame at the close-up. Every movement is one whole cosine/sine cycle per loop,
so the loop stays seamless.

The reference has one object, no palette to speak of (neutral grey on pure black) and a static
camera. A palette change would only tint grey rock. A large orbit was tried first, but it swings
the camera round to the lit side and the rock turns flat and front-lit, which loses the
half-shadow mood. A dolly keeps nearly the same view angle, so the hard raking light and the
dark night side are unchanged. The difference is still obvious at a glance: scale, framing and
parallax. Rock, light, spin and grade are identical in both versions.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Frame rate, size and duration. Spin axis and degrees per loop. Camera framing (field of view, distance, where the rock sits in frame). **Version 2 camera move** (`CAMERA_MOVE_V2`: wide/close distances, drift, lift, frame shift). Rock shape (seed, proportions, lumps, crater counts, roughness, mesh resolution). |
| `src/look.ts` | Every look setting: exposure, key, fill and bounce lights (direction, intensity, colour), shadow softness, surface albedo and bump, bloom, vignette and grain. |
| `src/engine/rock.ts` | Procedural rock mesh: symmetrised noise lumps, power-law craters and grit. |
| `src/engine/scene.ts` | Lights, material (fine bump in the shader), camera and the per-frame `setTime(t)`. |
| `src/engine/post.ts` | Grade pass: ACES tone mapping → sRGB, vignette, grain, ±1/255 dither. Pure black is never lifted. |
| `scripts/measure-look.py` | The look measurement script (numpy + Pillow). |

### Loop and determinism

- The measured spin is about 11.5°/s about a tilted axis, which is about 116° in 10 s.
- The rock is built exactly 3-fold symmetric about its spin axis, and it turns exactly 120° per
  loop. Every feature is repeated at 0°, 120° and 240°: noise lumps, craters, grit, the shader
  bump, and even the mesh tessellation (a UV sphere with a longitude count divisible by 3). After
  one loop the rock is back in the same state. `SeamCheck` frame 301 differs from frame 0 by a
  mean of 0.0002/255.
- The background is exactly `#000000`: there is no ambient light on the background, and grain and
  dither are switched off there.
- There is no `Math.random`: all randomness comes from `mulberry32` with fixed seeds. There are no
  clocks. Each frame renders synchronously behind `delayRender`.

## Render time per frame

Measured on this build machine with software GL (SwiftShader via ANGLE) and `--concurrency=2`.
A machine with a GPU will be much faster.

| | Per frame | Whole clip |
|---|---|---|
| 1080p (measured, V1) | 0.77 s | 232.7 s (3 min 53 s) for 301 frames |
| 1080p (measured, V2) | 0.75 s | 225.6 s (3 min 46 s) for 301 frames |
| 4K (estimated, about 4× the pixels) | about 3.0 s | about 15 min for 301 frames |
