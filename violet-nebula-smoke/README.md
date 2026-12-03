# violet-nebula-smoke

A seamless 18-second loop of violet-blue nebula smoke. Magenta light glows through it from
the top right and bottom left, a dark shadow mass sits on the right, a faint light shaft rises
from the bottom, and tiny dust motes catch the light. It's one WebGL 2 fragment shader, driven
entirely by `useCurrentFrame()`.

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-violet-nebula-smoke` | 3840×2160 | 30 | 541 | 18.033 s |
| `V2-violet-nebula-smoke` | 3840×2160 | 30 | 541 | 18.033 s |
| `LookDev` | 3840×2160 | 30 | 3 | the 3 look-development moments (start, middle, peak) |
| `LoopCheck-V1` / `LoopCheck-V2` | 3840×2160 | 30 | 2 | frame N (the frame after the last), then frame 0 — must be identical |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ / 24+. All dependency versions are pinned in `package.json` and
`package-lock.json`.

## Render the 4K versions

```bash
npx remotion render V1-violet-nebula-smoke out/V1-violet-nebula-smoke-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-violet-nebula-smoke out/V2-violet-nebula-smoke-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (as delivered): same commands with `--scale=0.5`.

A single 4K frame (quick check):

```bash
npx remotion still V1-violet-nebula-smoke out/frame.png --frame=270 --scale=1 --gl=angle
```

Preview in the Studio: `npm run dev`.

## What Version 2 changes, and why

Version 2 changes **only the camera movement**: a slow push-in through the nebula and back
out (1.0× → 1.45× at mid-loop → 1.0×) with a gentle sideways drift. The smoke body, the nearer
fine detail and the dust motes sit at different depths, so they separate with parallax as the
camera moves. The motes stream past fastest.

Smoke is a volume, so moving the camera through it shows its depth. A palette swap would only
recolour it, and the companion project, magenta-stage-glow, already uses that change. The move
is one whole cosine/sine cycle, so V2 loops seamlessly like V1. Light, smoke, timing and look
are shared and identical.

## Where to change things

| What | Where |
|---|---|
| Duration, FPS, size, the V2 camera move (max zoom, drift), look-dev moments | `src/config.ts` |
| Exposure, milky haze, ambient colour, smoke scale, warp, contrast, puffiness, detail, morph speed, pink hot tint (amount and light response), light contrast, right-side shadow mass, light shaft, dust count, size, brightness and V2 parallax, dither, grain | `src/look.ts` |
| Where the light sits and how it moves: position, size, rotation and colour of each light pool per keyframe (evenly spaced over the loop, periodic spline) | `src/data/lights.json` (`keys`: `[cx, cy, sx, sy, rotation, r, g, b] × K`, linear colour) |
| The shader | `src/shaders/nebula.ts` |
| Spline maths | `src/lightModel.ts` |

## Determinism and quality notes

- Every value comes from `useCurrentFrame()`. There's no `Math.random()`, no clocks and no
  `requestAnimationFrame`. A frame rendered on its own is byte-identical to the same frame in
  a full render.
- Seamless loop: the smoke's noise time is a point moving round a circle in 4D noise space,
  drifts are whole sine cycles, motes orbit and twinkle in whole cycles, the light keyframes
  are a periodic spline, and the dither seed wraps with the loop. Frame 541 = frame 0, which
  the `LoopCheck` compositions demonstrate.
- Lighting is computed in float in linear light and encoded to sRGB once, with a ±1/255
  triangular dither (faded out at pure black and white) against banding. PNG intermediate
  frames are used.
- The canvas follows the render scale, so `--scale=1` renders the shader natively at 3840×2160.

## Render times

Measured on this machine (4 vCPU, 15 GB RAM, no GPU; Chrome renders WebGL in software
through ANGLE/SwiftShader):

| | Per frame | Whole composition (541 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | 0.85 s | 7.7 min (V1 465 s, V2 461 s) |
| 4K (`--scale=1`), estimated from a measured 30-frame 4K render | 4.0 s | about 36 min |

The shader evaluates about 24 octaves of 4D simplex noise per pixel, so cost scales with pixel count: 4K is
about 4.5× the 1080p time. A single 4K still takes about 6 s including startup. With a GPU
(`--gl=angle` on a machine with hardware OpenGL), expect it to be much faster.

## Credits

4D simplex noise: Ian McEwan and Stefan Gustavson, Ashima Arts `webgl-noise` (MIT licence).

## Tools

- `scripts/measure-look.py`: look measurements (exposure percentiles, saturation, hue by tone,
  glow falloff, haze, grain, detail, vignette) for a frame or video; `--compare` for diffs.
- `scripts/lookdev-compare.py`: reference | render | difference sheets plus the measurement
  table.
