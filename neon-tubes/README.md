# neon-tubes — Remotion project (V1 + V2)

A seamless 10.03 s loop (301 frames, 30 fps, 3840×2160). In an indigo studio room, six neon tubes
(blue / magenta / cyan, two mirrored groups) switch on from the top down in staggered pairs. They
hum, glow on the wall, reflect in a glossy floor, flicker in three bursts, and go dark again at the
end, so the clip loops.

Built with imperative **three.js 0.178** (WebGL 2) and **pmndrs postprocessing 6.39.6**:
- half-float composer, 4× MSAA
- mip-map bloom
- neutral tone mapping
- vignette
- ±1/255 dither

React Three Fiber is not used. Its `useFrame` render loop is clock-driven, so each frame is instead
rendered explicitly from `useCurrentFrame()` in a `useLayoutEffect` guarded by `delayRender()`.

| Composition | What it is |
|---|---|
| `V1-neon-tubes` | Matches the reference as closely as possible (static camera). |
| `V2-neon-tubes` | Same scene, **one change: camera movement**. A slow orbit, rise and push-in over the loop, returning to the V1 pose at the loop point. |
| `LookDev-neon-tubes` | 3-frame still strip (empty / lit / flicker) used for look development. |
| `LoopCheck-neon-tubes` | 2 frames: timeline frame 0 and frame 301 (with the V2 camera). They must be identical. |

**Why V2 changes the camera.** The reference is a 3D room shot by a locked-off camera. Moving the
camera is the change that adds the most: parallax between the tubes, the wall and the floor
reflections shows the space is real 3D. It also keeps the palette, timing and flicker choreography
that define the clip.

## Install and render (4K)

```bash
npm ci
npx remotion render V1-neon-tubes out/V1-neon-tubes-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-tubes out/V2-neon-tubes-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

For the 1080p delivery files use `--scale=0.5` in place of `--scale=1`.
Preview in the studio with `npm run dev`.

> If Remotion cannot download its headless browser (offline or firewalled machines), point it at an
> installed Chrome / Chromium with `--browser-executable=/path/to/chrome`.
> WebGL 2 is required. `--gl=angle` is set in `remotion.config.ts` as well.

## Where to change things

| What | File |
|---|---|
| Colours (core / glow per tube group, wall wash, core gain) | `src/config.ts` → `GROUP_COLOURS`. The room's ambient colour is `ambientColour` in `src/look.ts`. |
| Counts and layout (tube positions and groups, room and camera geometry) | `src/config.ts` → `TUBES`, `ROOM` |
| Timings (growth start and length per group, flicker frames, hum, V2 camera move) | `src/config.ts` → `GROW`, `FLICKER_OFF`, `HUM`, `CAMERA_MOVE`, `VIDEO` |
| Look (exposure, spill, wall wash, reflections, bloom, vignette) | `src/look.ts` |
| Code | Shaders are in `src/shaders.ts`, the scene and post chain in `src/scene.ts`, the timeline in `src/timeline.ts`. |

The timeline is periodic (`frame % 301`) and the clip starts and ends dark, so it loops. Keep the
`HUM.cyclesPerLoop` a whole number.

## Determinism

- No `Math.random`, clocks, `useFrame`, `requestAnimationFrame` or React state drive the visuals.
- Flicker is an explicit frame table, and the hum is a whole-cycle sine of the frame number.
- No temporal effects (no TAA, no accumulation). Each frame is rendered from scratch, so a cold
  single-frame render is byte-identical to the same frame inside a full render.

## Render time

Measured in a cloud container with **no GPU** (WebGL through ANGLE/SwiftShader software rendering). A machine with a GPU will be much faster.

| | per frame | whole clip (301 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), V1 | 0.48 s | 2.4 min |
| 1080p (`--scale=0.5`), V2 | 0.49 s | 2.4 min |
| 4K (`--scale=1`), estimate | 2.36 s | about 12 min |

The 1080p figures are measured full renders, including bundling and start-up. The 4K figure is (60-frame render − 30-frame render) / 30, measured on V1; V2 costs the same.


## Assets

None: everything is procedural (geometry plus shaders). `public/` is intentionally empty. There is no audio, footage or images.
